import re
import time
from collections import deque
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import parse_qsl, urlencode, urljoin, urlparse, urlunparse

from backend.app.core.errors import SecurityViolationException
from backend.app.core.security import validate_target_url
from backend.app.modules.browser.detector import extract_interactive_elements


DESTRUCTIVE_PATTERN = re.compile(
    r"\b("
    r"delete|remove|destroy|drop|truncate|erase|purge|"
    r"logout|log\s*out|sign\s*out|signout|unsubscribe|"
    r"cancel\s*subscription|checkout|purchase|pay\s*now|buy\s*now|"
    r"submit\s*payment|reset\s*account|deactivate|revoke|wipe"
    r")\b",
    re.IGNORECASE,
)

SKIPPED_BINARY_EXTENSIONS = (
    ".pdf", ".zip", ".tar", ".gz", ".exe", ".dmg", ".msi", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"
)


def canonicalize_url(raw_url: str) -> str:
    parsed = urlparse((raw_url or "").strip())
    scheme = (parsed.scheme or "http").lower()
    netloc = (parsed.netloc or "").lower()
    path = parsed.path or "/"
    if len(path) > 1:
        path = path.rstrip("/")
    query_items = sorted(parse_qsl(parsed.query, keep_blank_values=True))
    query = urlencode(query_items)
    return urlunparse((scheme, netloc, path, "", query, ""))


def _is_destructive_element(elem: Dict[str, Any]) -> Optional[str]:
    attrs = elem.get("attributes") or {}
    fields = [
        elem.get("label") or "",
        elem.get("selector") or "",
        attrs.get("name") or "",
        attrs.get("id") or "",
        attrs.get("data_testid") or "",
        attrs.get("href") or "",
    ]
    combined = " ".join(str(f) for f in fields if f)
    match = DESTRUCTIVE_PATTERN.search(combined)
    if match:
        return f"Matched safety guard keyword '{match.group(0)}'"
    return None


def _probe_value_for_input(elem: Dict[str, Any]) -> str:
    itype = (elem.get("element_type") or "text").lower()
    if itype == "email":
        return "faultnova-probe@example.com"
    if itype == "number":
        return "42"
    if itype == "url":
        return "http://localhost:3000"
    if itype == "tel":
        return "5550100"
    return "faultnova-probe"


