import os
from pathlib import Path
from typing import Generator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

import backend.app.database.session as db_session
from backend.app.core.config import settings
from backend.app.database.session import (
    create_db_engine,
    get_db,
    mask_database_url,
    verify_database_connection,
    verify_schema_ready,
)
from backend.app.main import app
from backend.app.models.chat import ChatConversation, ChatMessage
from backend.app.models.environment import Environment
from backend.app.models.organization import Organization
from backend.app.models.project import Project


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
        "refusing to skip PostgreSQL integration verification."
    )


PG_TEST_URL = _load_test_postgres_url()


@pytest.fixture(scope="module")
def pg_engine():
    """Real PostgreSQL engine migrated cleanly via Alembic for integration testing."""
    assert PG_TEST_URL.startswith("postgresql"), "TEST_POSTGRES_DATABASE_URL must be PostgreSQL"

    # 1. Fresh Alembic downgrade -> upgrade lifecycle against live PostgreSQL
    cfg = Config("alembic.ini")
    cfg.set_main_option("sqlalchemy.url", PG_TEST_URL)
    command.downgrade(cfg, "base")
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
        app.dependency_overrides.pop(get_db, None)
        db_session.engine = orig_engine
        db_session.SessionLocal = orig_session_local
        settings.DATABASE_URL = orig_url


def test_1_postgres_connection_and_server_version(pg_engine, pg_client):
    with pg_engine.connect() as conn:
        version_str = conn.execute(text("SELECT version()")).scalar_one()
        current_db = conn.execute(text("SELECT current_database()")).scalar_one()
    assert "PostgreSQL" in version_str
    assert current_db == "faultnova_test"

    health = pg_client.get("/api/v1/health")
    assert health.status_code == 200
    payload = health.json()
    assert payload["database"] == "connected"
    assert payload["database_backend"] == "postgresql"


def test_2_postgres_schema_types_indexes_and_constraints(pg_engine):
    insp = inspect(pg_engine)
    tables = set(insp.get_table_names())
    expected = {
        "alembic_version",
        "organizations",
        "users",
        "projects",
        "environments",
        "chat_conversations",
        "chat_messages",
    }
    assert expected.issubset(tables)

    # Verify PostgreSQL native column types in information_schema
    with pg_engine.connect() as conn:
        rows = conn.execute(
            text(
                "SELECT table_name, column_name, data_type "
                "FROM information_schema.columns "
                "WHERE table_schema = 'public'"
            )
        ).fetchall()
    col_types = {(r[0], r[1]): r[2] for r in rows}
    assert col_types[("projects", "is_active")] == "boolean"
    assert col_types[("projects", "created_at")] == "timestamp with time zone"
    assert col_types[("projects", "allowed_domains")] == "json"
    assert col_types[("chat_messages", "status")] == "character varying"

    # Verify foreign key ON DELETE CASCADE and indexes
    env_fks = insp.get_foreign_keys("environments")
    assert len(env_fks) == 1
    assert env_fks[0]["referred_table"] == "projects"
    assert env_fks[0]["options"].get("ondelete") == "CASCADE"

    proj_indexes = {ix["name"] for ix in insp.get_indexes("projects")}
    assert "ix_projects_organization_id" in proj_indexes


def test_3_4_projects_environments_and_isolation(pg_client):
    # Create two projects to verify strict environment isolation
    p1 = pg_client.post(
        "/api/v1/projects",
        json={
            "name": "PG Primary Project",
            "target_url": "http://localhost:3000",
            "allowed_domains": ["localhost", "127.0.0.1", "pg1.example.com"],
            "initial_environment_name": "PG Dev",
            "initial_environment_type": "development",
        },
    )
    assert p1.status_code == 201
    p1_id = p1.json()["id"]

    p2 = pg_client.post(
        "/api/v1/projects",
        json={
            "name": "PG Secondary Project",
            "target_url": "http://localhost:4000",
            "allowed_domains": ["localhost", "pg2.example.com"],
            "initial_environment_name": "PG Staging",
            "initial_environment_type": "staging",
        },
    )
    assert p2.status_code == 201
    p2_id = p2.json()["id"]

    # Retrieve P1 & its environments
    get_p1 = pg_client.get(f"/api/v1/projects/{p1_id}")
    assert get_p1.status_code == 200
    assert get_p1.json()["name"] == "PG Primary Project"

    p2_envs = pg_client.get(f"/api/v1/projects/{p2_id}/environments")
    assert p2_envs.status_code == 200
    p2_env_id = p2_envs.json()[0]["id"]

    # Cross-project environment access must be rejected
    cross_env = pg_client.get(f"/api/v1/projects/{p1_id}/environments/{p2_env_id}")
    assert cross_env.status_code == 404


