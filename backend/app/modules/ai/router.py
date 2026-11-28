from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.modules.ai.service import AIService
from backend.app.modules.ai.schemas import (
    ChatMessageCreate,
    ChatMessageResponse,
    ChatConversationCreate,
    ChatConversationResponse,
    ChatStatusResponse,
    AIActionRequest,
    AIActionResponse
)

router = APIRouter(prefix="/ai", tags=["AI & Gemini Assistant"])
ai_service = AIService()


@router.get("/status", response_model=ChatStatusResponse)
def get_ai_status():
    """Returns AI Provider status and whether GEMINI_API_KEY is configured."""
    return ai_service.get_status()


@router.get("/conversations", response_model=List[ChatConversationResponse])
def list_conversations(
    project_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """List all active chat conversations."""
    return ai_service.list_conversations(db, project_id)


@router.post("/conversations", response_model=ChatConversationResponse, status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: Optional[ChatConversationCreate] = None,
    db: Session = Depends(get_db)
):
    """Create a new chat conversation."""
    return ai_service.create_conversation(db, payload)


@router.get("/conversations/active", response_model=ChatConversationResponse)
def get_active_conversation(
    project_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Get the latest active conversation or create one if none exists."""
    return ai_service.get_or_create_active_conversation(db, project_id)


@router.get("/conversations/{conversation_id}", response_model=ChatConversationResponse)
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db)
):
    """Retrieve full conversation details and message history."""
    return ai_service.get_conversation(db, conversation_id)


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db)
):
    """Permanently delete a conversation and its messages."""
    return ai_service.delete_conversation(db, conversation_id)


@router.delete("/conversations/{conversation_id}/messages")
def clear_conversation(
    conversation_id: str,
    db: Session = Depends(get_db)
):
    """Clear all messages within a conversation while retaining the thread."""
    return ai_service.clear_conversation(db, conversation_id)


@router.post("/conversations/{conversation_id}/messages", response_model=ChatMessageResponse)
async def send_message_rest(
    conversation_id: str,
    payload: ChatMessageCreate,
    db: Session = Depends(get_db)
):
    """Send a message to Gemini and await the full response."""
    return await ai_service.send_message_sync(db, conversation_id, payload)


@router.post("/conversations/{conversation_id}/stream")
async def send_message_stream(
    conversation_id: str,
    payload: ChatMessageCreate,
    db: Session = Depends(get_db)
):
    """Send a message to Gemini and stream response tokens via Server-Sent Events."""
    generator = ai_service.stream_chat_response(db, conversation_id, payload)
    return StreamingResponse(
        generator,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@router.post("/conversations/{conversation_id}/regenerate")
async def regenerate_message_stream(
    conversation_id: str,
    db: Session = Depends(get_db)
):
    """Regenerate the latest assistant response and stream response tokens via Server-Sent Events."""
    generator = ai_service.regenerate_response_stream(db, conversation_id)
    return StreamingResponse(
        generator,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )


@router.post("/action", response_model=AIActionResponse)
async def execute_ai_action(
    payload: AIActionRequest,
    db: Session = Depends(get_db)
):
    """Execute direct autonomous agent action across FaultNova platform features."""
    return await ai_service.execute_action(db, payload.action_type, payload.payload)

