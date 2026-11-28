from datetime import datetime
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field, ConfigDict


class ContextAttachment(BaseModel):
    fileName: str
    path: str
    content: str
    language: Optional[str] = "typescript"
    type: Optional[str] = "file" # 'file' or 'selection'
    startLine: Optional[int] = None
    endLine: Optional[int] = None


class ChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, description="Message text from user")
    context_attachments: Optional[List[ContextAttachment]] = Field(default_factory=list)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    conversation_id: str
    role: str
    content: str
    context_attachments: Optional[List[Dict[str, Any]]] = None
    is_error: bool
    status: str = "completed"
    created_at: datetime


class ChatConversationCreate(BaseModel):
    title: Optional[str] = "New Gemini Conversation"
    project_id: Optional[str] = None
    model: Optional[str] = "gemini-3.5-flash-lite"


class ChatConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    title: str
    model: str
    created_at: datetime
    updated_at: datetime
    messages: List[ChatMessageResponse] = []


class ChatStatusResponse(BaseModel):
    is_configured: bool
    provider: str = "Google Gemini"
    model: str
    supported_models: List[str] = [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-3.8-flash"
    ]
    message: str


class AIActionRequest(BaseModel):
    action_type: str = Field(..., description="Action to execute: inject_fault, run_command, read_file, write_file, get_status")
    payload: Optional[Dict[str, Any]] = Field(default_factory=dict)


class AIActionResponse(BaseModel):
    success: bool
    action_type: str
    result: Optional[Any] = None
    message: str

