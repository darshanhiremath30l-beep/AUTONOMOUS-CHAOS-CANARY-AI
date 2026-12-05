from datetime import datetime
from typing import List, Optional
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
