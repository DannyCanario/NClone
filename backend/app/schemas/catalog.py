"""Esquemas del catálogo: títulos, temporadas, episodios y secciones de la home."""

import uuid
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel

TitleType = Literal["movie", "series"]


class GenreOut(ORMModel):
    id: uuid.UUID
    name: str
    slug: str


class EpisodeOut(ORMModel):
    id: uuid.UUID
    season_id: uuid.UUID
    number: int
    name: str
    synopsis: str
    runtime_minutes: int | None
    still_url: str | None
    video_url: str | None
    release_date: date | None


class SeasonOut(ORMModel):
    id: uuid.UUID
    title_id: uuid.UUID
    number: int
    name: str
    synopsis: str
    poster_url: str | None
    episodes: list[EpisodeOut] = Field(default_factory=list)


class TitleCard(ORMModel):
    id: uuid.UUID
    slug: str
    name: str
    type: TitleType
    release_year: int
    maturity_rating: str
    runtime_minutes: int | None
    poster_url: str
    backdrop_url: str | None
    imdb_rating: float | None
    is_featured: bool
    genres: list[GenreOut] = Field(default_factory=list)


class TitleDetail(TitleCard):
    original_name: str | None
    synopsis: str
    trailer_url: str | None
    video_url: str | None
    director: str | None
    cast: list[str] = Field(default_factory=list)
    country: str | None
    seasons: list[SeasonOut] = Field(default_factory=list)


class HomeRow(BaseModel):
    key: str
    title: str
    items: list[TitleCard] = Field(default_factory=list)


class ContinueWatchingItem(BaseModel):
    title: TitleCard
    episode: EpisodeOut | None = None
    position_seconds: float
    duration_seconds: float
    percent: float
    updated_at: datetime


class HomeOut(BaseModel):
    featured: list[TitleCard] = Field(default_factory=list)
    continue_watching: list[ContinueWatchingItem] = Field(default_factory=list)
    rows: list[HomeRow] = Field(default_factory=list)
