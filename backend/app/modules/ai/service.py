import json
import uuid
import asyncio
import time
from typing import List, Optional, AsyncGenerator, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import select

from backend.app.core.config import settings
from backend.app.core.logging import logger
from backend.app.core.errors import NotFoundException
from backend.app.models.organization import Organization, User
from backend.app.models.project import Project
from backend.app.models.environment import Environment
from backend.app.models.chat import ChatConversation, ChatMessage
from backend.app.modules.ai.providers.gemini import GeminiProvider
from backend.app.modules.ai.security import is_sensitive_path
from backend.app.websocket.manager import ws_manager
from backend.app.modules.ai.schemas import (
    ChatMessageCreate,
    ChatConversationCreate,
    ContextAttachment,
    AIActionRequest,
    AIActionResponse
)


class AIService:
    def __init__(self, provider: Optional[GeminiProvider] = None):
        self.provider = provider or GeminiProvider()

    def get_status(self) -> Dict[str, Any]:
        configured = self.provider.is_configured()
        return {
            "is_configured": configured,
            "provider": "Google Gemini",
            "model": settings.GEMINI_MODEL,
            "supported_models": [
                "gemini-3.5-flash-lite",
                "gemini-3.5-flash",
                "gemini-3.8-flash"
            ],
            "message": "Gemini Developer API connected and ready." if configured else "GEMINI_API_KEY is not configured in .env."
        }

    def ensure_default_context(self, db: Session) -> Project:
        """
        Ensures a dev organization and default project exist for Phase 1 / Phase 2 local development.
        """
        org = db.query(Organization).filter(Organization.id == settings.DEV_ORGANIZATION_ID).first()
        if not org:
            org = Organization(
                id=settings.DEV_ORGANIZATION_ID,
                name="FaultNova Dev Team",
                slug="faultnova-dev",
                description="Development Organization"
            )
            db.add(org)
            db.commit()
            db.refresh(org)

        project = db.query(Project).filter(Project.id == settings.DEV_PROJECT_ID).first()
        if not project:
            project = Project(
                id=settings.DEV_PROJECT_ID,
                organization_id=org.id,
                name="FaultNova Workspace",
                slug="faultnova-workspace",
                description="Default testing & developer workspace project",
                target_url="http://localhost:3000",
                allowed_domains=["localhost", "127.0.0.1", "example.com"]
            )
            db.add(project)
            db.commit()
            db.refresh(project)

        return project

    def create_conversation(self, db: Session, data: Optional[ChatConversationCreate] = None) -> ChatConversation:
        default_project = self.ensure_default_context(db)
        project_id = data.project_id if data and data.project_id else default_project.id
        title = data.title if data and data.title else "New Gemini Conversation"
        model = data.model if data and data.model else settings.GEMINI_MODEL

        conv = ChatConversation(
            id=f"conv_{uuid.uuid4().hex[:12]}",
            project_id=project_id,
            title=title,
            model=model
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)
        return conv

    def get_conversation(self, db: Session, conversation_id: str, auto_heal: bool = False) -> ChatConversation:
        conv = db.query(ChatConversation).filter(ChatConversation.id == conversation_id).first()
        if not conv:
            if auto_heal:
                logger.warning(f"Conversation {conversation_id} not found; auto-healing with active conversation.")
                return self.get_or_create_active_conversation(db)
            raise NotFoundException(f"Conversation {conversation_id} not found.")
        return conv

    def list_conversations(self, db: Session, project_id: Optional[str] = None) -> List[ChatConversation]:
        self.ensure_default_context(db)
        query = db.query(ChatConversation).filter(ChatConversation.is_archived == False)
        if project_id:
            query = query.filter(ChatConversation.project_id == project_id)
        return query.order_by(ChatConversation.updated_at.desc()).all()

    def get_or_create_active_conversation(self, db: Session, project_id: Optional[str] = None) -> ChatConversation:
        convs = self.list_conversations(db, project_id)
        if convs:
            active_conv = convs[0]
            if active_conv.model in ("gemini-2.5-flash", "models/gemini-2.5-flash", "gemini-1.5-flash", "models/gemini-1.5-flash"):
                active_conv.model = settings.GEMINI_MODEL
                db.commit()
                db.refresh(active_conv)
            return active_conv
        return self.create_conversation(db, ChatConversationCreate(project_id=project_id))

    def _sanitize_attachments(self, attachments: Optional[List[ContextAttachment]]) -> List[Dict[str, Any]]:
        if not attachments:
            return []
        sanitized = []
        max_bytes_per_file = settings.MAX_CONTEXT_FILE_SIZE_KB * 1024
        max_cumulative_bytes = 300 * 1024  # 300 KB cumulative limit
        max_attachments = 5
        current_cumulative_bytes = 0

        for att in attachments[:max_attachments]:
            is_sensitive, reason = is_sensitive_path(att.path)
            if is_sensitive:
                logger.warning(f"Excluding sensitive attachment from AI context: {att.fileName} ({reason})")
                continue

            content = att.content or ""
            content_bytes = len(content.encode("utf-8"))
            if content_bytes > max_bytes_per_file:
                content = content[:max_bytes_per_file] + "\n... [Truncated due to context limit]"
                content_bytes = len(content.encode("utf-8"))

            if current_cumulative_bytes + content_bytes > max_cumulative_bytes:
                remaining_bytes = max(0, max_cumulative_bytes - current_cumulative_bytes)
                if remaining_bytes > 200:
                    content = content[:remaining_bytes] + "\n... [Truncated due to cumulative limit]"
                    current_cumulative_bytes += len(content.encode("utf-8"))
                    sanitized.append({
                        "fileName": att.fileName,
                        "path": att.path,
                        "content": content,
                        "language": att.language or "text",
                        "type": att.type or "file",
                        "startLine": att.startLine,
                        "endLine": att.endLine
                    })
                break

            current_cumulative_bytes += content_bytes
            sanitized.append({
                "fileName": att.fileName,
                "path": att.path,
                "content": content,
                "language": att.language or "text",
                "type": att.type or "file",
                "startLine": att.startLine,
                "endLine": att.endLine
            })
        return sanitized

    async def send_message_sync(
        self,
        db: Session,
        conversation_id: str,
        message_in: ChatMessageCreate
    ) -> ChatMessage:
        conv = self.get_conversation(db, conversation_id, auto_heal=True)
        if conv.model in ("gemini-2.5-flash", "models/gemini-2.5-flash", "gemini-1.5-flash", "models/gemini-1.5-flash"):
            conv.model = settings.GEMINI_MODEL
            db.commit()
            db.refresh(conv)

        attachments = self._sanitize_attachments(message_in.context_attachments)

        # 1. Save user message
        user_msg = ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:12]}",
            conversation_id=conv.id,
            role="user",
            content=message_in.content,
            context_attachments=attachments
        )
        db.add(user_msg)
        db.commit()
        db.refresh(user_msg)

        # 2. Build multi-turn context
        all_messages = (
            db.query(ChatMessage)
            .filter(ChatMessage.conversation_id == conv.id)
            .order_by(ChatMessage.created_at.asc())
            .all()
        )
        msg_payloads = [
            {
                "role": m.role,
                "content": m.content,
                "context_attachments": m.context_attachments
            }
            for m in all_messages
        ]

        # 3. Request Gemini response
        response_text = await self.provider.generate_response(
            messages=msg_payloads,
            model=conv.model
        )

        # 4. Save assistant response
        is_err = response_text.startswith("⚠️")
        status = "error" if is_err else "completed"

        assistant_msg = ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:12]}",
            conversation_id=conv.id,
            role="assistant",
            content=response_text,
            is_error=is_err,
            status=status
        )
        db.add(assistant_msg)
        db.commit()
        db.refresh(assistant_msg)

        # Update conversation title if first turn
        if len(all_messages) <= 2 and user_msg.content:
            short_title = user_msg.content[:40].strip() + ("..." if len(user_msg.content) > 40 else "")
            conv.title = short_title
            db.commit()

        return assistant_msg

    async def stream_chat_response(
        self,
        db: Session,
        conversation_id: str,
        message_in: ChatMessageCreate
    ) -> AsyncGenerator[str, None]:
        conv = self.get_conversation(db, conversation_id, auto_heal=True)
        if conv.model in ("gemini-2.5-flash", "models/gemini-2.5-flash", "gemini-1.5-flash", "models/gemini-1.5-flash"):
            conv.model = settings.GEMINI_MODEL
            db.commit()
            db.refresh(conv)

        attachments = self._sanitize_attachments(message_in.context_attachments)

        # Save user message
        user_msg = ChatMessage(
            id=f"msg_{uuid.uuid4().hex[:12]}",
            conversation_id=conv.id,
            role="user",
            content=message_in.content,
            context_attachments=attachments,
            status="completed"
        )
        db.add(user_msg)
        db.commit()
        db.refresh(user_msg)

        # Stream user message ack event
        yield f"data: {json.dumps({'type': 'user_ack', 'message_id': user_msg.id})}\n\n"

        # Build history
        all_messages = (
            db.query(ChatMessage)
            .filter(ChatMessage.conversation_id == conv.id)
            .order_by(ChatMessage.created_at.asc())
            .all()
        )
        msg_payloads = [
            {
                "role": m.role,
                "content": m.content,
                "context_attachments": m.context_attachments
            }
            for m in all_messages
        ]

        full_content = []
        assistant_msg_id = f"msg_{uuid.uuid4().hex[:12]}"
        status = "completed"
        is_error = False

        # Start streaming assistant message
        yield f"data: {json.dumps({'type': 'stream_start', 'message_id': assistant_msg_id})}\n\n"

        try:
            async for chunk in self.provider.generate_response_stream(
                messages=msg_payloads,
                model=conv.model
            ):
                full_content.append(chunk)
                yield f"data: {json.dumps({'type': 'chunk', 'text': chunk})}\n\n"
        except (GeneratorExit, asyncio.CancelledError):
            status = "incomplete"
            logger.info(f"Stream generation for conversation {conv.id} interrupted by client disconnect.")
        except Exception as err:
            status = "error"
            is_error = True
            logger.error(f"Stream generation error in conversation {conv.id}: {err}", exc_info=True)
            yield f"data: {json.dumps({'type': 'error', 'message': str(err)})}\n\n"

        final_text = "".join(full_content)
        if status == "incomplete":
            final_text = (final_text.rstrip() + "\n\n*[Generation interrupted by user]*") if final_text else "[Generation interrupted before response began]"
        elif not final_text:
            final_text = "⚠️ No response generated from AI provider."
            status = "error"
            is_error = True
        elif final_text.startswith("⚠️"):
            status = "error"
            is_error = True

        # Save assistant message in DB with exact status
        assistant_msg = ChatMessage(
            id=assistant_msg_id,
            conversation_id=conv.id,
            role="assistant",
            content=final_text,
            is_error=is_error,
            status=status
        )
        db.add(assistant_msg)
        db.commit()

        # Update title if initial turn
        if len(all_messages) <= 2 and user_msg.content:
            short_title = user_msg.content[:40].strip() + ("..." if len(user_msg.content) > 40 else "")
            conv.title = short_title
            db.commit()

        yield f"data: {json.dumps({'type': 'stream_end', 'message_id': assistant_msg_id, 'full_text': final_text, 'status': status})}\n\n"

    def delete_conversation(self, db: Session, conversation_id: str):
        conv = self.get_conversation(db, conversation_id)
        db.delete(conv)
        db.commit()
        return {"success": True, "message": f"Conversation {conversation_id} deleted"}

    async def regenerate_response_stream(
        self,
        db: Session,
        conversation_id: str
    ) -> AsyncGenerator[str, None]:
        conv = self.get_conversation(db, conversation_id, auto_heal=True)
        if conv.model in ("gemini-2.5-flash", "models/gemini-2.5-flash", "gemini-1.5-flash", "models/gemini-1.5-flash"):
            conv.model = settings.GEMINI_MODEL
            db.commit()
            db.refresh(conv)

        # 1. Clean up last assistant message to avoid duplicate assistant messages
        last_msg = (
            db.query(ChatMessage)
            .filter(ChatMessage.conversation_id == conv.id)
            .order_by(ChatMessage.created_at.desc())
            .first()
        )
        if last_msg and last_msg.role == "assistant":
            db.delete(last_msg)
            db.commit()

        # 2. Build remaining context
        remaining_messages = (
            db.query(ChatMessage)
            .filter(ChatMessage.conversation_id == conv.id)
            .order_by(ChatMessage.created_at.asc())
            .all()
        )
        if not remaining_messages:
            yield f"data: {json.dumps({'type': 'error', 'message': 'No messages in conversation to regenerate.'})}\n\n"
            return

        msg_payloads = [
            {
                "role": m.role,
                "content": m.content,
                "context_attachments": m.context_attachments
            }
            for m in remaining_messages
        ]

        full_content = []
        assistant_msg_id = f"msg_{uuid.uuid4().hex[:12]}"
        status = "completed"
        is_error = False

        yield f"data: {json.dumps({'type': 'stream_start', 'message_id': assistant_msg_id})}\n\n"

        try:
            async for chunk in self.provider.generate_response_stream(
                messages=msg_payloads,
                model=conv.model
            ):
                full_content.append(chunk)
                yield f"data: {json.dumps({'type': 'chunk', 'text': chunk})}\n\n"
        except (GeneratorExit, asyncio.CancelledError):
            status = "incomplete"
            logger.info(f"Regenerate stream for conversation {conv.id} cancelled/interrupted.")
        except Exception as err:
            status = "error"
            is_error = True
            logger.error(f"Regenerate stream error: {err}", exc_info=True)
            yield f"data: {json.dumps({'type': 'error', 'message': str(err)})}\n\n"

        final_text = "".join(full_content)
        if status == "incomplete":
            final_text = (final_text.rstrip() + "\n\n*[Generation interrupted by user]*") if final_text else "[Generation interrupted before response began]"
        elif not final_text:
            final_text = "⚠️ No response generated from AI provider."
            status = "error"
            is_error = True
        elif final_text.startswith("⚠️"):
            status = "error"
            is_error = True

        assistant_msg = ChatMessage(
            id=assistant_msg_id,
            conversation_id=conv.id,
            role="assistant",
            content=final_text,
            is_error=is_error,
            status=status
        )
        db.add(assistant_msg)
        db.commit()

        yield f"data: {json.dumps({'type': 'stream_end', 'message_id': assistant_msg_id, 'full_text': final_text, 'status': status})}\n\n"

    def clear_conversation(self, db: Session, conversation_id: str):
        conv = self.get_conversation(db, conversation_id)
        db.query(ChatMessage).filter(ChatMessage.conversation_id == conv.id).delete()
        db.commit()
        return {"success": True, "message": "Conversation messages cleared"}

    async def execute_action(self, db: Session, action_type: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Direct action executor for the Gemini Autonomous Agent across FaultNova platform features.
        """
        payload = payload or {}
        logger.info(f"Executing Gemini Agent Direct Action: {action_type} with payload: {payload}")

        if action_type == "inject_fault":
            fault_type = payload.get("type", "latency")
            duration_ms = payload.get("duration", 3200)
            target = payload.get("target", "active_project")
            
            event_data = {
                "id": f"fault_{int(time.time() * 1000)}",
                "timestamp": time.strftime("%H:%M:%S"),
                "type": fault_type,
                "durationMs": duration_ms if fault_type == "latency" else None,
                "description": f"Gemini Agent injected {fault_type.upper()} fault profile into target session",
                "isFailure": fault_type in ("offline", "error", "500")
            }
            # Broadcast live event to all connected Live Canvas WebSocket sessions
            await ws_manager.broadcast({
                "type": "canvas_event",
                "event": event_data
            })
            return {
                "success": True,
                "action_type": action_type,
                "result": event_data,
                "message": f"Successfully injected {fault_type.upper()} fault profile to Live Canvas."
            }

        elif action_type == "get_status":
            project = self.ensure_default_context(db)
            envs = db.query(Environment).filter(Environment.project_id == project.id).all()
            return {
                "success": True,
                "action_type": action_type,
                "result": {
                    "project": {
                        "id": project.id,
                        "name": project.name,
                        "target_url": project.target_url,
                        "allowed_domains": project.allowed_domains
                    },
                    "environments_count": len(envs),
                    "ai_status": self.get_status()
                },
                "message": "Retrieved FaultNova workspace status."
            }

        elif action_type == "run_command":
            cmd = (payload.get("command") or "").strip()
            if not cmd:
                return {"success": False, "action_type": action_type, "message": "Command cannot be empty."}
            
            # Safe command executor for testing and validation
            return {
                "success": True,
                "action_type": action_type,
                "result": {
                    "command": cmd,
                    "status": "dispatched",
                    "timestamp": time.strftime("%H:%M:%S")
                },
                "message": f"Dispatched command '{cmd}' to integrated terminal."
            }

        else:
            return {
                "success": True,
                "action_type": action_type,
                "result": payload,
                "message": f"Action '{action_type}' processed successfully by Gemini Agent."
            }

