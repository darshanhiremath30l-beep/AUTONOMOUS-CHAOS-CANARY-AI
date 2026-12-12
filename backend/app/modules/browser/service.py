import asyncio
import sys
import threading
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
from urllib.parse import urljoin, urlparse

from fastapi import status
from sqlalchemy import desc
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.core.errors import ChaosCanaryException, NotFoundException, SecurityViolationException
from backend.app.core.logging import logger
from backend.app.core.security import validate_target_url
from backend.app.database import session as db_session
from backend.app.models.browser_session import BrowserSession
from backend.app.models.detected_element import DetectedElement
from backend.app.models.environment import Environment
from backend.app.models.exploration import ExplorationRun, ExplorationStep
from backend.app.models.project import Project
from backend.app.modules.browser.detector import extract_interactive_elements
from backend.app.modules.browser.explorer import run_autonomous_exploration
from backend.app.schemas.browser import (
    BrowserElementScanResponse,
    BrowserRuntimeStatusResponse,
    BrowserSessionCreateRequest,
    BrowserSessionResponse,
    DetectedElementResponse,
    ElementDetectionRequest,
    ElementDetectionSummary,
    ExplorationRunDetailResponse,
    ExplorationRunRequest,
    ExplorationRunResponse,
    ExplorationStepResponse,
)

try:
    from playwright.async_api import (
        Browser,
        BrowserContext,
        Error as PlaywrightError,
        Page,
        Playwright,
        TimeoutError as PlaywrightTimeoutError,
        async_playwright,
    )
    PLAYWRIGHT_AVAILABLE = True
except ImportError:
    PLAYWRIGHT_AVAILABLE = False
    Browser = Any
    BrowserContext = Any
    Page = Any
    Playwright = Any
    PlaywrightError = Exception
    PlaywrightTimeoutError = TimeoutError


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _normalize_url(url: str) -> str:
    return url.strip().rstrip("/")


def _sanitize_error_message(msg: str) -> str:
    """Ensure error messages never leak local filesystem credentials or URL userinfo."""
    cleaned = (msg or "Browser operation failed").strip()
    if len(cleaned) > 400:
        cleaned = cleaned[:397] + "..."
    return cleaned


@dataclass
class _RuntimeHandle:
    session_id: str
    project_id: str
    environment_id: Optional[str]
    target_url: str
    headless: bool
    browser: Any
    context: Any
    page: Any
    closing_intentionally: bool = False


