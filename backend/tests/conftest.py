"""Fixtures compartidas de la API de NClone."""

import os

os.environ["DATABASE_URL"] = "sqlite:///./test_nclone.db"
os.environ["SECRET_KEY"] = "test-secret-key"
os.environ["AUTO_CREATE_TABLES"] = "false"
os.environ["SEED_ON_START"] = "false"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

import app.models  # noqa: F401  (registra los modelos en Base.metadata)
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.main import app
from app.models import Episode, Genre, Season, Title, User

API = "/api/v1"


@pytest.fixture(autouse=True)
def _database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db():
    with SessionLocal() as session:
        yield session


def register(client: TestClient, email: str = "user@example.com") -> dict:
    response = client.post(
        f"{API}/auth/register",
        json={
            "email": email,
            "password": "Password123",
            "full_name": "Usuario Test",
        },
    )
    assert response.status_code == 201, response.text
    tokens = response.json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    profiles = client.get(f"{API}/profiles", headers=headers).json()
    return {
        "tokens": tokens,
        "headers": headers,
        "profile": profiles[0],
        "profile_headers": {**headers, "X-Profile-Id": profiles[0]["id"]},
    }


@pytest.fixture
def auth(client):
    return register(client)


@pytest.fixture
def catalog(db):
    """Catálogo mínimo: una película, una serie con dos episodios y géneros."""
    scifi = Genre(name="Ciencia ficción", slug="ciencia-ficcion")
    drama = Genre(name="Drama", slug="drama")
    db.add_all([scifi, drama])
    db.flush()

    movie = Title(
        slug="pelicula-test",
        name="Película Test",
        synopsis="Una película de prueba.",
        type="movie",
        release_year=2024,
        maturity_rating="16+",
        runtime_minutes=120,
        poster_url="/media/posters/test.svg",
        backdrop_url="/media/backdrops/test.svg",
        video_url="https://example.com/movie.mp4",
        imdb_rating=8.0,
        is_featured=True,
        genres=[scifi],
    )
    series = Title(
        slug="serie-test",
        name="Serie Test",
        synopsis="Una serie de prueba.",
        type="series",
        release_year=2025,
        maturity_rating="18+",
        poster_url="/media/posters/test-series.svg",
        imdb_rating=9.0,
        genres=[drama],
    )
    db.add_all([movie, series])
    db.flush()

    season = Season(
        title_id=series.id,
        number=1,
        name="Temporada 1",
        synopsis="",
    )
    db.add(season)
    db.flush()
    episodes = [
        Episode(
            season_id=season.id,
            number=number,
            name=f"Episodio {number}",
            synopsis="",
            video_url="https://example.com/episode.mp4",
        )
        for number in (1, 2)
    ]
    db.add_all(episodes)
    db.commit()

    return {
        "movie": movie,
        "series": series,
        "season": season,
        "episodes": episodes,
        "genres": [scifi, drama],
    }


@pytest.fixture
def admin_auth(client, db):
    account = register(client, email="admin@example.com")
    user = db.scalar(select(User).where(User.email == "admin@example.com"))
    assert user is not None
    user.is_superuser = True
    db.add(user)
    db.commit()
    return account
