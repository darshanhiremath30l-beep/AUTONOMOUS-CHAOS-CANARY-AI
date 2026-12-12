import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Generator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

import backend.app.database.session as db_session
from backend.app.core.config import settings
from backend.app.database.session import create_db_engine, get_db, verify_database_connection, verify_schema_ready
from backend.app.main import app
from backend.app.models.exploration import ExplorationRun, ExplorationStep
from backend.app.modules.browser.service import browser_service


def _load_test_postgres_url() -> str:
    env_val = os.environ.get("TEST_POSTGRES_DATABASE_URL", "").strip()
    if env_val:
        return env_val

    local_env = Path(".env.test.local")
    if local_env.exists():
        for line in local_env.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line.startswith("TEST_POSTGRES_DATABASE_URL="):
                return line.split("=", 1)[1].strip()

    raise RuntimeError(
        "TEST_POSTGRES_DATABASE_URL is not configured in environment or .env.test.local; "
        "refusing to skip PostgreSQL exploration tests."
    )


PG_TEST_URL = _load_test_postgres_url()


class _ExplorationSiteHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        path = self.path.split("?")[0]
        if path == "/":
            body = b"""<!doctype html>
<html>
  <head><title>FaultNova Fixture Home</title></head>
  <body>
    <h1>Fixture Home</h1>
    <a href="/about">About Page</a>
    <a href="/contact">Contact Form</a>
    <a href="/bad-api">Broken API Page</a>
    <a href="https://evil-untrusted.example.org/steal">External Untrusted</a>
    <a href="/logout">Logout</a>
    <input id="search-box" type="search" aria-label="Site Search" placeholder="Search..." />
    <button id="toggle-details" type="button">Toggle Details</button>
    <button id="delete-account" type="button">Delete Account</button>
  </body>
</html>"""
            status = 200
        elif path == "/about":
            body = b"""<!doctype html>
<html>
  <head><title>Fixture About</title></head>
  <body>
    <h1>About Us</h1>
    <a href="/">Back Home</a>
    <a href="/contact">Contact Us</a>
    <button id="show-faq" type="button">Show FAQ</button>
  </body>
</html>"""
            status = 200
        elif path == "/contact":
            body = b"""<!doctype html>
<html>
  <head><title>Fixture Contact</title></head>
  <body>
    <h1>Contact & Auth</h1>
    <form action="/submit" method="post">
      <input id="contact-email" type="email" aria-label="Contact Email" />
      <input id="secret-pass" type="password" aria-label="Passcode" />
      <button id="send-message" type="submit">Send Message</button>
    </form>
  </body>
</html>"""
            status = 200
        elif path == "/bad-api":
            body = b"""<!doctype html>
<html>
  <head><title>Fixture Error Page</title></head>
  <body>
    <h1>Broken API Trigger</h1>
    <script>
      console.error("Simulated client error during exploration");
      fetch("/missing-endpoint");
    </script>
  </body>
</html>"""
            status = 200
        elif path == "/missing-endpoint":
            self.send_response(500)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"detail":"Internal Server Error"}')
            return
        else:
            self.send_response(404)
            self.end_headers()
            return

        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args) -> None:
        return


