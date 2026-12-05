import http.server
import socketserver
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Generator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

import backend.app.database.session as db_session
from backend.app.core.config import settings
from backend.app.database.session import create_db_engine, get_db, verify_database_connection, verify_schema_ready
from backend.app.main import app
from backend.app.modules.browser.service import browser_service


def _load_test_pg_url() -> str:
    local_env = Path(".env.test.local")
    if local_env.exists():
        for line in local_env.read_text(encoding="utf-8").splitlines():
            if line.startswith("TEST_POSTGRES_DATABASE_URL="):
                return line.split("=", 1)[1].strip()
    raise RuntimeError("TEST_POSTGRES_DATABASE_URL missing in .env.test.local")


PG_TEST_URL = _load_test_pg_url()


class _TestTargetHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/slow":
            time.sleep(2.5)
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(b"<html><head><title>Slow Page</title></head><body>Done</body></html>")
        elif self.path == "/redirect-ssrf":
            self.send_response(302)
            self.send_header("Location", "http://169.254.169.254/latest/meta-data/")
            self.end_headers()
        else:
            title = f"FaultNova Test {self.path}"
            html = f"<html><head><title>{title}</title></head><body><h1>OK {self.path}</h1></body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(html.encode("utf-8"))

    def log_message(self, format, *args):
        pass


class _ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


@pytest.fixture(scope="module")
def local_target_server():
    server = _ReusableTCPServer(("127.0.0.1", 0), _TestTargetHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    yield f"http://127.0.0.1:{port}"
    server.shutdown()
    server.server_close()


@pytest.fixture(scope="module")
def browser_pg_client():
    cfg = Config("alembic.ini")
    cfg.set_main_option("sqlalchemy.url", PG_TEST_URL)
    command.upgrade(cfg, "head")

    pg_eng = create_db_engine(PG_TEST_URL)
    verify_database_connection(pg_eng, PG_TEST_URL)
    verify_schema_ready(pg_eng, PG_TEST_URL)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=pg_eng)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    orig_engine = db_session.engine
    orig_session_local = db_session.SessionLocal
    orig_url = settings.DATABASE_URL

    db_session.engine = pg_eng
    db_session.SessionLocal = TestingSessionLocal
    settings.DATABASE_URL = PG_TEST_URL
    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            yield client, pg_eng, TestingSessionLocal
    finally:
        browser_service.shutdown()
        app.dependency_overrides.pop(get_db, None)
        db_session.engine = orig_engine
        db_session.SessionLocal = orig_session_local
        settings.DATABASE_URL = orig_url
        pg_eng.dispose()


def test_browser_runtime_ready(browser_pg_client):
    client, _, _ = browser_pg_client
    res = client.get("/api/v1/browser/runtime")
    assert res.status_code == 200
    data = res.json()
    assert data["playwright_installed"] is True
    assert data["chromium_available"] is True
    assert data["browser_type"] == "chromium"
    assert data["status"] == "ready"


