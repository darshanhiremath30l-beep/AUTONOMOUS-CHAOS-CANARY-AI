from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.modules.browser.service import browser_service
from backend.app.schemas.browser import (
    BrowserElementScanResponse,
    BrowserRuntimeStatusResponse,
    BrowserSessionCreateRequest,
    BrowserSessionResponse,
    ElementDetectionRequest,
    ExplorationRunDetailResponse,
    ExplorationRunRequest,
    ExplorationRunResponse,
)

router = APIRouter(prefix="/browser", tags=["Browser Automation & Sessions"])


@router.get("/runtime", response_model=BrowserRuntimeStatusResponse)
def get_browser_runtime_status(db: Session = Depends(get_db)):
    """Check Playwright Chromium installation status and concurrency limits."""
    return browser_service.get_runtime_status(db)


@router.post("/sessions", response_model=BrowserSessionResponse, status_code=status.HTTP_201_CREATED)
def create_browser_session(payload: BrowserSessionCreateRequest, db: Session = Depends(get_db)):
    """Launch an isolated Playwright Chromium session, validate SSRF rules, and persist metadata."""
    return browser_service.create_session(db, payload)


@router.get("/sessions", response_model=List[BrowserSessionResponse])
def list_browser_sessions(
    project_id: Optional[str] = Query(None, description="Filter sessions by project ID"),
    environment_id: Optional[str] = Query(None, description="Filter sessions by environment ID"),
    status_filter: Optional[str] = Query(None, alias="status", description="Filter by session status"),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    """List persisted browser sessions ordered newest first."""
    return browser_service.list_sessions(
        db=db,
        project_id=project_id,
        environment_id=environment_id,
        status_filter=status_filter,
        limit=limit,
    )


@router.get("/sessions/{session_id}", response_model=BrowserSessionResponse)
def get_browser_session(session_id: str, db: Session = Depends(get_db)):
    """Retrieve metadata and live connection state for a specific browser session."""
    return browser_service.get_session(db, session_id)


@router.post("/sessions/{session_id}/stop", response_model=BrowserSessionResponse)
def stop_browser_session(session_id: str, db: Session = Depends(get_db)):
    """Gracefully stop a running browser session and release Playwright Chromium resources."""
    return browser_service.stop_session(db, session_id)


@router.delete("/sessions/{session_id}")
def delete_browser_session(session_id: str, db: Session = Depends(get_db)):
    """Stop (if running) and delete a browser session record."""
    return browser_service.delete_session(db, session_id)


@router.post("/sessions/{session_id}/detect-elements", response_model=BrowserElementScanResponse)
def detect_browser_session_elements(
    session_id: str,
    payload: Optional[ElementDetectionRequest] = None,
    db: Session = Depends(get_db),
):
    """Inspect the active Playwright DOM to identify interactive elements and persist them to PostgreSQL."""
    return browser_service.detect_session_elements(db, session_id, payload)


@router.get("/sessions/{session_id}/elements", response_model=BrowserElementScanResponse)
def list_browser_session_elements(
    session_id: str,
    category: Optional[str] = Query(None, description="Filter by category: button, link, form, input, menu, other_interactive"),
    visible_only: bool = Query(False, description="Only return visible elements"),
    db: Session = Depends(get_db),
):
    """Retrieve persisted detected elements and category summary for a browser session."""
    return browser_service.list_session_elements(
        db=db,
        session_id=session_id,
        category=category,
        visible_only=visible_only,
    )


@router.post("/sessions/{session_id}/explore", response_model=ExplorationRunDetailResponse)
def explore_browser_session(
    session_id: str,
    payload: Optional[ExplorationRunRequest] = None,
    db: Session = Depends(get_db),
):
    """Run bounded autonomous exploration on an active Playwright session and record steps in PostgreSQL."""
    return browser_service.start_exploration(db, session_id, payload)


@router.get("/sessions/{session_id}/explorations", response_model=List[ExplorationRunResponse])
def list_browser_session_explorations(session_id: str, db: Session = Depends(get_db)):
    """List persisted autonomous exploration runs for a browser session."""
    return browser_service.list_explorations(db, session_id)


@router.get("/explorations/{run_id}", response_model=ExplorationRunDetailResponse)
def get_exploration_run_details(run_id: str, db: Session = Depends(get_db)):
    """Retrieve an exploration run and its ordered step-by-step audit trail."""
    return browser_service.get_exploration(db, run_id)
