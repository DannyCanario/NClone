"""Utilidades de texto: slugificación y generación de slugs únicos."""

import re
import unicodedata
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session


def slugify(value: str) -> str:
    """Convierte "Código Aurora" en "codigo-aurora"."""
    normalized = unicodedata.normalize("NFKD", value)
    ascii_value = normalized.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_value).strip("-")
    return slug or "titulo"


def generate_unique_slug(
    db: Session,
    model: type,
    value: str,
    exclude_id: uuid.UUID | None = None,
) -> str:
    """Genera un slug libre para el modelo indicado (que debe tener columna slug)."""
    base = slugify(value)
    candidate = base
    suffix = 2
    while True:
        stmt = select(model.id).where(model.slug == candidate)
        if exclude_id is not None:
            stmt = stmt.where(model.id != exclude_id)
        if db.scalar(stmt) is None:
            return candidate
        candidate = f"{base}-{suffix}"
        suffix += 1
