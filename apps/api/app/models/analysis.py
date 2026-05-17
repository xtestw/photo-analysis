import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.db import Base


class Analysis(Base):
    __tablename__ = "analyses"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("sessions.id"))
    status: Mapped[str] = mapped_column(String(20), default="completed")
    scene: Mapped[str] = mapped_column(String(32))
    scene_source: Mapped[str] = mapped_column(String(16))
    scene_confidence: Mapped[float] = mapped_column(Float)
    params: Mapped[dict] = mapped_column(JSON)
    suggestions: Mapped[dict] = mapped_column(JSON)
    interpretation: Mapped[str] = mapped_column(String(2048))
    exif_raw: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    image_key: Mapped[str] = mapped_column(String(512))
    thumb_key: Mapped[str] = mapped_column(String(512))
    partial: Mapped[bool] = mapped_column(Boolean, default=False)
    reference_profile: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    shoot_plan: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    shoot_context: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    session = relationship("Session", back_populates="analyses")