def test_5_conversations_and_messages_persistence(pg_client, pg_engine):
    # Create conversation via API
    conv_res = pg_client.post(
        "/api/v1/ai/conversations",
        json={"title": "PostgreSQL Persistence Thread"},
    )
    assert conv_res.status_code == 201
    conv_id = conv_res.json()["id"]

    # Persist chat message directly through SQLAlchemy Session bound to PostgreSQL
    SessionCls = sessionmaker(bind=pg_engine)
    db = SessionCls()
    try:
        msg = ChatMessage(
            conversation_id=conv_id,
            role="user",
            content="Verify PostgreSQL message persistence",
            context_attachments=[{"fileName": "session.py", "path": "backend/app/database/session.py"}],
            status="completed",
            token_count=12,
        )
        db.add(msg)
        db.commit()
        msg_id = msg.id
    finally:
        db.close()

    # Fetch via API
    fetched = pg_client.get(f"/api/v1/ai/conversations/{conv_id}")
    assert fetched.status_code == 200
    messages = fetched.json()["messages"]
    assert len(messages) == 1
    assert messages[0]["id"] == msg_id
    assert messages[0]["status"] == "completed"
    assert messages[0]["context_attachments"][0]["fileName"] == "session.py"


def test_6_7_dashboard_stats_and_invalid_relationships(pg_client):
    overview = pg_client.get("/api/v1/dashboard/overview")
    assert overview.status_code == 200
    data = overview.json()

    # At least 3 projects exist (default + PG Primary + PG Secondary)
    assert data["stats"]["total_projects"]["value"] >= 3
    assert data["stats"]["total_environments"]["value"] >= 2
    assert data["stats"]["ai_conversations"]["value"] >= 1
    assert len(data["recent_activities"]) >= 1

    # Invalid project/environment pair rejected with 400
    projects = data["projects"]
    p1 = next(p for p in projects if p["name"] == "PG Primary Project")
    p2 = next(p for p in projects if p["name"] == "PG Secondary Project")
    p2_envs = pg_client.get(f"/api/v1/projects/{p2['id']}/environments").json()

    mismatch = pg_client.get(
        f"/api/v1/dashboard/overview?project_id={p1['id']}&environment_id={p2_envs[0]['id']}"
    )
    assert mismatch.status_code == 400
    assert "does not belong" in mismatch.json()["detail"]


def test_8_transactions_and_rollback_behavior(pg_engine):
    SessionCls = sessionmaker(bind=pg_engine)
    db = SessionCls()
    rollback_slug = "rollback-verify-org"
    try:
        db.add(
            Organization(
                id="org_rollback_test",
                name="Rollback Org",
                slug=rollback_slug,
            )
        )
        db.flush()
        # Explicit rollback must revert uncommitted insert
        db.rollback()
    finally:
        db.close()

    # Verify uncommitted row does NOT exist
    db_check = SessionCls()
    try:
        assert db_check.query(Organization).filter(Organization.slug == rollback_slug).first() is None

        # Verify FK constraint violation rolls back cleanly in PostgreSQL
        db_check.add(
            Project(
                id="proj_invalid_fk",
                organization_id="org_does_not_exist_999",
                name="Invalid FK Project",
                slug="invalid-fk-project",
            )
        )
        with pytest.raises(IntegrityError):
            db_check.commit()
        db_check.rollback()
    finally:
        db_check.close()


def test_9_persistence_across_engine_disposal_and_password_masking():
    # Dispose old engine, open brand new engine connection to simulate process restart
    fresh_engine = create_db_engine(PG_TEST_URL)
    try:
        FreshSession = sessionmaker(bind=fresh_engine)
        db = FreshSession()
        try:
            proj = db.query(Project).filter(Project.name == "PG Primary Project").first()
            assert proj is not None
            assert "pg1.example.com" in (proj.allowed_domains or [])
            convs = db.query(ChatConversation).filter(ChatConversation.title == "PostgreSQL Persistence Thread").all()
            assert len(convs) == 1
        finally:
            db.close()
    finally:
        fresh_engine.dispose()

    # Ensure masked URL and bad connection errors never expose password
    secret_url = "postgresql+psycopg2://faultnova_app:SuperSecretPass999@127.0.0.1:5432/faultnova_test"
    masked = mask_database_url(secret_url)
    assert "SuperSecretPass999" not in masked

    bad_url = "postgresql+psycopg2://faultnova_app:SuperSecretPass999@127.0.0.1:5999/nonexistent_db"
    bad_engine = create_db_engine(bad_url)
    try:
        with pytest.raises(RuntimeError) as exc_info:
            verify_database_connection(bad_engine, bad_url)
        assert "SuperSecretPass999" not in str(exc_info.value)
    finally:
        bad_engine.dispose()
