import uuid
from datetime import datetime
from typing import List, Optional
from sqlalchemy import String, Boolean, Integer, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.database.base import Base, TimestampMixin


class ExplorationRun(Base, TimestampMixin):
    __tablename__ = "exploration_runs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: f"expl_{uuid.uuid4().hex[:12]}")
    session_id: Mapped[str] = mapped_column(String(64), ForeignKey("browser_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    project_id: Mapped[str] = mapped_column(String(64), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)

    start_url: Mapped[str] = mapped_column(String(512), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="running", nullable=False, index=True)

    max_pages: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    max_depth: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    max_interactions_per_page: Mapped[int] = mapped_column(Integer, default=6, nullable=False)
    safe_mode: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    pages_visited: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    elements_discovered: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    interactions_executed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    interactions_skipped: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    errors_detected: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    visited_urls: Mapped[Optional[list]] = mapped_column(JSON, default=list, nullable=True)
    summary: Mapped[Optional[dict]] = mapped_column(JSON, default=dict, nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    session: Mapped["BrowserSession"] = relationship("BrowserSession", back_populates="exploration_runs")
    steps: Mapped[List["ExplorationStep"]] = relationship(
        "ExplorationStep",
        back_populates="run",
        cascade="all, delete-orphan",
        order_by="ExplorationStep.step_order",
    )


class ExplorationStep(Base, TimestampMixin):
    __tablename__ = "exploration_steps"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: f"step_{uuid.uuid4().hex[:12]}")
    run_id: Mapped[str] = mapped_column(String(64), ForeignKey("exploration_runs.id", ondelete="CASCADE"), nullable=False, index=True)

    step_order: Mapped[int] = mapped_column(Integer, nullable=False)
    depth: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    action_type: Mapped[str] = mapped_column(String(32), nullable=False)  # navigate, scan, click, input_probe, blocked, error
    page_url: Mapped[str] = mapped_column(String(512), nullable=False)
    target_selector: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    target_label: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    outcome: Mapped[str] = mapped_column(String(32), nullable=False)  # success, blocked_safety, blocked_ssrf, skipped, failed

    http_status: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    resulting_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    page_title: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    duration_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    details: Mapped[Optional[dict]] = mapped_column(JSON, default=dict, nullable=True)

    # Relationships
    run: Mapped["ExplorationRun"] = relationship("ExplorationRun", back_populates="steps")
