"""Lógica del catálogo: búsqueda, filtros y composición de la home."""

from typing import Literal

from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Genre, Season, Title, WatchProgress
from app.schemas.catalog import (
    ContinueWatchingItem,
    EpisodeOut,
    HomeOut,
    HomeRow,
    TitleCard,
)

SortOption = Literal["recent", "rating", "az"]


def _base_query() -> Select[tuple[Title]]:
    return select(Title).options(selectinload(Title.genres))


def _apply_sort(stmt: Select[tuple[Title]], sort: SortOption) -> Select[tuple[Title]]:
    if sort == "rating":
        return stmt.order_by(Title.imdb_rating.desc().nullslast(), Title.name.asc())
    if sort == "az":
        return stmt.order_by(Title.name.asc())
    # "recent"
    return stmt.order_by(Title.release_year.desc(), Title.created_at.desc())


def list_titles(
    db: Session,
    *,
    query: str | None = None,
    title_type: str | None = None,
    genre_slug: str | None = None,
    sort: SortOption = "recent",
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Title], int]:
    conditions = []
    if query:
        pattern = f"%{query.strip()}%"
        conditions.append(or_(Title.name.ilike(pattern), Title.original_name.ilike(pattern)))
    if title_type:
        conditions.append(Title.type == title_type)
    if genre_slug:
        conditions.append(Title.genres.any(Genre.slug == genre_slug))

    total = db.scalar(select(func.count(Title.id)).where(*conditions)) or 0

    stmt = _apply_sort(_base_query().where(*conditions), sort)
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)
    items = list(db.scalars(stmt).unique().all())
    return items, total


def get_title_by_slug(db: Session, slug: str) -> Title | None:
    stmt = (
        select(Title)
        .options(
            selectinload(Title.genres),
            selectinload(Title.seasons).selectinload(Season.episodes),
        )
        .where(Title.slug == slug)
    )
    return db.scalar(stmt)


def list_genres(db: Session) -> list[Genre]:
    return list(db.scalars(select(Genre).order_by(Genre.name.asc())).all())


def _cards(titles: list[Title]) -> list[TitleCard]:
    return [TitleCard.model_validate(title) for title in titles]


def build_home(db: Session, profile_id) -> HomeOut:
    """Agrupa el contenido de la página de inicio en secciones."""
    featured = list(
        db.scalars(
            _base_query()
            .where(Title.is_featured.is_(True))
            .order_by(Title.imdb_rating.desc().nullslast())
            .limit(6)
        )
        .unique()
        .all()
    )
    if not featured:
        featured = list(
            db.scalars(
                _base_query().order_by(Title.imdb_rating.desc().nullslast()).limit(5)
            )
            .unique()
            .all()
        )

    progress_rows = list(
        db.scalars(
            select(WatchProgress)
            .options(
                selectinload(WatchProgress.title).selectinload(Title.genres),
                selectinload(WatchProgress.episode),
            )
            .where(
                WatchProgress.profile_id == profile_id,
                WatchProgress.completed.is_(False),
                WatchProgress.position_seconds > 5,
            )
            .order_by(WatchProgress.updated_at.desc())
            .limit(12)
        ).all()
    )

    continue_watching: list[ContinueWatchingItem] = []
    for row in progress_rows:
        if row.title is None:
            continue
        percent = 0.0
        if row.duration_seconds > 0:
            percent = min(100.0, round(row.position_seconds / row.duration_seconds * 100, 1))
        continue_watching.append(
            ContinueWatchingItem(
                title=TitleCard.model_validate(row.title),
                episode=EpisodeOut.model_validate(row.episode) if row.episode else None,
                position_seconds=row.position_seconds,
                duration_seconds=row.duration_seconds,
                percent=percent,
                updated_at=row.updated_at,
            )
        )

    rows: list[HomeRow] = []

    def add_row(key: str, title: str, stmt: Select[tuple[Title]]) -> None:
        titles = list(db.scalars(stmt.limit(20)).unique().all())
        if titles:
            rows.append(HomeRow(key=key, title=title, items=_cards(titles)))

    add_row(
        "trending",
        "Tendencias ahora",
        _base_query().order_by(Title.imdb_rating.desc().nullslast()),
    )
    add_row(
        "new",
        "Novedades en NClone",
        _base_query().order_by(Title.release_year.desc(), Title.created_at.desc()),
    )
    add_row(
        "movies",
        "Películas imprescindibles",
        _base_query().where(Title.type == "movie").order_by(Title.imdb_rating.desc().nullslast()),
    )
    add_row(
        "series",
        "Series que enganchan",
        _base_query().where(Title.type == "series").order_by(Title.imdb_rating.desc().nullslast()),
    )

    for genre in list_genres(db)[:5]:
        add_row(
            f"genre-{genre.slug}",
            genre.name,
            _base_query().where(Title.genres.any(Genre.id == genre.id)).order_by(
                Title.imdb_rating.desc().nullslast()
            ),
        )

    return HomeOut(
        featured=_cards(featured),
        continue_watching=continue_watching,
        rows=rows,
    )
