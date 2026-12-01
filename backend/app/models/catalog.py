"""Catálogo: géneros, títulos (películas/series), temporadas y episodios."""

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.interaction import WatchlistItem, WatchProgress

# Relación muchos-a-muchos entre títulos y géneros.
title_genres = Table(
    "title_genres",
    Base.metadata,
    Column("title_id", ForeignKey("titles.id", ondelete="CASCADE"), primary_key=True),
    Column("genre_id", ForeignKey("genres.id", ondelete="CASCADE"), primary_key=True),
)


class Genre(Base):
    __tablename__ = "genres"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)

    titles: Mapped[list["Title"]] = relationship(
        secondary=title_genres, back_populates="genres"
    )


class Title(Base):
    """Una película o una serie del catálogo."""

    __tablename__ = "titles"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    original_name: Mapped[str | None] = mapped_column(String(200))
    synopsis: Mapped[str] = mapped_column(Text, default="", nullable=False)
    type: Mapped[str] = mapped_column(String(16), index=True, nullable=False)  # movie | series
    release_year: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    maturity_rating: Mapped[str] = mapped_column(String(10), default="TP", nullable=False)
    runtime_minutes: Mapped[int | None] = mapped_column(Integer)
    poster_url: Mapped[str] = mapped_column(String(500), nullable=False)
    backdrop_url: Mapped[str | None] = mapped_column(String(500))
    trailer_url: Mapped[str | None] = mapped_column(String(500))
    video_url: Mapped[str | None] = mapped_column(String(500))
    imdb_rating: Mapped[float | None] = mapped_column(Float)
    director: Mapped[str | None] = mapped_column(String(200))
    cast: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    country: Mapped[str | None] = mapped_column(String(80))
    is_featured: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    genres: Mapped[list[Genre]] = relationship(
        secondary=title_genres, back_populates="titles", order_by="Genre.name"
    )
    seasons: Mapped[list["Season"]] = relationship(
        back_populates="title", cascade="all, delete-orphan", order_by="Season.number"
    )
    watchlist_items: Mapped[list["WatchlistItem"]] = relationship(
        back_populates="title", cascade="all, delete-orphan"
    )
    progress_entries: Mapped[list["WatchProgress"]] = relationship(
        back_populates="title", cascade="all, delete-orphan"
    )


class Season(Base):
    __tablename__ = "seasons"
    __table_args__ = (UniqueConstraint("title_id", "number", name="uq_seasons_title_number"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    title_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("titles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    number: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    synopsis: Mapped[str] = mapped_column(Text, default="", nullable=False)
    poster_url: Mapped[str | None] = mapped_column(String(500))

    title: Mapped["Title"] = relationship(back_populates="seasons")
    episodes: Mapped[list["Episode"]] = relationship(
        back_populates="season", cascade="all, delete-orphan", order_by="Episode.number"
    )


class Episode(Base):
    __tablename__ = "episodes"
    __table_args__ = (UniqueConstraint("season_id", "number", name="uq_episodes_season_number"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    season_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("seasons.id", ondelete="CASCADE"), nullable=False, index=True
    )
    number: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    synopsis: Mapped[str] = mapped_column(Text, default="", nullable=False)
    runtime_minutes: Mapped[int | None] = mapped_column(Integer)
    still_url: Mapped[str | None] = mapped_column(String(500))
    video_url: Mapped[str | None] = mapped_column(String(500))
    release_date: Mapped[date | None] = mapped_column(Date)

    season: Mapped["Season"] = relationship(back_populates="episodes")