def test_browser_session_lifecycle_launch_retrieve_list_stop_delete(browser_pg_client, local_target_server):
    client, _, _ = browser_pg_client
    proj_res = client.post(
        "/api/v1/projects",
        json={
            "name": "Browser Lifecycle Project",
            "target_url": f"{local_target_server}/app",
            "allowed_domains": ["localhost", "127.0.0.1"],
        },
    )
    assert proj_res.status_code == 201
    proj_id = proj_res.json()["id"]

    # 1. Create / launch Chromium headless session
    create_res = client.post(
        "/api/v1/browser/sessions",
        json={
            "project_id": proj_id,
            "target_url": f"{local_target_server}/home",
            "headless": True,
            "viewport_width": 1280,
            "viewport_height": 720,
            "timeout_ms": 15000,
        },
    )
    assert create_res.status_code == 201
    sess = create_res.json()
    sess_id = sess["id"]
    assert sess["status"] == "active"
    assert sess["is_runtime_alive"] is True
    assert sess["page_title"] == "FaultNova Test /home"
    assert sess["final_url"].endswith("/home")

    # 2. Retrieve session
    get_res = client.get(f"/api/v1/browser/sessions/{sess_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == sess_id
    assert get_res.json()["is_runtime_alive"] is True

    # 3. List sessions scoped to project
    list_res = client.get(f"/api/v1/browser/sessions?project_id={proj_id}")
    assert list_res.status_code == 200
    assert any(s["id"] == sess_id for s in list_res.json())

    # 4. Stop session
    stop_res = client.post(f"/api/v1/browser/sessions/{sess_id}/stop")
    assert stop_res.status_code == 200
    assert stop_res.json()["status"] == "stopped"
    assert stop_res.json()["is_runtime_alive"] is False
    assert stop_res.json()["stopped_at"] is not None

    # 5. Delete session record
    del_res = client.delete(f"/api/v1/browser/sessions/{sess_id}")
    assert del_res.status_code == 200
    assert client.get(f"/api/v1/browser/sessions/{sess_id}").status_code == 404


def test_browser_invalid_urls_and_ssrf_protections(browser_pg_client, local_target_server):
    client, _, _ = browser_pg_client
    active_proj = client.get("/api/v1/projects/active").json()
    proj_id = active_proj["id"]

    # Create secondary project to verify cross-project env isolation
    other_proj = client.post(
        "/api/v1/projects",
        json={"name": "Foreign Env Owner", "target_url": "http://localhost:3000"},
    ).json()
    other_env_id = client.get(f"/api/v1/projects/{other_proj['id']}/environments").json()[0]["id"]

    # 1. Invalid scheme (ftp / file)
    r_scheme = client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": "file:///etc/passwd"})
    assert r_scheme.status_code == 400

    # 2. Cloud metadata SSRF
    r_meta = client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": "http://169.254.169.254/latest/meta-data"})
    assert r_meta.status_code == 400

    # 3. Unauthorized external domain
    r_unauth = client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": "https://evil-unauthorized-domain.org"})
    assert r_unauth.status_code == 400

    # 4. Embedded credentials in URL blocked
    r_creds = client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": "http://admin:SuperSecret@127.0.0.1:3000"})
    assert r_creds.status_code == 400

    # 5. Redirect SSRF caught by Playwright route guard
    r_redir = client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": f"{local_target_server}/redirect-ssrf"})
    assert r_redir.status_code == 400

    # 6. Mismatched project & environment rejected
    r_mismatch = client.post(
        "/api/v1/browser/sessions",
        json={"project_id": proj_id, "environment_id": other_env_id, "target_url": f"{local_target_server}/home"},
    )
    assert r_mismatch.status_code == 400


def test_browser_timeout_and_crash_handling(browser_pg_client, local_target_server):
    client, _, _ = browser_pg_client
    proj_id = client.get("/api/v1/projects/active").json()["id"]

    # 1. Timeout handling (2.5s route with 1000ms timeout)
    r_timeout = client.post(
        "/api/v1/browser/sessions",
        json={"project_id": proj_id, "target_url": f"{local_target_server}/slow", "timeout_ms": 1000},
    )
    assert r_timeout.status_code == 504
    assert r_timeout.json()["code"] == "BROWSER_TIMEOUT"

    # Verify timeout was persisted in PostgreSQL
    sessions = client.get(f"/api/v1/browser/sessions?project_id={proj_id}&status=timeout").json()
    assert len(sessions) >= 1
    assert sessions[0]["status"] == "timeout"
    assert sessions[0]["is_runtime_alive"] is False

    # 2. Unexpected browser crash/disconnect simulation
    r_ok = client.post(
        "/api/v1/browser/sessions",
        json={"project_id": proj_id, "target_url": f"{local_target_server}/crash-target"},
    )
    assert r_ok.status_code == 201
    sid = r_ok.json()["id"]

    # Force-close underlying Chromium browser outside stop_session API
    handle = browser_service._handles.get(sid)
    assert handle is not None
    browser_service._run_coro(handle.browser.close(), timeout=10.0)
    time.sleep(0.3)

    r_after_crash = client.get(f"/api/v1/browser/sessions/{sid}")
    assert r_after_crash.status_code == 200
    assert r_after_crash.json()["status"] == "crashed"
    assert r_after_crash.json()["is_runtime_alive"] is False


def test_browser_concurrent_sessions_duplicate_prevention_and_restart_persistence(browser_pg_client, local_target_server):
    client, _, TestingSessionLocal = browser_pg_client
    proj = client.post(
        "/api/v1/projects",
        json={"name": "Concurrency Project", "target_url": local_target_server},
    ).json()
    proj_id = proj["id"]

    # 1. Duplicate session prevention while active
    r1 = client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": f"{local_target_server}/dup"})
    assert r1.status_code == 201
    dup_id = r1.json()["id"]

    r_dup = client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": f"{local_target_server}/dup"})
    assert r_dup.status_code == 409
    assert r_dup.json()["code"] == "DUPLICATE_BROWSER_SESSION"

    # 2. Concurrent distinct sessions launch cleanly
    def launch_route(path: str):
        return client.post("/api/v1/browser/sessions", json={"project_id": proj_id, "target_url": f"{local_target_server}{path}"})

    with ThreadPoolExecutor(max_workers=2) as pool:
        f_a = pool.submit(launch_route, "/concurrent-a")
        f_b = pool.submit(launch_route, "/concurrent-b")
        res_a, res_b = f_a.result(), f_b.result()

    assert res_a.status_code == 201
    assert res_b.status_code == 201
    id_a, id_b = res_a.json()["id"], res_b.json()["id"]

    # Stop all active cleanly
    for sid in (dup_id, id_a, id_b):
        assert client.post(f"/api/v1/browser/sessions/{sid}/stop").status_code == 200

    # 3. Verify PostgreSQL persistence across graceful shutdown AND abrupt restart reconciliation
    r_live = client.post(
        "/api/v1/browser/sessions",
        json={"project_id": proj_id, "target_url": f"{local_target_server}/restart-check", "headless": False},
    )
    assert r_live.status_code == 201
    live_id = r_live.json()["id"]
    assert r_live.json()["headless"] is False

    # Graceful shutdown stops active session and persists 'stopped' in PostgreSQL
    browser_service.shutdown()

    # Simulate abrupt OS kill leaving an orphaned 'active' DB row with no live process
    fresh_eng = create_db_engine(PG_TEST_URL)
    try:
        FreshSession = sessionmaker(bind=fresh_eng)
        db = FreshSession()
        try:
            from backend.app.models.browser_session import BrowserSession
            persisted_live = db.query(BrowserSession).filter(BrowserSession.id == live_id).first()
            persisted_stopped = db.query(BrowserSession).filter(BrowserSession.id == dup_id).first()
            assert persisted_live is not None and persisted_live.status == "stopped"
            assert persisted_stopped is not None and persisted_stopped.status == "stopped"

            # Force orphaned active row to test startup crash reconciliation
            persisted_live.status = "active"
            persisted_live.stopped_at = None
            persisted_live.error_message = None
            db.commit()
        finally:
            db.close()

        reconciled_count = browser_service.reconcile_stale_sessions()
        assert reconciled_count >= 1

        db2 = FreshSession()
        try:
            reconciled_row = db2.query(BrowserSession).filter(BrowserSession.id == live_id).first()
            assert reconciled_row is not None and reconciled_row.status == "stopped"
            assert "restart" in (reconciled_row.error_message or "").lower()
        finally:
            db2.close()
    finally:
        fresh_eng.dispose()
