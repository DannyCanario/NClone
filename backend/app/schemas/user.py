"""Esquemas de usuario."""

import uuid
from datetime import datetime

from pydantic import EmailStr

from app.schemas.common import ORMModel


class UserOut(ORMModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str | None
    is_active: bool
    is_superuser: bool
    created_at: datetime
