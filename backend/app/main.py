"""Punto de entrada de la API de NClone."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1.router import api_router
from app.core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.MEDIA_DIR.mkdir(parents=True, exist_ok=True)

    if settings.AUTO_CREATE_TABLES or settings.SEED_ON_START:
        # Importa los modelos para registrarlos en Base.metadata.
        import app.models  # noqa: F401
        from app.db.base import Base
        from app.db.session import SessionLocal, engine

        if settings.AUTO_CREATE_TABLES:
            Base.metadata.create_all(bind=engine)

        if settings.SEED_ON_START:
            from app.db.seed import seed_database

            with SessionLocal() as db:
                seed_database(db)

    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.PROJECT_NAME,
        description=settings.PROJECT_DESCRIPTION,
        version=settings.VERSION,
        lifespan=lifespan,
        openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["Content-Range", "Accept-Ranges", "Content-Length"],
    )

    settings.MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    app.mount(
        settings.MEDIA_URL,
        StaticFiles(directory=settings.MEDIA_DIR),
        name="media",
    )

    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    @app.get("/", tags=["raíz"])
    def read_root() -> dict[str, str]:
        return {
            "name": settings.PROJECT_NAME,
            "version": settings.VERSION,
            "docs": "/docs",
            "health": f"{settings.API_V1_PREFIX}/health",
        }

    return app


app = create_app()