@pytest.fixture(scope="module")
def local_multi_page_server() -> Generator[str, None, None]:
    server = ThreadingHTTPServer(("127.0.0.1", 0), _ExplorationSiteHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{port}"
    finally:
        server.shutdown()
        server.server_close()


@pytest.fixture(scope="module")
def pg_engine():
    assert PG_TEST_URL.startswith("postgresql")
    cfg = Config("alembic.ini")
    cfg.set_main_option("sqlalchemy.url", PG_TEST_URL)
    command.upgrade(cfg, "head")

    eng = create_db_engine(PG_TEST_URL)
    verify_database_connection(eng, PG_TEST_URL)
    verify_schema_ready(eng, PG_TEST_URL)
    yield eng
    eng.dispose()


@pytest.fixture(scope="module")
def pg_client(pg_engine) -> Generator[TestClient, None, None]:
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=pg_engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    orig_engine = db_session.engine
    orig_session_local = db_session.SessionLocal
    orig_url = settings.DATABASE_URL

    db_session.engine = pg_engine
    db_session.SessionLocal = TestingSessionLocal
    settings.DATABASE_URL = PG_TEST_URL
    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            yield client
    finally:
        browser_service.shutdown()
        app.dependency_overrides.pop(get_db, None)
        db_session.engine = orig_engine
        db_session.SessionLocal = orig_session_local
        settings.DATABASE_URL = orig_url


def test_autonomous_exploration_bfs_safety_ssrf_and_pg_persistence(
    pg_client: TestClient,
    pg_engine,
    local_multi_page_server: str,
):
    proj_resp = pg_client.post(
        "/api/v1/projects",
        json={
            "name": "Phase 3.3 Exploration Fixture",
            "target_url": local_multi_page_server,
            "allowed_domains": ["127.0.0.1"],
        },
    )
    assert proj_resp.status_code == 201
    project_id = proj_resp.json()["id"]

    sess_resp = pg_client.post(
        "/api/v1/browser/sessions",
        json={
            "project_id": project_id,
            "target_url": local_multi_page_server,
            "headless": True,
        },
    )
    assert sess_resp.status_code == 201
    session_id = sess_resp.json()["id"]

    explore_resp = pg_client.post(
        f"/api/v1/browser/sessions/{session_id}/explore",
        json={
            "max_pages": 5,
            "max_depth": 2,
            "max_interactions_per_page": 6,
            "safe_mode": True,
        },
    )
    assert explore_resp.status_code == 200
    run_data = explore_resp.json()
    run_id = run_data["id"]

    assert run_data["status"] == "completed"
    assert run_data["pages_visited"] >= 3
    assert run_data["pages_visited"] <= 5
    # Verify cycle avoidance: every visited URL appears once in visited_urls
    assert len(run_data["visited_urls"]) == len(set(run_data["visited_urls"]))
    assert run_data["elements_discovered"] >= 5
    assert run_data["interactions_executed"] >= 2
    assert run_data["interactions_skipped"] >= 3
    assert run_data["errors_detected"] >= 1

    steps = run_data["steps"]
    assert len(steps) >= 8
    step_orders = [s["step_order"] for s in steps]
    assert step_orders == sorted(step_orders)

    outcomes = [s["outcome"] for s in steps]
    action_types = [s["action_type"] for s in steps]
    assert "navigate" in action_types
    assert "scan" in action_types
    assert "input_probe" in action_types
    assert "click" in action_types
    assert "blocked_ssrf" in outcomes
    assert "blocked_safety" in outcomes

    blocked_safety_labels = " ".join(
        (s.get("target_label") or "").lower()
        for s in steps
        if s["outcome"] == "blocked_safety"
    )
    assert "delete account" in blocked_safety_labels
    assert "logout" in blocked_safety_labels
    assert "send message" in blocked_safety_labels or "passcode" in blocked_safety_labels

    blocked_ssrf_targets = " ".join(
        (s.get("target_label") or "") + " " + str((s.get("details") or {}).get("href") or "")
        for s in steps
        if s["outcome"] == "blocked_ssrf"
    )
    assert "evil-untrusted.example.org" in blocked_ssrf_targets

    # Verify list & detail API retrieval endpoints
    list_resp = pg_client.get(f"/api/v1/browser/sessions/{session_id}/explorations")
    assert list_resp.status_code == 200
    assert any(item["id"] == run_id for item in list_resp.json())

    detail_resp = pg_client.get(f"/api/v1/browser/explorations/{run_id}")
    assert detail_resp.status_code == 200
    assert detail_resp.json()["id"] == run_id
    assert len(detail_resp.json()["steps"]) == len(steps)

    # Verify direct PostgreSQL persistence via an independent Session
    CheckSession = sessionmaker(bind=pg_engine)
    with CheckSession() as verify_db:
        persisted_run = verify_db.get(ExplorationRun, run_id)
        assert persisted_run is not None
        assert persisted_run.status == "completed"
        assert persisted_run.pages_visited == run_data["pages_visited"]

        persisted_steps = verify_db.scalars(
            select(ExplorationStep)
            .where(ExplorationStep.run_id == run_id)
            .order_by(ExplorationStep.step_order.asc())
        ).all()
        assert len(persisted_steps) == len(steps)
        assert persisted_steps[0].action_type == "navigate"

    # Stop session and verify exploration is rejected on inactive sessions
    stop_resp = pg_client.post(f"/api/v1/browser/sessions/{session_id}/stop")
    assert stop_resp.status_code == 200

    stopped_explore_resp = pg_client.post(
        f"/api/v1/browser/sessions/{session_id}/explore",
        json={"max_pages": 2, "max_depth": 1, "max_interactions_per_page": 2, "safe_mode": True},
    )
    assert stopped_explore_resp.status_code == 400
    assert stopped_explore_resp.json()["code"] == "SESSION_NOT_ACTIVE"
