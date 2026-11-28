from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, ConfigDict
from backend.app.schemas.environment import EnvironmentResponse


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    organization_id: str
    name: str
    slug: str
    description: Optional[str] = None
    target_url: str
    allowed_domains: Optional[List[str]] = None
    verification_settings: Optional[Dict[str, Any]] = None
    is_active: bool
    is_archived: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    environments: Optional[List[EnvironmentResponse]] = None


class ProjectCreateRequest(BaseModel):
    name: str
    slug: Optional[str] = None
    description: Optional[str] = None
    target_url: Optional[str] = "http://localhost:3000"
    allowed_domains: Optional[List[str]] = None
    verification_settings: Optional[Dict[str, Any]] = None
    initial_environment_name: Optional[str] = "Development"
    initial_environment_type: Optional[str] = "development"


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    target_url: Optional[str] = None
    description: Optional[str] = None
    allowed_domains: Optional[List[str]] = None
    verification_settings: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None
    is_archived: Optional[bool] = None
