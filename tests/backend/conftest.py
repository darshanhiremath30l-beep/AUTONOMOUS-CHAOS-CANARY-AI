from pathlib import Path
from typing import Generator

import pytest
from sqlalchemy.orm import Session, sessionmaker

import backend.app.database.session as db_session
from backend.app.core.config import settings
from backend.app.database.session import create_db_engine, get_db, init_db
from backend.app.main import app


@pytest.fixture(scope="package", autouse=True)
def isolate_sqlite_backend_tests():
    """
    Isolate tests/backend from both primary PostgreSQL (faultnova) and
    the preserved local chaos_canary.db SQLite file even when running bare pytest.
    """
    iso_db_path = Path("test_backend_isolated.db")
    if iso_db_path.exists():
        iso_db_path.unlink()

    iso_url = f"sqlite:///./{iso_db_path.name}"
    iso_engine = create_db_engine(iso_url)
    IsoSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=iso_engine)

    orig_engine = db_session.engine
    orig_session_local = db_session.SessionLocal
    orig_url = settings.DATABASE_URL
    orig_override = app.dependency_overrides.get(get_db)

    def override_get_db() -> Generator[Session, None, None]:
        db = IsoSessionLocal()
        try:
            yield db
        finally:
            db.close()

    db_session.engine = iso_engine
    db_session.SessionLocal = IsoSessionLocal
    settings.DATABASE_URL = iso_url
    app.dependency_overrides[get_db] = override_get_db
    init_db()

    try:
        yield
    finally:
        if orig_override is not None:
            app.dependency_overrides[get_db] = orig_override
        else:
            app.dependency_overrides.pop(get_db, None)
        db_session.engine = orig_engine
        db_session.SessionLocal = orig_session_local
        settings.DATABASE_URL = orig_url
        iso_engine.dispose()
        if iso_db_path.exists():
            iso_db_path.unlink()
