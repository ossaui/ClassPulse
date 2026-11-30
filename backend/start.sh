#!/bin/sh
# Render (and many hosted PostgreSQL providers) gives a DATABASE_URL that starts
# with "postgres://" or "postgresql://".  SQLAlchemy 2.x with psycopg3 requires
# "postgresql+psycopg://".  This script normalises the URL before startup.

if [ -n "$DATABASE_URL" ]; then
  # Replace postgres:// or postgresql:// prefix → postgresql+psycopg://
  DATABASE_URL=$(echo "$DATABASE_URL" | sed 's|^postgres://|postgresql+psycopg://|; s|^postgresql://|postgresql+psycopg://|')
  export DATABASE_URL
fi

echo "Running Alembic migrations…"
alembic upgrade head

echo "Starting uvicorn…"
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
