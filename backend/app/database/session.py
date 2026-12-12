from typing import Optional
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import sessionmaker, Session
from backend.app.core.config import settings
from backend.app.core.logging import logger


def mask_database_url(database_url: str) -> str:
    """Return database URL with password masked for safe logging."""
    try:
        return make_url(database_url).render_as_string(hide_password=True)
    except Exception:
        return "<masked-database-url>"


def get_database_backend(database_url: str = settings.DATABASE_URL) -> str:
    """Return normalized database backend name (e.g., 'postgresql', 'sqlite')."""
    try:
        driver = make_url(database_url).get_backend_name()
        return driver
    except Exception:
        return "unknown"


def create_db_engine(database_url: str) -> Engine:
    """Create a SQLAlchemy engine configured for PostgreSQL pooling or SQLite local tests."""
    is_sqlite = database_url.startswith("sqlite")
    if is_sqlite:
        return create_engine(
            database_url,
            connect_args={"check_same_thread": False},
            echo=settings.DB_ECHO,
            pool_pre_ping=True,
        )

    return create_engine(
        database_url,
        echo=settings.DB_ECHO,
        pool_pre_ping=True,
        pool_size=settings.DB_POOL_SIZE,
        max_overflow=settings.DB_MAX_OVERFLOW,
        pool_timeout=settings.DB_POOL_TIMEOUT,
        pool_recycle=settings.DB_POOL_RECYCLE,
    )


engine = create_db_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def verify_database_connection(target_engine: Optional[Engine] = None, database_url: Optional[str] = None) -> None:
    """Verify database connectivity cleanly without exposing credentials in logs or errors."""
    active_engine = target_engine or engine
    active_url = database_url or settings.DATABASE_URL
    masked = mask_database_url(active_url)
    backend = get_database_backend(active_url)
    try:
        with active_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info(f"Database connection verified (backend={backend}, target={masked})")
    except SQLAlchemyError as exc:
        logger.error(f"Database connection failed (backend={backend}, target={masked}): {type(exc).__name__}")
        raise RuntimeError(
            f"Unable to connect to {backend} database ({masked}). "
            "Check that the database server is running and DATABASE_URL in .env is valid."
        ) from exc


def verify_schema_ready(target_engine: Optional[Engine] = None, database_url: Optional[str] = None) -> None:
    """Ensure required tables exist; enforce Alembic migrations for non-SQLite primary databases."""
    active_engine = target_engine or engine
    active_url = database_url or settings.DATABASE_URL
    required_tables = {"organizations", "users", "projects", "environments", "chat_conversations", "chat_messages", "browser_sessions", "detected_elements", "exploration_runs", "exploration_steps"}
    existing = set(inspect(active_engine).get_table_names())
    missing = required_tables - existing

    if not missing:
        return

    if active_url.startswith("sqlite"):
        logger.info("SQLite tables missing; initializing schema for local dev/test database.")
        init_db()
        return

    masked = mask_database_url(active_url)
    raise RuntimeError(
        f"Database schema incomplete on {masked}; missing tables: {sorted(missing)}. "
        "Run 'alembic upgrade head' before starting FaultNova."
    )


def init_db():
    """Create tables if they don't exist (intended only for isolated SQLite dev/test bootstrap)."""
    from backend.app.database.base import Base
    # Import all models so metadata knows about them
    import backend.app.models.organization # noqa
    import backend.app.models.project # noqa
    import backend.app.models.environment # noqa
    import backend.app.models.chat # noqa
    import backend.app.models.browser_session # noqa
    import backend.app.models.detected_element # noqa
    import backend.app.models.exploration # noqa
    Base.metadata.create_all(bind=engine)
    logger.info(f"Database tables initialized (backend={get_database_backend()}).")
