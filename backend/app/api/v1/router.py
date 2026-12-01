"""Router principal de la API v1."""

from fastapi import APIRouter

from app.api.v1.endpoints import admin, auth, catalog, profiles, progress, watchlist
from app.schemas.common import Message

api_router = APIRouter()


@api_router.get("/health", response_model=Message, tags=["salud"])
def health_check() -> Message:
    return Message(detail="ok")


api_router.include_router(auth.router)
api_router.include_router(profiles.router)
api_router.include_router(catalog.router)
api_router.include_router(watchlist.router)
api_router.include_router(progress.router)
api_router.include_router(admin.router)
