import uuid
from typing import Optional
from sqlalchemy import String, Boolean, Float, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from backend.app.database.base import Base, TimestampMixin


class DetectedElement(Base, TimestampMixin):
    __tablename__ = "detected_elements"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: f"elem_{uuid.uuid4().hex[:12]}")
    session_id: Mapped[str] = mapped_column(String(64), ForeignKey("browser_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    project_id: Mapped[str] = mapped_column(String(64), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)

    page_url: Mapped[str] = mapped_column(String(512), nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False, index=True)  # button, link, form, input, menu, other_interactive
    tag_name: Mapped[str] = mapped_column(String(32), nullable=False)
    element_type: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    role: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    label: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    selector: Mapped[str] = mapped_column(String(512), nullable=False)
    xpath: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)

    is_visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_required: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    bounding_box: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    attributes: Mapped[Optional[dict]] = mapped_column(JSON, default=dict, nullable=True)
    confidence_score: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)

    # Relationships
    session: Mapped["BrowserSession"] = relationship("BrowserSession", back_populates="detected_elements")
