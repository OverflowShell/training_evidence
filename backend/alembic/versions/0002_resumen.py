"""Migración 0002: columnas del resumen estructurado (fase 4).

Revision ID: 0002
"""

import sqlalchemy as sa
from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("studies", sa.Column("resumen", sa.JSON(), nullable=True))
    op.add_column("studies", sa.Column("resumen_estado", sa.String(30), nullable=False, server_default=""))
    op.add_column("studies", sa.Column("resumen_modelo", sa.String(60), nullable=False, server_default=""))
    op.add_column("studies", sa.Column("resumen_hash", sa.String(64), nullable=False, server_default=""))
    op.add_column("studies", sa.Column("resumen_en", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("studies", "resumen_en")
    op.drop_column("studies", "resumen_hash")
    op.drop_column("studies", "resumen_modelo")
    op.drop_column("studies", "resumen_estado")
    op.drop_column("studies", "resumen")
