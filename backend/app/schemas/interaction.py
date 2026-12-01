"""Esquemas de Mi lista y progreso de reproducción."""

import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import ORMModel


class WatchlistStatus(ORMModel):
    in_watchlist: bool
    detail: str


class WatchProgressIn(ORMModel):
    title_id: uuid.UUID
    episode_id: uuid.UUID | None = None
    position_seconds: float = Field(ge=0)
    duration_seconds: float = Field(ge=0)


class WatchProgressOut(ORMModel):
    id: uuid.UUID
    title_id: uuid.UUID
    episode_id: uuid.UUID | None
    position_seconds: float
    duration_seconds: float
    completed: bool
    updated_at: datetime
