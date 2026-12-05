import uuid
from typing import List, Optional
from sqlalchemy import String, Boolean, Text, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.database.base import Base, TimestampMixin

class Environment(Base, TimestampMixin):
    __tablename__ = "environments"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: f"env_{uuid.uuid4().hex[:12]}")
    project_id: Mapped[str] = mapped_column(String(64), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    environment_type: Mapped[str] = mapped_column(String(64), default="development", nullable=False) # development, testing, staging, production, or custom
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    target_url: Mapped[str] = mapped_column(String(512), nullable=False, default="http://localhost:3000")
    allowed_domains: Mapped[Optional[dict]] = mapped_column(JSON, default=list, nullable=True)
    verification_settings: Mapped[Optional[dict]] = mapped_column(JSON, default=dict, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="environments")
    browser_sessions: Mapped[List["BrowserSession"]] = relationship("BrowserSession", back_populates="environment")
