"""Configuración central de la aplicación basada en variables de entorno."""

from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Settings de NClone. Se leen de variables de entorno o de un archivo .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    PROJECT_NAME: str = "NClone"
    PROJECT_DESCRIPTION: str = "Plataforma de streaming de películas y series"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"

    # Seguridad
    SECRET_KEY: str = "dev-insecure-secret-change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 14

    # Base de datos
    DATABASE_URL: str = "postgresql+psycopg://nclone:nclone@localhost:5432/nclone"

    # CORS
    BACKEND_CORS_ORIGINS: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Medios (pósters, backdrops, vídeos locales)
    MEDIA_DIR: Path = BASE_DIR / "media"
    MEDIA_URL: str = "/media"

    # Ciclo de vida de la base de datos
    AUTO_CREATE_TABLES: bool = True
    SEED_ON_START: bool = False

    # Credenciales del seed de demostración
    SEED_ADMIN_EMAIL: str = "admin@nclone.dev"
    SEED_ADMIN_PASSWORD: str = "Admin1234!"
    SEED_DEMO_EMAIL: str = "demo@nclone.dev"
    SEED_DEMO_PASSWORD: str = "Demo1234!"

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @field_validator("MEDIA_DIR", mode="after")
    @classmethod
    def _resolve_media_dir(cls, value: Path) -> Path:
        return value if value.is_absolute() else (BASE_DIR / value).resolve()

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
