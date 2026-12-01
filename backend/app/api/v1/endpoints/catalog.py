"""Endpoints públicos del catálogo."""

from typing import Literal

from fastapi import APIRouter, HTTPException, Query, status

from app.core.deps import ActiveProfile, DbSession
from app.models import Genre, Title
from app.schemas.catalog import GenreOut, HomeOut, TitleCard, TitleDetail, TitleType
from app.schemas.common import Page
from app.services import catalog_service

router = APIRouter(tags=["catálogo"])


@router.get("/genres", response_model=list[GenreOut])
def list_genres(db: DbSession) -> list[Genre]:
    return catalog_service.list_genres(db)


@router.get("/titles", response_model=Page[TitleCard])
def list_titles(
    db: DbSession,
    query: str | None = Query(default=None, min_length=1, max_length=100),
    type: TitleType | None = None,
    genre: str | None = Query(default=None, max_length=80),
    sort: Literal["recent", "rating", "az"] = "recent",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
) -> Page[TitleCard]:
    items, total = catalog_service.list_titles(
        db,
        query=query,
        title_type=type,
        genre_slug=genre,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    return Page(
        items=[TitleCard.model_validate(title) for title in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/titles/home", response_model=HomeOut)
def get_home(db: DbSession, profile: ActiveProfile) -> HomeOut:
    """Secciones de la página de inicio para el perfil activo."""
    return catalog_service.build_home(db, profile.id)


@router.get("/titles/{slug}", response_model=TitleDetail)
def get_title(slug: str, db: DbSession) -> Title:
    title = catalog_service.get_title_by_slug(db, slug)
    if title is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Título no encontrado"
        )
    return title
