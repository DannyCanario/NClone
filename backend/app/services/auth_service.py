"""Lógica de autenticación: credenciales, emisión y rotación de tokens."""

import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import (
    REFRESH_TOKEN_TYPE,
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.models import RefreshToken, User
from app.schemas.auth import TokenPair


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = db.scalar(select(User).where(User.email == email.lower().strip()))
    if user is None or not user.is_active:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def issue_token_pair(db: Session, user: User) -> TokenPair:
    """Crea un access token y un refresh token persistido (rotación posterior)."""
    access_token = create_access_token(user.id)
    refresh_token, jti, expires_at = create_refresh_token(user.id)
    db.add(RefreshToken(jti=jti, user_id=user.id, expires_at=expires_at))
    db.commit()
    return TokenPair(access_token=access_token, refresh_token=refresh_token)


def _as_utc(value: datetime) -> datetime:
    return value if value.tzinfo is not None else value.replace(tzinfo=timezone.utc)


def rotate_token_pair(db: Session, refresh_token: str) -> TokenPair:
    """Valida un refresh token, lo revoca y emite un par nuevo."""
    invalid = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Refresh token inválido o expirado",
    )
    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != REFRESH_TOKEN_TYPE:
        raise invalid

    jti = payload.get("jti")
    if not jti:
        raise invalid

    stored = db.scalar(select(RefreshToken).where(RefreshToken.jti == jti))
    if stored is None or stored.revoked:
        raise invalid
    if _as_utc(stored.expires_at) <= datetime.now(timezone.utc):
        raise invalid

    user = db.get(User, stored.user_id)
    if user is None or not user.is_active:
        raise invalid

    stored.revoked = True
    db.add(stored)
    db.commit()
    return issue_token_pair(db, user)


def revoke_refresh_token(db: Session, refresh_token: str) -> bool:
    """Revoca un refresh token. Es idempotente y no revela si existía."""
    payload = decode_token(refresh_token)
    if not payload:
        return False
    jti = payload.get("jti")
    if not jti:
        return False
    stored = db.scalar(select(RefreshToken).where(RefreshToken.jti == jti))
    if stored is None or stored.revoked:
        return False
    stored.revoked = True
    db.add(stored)
    db.commit()
    return True


def get_user_by_id(db: Session, user_id: uuid.UUID) -> User | None:
    return db.get(User, user_id)
