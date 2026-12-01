"""Perfiles: cada cuenta puede tener hasta varios perfiles independientes."""

import uuid
from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.interaction import WatchlistItem, WatchProgress
    from app.models.user import User


class Profile(Base):
    __tablename__ = "profiles"
    __table_args__ = (UniqueConstraint("user_id", "name", name="uq_profiles_user_name"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(60), nullable=False)
    avatar_color: Mapped[str] = mapped_column(String(16), default="#e50914", nullable=False)
    is_kids: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    language: Mapped[str] = mapped_column(String(8), default="es", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="profiles")
    watchlist: Mapped[list["WatchlistItem"]] = relationship(
        back_populates="profile", cascade="all, delete-orphan"
    )
    progress: Mapped[list["WatchProgress"]] = relationship(
        back_populates="profile", cascade="all, delete-orphan"
    )
