"""Endpoints de perfiles del usuario autenticado."""

import uuid

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import func, select

from app.core.deps import CurrentUser, DbSession
from app.models import Profile
from app.schemas.profile import ProfileCreate, ProfileOut, ProfileUpdate

router = APIRouter(prefix="/profiles", tags=["perfiles"])

MAX_PROFILES = 5


def _get_owned_profile(db: DbSession, user_id: uuid.UUID, profile_id: uuid.UUID) -> Profile:
    profile = db.get(Profile, profile_id)
    if profile is None or profile.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Perfil no encontrado"
        )
    return profile


@router.get("", response_model=list[ProfileOut])
def list_profiles(db: DbSession, current_user: CurrentUser) -> list[Profile]:
    return list(
        db.scalars(
            select(Profile)
            .where(Profile.user_id == current_user.id)
            .order_by(Profile.created_at.asc())
        ).all()
    )


@router.post("", response_model=ProfileOut, status_code=status.HTTP_201_CREATED)
def create_profile(
    payload: ProfileCreate, db: DbSession, current_user: CurrentUser
) -> Profile:
    count = db.scalar(
        select(func.count(Profile.id)).where(Profile.user_id == current_user.id)
    )
    if (count or 0) >= MAX_PROFILES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cada cuenta puede tener como máximo {MAX_PROFILES} perfiles",
        )
    if db.scalar(
        select(Profile.id).where(
            Profile.user_id == current_user.id, Profile.name == payload.name
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un perfil con ese nombre",
        )
    profile = Profile(user_id=current_user.id, **payload.model_dump())
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.patch("/{profile_id}", response_model=ProfileOut)
def update_profile(
    profile_id: uuid.UUID,
    payload: ProfileUpdate,
    db: DbSession,
    current_user: CurrentUser,
) -> Profile:
    profile = _get_owned_profile(db, current_user.id, profile_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(profile, field, value)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


@router.delete("/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile(
    profile_id: uuid.UUID, db: DbSession, current_user: CurrentUser
) -> Response:
    profile = _get_owned_profile(db, current_user.id, profile_id)
    count = db.scalar(
        select(func.count(Profile.id)).where(Profile.user_id == current_user.id)
    )
    if (count or 0) <= 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puedes eliminar tu único perfil",
        )
    db.delete(profile)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
