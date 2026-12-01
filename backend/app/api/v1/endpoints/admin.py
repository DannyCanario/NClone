"""Endpoints de administración de contenido (solo superusuarios)."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.deps import DbSession, get_current_superuser
from app.models import Episode, Genre, Season, Title
from app.schemas.admin import (
    EpisodeCreate,
    EpisodeUpdate,
    GenreCreate,
    GenreUpdate,
    SeasonCreate,
    SeasonUpdate,
    TitleCreate,
    TitleUpdate,
)
from app.schemas.catalog import EpisodeOut, GenreOut, SeasonOut, TitleDetail
from app.utils.slugs import generate_unique_slug, slugify

router = APIRouter(
    prefix="/admin",
    tags=["administración"],
    dependencies=[Depends(get_current_superuser)],
)


def _title_detail(db: DbSession, title_id: uuid.UUID) -> Title:
    title = db.scalar(
        select(Title)
        .options(
            selectinload(Title.genres),
            selectinload(Title.seasons).selectinload(Season.episodes),
        )
        .where(Title.id == title_id)
    )
    if title is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Título no encontrado"
        )
    return title


# --------------------------------------------------------------------------- #
# Géneros
# --------------------------------------------------------------------------- #


@router.post("/genres", response_model=GenreOut, status_code=status.HTTP_201_CREATED)
def create_genre(payload: GenreCreate, db: DbSession) -> Genre:
    if db.scalar(select(Genre.id).where(Genre.name == payload.name)) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Ese género ya existe"
        )
    genre = Genre(name=payload.name, slug=generate_unique_slug(db, Genre, payload.name))
    db.add(genre)
    db.commit()
    db.refresh(genre)
    return genre


@router.patch("/genres/{genre_id}", response_model=GenreOut)
def update_genre(genre_id: uuid.UUID, payload: GenreUpdate, db: DbSession) -> Genre:
    genre = db.get(Genre, genre_id)
    if genre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Género no encontrado"
        )
    genre.name = payload.name
    genre.slug = generate_unique_slug(db, Genre, payload.name, exclude_id=genre.id)
    db.add(genre)
    db.commit()
    db.refresh(genre)
    return genre


@router.delete("/genres/{genre_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_genre(genre_id: uuid.UUID, db: DbSession) -> Response:
    genre = db.get(Genre, genre_id)
    if genre is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Género no encontrado"
        )
    db.delete(genre)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Títulos
# --------------------------------------------------------------------------- #


def _load_genres(db: DbSession, genre_ids: list[uuid.UUID]) -> list[Genre]:
    if not genre_ids:
        return []
    genres = list(db.scalars(select(Genre).where(Genre.id.in_(genre_ids))).all())
    if len(genres) != len(set(genre_ids)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uno o más géneros no existen",
        )
    return genres


@router.post("/titles", response_model=TitleDetail, status_code=status.HTTP_201_CREATED)
def create_title(payload: TitleCreate, db: DbSession) -> Title:
    genres = _load_genres(db, payload.genre_ids)

    if payload.slug:
        slug = slugify(payload.slug)
        if db.scalar(select(Title.id).where(Title.slug == slug)) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Ese slug ya está en uso"
            )
    else:
        slug = generate_unique_slug(db, Title, payload.name)

    data = payload.model_dump(exclude={"slug", "genre_ids"})
    title = Title(slug=slug, **data)
    title.genres = genres
    db.add(title)
    db.commit()
    return _title_detail(db, title.id)


@router.patch("/titles/{title_id}", response_model=TitleDetail)
def update_title(
    title_id: uuid.UUID, payload: TitleUpdate, db: DbSession
) -> Title:
    title = db.get(Title, title_id)
    if title is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Título no encontrado"
        )

    data = payload.model_dump(exclude_unset=True)
    genre_ids = data.pop("genre_ids", None)

    if data.get("slug"):
        slug = slugify(data["slug"])
        exists = db.scalar(
            select(Title.id).where(Title.slug == slug, Title.id != title.id)
        )
        if exists:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Ese slug ya está en uso"
            )
        title.slug = slug
    elif data.get("name"):
        title.slug = generate_unique_slug(db, Title, data["name"], exclude_id=title.id)
    data.pop("slug", None)

    for field, value in data.items():
        setattr(title, field, value)

    if genre_ids is not None:
        title.genres = _load_genres(db, genre_ids)

    db.add(title)
    db.commit()
    return _title_detail(db, title.id)


@router.delete("/titles/{title_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_title(title_id: uuid.UUID, db: DbSession) -> Response:
    title = db.get(Title, title_id)
    if title is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Título no encontrado"
        )
    db.delete(title)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Temporadas
# --------------------------------------------------------------------------- #


@router.post(
    "/titles/{title_id}/seasons",
    response_model=SeasonOut,
    status_code=status.HTTP_201_CREATED,
)
def create_season(
    title_id: uuid.UUID, payload: SeasonCreate, db: DbSession
) -> Season:
    title = db.get(Title, title_id)
    if title is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Título no encontrado"
        )
    if title.type != "series":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Solo las series pueden tener temporadas",
        )
    if db.scalar(
        select(Season.id).where(
            Season.title_id == title.id, Season.number == payload.number
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una temporada con ese número",
        )
    season = Season(
        title_id=title.id,
        number=payload.number,
        name=payload.name or f"Temporada {payload.number}",
        synopsis=payload.synopsis,
        poster_url=payload.poster_url,
    )
    db.add(season)
    db.commit()
    db.refresh(season)
    return season


@router.patch("/seasons/{season_id}", response_model=SeasonOut)
def update_season(season_id: uuid.UUID, payload: SeasonUpdate, db: DbSession) -> Season:
    season = db.get(Season, season_id)
    if season is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Temporada no encontrada"
        )
    data = payload.model_dump(exclude_unset=True)
    if "number" in data and data["number"] != season.number:
        if db.scalar(
            select(Season.id).where(
                Season.title_id == season.title_id,
                Season.number == data["number"],
                Season.id != season.id,
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe una temporada con ese número",
            )
    for field, value in data.items():
        setattr(season, field, value)
    db.add(season)
    db.commit()
    db.refresh(season)
    return season


@router.delete("/seasons/{season_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_season(season_id: uuid.UUID, db: DbSession) -> Response:
    season = db.get(Season, season_id)
    if season is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Temporada no encontrada"
        )
    db.delete(season)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Episodios
# --------------------------------------------------------------------------- #


@router.post(
    "/seasons/{season_id}/episodes",
    response_model=EpisodeOut,
    status_code=status.HTTP_201_CREATED,
)
def create_episode(
    season_id: uuid.UUID, payload: EpisodeCreate, db: DbSession
) -> Episode:
    season = db.get(Season, season_id)
    if season is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Temporada no encontrada"
        )
    if db.scalar(
        select(Episode.id).where(
            Episode.season_id == season.id, Episode.number == payload.number
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un episodio con ese número",
        )
    episode = Episode(season_id=season.id, **payload.model_dump())
    db.add(episode)
    db.commit()
    db.refresh(episode)
    return episode


@router.patch("/episodes/{episode_id}", response_model=EpisodeOut)
def update_episode(
    episode_id: uuid.UUID, payload: EpisodeUpdate, db: DbSession
) -> Episode:
    episode = db.get(Episode, episode_id)
    if episode is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Episodio no encontrado"
        )
    data = payload.model_dump(exclude_unset=True)
    if "number" in data and data["number"] != episode.number:
        if db.scalar(
            select(Episode.id).where(
                Episode.season_id == episode.season_id,
                Episode.number == data["number"],
                Episode.id != episode.id,
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe un episodio con ese número",
            )
    for field, value in data.items():
        setattr(episode, field, value)
    db.add(episode)
    db.commit()
    db.refresh(episode)
    return episode


@router.delete("/episodes/{episode_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_episode(episode_id: uuid.UUID, db: DbSession) -> Response:
    episode = db.get(Episode, episode_id)
    if episode is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Episodio no encontrado"
        )
    db.delete(episode)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
