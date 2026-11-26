"""Create ClassPulse's teacher-owned data model.

Revision ID: 0001_initial
Revises:
Create Date: 2026-11-22
"""
from alembic import op
from app.db import Base
import app.models  # noqa: F401

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # This is intentionally metadata-driven so SQLite and PostgreSQL receive the same
    # foreign keys, cascades, unique constraints, and JSON columns declared by the models.
    Base.metadata.create_all(bind=op.get_bind())


def downgrade() -> None:
    Base.metadata.drop_all(bind=op.get_bind())
