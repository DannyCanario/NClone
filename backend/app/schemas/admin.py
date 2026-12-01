"""Esquemas de administración (creación y edición de contenido)."""

import uuid
from datetime import date

from pydantic import BaseModel, Field

from app.schemas.catalog import TitleType


class GenreCreate(BaseModel):
    name: str = Field(min_length=1, max_length=60)


class GenreUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=60)


class TitleCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    original_name: str | None = Field(default=None, max_length=200)
    slug: str | None = Field(default=None, max_length=160)
    synopsis: str = ""
    type: TitleType
    release_year: int = Field(ge=1888, le=2100)
    maturity_rating: str = Field(default="TP", max_length=10)
    runtime_minutes: int | None = Field(default=None, ge=1)
    poster_url: str = Field(min_length=1, max_length=500)
    backdrop_url: str | None = Field(default=None, max_length=500)
    trailer_url: str | None = Field(default=None, max_length=500)
    video_url: str | None = Field(default=None, max_length=500)
    imdb_rating: float | None = Field(default=None, ge=0, le=10)
    director: str | None = Field(default=None, max_length=200)
    cast: list[str] = Field(default_factory=list)
    country: str | None = Field(default=None, max_length=80)
    is_featured: bool = False
    genre_ids: list[uuid.UUID] = Field(default_factory=list)


class TitleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    original_name: str | None = Field(default=None, max_length=200)
    slug: str | None = Field(default=None, max_length=160)
    synopsis: str | None = None
    type: TitleType | None = None
    release_year: int | None = Field(default=None, ge=1888, le=2100)
    maturity_rating: str | None = Field(default=None, max_length=10)
    runtime_minutes: int | None = Field(default=None, ge=1)
    poster_url: str | None = Field(default=None, min_length=1, max_length=500)
    backdrop_url: str | None = Field(default=None, max_length=500)
    trailer_url: str | None = Field(default=None, max_length=500)
    video_url: str | None = Field(default=None, max_length=500)
    imdb_rating: float | None = Field(default=None, ge=0, le=10)
    director: str | None = Field(default=None, max_length=200)
    cast: list[str] | None = None
    country: str | None = Field(default=None, max_length=80)
    is_featured: bool | None = None
    genre_ids: list[uuid.UUID] | None = None


class SeasonCreate(BaseModel):
    number: int = Field(ge=1)
    name: str | None = Field(default=None, max_length=200)
    synopsis: str = ""
    poster_url: str | None = Field(default=None, max_length=500)


class SeasonUpdate(BaseModel):
    number: int | None = Field(default=None, ge=1)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    synopsis: str | None = None
    poster_url: str | None = Field(default=None, max_length=500)


class EpisodeCreate(BaseModel):
    number: int = Field(ge=1)
    name: str = Field(min_length=1, max_length=200)
    synopsis: str = ""
    runtime_minutes: int | None = Field(default=None, ge=1)
    still_url: str | None = Field(default=None, max_length=500)
    video_url: str | None = Field(default=None, max_length=500)
    release_date: date | None = None


class EpisodeUpdate(BaseModel):
    number: int | None = Field(default=None, ge=1)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    synopsis: str | None = None
    runtime_minutes: int | None = Field(default=None, ge=1)
    still_url: str | None = Field(default=None, max_length=500)
    video_url: str | None = Field(default=None, max_length=500)
    release_date: date | None = None
