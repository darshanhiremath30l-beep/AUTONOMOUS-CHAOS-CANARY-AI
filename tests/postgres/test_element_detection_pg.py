import http.server
import json
import socketserver
import threading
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
from backend.app.models.detected_element import DetectedElement
from backend.app.modules.browser.service import browser_service


def _load_test_pg_url() -> str:
    local_env = Path(".env.test.local")
    if local_env.exists():
        for line in local_env.read_text(encoding="utf-8").splitlines():
            if line.startswith("TEST_POSTGRES_DATABASE_URL="):
                return line.split("=", 1)[1].strip()
    raise RuntimeError("TEST_POSTGRES_DATABASE_URL missing in .env.test.local")


PG_TEST_URL = _load_test_pg_url()

RICH_HTML = """<!doctype html>
<html>
<head><title>FaultNova Element Fixture</title></head>
<body>
  <nav aria-label="Primary Navigation">
    <a href="/docs">Documentation</a>
    <button type="button" aria-haspopup="menu">More Options</button>
  </nav>
  <main>
    <form id="login-form" action="/auth" method="post">
      <label for="email-input">Work Email</label>
      <input id="email-input" name="email" type="email" required placeholder="you@company.com" value="secret-user@test.com" />
      <input id="pwd-input" name="password" type="password" required value="TopSecretPassword123!" />
      <select name="role" aria-label="User Role">
        <option value="qa">QA Engineer</option>
      </select>
      <input type="hidden" name="csrf_token" value="hidden_csrf_secret_xyz" />
      <button type="submit" data-testid="login-submit">Sign In</button>
    </form>
    <div tabindex="0" onclick="void(0)">Custom Interactive Tile</div>
    <button type="button" style="display:none">Hidden Debug Button</button>
  </main>
</body>
</html>
"""


class _RichHtmlHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(RICH_HTML.encode("utf-8"))

    def log_message(self, format, *args):
        pass


class _ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


@pytest.fixture(scope="module")
def fixture_url():
    server = _ReusableTCPServer(("127.0.0.1", 0), _RichHtmlHandler)
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    yield f"http://127.0.0.1:{port}/fixture"
    server.shutdown()
    server.server_close()


@pytest.fixture(scope="module")
def elem_pg_client():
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
            yield client, pg_eng
    finally:
        browser_service.shutdown()
        app.dependency_overrides.pop(get_db, None)
        db_session.engine = orig_engine
        db_session.SessionLocal = orig_session_local
        settings.DATABASE_URL = orig_url
        pg_eng.dispose()


def test_intelligent_element_detection_categories_privacy_and_persistence(elem_pg_client, fixture_url):
    client, _ = elem_pg_client
    proj = client.post(
        "/api/v1/projects",
        json={"name": "Element Detection Project", "target_url": fixture_url},
    ).json()
    proj_id = proj["id"]

    sess_res = client.post(
        "/api/v1/browser/sessions",
        json={"project_id": proj_id, "target_url": fixture_url, "headless": True},
    )
    assert sess_res.status_code == 201
    session_id = sess_res.json()["id"]

    # 1. Scan visible interactive elements
    scan_res = client.post(
        f"/api/v1/browser/sessions/{session_id}/detect-elements",
        json={"include_hidden": False, "max_elements": 250},
    )
    assert scan_res.status_code == 200
    scan_data = scan_res.json()
    summary = scan_data["summary"]
    by_cat = summary["by_category"]

    assert by_cat["button"] >= 1
    assert by_cat["link"] >= 1
    assert by_cat["form"] >= 1
    assert by_cat["input"] >= 3  # email, password, select
    assert by_cat["menu"] >= 2  # nav + aria-haspopup button
    assert by_cat["other_interactive"] >= 1  # custom tabindex+onclick div
    assert summary["hidden_count"] == 0

    elements = scan_data["elements"]
    serialized = json.dumps(elements)

    # Privacy check: field values and hidden tokens must never leak
    assert "TopSecretPassword123!" not in serialized
    assert "secret-user@test.com" not in serialized
    assert "hidden_csrf_secret_xyz" not in serialized
    assert not any(el["label"] == "Hidden Debug Button" for el in elements)

    # Verify smart selector, accessible label, and sensitive-field marker
    submit_btn = next(el for el in elements if el["label"] == "Sign In")
    assert submit_btn["category"] == "button"
    assert submit_btn["selector"] == '[data-testid="login-submit"]'

    email_input = next(el for el in elements if el["attributes"].get("name") == "email")
    assert email_input["label"] == "Work Email"
    assert email_input["is_required"] is True

    pwd_input = next(el for el in elements if el["attributes"].get("name") == "password")
    assert pwd_input["attributes"].get("is_sensitive") is True

    # 2. Rescan with include_hidden=True and verify atomic replacement (no duplicates)
    rescan = client.post(
        f"/api/v1/browser/sessions/{session_id}/detect-elements",
        json={"include_hidden": True, "max_elements": 250},
    )
    assert rescan.status_code == 200
    rescan_data = rescan.json()
    assert rescan_data["summary"]["hidden_count"] >= 1
    assert any(el["label"] == "Hidden Debug Button" and el["is_visible"] is False for el in rescan_data["elements"])
    assert len([el for el in rescan_data["elements"] if el["label"] == "Sign In"]) == 1

    # 3. Stop session, confirm rescan rejected when stopped, and verify persisted GET filtering
    assert client.post(f"/api/v1/browser/sessions/{session_id}/stop").status_code == 200
    scan_stopped = client.post(f"/api/v1/browser/sessions/{session_id}/detect-elements")
    assert scan_stopped.status_code == 400
    assert scan_stopped.json()["code"] == "SESSION_NOT_ACTIVE"

    get_buttons = client.get(f"/api/v1/browser/sessions/{session_id}/elements?category=button&visible_only=true")
    assert get_buttons.status_code == 200
    btn_items = get_buttons.json()["elements"]
    assert all(b["category"] == "button" and b["is_visible"] is True for b in btn_items)
    assert not any(b["label"] == "Hidden Debug Button" for b in btn_items)

    # 4. Verify PostgreSQL persistence across fresh engine session
    fresh_eng = create_db_engine(PG_TEST_URL)
    try:
        FreshSession = sessionmaker(bind=fresh_eng)
        db = FreshSession()
        try:
            count = db.query(DetectedElement).filter(DetectedElement.session_id == session_id).count()
            assert count == rescan_data["summary"]["total"]
        finally:
            db.close()
    finally:
        fresh_eng.dispose()