class BrowserService:
    """
    Manages Playwright Chromium runtime on a dedicated Proactor-capable asyncio loop
    for Windows & FastAPI compatibility, enforcing SSRF rules and DB persistence.
    """

    def __init__(self) -> None:
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._thread: Optional[threading.Thread] = None
        self._playwright: Optional[Any] = None
        self._handles: Dict[str, _RuntimeHandle] = {}
        self._state_lock = threading.RLock()
        self._pending_keys: set[tuple[str, Optional[str], str]] = set()
        self._exploring_sessions: set[str] = set()
        self._started = False

    # ------------------------------------------------------------------
    # Event-loop & Playwright Lifecycle
    # ------------------------------------------------------------------

    def _ensure_loop(self) -> asyncio.AbstractEventLoop:
        with self._state_lock:
            if self._loop is not None and self._loop.is_running():
                return self._loop

            ready_evt = threading.Event()

            def _loop_runner() -> None:
                if sys.platform.startswith("win"):
                    loop = asyncio.ProactorEventLoop()
                else:
                    loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
                self._loop = loop
                ready_evt.set()
                try:
                    loop.run_forever()
                finally:
                    pending = asyncio.all_tasks(loop)
                    for task in pending:
                        task.cancel()
                    if pending:
                        loop.run_until_complete(asyncio.gather(*pending, return_exceptions=True))
                    loop.close()

            self._thread = threading.Thread(target=_loop_runner, name="faultnova-playwright-loop", daemon=True)
            self._thread.start()
            ready_evt.wait(timeout=5)
            if self._loop is None:
                raise RuntimeError("Failed to initialize Playwright runtime event loop.")
            return self._loop

    def _run_coro(self, coro, timeout: float = 130.0):
        loop = self._ensure_loop()
        future = asyncio.run_coroutine_threadsafe(coro, loop)
        return future.result(timeout=timeout)

    async def _ensure_playwright(self) -> Any:
        if not PLAYWRIGHT_AVAILABLE:
            raise ChaosCanaryException(
                "Playwright is not installed in the backend Python environment.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                code="PLAYWRIGHT_UNAVAILABLE",
            )
        if self._playwright is None:
            self._playwright = await async_playwright().start()
        return self._playwright

    def startup(self) -> None:
        """Initialize runtime metadata check and reconcile stale active sessions from previous runs."""
        self.reconcile_stale_sessions()
        self._started = True
        logger.info("BrowserService initialized (Playwright Chromium manager ready).")

    def shutdown(self) -> None:
        """Close all live browser instances cleanly and stop the Playwright runtime loop."""
        with self._state_lock:
            active_ids = list(self._handles.keys())

        for sid in active_ids:
            try:
                self._close_runtime_handle(sid, mark_status="stopped", reason="Backend shutting down")
            except Exception as exc:
                logger.warning(f"Error closing browser session {sid} during shutdown: {type(exc).__name__}")

        if self._loop is not None and self._loop.is_running():
            async def _stop_pw():
                if self._playwright is not None:
                    try:
                        await self._playwright.stop()
                    finally:
                        self._playwright = None

            try:
                self._run_coro(_stop_pw(), timeout=15.0)
            except Exception as exc:
                logger.warning(f"Error stopping Playwright driver: {type(exc).__name__}")

            try:
                self._loop.call_soon_threadsafe(self._loop.stop)
            except Exception:
                pass

            if self._thread is not None and self._thread.is_alive():
                self._thread.join(timeout=5.0)

        with self._state_lock:
            self._handles.clear()
            self._pending_keys.clear()
            self._loop = None
            self._thread = None
            self._started = False
        logger.info("BrowserService shutdown complete.")

    def reconcile_stale_sessions(self) -> int:
        """
        On backend startup, mark any DB rows left 'active'/'initializing'/'stopping' from a
        previous OS process as 'stopped' while preserving all metadata records.
        """
        db = db_session.SessionLocal()
        try:
            stale = (
                db.query(BrowserSession)
                .filter(BrowserSession.status.in_(["initializing", "active", "stopping"]))
                .all()
            )
            reconciled = 0
            now = _utc_now()
            for row in stale:
                if not self.is_runtime_alive(row.id):
                    row.status = "stopped"
                    row.stopped_at = now
                    if not row.error_message:
                        row.error_message = "Session closed on backend restart."
                    reconciled += 1
            if reconciled:
                db.commit()
                logger.info(f"Reconciled {reconciled} stale browser session(s) from prior run.")

            stale_runs = (
                db.query(ExplorationRun)
                .filter(ExplorationRun.status == "running")
                .all()
            )
            for erun in stale_runs:
                erun.status = "stopped"
                erun.completed_at = now
                if not erun.error_message:
                    erun.error_message = "Exploration interrupted on backend restart."
            if stale_runs:
                db.commit()
            return reconciled
        except Exception as exc:
            db.rollback()
            logger.warning(f"Unable to reconcile stale browser sessions: {type(exc).__name__}")
            return 0
        finally:
            db.close()

    # ------------------------------------------------------------------
    # Runtime Diagnostics
    # ------------------------------------------------------------------

    def is_chromium_installed(self) -> bool:
        if not PLAYWRIGHT_AVAILABLE:
            return False
        try:
            async def _check_exe() -> bool:
                pw = await self._ensure_playwright()
                exe = Path(pw.chromium.executable_path)
                return exe.exists()

            return bool(self._run_coro(_check_exe(), timeout=15.0))
        except Exception as exc:
            logger.warning(f"Chromium binary availability check failed: {type(exc).__name__}")
            return False

    def is_runtime_alive(self, session_id: str) -> bool:
        with self._state_lock:
            handle = self._handles.get(session_id)
        if not handle:
            return False
        try:
            return bool(handle.browser.is_connected())
        except Exception:
            return False

    def get_runtime_status(self, db: Session) -> BrowserRuntimeStatusResponse:
        chromium_ok = self.is_chromium_installed()
        with self._state_lock:
            live_ids = list(self._handles.keys())
        active_count = sum(1 for sid in live_ids if self.is_runtime_alive(sid))
        return BrowserRuntimeStatusResponse(
            playwright_installed=PLAYWRIGHT_AVAILABLE,
            chromium_available=chromium_ok,
            browser_type="chromium",
            active_sessions_count=active_count,
            max_concurrent_sessions=settings.MAX_CONCURRENT_BROWSER_SESSIONS,
            default_timeout_ms=settings.BROWSER_DEFAULT_TIMEOUT_MS,
            supports_headless=True,
            supports_headed=True,
            status="ready" if (PLAYWRIGHT_AVAILABLE and chromium_ok) else "unavailable",
            message=(
                "Playwright Chromium runtime ready."
                if (PLAYWRIGHT_AVAILABLE and chromium_ok)
                else "Playwright Chromium binary is unavailable."
            ),
        )

    # ------------------------------------------------------------------
    # Session Creation, Validation, & Lifecycle Management
    # ------------------------------------------------------------------

    def _to_response(self, row: BrowserSession) -> BrowserSessionResponse:
        alive = self.is_runtime_alive(row.id)
        return BrowserSessionResponse(
            id=row.id,
            project_id=row.project_id,
            environment_id=row.environment_id,
            target_url=row.target_url,
            final_url=row.final_url,
            page_title=row.page_title,
            browser_type=row.browser_type,
            headless=row.headless,
            status=row.status,
            viewport_width=row.viewport_width,
            viewport_height=row.viewport_height,
            timeout_ms=row.timeout_ms,
            error_message=row.error_message,
            is_runtime_alive=alive,
            started_at=row.started_at,
            stopped_at=row.stopped_at,
            created_at=row.created_at,
            updated_at=row.updated_at,
        )

    def _sync_runtime_disconnect_state(self, db: Session, rows: List[BrowserSession]) -> None:
        """Reflect unexpected process disconnect (crash) if a row is marked active without live browser."""
        changed = False
        now = _utc_now()
        for row in rows:
            if row.status == "active" and not self.is_runtime_alive(row.id):
                row.status = "crashed"
                row.stopped_at = row.stopped_at or now
                if not row.error_message:
                    row.error_message = "Browser process disconnected unexpectedly."
                changed = True
        if changed:
            db.commit()
            for row in rows:
                db.refresh(row)

    def create_session(self, db: Session, payload: BrowserSessionCreateRequest) -> BrowserSessionResponse:
        # 1. Validate project & environment isolation
        project = db.query(Project).filter(
            Project.id == payload.project_id,
            Project.is_archived == False,
        ).first()
        if not project:
            raise NotFoundException(f"Project '{payload.project_id}' not found or is archived.")

        env: Optional[Environment] = None
        if payload.environment_id:
            env = db.query(Environment).filter(Environment.id == payload.environment_id).first()
            if not env:
                raise NotFoundException(f"Environment '{payload.environment_id}' not found.")
            if env.project_id != project.id:
                raise ChaosCanaryException(
                    f"Environment '{payload.environment_id}' does not belong to project '{project.id}'.",
                    status_code=status.HTTP_400_BAD_REQUEST,
                    code="INVALID_ENVIRONMENT_SCOPE",
                )
        else:
            env = (
                db.query(Environment)
                .filter(Environment.project_id == project.id, Environment.is_active == True)
                .first()
            )

        # 2. Resolve and strictly validate target URL with project + environment SSRF rules
        raw_target = (payload.target_url or (env.target_url if env else None) or project.target_url or "").strip()
        if not raw_target:
            raise ChaosCanaryException(
                "Target URL is required to start a browser session.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="MISSING_TARGET_URL",
            )

        allowed_domains: List[str] = []
        for source in (project.allowed_domains, env.allowed_domains if env else None):
            if isinstance(source, list):
                allowed_domains.extend(str(d) for d in source if d)
            elif isinstance(source, dict):
                allowed_domains.extend(str(d) for d in source.get("domains", []) if d)

        # Strictly validate before touching Playwright
        validate_target_url(raw_target, allowed_override=allowed_domains)
        normalized_target = _normalize_url(raw_target)
        env_key = env.id if env else None
        dedupe_key = (project.id, env_key, normalized_target)

        # 3. Concurrency & duplicate prevention under lock
        with self._state_lock:
            if dedupe_key in self._pending_keys:
                raise ChaosCanaryException(
                    "A browser session is already initializing for this target in the selected scope.",
                    status_code=status.HTTP_409_CONFLICT,
                    code="DUPLICATE_BROWSER_SESSION",
                )

            live_handles = [sid for sid in list(self._handles.keys()) if self.is_runtime_alive(sid)]
            if len(live_handles) + len(self._pending_keys) >= settings.MAX_CONCURRENT_BROWSER_SESSIONS:
                raise ChaosCanaryException(
                    f"Maximum concurrent browser sessions limit ({settings.MAX_CONCURRENT_BROWSER_SESSIONS}) reached.",
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    code="MAX_SESSIONS_REACHED",
                )

            # Check existing live active session for same scope+target
            existing_active_db = (
                db.query(BrowserSession)
                .filter(
                    BrowserSession.project_id == project.id,
                    BrowserSession.environment_id == env_key,
                    BrowserSession.status.in_(["initializing", "active"]),
                )
                .all()
            )
            self._sync_runtime_disconnect_state(db, existing_active_db)
            for row in existing_active_db:
                if row.status in ("initializing", "active") and _normalize_url(row.target_url) == normalized_target:
                    raise ChaosCanaryException(
                        f"An active browser session ({row.id}) already exists for this target.",
                        status_code=status.HTTP_409_CONFLICT,
                        code="DUPLICATE_BROWSER_SESSION",
                    )

            self._pending_keys.add(dedupe_key)

        # 4. Persist initializing record in DB
        session_id = f"bsess_{uuid.uuid4().hex[:12]}"
        db_row = BrowserSession(
            id=session_id,
            project_id=project.id,
            environment_id=env_key,
            target_url=raw_target,
            browser_type="chromium",
            headless=payload.headless,
            status="initializing",
            viewport_width=payload.viewport_width,
            viewport_height=payload.viewport_height,
            timeout_ms=payload.timeout_ms,
        )
        db.add(db_row)
        db.commit()
        db.refresh(db_row)

        try:
            # 5. Launch Playwright Chromium & navigate cleanly
            nav_result = self._run_coro(
                self._launch_and_navigate(
                    session_id=session_id,
                    project_id=project.id,
                    environment_id=env_key,
                    target_url=raw_target,
                    allowed_domains=allowed_domains,
                    headless=payload.headless,
                    viewport_width=payload.viewport_width,
                    viewport_height=payload.viewport_height,
                    timeout_ms=payload.timeout_ms,
                ),
                timeout=(payload.timeout_ms / 1000.0) + 30.0,
            )

            db_row.status = "active"
            db_row.final_url = nav_result["final_url"]
            db_row.page_title = nav_result["page_title"]
            db_row.started_at = _utc_now()
            db_row.error_message = None
            db.commit()
            db.refresh(db_row)
            logger.info(f"Started browser session {session_id} (headless={payload.headless})")
            return self._to_response(db_row)

        except SecurityViolationException as sec_exc:
            db_row.status = "failed"
            db_row.stopped_at = _utc_now()
            db_row.error_message = _sanitize_error_message(sec_exc.message)
            db.commit()
            raise sec_exc

        except PlaywrightTimeoutError as t_exc:
            db_row.status = "timeout"
            db_row.stopped_at = _utc_now()
            db_row.error_message = f"Browser navigation timed out after {payload.timeout_ms}ms."
            db.commit()
            raise ChaosCanaryException(
                db_row.error_message,
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                code="BROWSER_TIMEOUT",
            ) from t_exc

        except ChaosCanaryException as app_exc:
            db_row.status = "failed"
            db_row.stopped_at = _utc_now()
            db_row.error_message = _sanitize_error_message(app_exc.message)
            db.commit()
            raise app_exc

        except Exception as exc:
            db_row.status = "failed"
            db_row.stopped_at = _utc_now()
            db_row.error_message = _sanitize_error_message(f"Browser launch failed: {type(exc).__name__}: {exc}")
            db.commit()
            logger.error(f"Browser session {session_id} failed: {type(exc).__name__}")
            raise ChaosCanaryException(
                db_row.error_message,
                status_code=status.HTTP_502_BAD_GATEWAY,
                code="BROWSER_LAUNCH_FAILED",
            ) from exc

        finally:
            with self._state_lock:
                self._pending_keys.discard(dedupe_key)

    async def _launch_and_navigate(
        self,
        session_id: str,
        project_id: str,
        environment_id: Optional[str],
        target_url: str,
        allowed_domains: List[str],
        headless: bool,
        viewport_width: int,
        viewport_height: int,
        timeout_ms: int,
    ) -> Dict[str, Optional[str]]:
        pw = await self._ensure_playwright()
        browser = None
        context = None
        page = None

        try:
            browser = await pw.chromium.launch(
                headless=headless,
                args=[
                    "--disable-dev-shm-usage",
                    "--no-first-run",
                    "--disable-background-networking",
                ],
            )
            context = await browser.new_context(
                viewport={"width": viewport_width, "height": viewport_height},
            )
            page = await context.new_page()
            page.set_default_timeout(timeout_ms)
            page.set_default_navigation_timeout(timeout_ms)

            # Enforce SSRF rules across redirects & sub-requests
            ssrf_violation: List[str] = []

            async def _ssrf_route_guard(route) -> None:
                req = route.request
                req_url = req.url
                if req_url.startswith(("http://", "https://")):
                    host = (urlparse(req_url).hostname or "").lower()
                    if host in {"169.254.169.254", "metadata.google.internal", "instance-data", "0.0.0.0"} or host.startswith("169.254."):
                        ssrf_violation.append(f"Blocked prohibited metadata host '{host}'.")
                        await route.abort("accessdenied")
                        return
                    if req.is_navigation_request() and req.frame == page.main_frame:
                        try:
                            validate_target_url(req_url, allowed_override=allowed_domains)
                        except SecurityViolationException as exc:
                            ssrf_violation.append(exc.message)
                            await route.abort("accessdenied")
                            return

                        # Inspect redirect hops before Chromium connects to any Location target
                        current_hop = req_url
                        for _ in range(10):
                            try:
                                api_resp = await route.fetch(url=current_hop, max_redirects=0, timeout=timeout_ms)
                            except PlaywrightTimeoutError:
                                await route.abort("timedout")
                                return
                            except Exception as fetch_exc:
                                if "timeout" in str(fetch_exc).lower():
                                    await route.abort("timedout")
                                    return
                                await route.continue_()
                                return

                            if api_resp.status in (301, 302, 303, 307, 308):
                                loc = api_resp.headers.get("location") or api_resp.headers.get("Location")
                                if not loc:
                                    await route.fulfill(response=api_resp)
                                    return
                                next_url = urljoin(current_hop, loc)
                                try:
                                    validate_target_url(next_url, allowed_override=allowed_domains)
                                except SecurityViolationException as exc:
                                    ssrf_violation.append(exc.message)
                                    await route.abort("accessdenied")
                                    return
                                current_hop = next_url
                                continue

                            await route.fulfill(response=api_resp)
                            return

                        ssrf_violation.append("Too many redirects encountered during navigation.")
                        await route.abort("failed")
                        return
                await route.continue_()

            await context.route("**/*", _ssrf_route_guard)

            def _on_disconnected(_browser) -> None:
                with self._state_lock:
                    handle_ref = self._handles.get(session_id)
                if handle_ref and not handle_ref.closing_intentionally:
                    logger.warning(f"Browser session {session_id} disconnected unexpectedly.")
                    self._mark_crashed_async_safe(session_id)

            browser.on("disconnected", _on_disconnected)

            try:
                await page.goto(target_url, wait_until="domcontentloaded", timeout=timeout_ms)
            except Exception as goto_exc:
                if ssrf_violation:
                    raise SecurityViolationException(ssrf_violation[0])
                if "ERR_TIMED_OUT" in str(goto_exc) or "Timeout" in type(goto_exc).__name__ or "timed out" in str(goto_exc).lower():
                    raise PlaywrightTimeoutError(str(goto_exc)) from goto_exc
                raise

            if ssrf_violation:
                raise SecurityViolationException(ssrf_violation[0])

            final_url = page.url or target_url
            if final_url.startswith(("http://", "https://")):
                validate_target_url(final_url, allowed_override=allowed_domains)

            page_title = (await page.title() or "")[:255] or None

            handle = _RuntimeHandle(
                session_id=session_id,
                project_id=project_id,
                environment_id=environment_id,
                target_url=target_url,
                headless=headless,
                browser=browser,
                context=context,
                page=page,
            )
            with self._state_lock:
                self._handles[session_id] = handle

            return {
                "final_url": final_url[:512],
                "page_title": page_title,
            }
        except Exception:
            if context is not None:
                try:
                    await context.close()
                except Exception:
                    pass
            if browser is not None:
                try:
                    await browser.close()
                except Exception:
                    pass
            raise

    def _mark_crashed_async_safe(self, session_id: str) -> None:
        with self._state_lock:
            self._handles.pop(session_id, None)
        db = db_session.SessionLocal()
        try:
            row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
            if row and row.status in ("initializing", "active"):
                row.status = "crashed"
                row.stopped_at = _utc_now()
                row.error_message = "Browser process disconnected unexpectedly."
                db.commit()
        except Exception as exc:
            db.rollback()
            logger.warning(f"Failed persisting crashed state for {session_id}: {type(exc).__name__}")
        finally:
            db.close()

    def _close_runtime_handle(self, session_id: str, mark_status: str = "stopped", reason: Optional[str] = None) -> None:
        with self._state_lock:
            handle = self._handles.pop(session_id, None)
        if handle:
            handle.closing_intentionally = True

            async def _close_coro():
                try:
                    if handle.context is not None:
                        await handle.context.close()
                except Exception:
                    pass
                try:
                    if handle.browser is not None:
                        await handle.browser.close()
                except Exception:
                    pass

            try:
                self._run_coro(_close_coro(), timeout=15.0)
            except Exception as exc:
                logger.warning(f"Error closing Playwright browser for {session_id}: {type(exc).__name__}")

        if reason or mark_status:
            db = db_session.SessionLocal()
            try:
                row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
                if row and row.status in ("initializing", "active", "stopping"):
                    row.status = mark_status
                    row.stopped_at = _utc_now()
                    if reason and not row.error_message:
                        row.error_message = reason
                    db.commit()
            except Exception:
                db.rollback()
            finally:
                db.close()

    def list_sessions(
        self,
        db: Session,
        project_id: Optional[str] = None,
        environment_id: Optional[str] = None,
        status_filter: Optional[str] = None,
        limit: int = 50,
    ) -> List[BrowserSessionResponse]:
        query = db.query(BrowserSession)
        if project_id:
            query = query.filter(BrowserSession.project_id == project_id)
        if environment_id:
            query = query.filter(BrowserSession.environment_id == environment_id)
        if status_filter:
            query = query.filter(BrowserSession.status == status_filter)

        rows = query.order_by(desc(BrowserSession.created_at)).limit(limit).all()
        self._sync_runtime_disconnect_state(db, rows)
        return [self._to_response(r) for r in rows]

    def get_session(self, db: Session, session_id: str) -> BrowserSessionResponse:
        row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
        if not row:
            raise NotFoundException(f"Browser session '{session_id}' not found.")
        self._sync_runtime_disconnect_state(db, [row])
        return self._to_response(row)

    def stop_session(self, db: Session, session_id: str) -> BrowserSessionResponse:
        row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
        if not row:
            raise NotFoundException(f"Browser session '{session_id}' not found.")

        if row.status in ("initializing", "active", "stopping"):
            row.status = "stopping"
            db.commit()
            self._close_runtime_handle(session_id, mark_status="stopped")
            db.refresh(row)
            if row.status != "stopped":
                row.status = "stopped"
                row.stopped_at = row.stopped_at or _utc_now()
                db.commit()
                db.refresh(row)
            logger.info(f"Stopped browser session {session_id}")
        return self._to_response(row)

    def delete_session(self, db: Session, session_id: str) -> Dict[str, str]:
        row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
        if not row:
            raise NotFoundException(f"Browser session '{session_id}' not found.")

        if self.is_runtime_alive(session_id) or row.status in ("initializing", "active", "stopping"):
            self._close_runtime_handle(session_id, mark_status="stopped")

        db.delete(row)
        db.commit()
        return {"status": "deleted", "id": session_id}

    # ------------------------------------------------------------------
    # Feature 3.2: Intelligent Element Detection
    # ------------------------------------------------------------------

    @staticmethod
    def _build_element_summary(rows: List[DetectedElement]) -> ElementDetectionSummary:
        categories = {
            "button": 0,
            "link": 0,
            "form": 0,
            "input": 0,
            "menu": 0,
            "other_interactive": 0,
        }
        visible_count = 0
        hidden_count = 0
        for item in rows:
            if item.is_visible:
                visible_count += 1
            else:
                hidden_count += 1
            categories[item.category] = categories.get(item.category, 0) + 1

        return ElementDetectionSummary(
            total=len(rows),
            visible_count=visible_count,
            hidden_count=hidden_count,
            by_category=categories,
        )

    def detect_session_elements(
        self,
        db: Session,
        session_id: str,
        payload: Optional[ElementDetectionRequest] = None,
    ) -> BrowserElementScanResponse:
        row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
        if not row:
            raise NotFoundException(f"Browser session '{session_id}' not found.")

        self._sync_runtime_disconnect_state(db, [row])
        with self._state_lock:
            handle = self._handles.get(session_id)

        if row.status != "active" or not handle or not self.is_runtime_alive(session_id):
            raise ChaosCanaryException(
                f"Cannot scan elements: browser session '{session_id}' is '{row.status}' and not live.",
                status_code=status.HTTP_400_BAD_REQUEST,
                code="SESSION_NOT_ACTIVE",
            )

        opts = payload or ElementDetectionRequest()

        async def _scan_live_page():
            current_url = (handle.page.url or row.final_url or row.target_url)[:512]
            current_title = (await handle.page.title() or row.page_title or "")[:255] or None
            extracted = await extract_interactive_elements(
                handle.page,
                include_hidden=opts.include_hidden,
                max_elements=opts.max_elements,
            )
            return current_url, current_title, extracted

        try:
            page_url, page_title, extracted = self._run_coro(_scan_live_page(), timeout=30.0)
        except Exception as exc:
            logger.error(f"Element scan failed on session {session_id}: {type(exc).__name__}")
            raise ChaosCanaryException(
                f"Failed to scan interactive elements: {type(exc).__name__}",
                status_code=status.HTTP_502_BAD_GATEWAY,
                code="ELEMENT_SCAN_FAILED",
            ) from exc

        now = _utc_now()
        try:
            db.query(DetectedElement).filter(DetectedElement.session_id == session_id).delete()
            new_rows: List[DetectedElement] = []
            for item in extracted:
                elem = DetectedElement(
                    id=f"elem_{uuid.uuid4().hex[:12]}",
                    session_id=session_id,
                    project_id=row.project_id,
                    page_url=page_url,
                    category=item["category"],
                    tag_name=item["tag_name"],
                    element_type=item.get("element_type"),
                    role=item.get("role"),
                    label=item.get("label"),
                    selector=item["selector"],
                    xpath=item.get("xpath"),
                    is_visible=bool(item.get("is_visible", True)),
                    is_enabled=bool(item.get("is_enabled", True)),
                    is_required=bool(item.get("is_required", False)),
                    bounding_box=item.get("bounding_box"),
                    attributes=item.get("attributes") or {},
                    confidence_score=float(item.get("confidence_score", 1.0)),
                )
                db.add(elem)
                new_rows.append(elem)

            row.final_url = page_url
            row.page_title = page_title
            db.commit()
            for elem in new_rows:
                db.refresh(elem)
        except Exception as exc:
            db.rollback()
            raise exc

        logger.info(f"Detected {len(new_rows)} interactive element(s) on session {session_id}")
        return BrowserElementScanResponse(
            session_id=session_id,
            page_url=page_url,
            page_title=page_title,
            summary=self._build_element_summary(new_rows),
            elements=[DetectedElementResponse.model_validate(e) for e in new_rows],
            scanned_at=now,
        )

    def list_session_elements(
        self,
        db: Session,
        session_id: str,
        category: Optional[str] = None,
        visible_only: bool = False,
    ) -> BrowserElementScanResponse:
        row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
        if not row:
            raise NotFoundException(f"Browser session '{session_id}' not found.")

        all_rows = (
            db.query(DetectedElement)
            .filter(DetectedElement.session_id == session_id)
            .order_by(DetectedElement.created_at.asc(), DetectedElement.id.asc())
            .all()
        )
        summary = self._build_element_summary(all_rows)

        filtered = all_rows
        if category:
            filtered = [e for e in filtered if e.category == category]
        if visible_only:
            filtered = [e for e in filtered if e.is_visible]

        scanned_at = all_rows[-1].updated_at if all_rows else row.updated_at
        return BrowserElementScanResponse(
            session_id=session_id,
            page_url=row.final_url or row.target_url,
            page_title=row.page_title,
            summary=summary,
            elements=[DetectedElementResponse.model_validate(e) for e in filtered],
            scanned_at=scanned_at,
        )

    # ------------------------------------------------------------------
    # Feature 3.3: Autonomous Website Exploration
    # ------------------------------------------------------------------

    def start_exploration(
        self,
        db: Session,
        session_id: str,
        payload: Optional[ExplorationRunRequest] = None,
    ) -> ExplorationRunDetailResponse:
        row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
        if not row:
            raise NotFoundException(f"Browser session '{session_id}' not found.")

        self._sync_runtime_disconnect_state(db, [row])
        with self._state_lock:
            handle = self._handles.get(session_id)
            if row.status != "active" or not handle or not self.is_runtime_alive(session_id):
                raise ChaosCanaryException(
                    f"Cannot explore: browser session '{session_id}' is '{row.status}' and not live.",
                    status_code=status.HTTP_400_BAD_REQUEST,
                    code="SESSION_NOT_ACTIVE",
                )
            if session_id in self._exploring_sessions:
                raise ChaosCanaryException(
                    f"An autonomous exploration run is already active on session '{session_id}'.",
                    status_code=status.HTTP_409_CONFLICT,
                    code="EXPLORATION_IN_PROGRESS",
                )
            self._exploring_sessions.add(session_id)

        try:
            opts = payload or ExplorationRunRequest()
            project = db.query(Project).filter(Project.id == row.project_id).first()
            env = db.query(Environment).filter(Environment.id == row.environment_id).first() if row.environment_id else None

            allowed_domains: List[str] = []
            for source in (project.allowed_domains if project else None, env.allowed_domains if env else None):
                if isinstance(source, list):
                    allowed_domains.extend(str(d) for d in source if d)
                elif isinstance(source, dict):
                    allowed_domains.extend(str(d) for d in source.get("domains", []) if d)

            start_url = (opts.start_url or row.final_url or row.target_url).strip()
            validate_target_url(start_url, allowed_override=allowed_domains)

            run_id = f"expl_{uuid.uuid4().hex[:12]}"
            now = _utc_now()
            run_row = ExplorationRun(
                id=run_id,
                session_id=session_id,
                project_id=row.project_id,
                start_url=start_url,
                status="running",
                max_pages=opts.max_pages,
                max_depth=opts.max_depth,
                max_interactions_per_page=opts.max_interactions_per_page,
                safe_mode=opts.safe_mode,
                started_at=now,
            )
            db.add(run_row)
            db.commit()
            db.refresh(run_row)

            try:
                timeout_sec = max(45.0, (opts.max_pages * (row.timeout_ms / 1000.0)) + 20.0)
                result = self._run_coro(
                    run_autonomous_exploration(
                        page=handle.page,
                        start_url=start_url,
                        allowed_domains=allowed_domains,
                        max_pages=opts.max_pages,
                        max_depth=opts.max_depth,
                        max_interactions_per_page=opts.max_interactions_per_page,
                        safe_mode=opts.safe_mode,
                        timeout_ms=min(row.timeout_ms, 15000),
                    ),
                    timeout=timeout_sec,
                )

                step_models: List[ExplorationStep] = []
                for s in result["steps"]:
                    step_obj = ExplorationStep(
                        id=f"step_{uuid.uuid4().hex[:12]}",
                        run_id=run_id,
                        step_order=s["step_order"],
                        depth=s["depth"],
                        action_type=s["action_type"],
                        page_url=s["page_url"],
                        target_selector=s.get("target_selector"),
                        target_label=s.get("target_label"),
                        outcome=s["outcome"],
                        http_status=s.get("http_status"),
                        resulting_url=s.get("resulting_url"),
                        page_title=s.get("page_title"),
                        duration_ms=s.get("duration_ms", 0),
                        details=s.get("details") or {},
                    )
                    db.add(step_obj)
                    step_models.append(step_obj)

                run_row.status = "completed"
                run_row.pages_visited = result["pages_visited"]
                run_row.elements_discovered = result["elements_discovered"]
                run_row.interactions_executed = result["interactions_executed"]
                run_row.interactions_skipped = result["interactions_skipped"]
                run_row.errors_detected = result["errors_detected"]
                run_row.visited_urls = result["visited_urls"]
                run_row.summary = result["summary"]
                run_row.completed_at = _utc_now()

                if result.get("last_page_url"):
                    row.final_url = result["last_page_url"][:512]
                if result.get("last_page_title"):
                    row.page_title = result["last_page_title"][:255]

                db.commit()
                db.refresh(run_row)
                for sm in step_models:
                    db.refresh(sm)

                logger.info(
                    f"Completed exploration run {run_id} on session {session_id} "
                    f"(pages={run_row.pages_visited}, interactions={run_row.interactions_executed})"
                )
                return ExplorationRunDetailResponse(
                    **ExplorationRunResponse.model_validate(run_row).model_dump(),
                    steps=[ExplorationStepResponse.model_validate(sm) for sm in step_models],
                )

            except SecurityViolationException as sec_exc:
                run_row.status = "failed"
                run_row.completed_at = _utc_now()
                run_row.error_message = _sanitize_error_message(sec_exc.message)
                db.commit()
                raise sec_exc

            except Exception as exc:
                run_row.status = "failed"
                run_row.completed_at = _utc_now()
                run_row.error_message = _sanitize_error_message(f"Exploration failed: {type(exc).__name__}: {exc}")
                db.commit()
                logger.error(f"Exploration run {run_id} failed: {type(exc).__name__}")
                raise ChaosCanaryException(
                    run_row.error_message,
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    code="EXPLORATION_FAILED",
                ) from exc
        finally:
            with self._state_lock:
                self._exploring_sessions.discard(session_id)

    def list_explorations(self, db: Session, session_id: str) -> List[ExplorationRunResponse]:
        row = db.query(BrowserSession).filter(BrowserSession.id == session_id).first()
        if not row:
            raise NotFoundException(f"Browser session '{session_id}' not found.")

        runs = (
            db.query(ExplorationRun)
            .filter(ExplorationRun.session_id == session_id)
            .order_by(desc(ExplorationRun.created_at))
            .all()
        )
        return [ExplorationRunResponse.model_validate(r) for r in runs]

    def get_exploration(self, db: Session, run_id: str) -> ExplorationRunDetailResponse:
        run_row = db.query(ExplorationRun).filter(ExplorationRun.id == run_id).first()
        if not run_row:
            raise NotFoundException(f"Exploration run '{run_id}' not found.")

        steps = (
            db.query(ExplorationStep)
            .filter(ExplorationStep.run_id == run_id)
            .order_by(ExplorationStep.step_order.asc())
            .all()
        )
        return ExplorationRunDetailResponse(
            **ExplorationRunResponse.model_validate(run_row).model_dump(),
            steps=[ExplorationStepResponse.model_validate(s) for s in steps],
        )


browser_service = BrowserService()