async def run_autonomous_exploration(
    page: Any,
    start_url: str,
    allowed_domains: List[str],
    max_pages: int = 5,
    max_depth: int = 2,
    max_interactions_per_page: int = 6,
    safe_mode: bool = True,
    timeout_ms: int = 15000,
) -> Dict[str, Any]:
    """
    Safely explore pages within allowed_domains via bounded BFS, discovering elements
    and performing non-destructive interactions while capturing runtime health signals.
    """
    steps: List[Dict[str, Any]] = []
    visited_urls: List[str] = []
    visited_set: Set[str] = set()
    queued_set: Set[str] = set()

    start_canon = canonicalize_url(start_url)
    queue: deque[Tuple[str, int]] = deque([(start_url, 0)])
    queued_set.add(start_canon)

    total_elements_discovered = 0
    interactions_executed = 0
    interactions_skipped = 0
    errors_detected = 0
    console_error_samples: List[str] = []
    http_error_samples: List[str] = []
    last_page_elements: List[Dict[str, Any]] = []
    last_page_url = start_url
    last_page_title: Optional[str] = None

    step_counter = 0

    def add_step(
        depth: int,
        action_type: str,
        page_url: str,
        outcome: str,
        target_selector: Optional[str] = None,
        target_label: Optional[str] = None,
        http_status: Optional[int] = None,
        resulting_url: Optional[str] = None,
        page_title: Optional[str] = None,
        duration_ms: int = 0,
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        nonlocal step_counter
        step_counter += 1
        steps.append(
            {
                "step_order": step_counter,
                "depth": depth,
                "action_type": action_type,
                "page_url": page_url[:512],
                "target_selector": target_selector[:512] if target_selector else None,
                "target_label": target_label[:255] if target_label else None,
                "outcome": outcome,
                "http_status": http_status,
                "resulting_url": resulting_url[:512] if resulting_url else None,
                "page_title": page_title[:255] if page_title else None,
                "duration_ms": duration_ms,
                "details": details or {},
            }
        )

    # Runtime page health listeners (isolated per exploration call)
    step_errors_buffer: List[str] = []

    def _on_console(msg) -> None:
        nonlocal errors_detected
        if msg.type == "error":
            text_val = (msg.text or "")[:200]
            errors_detected += 1
            step_errors_buffer.append(f"console.error: {text_val}")
            if len(console_error_samples) < 20:
                console_error_samples.append(text_val)

    def _on_pageerror(err) -> None:
        nonlocal errors_detected
        text_val = (str(err) or "Uncaught page error")[:200]
        errors_detected += 1
        step_errors_buffer.append(f"pageerror: {text_val}")
        if len(console_error_samples) < 20:
            console_error_samples.append(text_val)

    def _on_response(resp) -> None:
        nonlocal errors_detected
        try:
            if resp.status >= 400 and resp.request.resource_type in ("document", "xhr", "fetch"):
                errors_detected += 1
                msg_val = f"{resp.status} {resp.url[:180]}"
                step_errors_buffer.append(f"http: {msg_val}")
                if len(http_error_samples) < 20:
                    http_error_samples.append(msg_val)
        except Exception:
            pass

    page.on("console", _on_console)
    page.on("pageerror", _on_pageerror)
    page.on("response", _on_response)

    try:
        while queue and len(visited_urls) < max_pages:
            target_url, depth = queue.popleft()
            canon = canonicalize_url(target_url)
            if canon in visited_set or depth > max_depth:
                continue

            # Validate target URL strictly before navigating
            try:
                validate_target_url(target_url, allowed_override=allowed_domains)
            except SecurityViolationException as sec_exc:
                interactions_skipped += 1
                add_step(
                    depth=depth,
                    action_type="blocked",
                    page_url=target_url,
                    outcome="blocked_ssrf",
                    details={"reason": sec_exc.message},
                )
                continue

            visited_set.add(canon)
            visited_urls.append(target_url)

            # 1. Navigate to page
            t0 = time.perf_counter()
            step_errors_buffer.clear()
            nav_status: Optional[int] = None
            try:
                resp = await page.goto(target_url, wait_until="domcontentloaded", timeout=timeout_ms)
                nav_status = resp.status if resp else None
                current_url = page.url or target_url
                validate_target_url(current_url, allowed_override=allowed_domains)
                current_title = (await page.title() or "")[:255] or None
                last_page_url = current_url
                last_page_title = current_title
                add_step(
                    depth=depth,
                    action_type="navigate",
                    page_url=target_url,
                    outcome="success",
                    http_status=nav_status,
                    resulting_url=current_url,
                    page_title=current_title,
                    duration_ms=int((time.perf_counter() - t0) * 1000),
                    details={"errors": list(step_errors_buffer)} if step_errors_buffer else {},
                )
            except SecurityViolationException as sec_exc:
                add_step(
                    depth=depth,
                    action_type="navigate",
                    page_url=target_url,
                    outcome="blocked_ssrf",
                    duration_ms=int((time.perf_counter() - t0) * 1000),
                    details={"reason": sec_exc.message},
                )
                continue
            except Exception as nav_exc:
                errors_detected += 1
                add_step(
                    depth=depth,
                    action_type="navigate",
                    page_url=target_url,
                    outcome="failed",
                    http_status=nav_status,
                    duration_ms=int((time.perf_counter() - t0) * 1000),
                    details={"error": f"{type(nav_exc).__name__}: {str(nav_exc)[:180]}"},
                )
                continue

            # 2. Scan DOM interactive elements on this page
            t_scan = time.perf_counter()
            page_elements = await extract_interactive_elements(page, include_hidden=False, max_elements=150)
            total_elements_discovered += len(page_elements)
            last_page_elements = page_elements

            cat_counts: Dict[str, int] = {}
            for el in page_elements:
                cat = el["category"]
                cat_counts[cat] = cat_counts.get(cat, 0) + 1

            add_step(
                depth=depth,
                action_type="scan",
                page_url=current_url,
                outcome="success",
                page_title=current_title,
                duration_ms=int((time.perf_counter() - t_scan) * 1000),
                details={"elements_found": len(page_elements), "by_category": cat_counts},
            )

            # 3. Discover safe internal links for BFS expansion
            for el in page_elements:
                if el["category"] != "link":
                    continue
                href = (el.get("attributes") or {}).get("href")
                if not href:
                    continue
                resolved = urljoin(current_url, href)
                parsed_link = urlparse(resolved)
                if parsed_link.scheme.lower() not in ("http", "https"):
                    continue
                if parsed_link.path.lower().endswith(SKIPPED_BINARY_EXTENSIONS):
                    continue

                if safe_mode:
                    destr_reason = _is_destructive_element(el)
                    if destr_reason:
                        interactions_skipped += 1
                        add_step(
                            depth=depth,
                            action_type="blocked",
                            page_url=current_url,
                            target_selector=el.get("selector"),
                            target_label=el.get("label") or resolved,
                            outcome="blocked_safety",
                            details={"reason": destr_reason, "href": resolved},
                        )
                        continue

                try:
                    validate_target_url(resolved, allowed_override=allowed_domains)
                except SecurityViolationException as sec_exc:
                    interactions_skipped += 1
                    add_step(
                        depth=depth,
                        action_type="blocked",
                        page_url=current_url,
                        target_selector=el.get("selector"),
                        target_label=el.get("label") or resolved,
                        outcome="blocked_ssrf",
                        details={"reason": sec_exc.message, "href": resolved},
                    )
                    continue

                link_canon = canonicalize_url(resolved)
                if depth + 1 <= max_depth and link_canon not in visited_set and link_canon not in queued_set:
                    queued_set.add(link_canon)
                    queue.append((resolved, depth + 1))

            # 4. Perform safe bounded interactions on current page
            if max_interactions_per_page <= 0:
                continue

            page_interactions = 0
            # Separate safe inputs and safe clickable controls (buttons / menus / interactive widgets)
            input_candidates = [
                el for el in page_elements
                if el["category"] == "input" and el.get("is_visible") and el.get("is_enabled")
            ]
            click_candidates = [
                el for el in page_elements
                if el["category"] in ("button", "menu", "other_interactive") and el.get("is_visible") and el.get("is_enabled")
            ]
            has_sensitive_inputs = any(
                (el.get("attributes") or {}).get("is_sensitive")
                for el in page_elements
            )

            # A. Safe non-sensitive input probing
            for el in input_candidates:
                if page_interactions >= max_interactions_per_page:
                    break
                attrs = el.get("attributes") or {}
                itype = (el.get("element_type") or "text").lower()
                if attrs.get("is_sensitive") or itype in ("password", "file", "hidden"):
                    interactions_skipped += 1
                    add_step(
                        depth=depth,
                        action_type="blocked",
                        page_url=current_url,
                        target_selector=el.get("selector"),
                        target_label=el.get("label"),
                        outcome="blocked_safety",
                        details={"reason": "Skipped sensitive/password/file input field"},
                    )
                    continue

                if itype not in ("text", "search", "email", "url", "tel", "number"):
                    continue

                t_act = time.perf_counter()
                step_errors_buffer.clear()
                try:
                    probe_val = _probe_value_for_input(el)
                    loc = page.locator(el["selector"]).first
                    await loc.fill(probe_val, timeout=min(timeout_ms, 4000))
                    page_interactions += 1
                    interactions_executed += 1
                    add_step(
                        depth=depth,
                        action_type="input_probe",
                        page_url=current_url,
                        target_selector=el.get("selector"),
                        target_label=el.get("label"),
                        outcome="success",
                        resulting_url=page.url or current_url,
                        duration_ms=int((time.perf_counter() - t_act) * 1000),
                        details={
                            "input_type": itype,
                            "errors": list(step_errors_buffer),
                        } if step_errors_buffer else {"input_type": itype},
                    )
                except Exception as fill_exc:
                    add_step(
                        depth=depth,
                        action_type="input_probe",
                        page_url=current_url,
                        target_selector=el.get("selector"),
                        target_label=el.get("label"),
                        outcome="failed",
                        duration_ms=int((time.perf_counter() - t_act) * 1000),
                        details={"error": f"{type(fill_exc).__name__}: {str(fill_exc)[:150]}"},
                    )

            # B. Safe button / menu / interactive clicks
            for el in click_candidates:
                if page_interactions >= max_interactions_per_page:
                    break
                if el.get("tag_name") == "nav":
                    # Avoid clicking an entire <nav> container; interact with menu items/buttons inside it
                    continue

                if safe_mode:
                    destr_reason = _is_destructive_element(el)
                    if not destr_reason and has_sensitive_inputs and (el.get("element_type") or "").lower() == "submit":
                        destr_reason = "Skipped form submit button alongside sensitive input field"
                    if destr_reason:
                        interactions_skipped += 1
                        add_step(
                            depth=depth,
                            action_type="blocked",
                            page_url=current_url,
                            target_selector=el.get("selector"),
                            target_label=el.get("label"),
                            outcome="blocked_safety",
                            details={"reason": destr_reason},
                        )
                        continue

                t_click = time.perf_counter()
                step_errors_buffer.clear()
                try:
                    loc = page.locator(el["selector"]).first
                    await loc.click(timeout=min(timeout_ms, 4000))
                    await page.wait_for_timeout(120)
                    after_url = page.url or current_url
                    after_title = (await page.title() or "")[:255] or None

                    # Enforce SSRF boundary after click-triggered navigation
                    try:
                        validate_target_url(after_url, allowed_override=allowed_domains)
                    except SecurityViolationException as sec_exc:
                        interactions_skipped += 1
                        add_step(
                            depth=depth,
                            action_type="click",
                            page_url=current_url,
                            target_selector=el.get("selector"),
                            target_label=el.get("label"),
                            outcome="blocked_ssrf",
                            resulting_url=after_url,
                            duration_ms=int((time.perf_counter() - t_click) * 1000),
                            details={"reason": sec_exc.message},
                        )
                        await page.goto(current_url, wait_until="domcontentloaded", timeout=timeout_ms)
                        continue

                    page_interactions += 1
                    interactions_executed += 1
                    navigated = canonicalize_url(after_url) != canonicalize_url(current_url)

                    add_step(
                        depth=depth,
                        action_type="click",
                        page_url=current_url,
                        target_selector=el.get("selector"),
                        target_label=el.get("label"),
                        outcome="success",
                        resulting_url=after_url,
                        page_title=after_title,
                        duration_ms=int((time.perf_counter() - t_click) * 1000),
                        details={
                            "navigated": navigated,
                            **({"errors": list(step_errors_buffer)} if step_errors_buffer else {}),
                        },
                    )

                    if navigated:
                        after_canon = canonicalize_url(after_url)
                        if depth + 1 <= max_depth and after_canon not in visited_set and after_canon not in queued_set:
                            queued_set.add(after_canon)
                            queue.append((after_url, depth + 1))
                        # Return to current_url to finish safe inspection of remaining controls
                        await page.goto(current_url, wait_until="domcontentloaded", timeout=timeout_ms)

                except Exception as click_exc:
                    add_step(
                        depth=depth,
                        action_type="click",
                        page_url=current_url,
                        target_selector=el.get("selector"),
                        target_label=el.get("label"),
                        outcome="failed",
                        duration_ms=int((time.perf_counter() - t_click) * 1000),
                        details={"error": f"{type(click_exc).__name__}: {str(click_exc)[:150]}"},
                    )
    finally:
        try:
            page.remove_listener("console", _on_console)
            page.remove_listener("pageerror", _on_pageerror)
            page.remove_listener("response", _on_response)
        except Exception:
            pass

    return {
        "pages_visited": len(visited_urls),
        "elements_discovered": total_elements_discovered,
        "interactions_executed": interactions_executed,
        "interactions_skipped": interactions_skipped,
        "errors_detected": errors_detected,
        "visited_urls": visited_urls,
        "summary": {
            "total_steps": len(steps),
            "console_errors": console_error_samples,
            "http_errors": http_error_samples,
        },
        "steps": steps,
        "last_page_elements": last_page_elements,
        "last_page_url": last_page_url,
        "last_page_title": last_page_title,
    }
