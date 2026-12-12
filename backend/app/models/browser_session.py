import uuid
from datetime import datetime
from typing import List, Optional
from sqlalchemy import String, Boolean, Integer, Text, DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.database.base import Base, TimestampMixin


class BrowserSession(Base, TimestampMixin):
    __tablename__ = "browser_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: f"bsess_{uuid.uuid4().hex[:12]}")
    project_id: Mapped[str] = mapped_column(String(64), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    environment_id: Mapped[Optional[str]] = mapped_column(String(64), ForeignKey("environments.id", ondelete="SET NULL"), nullable=True, index=True)

    target_url: Mapped[str] = mapped_column(String(512), nullable=False)
    final_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    page_title: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    browser_type: Mapped[str] = mapped_column(String(32), default="chromium", nullable=False)
    headless: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="initializing", nullable=False, index=True)

    viewport_width: Mapped[int] = mapped_column(Integer, default=1280, nullable=False)
    viewport_height: Mapped[int] = mapped_column(Integer, default=720, nullable=False)
    timeout_ms: Mapped[int] = mapped_column(Integer, default=30000, nullable=False)

    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    stopped_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    project: Mapped["Project"] = relationship("Project", back_populates="browser_sessions")
    environment: Mapped[Optional["Environment"]] = relationship("Environment", back_populates="browser_sessions")
    detected_elements: Mapped[List["DetectedElement"]] = relationship("DetectedElement", back_populates="session", cascade="all, delete-orphan")
    exploration_runs: Mapped[List["ExplorationRun"]] = relationship("ExplorationRun", back_populates="session", cascade="all, delete-orphan")
