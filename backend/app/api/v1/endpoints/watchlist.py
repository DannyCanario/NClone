"""Endpoints de "Mi lista" para el perfil activo."""

import uuid

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import delete, select
from sqlalchemy.orm import selectinload

from app.core.deps import ActiveProfile, DbSession
from app.models import Title, WatchlistItem
from app.schemas.catalog import TitleCard
from app.schemas.interaction import WatchlistStatus

router = APIRouter(prefix="/watchlist", tags=["mi lista"])


@router.get("", response_model=list[TitleCard])
def get_watchlist(db: DbSession, profile: ActiveProfile) -> list[TitleCard]:
    items = db.scalars(
        select(WatchlistItem)
        .options(selectinload(WatchlistItem.title).selectinload(Title.genres))
        .where(WatchlistItem.profile_id == profile.id)
        .order_by(WatchlistItem.created_at.desc())
    ).all()
    return [TitleCard.model_validate(item.title) for item in items]


@router.get("/ids", response_model=list[uuid.UUID])
def get_watchlist_ids(db: DbSession, profile: ActiveProfile) -> list[uuid.UUID]:
    return list(
        db.scalars(
            select(WatchlistItem.title_id).where(WatchlistItem.profile_id == profile.id)
        ).all()
    )


@router.post("/{title_id}", response_model=WatchlistStatus, status_code=status.HTTP_201_CREATED)
def add_to_watchlist(
    title_id: uuid.UUID, db: DbSession, profile: ActiveProfile
) -> WatchlistStatus:
    if db.get(Title, title_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Título no encontrado"
        )
    existing = db.scalar(
        select(WatchlistItem).where(
            WatchlistItem.profile_id == profile.id,
            WatchlistItem.title_id == title_id,
        )
    )
    if existing is None:
        db.add(WatchlistItem(profile_id=profile.id, title_id=title_id))
        db.commit()
    return WatchlistStatus(in_watchlist=True, detail="Añadido a Mi lista")


@router.delete("/{title_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_from_watchlist(
    title_id: uuid.UUID, db: DbSession, profile: ActiveProfile
) -> Response:
    db.execute(
        delete(WatchlistItem).where(
            WatchlistItem.profile_id == profile.id,
            WatchlistItem.title_id == title_id,
        )
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
