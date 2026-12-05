"""
Idempotent, read-only-source migration script to transfer existing Phase 1/2
SQLite records from chaos_canary.db into the configured PostgreSQL primary database.

Usage:
    python -m backend.scripts.migrate_sqlite_to_postgres
"""
import argparse
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from backend.app.core.config import settings
from backend.app.database.session import (
    SessionLocal,
    engine,
    get_database_backend,
    mask_database_url,
    verify_database_connection,
    verify_schema_ready,
)
from backend.app.models.organization import Organization, User
from backend.app.models.project import Project
from backend.app.models.environment import Environment
from backend.app.models.chat import ChatConversation, ChatMessage


def _parse_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str) and value.strip():
        dt = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    return datetime.now(timezone.utc)


def _parse_json(value: Any, default: Any) -> Any:
    if value is None:
        return default
    if isinstance(value, (dict, list)):
        return value
    if isinstance(value, str):
        stripped = value.strip()
        if not stripped:
            return default
        try:
            return json.loads(stripped)
        except Exception:
            return default
    return default


def _read_sqlite_rows(sqlite_path: Path, table: str) -> List[Dict[str, Any]]:
    uri = f"file:{sqlite_path.resolve().as_posix()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    conn.row_factory = sqlite3.Row
    try:
        exists = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (table,)
        ).fetchone()
        if not exists:
            return []
        rows = conn.execute(f"SELECT * FROM {table}").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def migrate_sqlite_to_postgres(sqlite_path: Path) -> Dict[str, Dict[str, int]]:
    if not sqlite_path.exists():
        raise FileNotFoundError(f"SQLite source database not found: {sqlite_path}")

    backend = get_database_backend(settings.DATABASE_URL)
    if backend == "sqlite":
        raise RuntimeError(
            "Target DATABASE_URL points to SQLite. Configure PostgreSQL DATABASE_URL in .env before migrating."
        )

    verify_database_connection(engine, settings.DATABASE_URL)
    verify_schema_ready(engine, settings.DATABASE_URL)

    report: Dict[str, Dict[str, int]] = {}
    db = SessionLocal()
    try:
        # 1. Organizations
        org_rows = _read_sqlite_rows(sqlite_path, "organizations")
        org_ins = org_skip = 0
        for r in org_rows:
            if db.get(Organization, r["id"]):
                org_skip += 1
                continue
            db.add(
                Organization(
                    id=r["id"],
                    name=r["name"],
                    slug=r["slug"],
                    description=r.get("description"),
                    is_active=bool(r.get("is_active", 1)),
                    created_at=_parse_dt(r.get("created_at")),
                    updated_at=_parse_dt(r.get("updated_at")),
                )
            )
            org_ins += 1
        db.flush()
        report["organizations"] = {"source": len(org_rows), "inserted": org_ins, "skipped": org_skip}

        # 2. Users
        user_rows = _read_sqlite_rows(sqlite_path, "users")
        user_ins = user_skip = 0
        for r in user_rows:
            if db.get(User, r["id"]):
                user_skip += 1
                continue
            db.add(
                User(
                    id=r["id"],
                    email=r["email"],
                    full_name=r["full_name"],
                    is_active=bool(r.get("is_active", 1)),
                    role=r.get("role", "developer"),
                    created_at=_parse_dt(r.get("created_at")),
                    updated_at=_parse_dt(r.get("updated_at")),
                )
            )
            user_ins += 1
        db.flush()
        report["users"] = {"source": len(user_rows), "inserted": user_ins, "skipped": user_skip}

        # 3. Projects
        proj_rows = _read_sqlite_rows(sqlite_path, "projects")
        proj_ins = proj_skip = 0
        for r in proj_rows:
            if db.get(Project, r["id"]):
                proj_skip += 1
                continue
            db.add(
                Project(
                    id=r["id"],
                    organization_id=r["organization_id"],
                    name=r["name"],
                    slug=r["slug"],
                    description=r.get("description"),
                    target_url=r.get("target_url", "http://localhost:3000"),
                    allowed_domains=_parse_json(r.get("allowed_domains"), []),
                    verification_settings=_parse_json(r.get("verification_settings"), {}),
                    is_active=bool(r.get("is_active", 1)),
                    is_archived=bool(r.get("is_archived", 0)),
                    created_at=_parse_dt(r.get("created_at")),
                    updated_at=_parse_dt(r.get("updated_at")),
                )
            )
            proj_ins += 1
        db.flush()
        report["projects"] = {"source": len(proj_rows), "inserted": proj_ins, "skipped": proj_skip}

        # 4. Environments
        env_rows = _read_sqlite_rows(sqlite_path, "environments")
        env_ins = env_skip = 0
        for r in env_rows:
            if db.get(Environment, r["id"]):
                env_skip += 1
                continue
            db.add(
                Environment(
                    id=r["id"],
                    project_id=r["project_id"],
                    name=r["name"],
                    environment_type=r.get("environment_type", "development"),
                    description=r.get("description"),
                    target_url=r.get("target_url", "http://localhost:3000"),
                    allowed_domains=_parse_json(r.get("allowed_domains"), []),
                    verification_settings=_parse_json(r.get("verification_settings"), {}),
                    is_active=bool(r.get("is_active", 0)),
                    created_at=_parse_dt(r.get("created_at")),
                    updated_at=_parse_dt(r.get("updated_at")),
                )
            )
            env_ins += 1
        db.flush()
        report["environments"] = {"source": len(env_rows), "inserted": env_ins, "skipped": env_skip}

        # 5. Chat Conversations
        conv_rows = _read_sqlite_rows(sqlite_path, "chat_conversations")
        conv_ins = conv_skip = 0
        for r in conv_rows:
            if db.get(ChatConversation, r["id"]):
                conv_skip += 1
                continue
            db.add(
                ChatConversation(
                    id=r["id"],
                    project_id=r["project_id"],
                    title=r.get("title", "New Gemini Conversation"),
                    model=r.get("model", settings.GEMINI_MODEL),
                    is_archived=bool(r.get("is_archived", 0)),
                    created_at=_parse_dt(r.get("created_at")),
                    updated_at=_parse_dt(r.get("updated_at")),
                )
            )
            conv_ins += 1
        db.flush()
        report["chat_conversations"] = {"source": len(conv_rows), "inserted": conv_ins, "skipped": conv_skip}

        # 6. Chat Messages
        msg_rows = _read_sqlite_rows(sqlite_path, "chat_messages")
        msg_ins = msg_skip = 0
        for r in msg_rows:
            if db.get(ChatMessage, r["id"]):
                msg_skip += 1
                continue
            db.add(
                ChatMessage(
                    id=r["id"],
                    conversation_id=r["conversation_id"],
                    role=r["role"],
                    content=r["content"],
                    context_attachments=_parse_json(r.get("context_attachments"), []),
                    is_error=bool(r.get("is_error", 0)),
                    status=r.get("status", "completed"),
                    token_count=r.get("token_count", 0),
                    created_at=_parse_dt(r.get("created_at")),
                    updated_at=_parse_dt(r.get("updated_at")),
                )
            )
            msg_ins += 1

        db.commit()
        report["chat_messages"] = {"source": len(msg_rows), "inserted": msg_ins, "skipped": msg_skip}
        return report
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Migrate SQLite data safely into PostgreSQL")
    parser.add_argument("--sqlite-path", default="chaos_canary.db", help="Path to source SQLite DB")
    args = parser.parse_args()

    print(f"Target PostgreSQL: {mask_database_url(settings.DATABASE_URL)}")
    summary = migrate_sqlite_to_postgres(Path(args.sqlite_path))
    for table, stats in summary.items():
        print(f"  {table:20s} -> source={stats['source']} inserted={stats['inserted']} skipped={stats['skipped']}")
