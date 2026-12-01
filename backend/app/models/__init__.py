"""Importa todos los modelos para que SQLAlchemy los registre en Base.metadata."""

from app.models.catalog import Episode, Genre, Season, Title, title_genres
from app.models.interaction import WatchlistItem, WatchProgress
from app.models.profile import Profile
from app.models.token import RefreshToken
from app.models.user import User

__all__ = [
    "Episode",
    "Genre",
    "Profile",
    "RefreshToken",
    "Season",
    "Title",
    "User",
    "WatchlistItem",
    "WatchProgress",
    "title_genres",
]
