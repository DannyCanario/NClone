"""Esquemas de perfiles."""

import uuid
from datetime import datetime

from pydantic import Field

from app.schemas.common import ORMModel


class ProfileOut(ORMModel):
    id: uuid.UUID
    name: str
    avatar_color: str
    is_kids: bool
    language: str
    created_at: datetime


class ProfileCreate(ORMModel):
    name: str = Field(min_length=1, max_length=60)
    avatar_color: str = Field(default="#e50914", pattern=r"^#[0-9a-fA-F]{6}$")
    is_kids: bool = False
    language: str = Field(default="es", max_length=8)


class ProfileUpdate(ORMModel):
    name: str | None = Field(default=None, min_length=1, max_length=60)
    avatar_color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    is_kids: bool | None = None
    language: str | None = Field(default=None, max_length=8)
