"""Ejecuta el seed de demostración: python -m app.scripts.seed"""

import app.models  # noqa: F401  (registra los modelos en Base.metadata)
from app.core.config import settings
from app.db.base import Base
from app.db.seed import seed_database
from app.db.session import SessionLocal, engine


def main() -> None:
    # Facilita el arranque local sin Docker: crea el esquema si aún no existe.
    Base.metadata.create_all(bind=engine)
    settings.MEDIA_DIR.mkdir(parents=True, exist_ok=True)

    with SessionLocal() as db:
        created = seed_database(db)
    if created:
        print("Seed completado: usuarios, catálogo y medios de demostración creados.")
    else:
        print("La base de datos ya estaba sembrada. No se han hecho cambios.")


if __name__ == "__main__":
    main()
