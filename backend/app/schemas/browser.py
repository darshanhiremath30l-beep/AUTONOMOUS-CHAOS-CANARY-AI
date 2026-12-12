from datetime import datetime
from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field


class BrowserSessionCreateRequest(BaseModel):
    project_id: str = Field(..., min_length=1, max_length=64)
    environment_id: Optional[str] = Field(None, max_length=64)
    target_url: Optional[str] = Field(None, max_length=512)
    headless: bool = Field(True, description="Run Chromium headless (true) or headed (false)")
    viewport_width: int = Field(1280, ge=320, le=3840)
    viewport_height: int = Field(720, ge=240, le=2160)
    timeout_ms: int = Field(30000, ge=1000, le=120000)


class BrowserSessionResponse(BaseModel):
    id: str
    project_id: str
    environment_id: Optional[str] = None
    target_url: str
    final_url: Optional[str] = None
    page_title: Optional[str] = None
    browser_type: str
    headless: bool
    status: str
    viewport_width: int
    viewport_height: int
    timeout_ms: int
    error_message: Optional[str] = None
    is_runtime_alive: bool = False
    started_at: Optional[datetime] = None
    stopped_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class BrowserRuntimeStatusResponse(BaseModel):
    playwright_installed: bool
    chromium_available: bool
    browser_type: str = "chromium"
    active_sessions_count: int
    max_concurrent_sessions: int
    default_timeout_ms: int
    supports_headless: bool = True
    supports_headed: bool = True
    status: str  # 'ready' | 'unavailable'
    message: str


class ElementDetectionRequest(BaseModel):
    include_hidden: bool = Field(False, description="Include non-visible/offscreen interactive elements")
    max_elements: int = Field(250, ge=1, le=1000, description="Maximum interactive elements to extract")


class DetectedElementResponse(BaseModel):
    id: str
    session_id: str
    project_id: str
    page_url: str
    category: str
    tag_name: str
    element_type: Optional[str] = None
    role: Optional[str] = None
    label: Optional[str] = None
    selector: str
    xpath: Optional[str] = None
    is_visible: bool
    is_enabled: bool
    is_required: bool
    bounding_box: Optional[Dict[str, Any]] = None
    attributes: Optional[Dict[str, Any]] = None
    confidence_score: float
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ElementDetectionSummary(BaseModel):
    total: int
    visible_count: int
    hidden_count: int
    by_category: Dict[str, int]


class BrowserElementScanResponse(BaseModel):
    session_id: str
    page_url: str
    page_title: Optional[str] = None
    summary: ElementDetectionSummary
    elements: List[DetectedElementResponse]
    scanned_at: datetime


class ExplorationRunRequest(BaseModel):
    start_url: Optional[str] = Field(None, max_length=512)
    max_pages: int = Field(5, ge=1, le=25)
    max_depth: int = Field(2, ge=0, le=5)
    max_interactions_per_page: int = Field(6, ge=0, le=20)
    safe_mode: bool = Field(True, description="Block destructive actions and sensitive form submissions")


class ExplorationStepResponse(BaseModel):
    id: str
    run_id: str
    step_order: int
    depth: int
    action_type: str
    page_url: str
    target_selector: Optional[str] = None
    target_label: Optional[str] = None
    outcome: str
    http_status: Optional[int] = None
    resulting_url: Optional[str] = None
    page_title: Optional[str] = None
    duration_ms: int
    details: Optional[Dict[str, Any]] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ExplorationRunResponse(BaseModel):
    id: str
    session_id: str
    project_id: str
    start_url: str
    status: str
    max_pages: int
    max_depth: int
    max_interactions_per_page: int
    safe_mode: bool
    pages_visited: int
    elements_discovered: int
    interactions_executed: int
    interactions_skipped: int
    errors_detected: int
    visited_urls: List[str] = Field(default_factory=list)
    summary: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ExplorationRunDetailResponse(ExplorationRunResponse):
    steps: List[ExplorationStepResponse] = Field(default_factory=list)
