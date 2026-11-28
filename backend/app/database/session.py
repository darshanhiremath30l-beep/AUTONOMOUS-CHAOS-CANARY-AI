from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from backend.app.core.config import settings
from backend.app.core.logging import logger

# SQLite requires check_same_thread=False
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args["check_same_thread"] = False

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    echo=False,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create tables if they don't exist (primarily for initial dev bootstrap)"""
    from backend.app.database.base import Base
    # Import all models so metadata knows about them
    import backend.app.models.organization # noqa
    import backend.app.models.project # noqa
    import backend.app.models.environment # noqa
    import backend.app.models.chat # noqa
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables initialized successfully.")
