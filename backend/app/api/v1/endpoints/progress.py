"""Endpoints de progreso de reproducción (continuar viendo)."""

import uuid

from fastapi import APIRouter, HTTPException, Query, Response, status
from sqlalchemy import select

from app.core.deps import ActiveProfile, DbSession
from app.models import Episode, Season, Title, WatchProgress
from app.schemas.interaction import WatchProgressIn, WatchProgressOut

router = APIRouter(prefix="/progress", tags=["progreso"])

COMPLETION_THRESHOLD = 0.92


def _find_progress(
    db: DbSession, profile_id: uuid.UUID, title_id: uuid.UUID, episode_id: uuid.UUID | None
) -> WatchProgress | None:
    stmt = select(WatchProgress).where(
        WatchProgress.profile_id == profile_id,
        WatchProgress.title_id == title_id,
    )
    if episode_id is None:
        stmt = stmt.where(WatchProgress.episode_id.is_(None))
    else:
        stmt = stmt.where(WatchProgress.episode_id == episode_id)
    return db.scalar(stmt)


@router.put("", response_model=WatchProgressOut)
def upsert_progress(
    payload: WatchProgressIn, db: DbSession, profile: ActiveProfile
) -> WatchProgress:
    if db.get(Title, payload.title_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Título no encontrado"
        )

    if payload.episode_id is not None:
        episode = db.scalar(
            select(Episode)
            .join(Season, Season.id == Episode.season_id)
            .where(Episode.id == payload.episode_id, Season.title_id == payload.title_id)
        )
        if episode is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El episodio no pertenece a este título",
            )

    row = _find_progress(db, profile.id, payload.title_id, payload.episode_id)
    if row is None:
        row = WatchProgress(
            profile_id=profile.id,
            title_id=payload.title_id,
            episode_id=payload.episode_id,
        )

    row.position_seconds = payload.position_seconds
    row.duration_seconds = payload.duration_seconds
    row.completed = (
        payload.duration_seconds > 0
        and payload.position_seconds / payload.duration_seconds >= COMPLETION_THRESHOLD
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get("/{title_id}", response_model=WatchProgressOut | None)
def get_progress(
    title_id: uuid.UUID,
    db: DbSession,
    profile: ActiveProfile,
    episode_id: uuid.UUID | None = Query(default=None),
) -> WatchProgress | None:
    return _find_progress(db, profile.id, title_id, episode_id)


@router.delete("/{title_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_progress(
    title_id: uuid.UUID,
    db: DbSession,
    profile: ActiveProfile,
    episode_id: uuid.UUID | None = Query(default=None),
) -> Response:
    row = _find_progress(db, profile.id, title_id, episode_id)
    if row is not None:
        db.delete(row)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
