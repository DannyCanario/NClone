#!/bin/sh
set -e

echo "Aplicando migraciones de base de datos..."
alembic upgrade head

echo "Arrancando NClone API..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
