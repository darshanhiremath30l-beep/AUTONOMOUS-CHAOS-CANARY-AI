import os
import io
import sqlite3
from alembic.config import Config
from alembic import command


def test_fresh_database_alembic_upgrade_downgrade():
    db_path = "test_fresh_migration.db"
    if os.path.exists(db_path):
        os.remove(db_path)

    cfg = Config("alembic.ini")
    cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")

    # 1. Fresh DB upgrade head
    command.upgrade(cfg, "head")

    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    tables = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    expected = {
        "organizations",
        "users",
        "projects",
        "environments",
        "chat_conversations",
        "chat_messages",
        "browser_sessions",
        "detected_elements",
        "exploration_runs",
        "exploration_steps",
        "alembic_version",
    }
    assert expected.issubset(set(tables)), f"Missing tables: {expected - set(tables)}"
    # Verify status column on chat_messages
    cols = [r[1] for r in c.execute("PRAGMA table_info(chat_messages)").fetchall()]
    assert "status" in cols
    conn.close()

    # 2. Downgrade to base
    command.downgrade(cfg, "base")
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    tables_after_down = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    assert "projects" not in tables_after_down
    assert "chat_messages" not in tables_after_down
    conn.close()

    # 3. Re-upgrade to head
    command.upgrade(cfg, "head")
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    tables_reup = [r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
    assert expected.issubset(set(tables_reup))
    conn.close()

    # Cleanup
    if os.path.exists(db_path):
        os.remove(db_path)


def test_postgresql_dialect_migration_sql(capsys):
    cfg_pg = Config("alembic.ini")
    cfg_pg.set_main_option("sqlalchemy.url", "postgresql+psycopg2://postgres:postgres@localhost:5432/faultnova")
    command.upgrade(cfg_pg, "head", sql=True)
    captured = capsys.readouterr()
    pg_sql = captured.out
    
    assert "CREATE TABLE organizations" in pg_sql
    assert "CREATE TABLE users" in pg_sql
    assert "CREATE TABLE projects" in pg_sql
    assert "CREATE TABLE environments" in pg_sql
    assert "CREATE TABLE chat_conversations" in pg_sql
    assert "CREATE TABLE chat_messages" in pg_sql
    assert "CREATE TABLE browser_sessions" in pg_sql
    assert "CREATE TABLE detected_elements" in pg_sql
    assert "CREATE TABLE exploration_runs" in pg_sql
    assert "CREATE TABLE exploration_steps" in pg_sql
    assert "BOOLEAN DEFAULT true" in pg_sql
    assert "BOOLEAN DEFAULT false" in pg_sql
    assert "TIMESTAMP WITH TIME ZONE" in pg_sql
