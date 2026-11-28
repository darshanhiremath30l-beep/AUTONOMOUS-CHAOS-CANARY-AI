from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, ConfigDict


class EnvironmentBase(BaseModel):
    name: str
    environment_type: str = "development"
    description: Optional[str] = None
    target_url: str = "http://localhost:3000"
    allowed_domains: Optional[List[str]] = None
    verification_settings: Optional[Dict[str, Any]] = None
    is_active: bool = False


class EnvironmentCreateRequest(BaseModel):
    name: str
    environment_type: Optional[str] = "development"
    description: Optional[str] = None
    target_url: str = "http://localhost:3000"
    allowed_domains: Optional[List[str]] = None
    verification_settings: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = False


class EnvironmentUpdateRequest(BaseModel):
    name: Optional[str] = None
    environment_type: Optional[str] = None
    description: Optional[str] = None
    target_url: Optional[str] = None
    allowed_domains: Optional[List[str]] = None
    verification_settings: Optional[Dict[str, Any]] = None
    is_active: Optional[bool] = None


class EnvironmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    name: str
    environment_type: str
    description: Optional[str] = None
    target_url: str
    allowed_domains: Optional[List[str]] = None
    verification_settings: Optional[Dict[str, Any]] = None
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
