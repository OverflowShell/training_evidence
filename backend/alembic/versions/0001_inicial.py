"""Migración inicial: studies, topics, study_topics + búsqueda full-text.

Revision ID: 0001
"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "studies",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("pmid", sa.String(20), nullable=False, unique=True),
        sa.Column("doi", sa.String(120), nullable=False, server_default=""),
        sa.Column("slug", sa.String(140), nullable=False, unique=True),
        sa.Column("titulo", sa.Text(), nullable=False),
        sa.Column("autores", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("revista", sa.String(200), nullable=False, server_default=""),
        sa.Column("anio", sa.Integer(), nullable=True),
        sa.Column("tipos", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("abstract", sa.Text(), nullable=False, server_default=""),
        sa.Column("mesh", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("puntaje", sa.Integer(), nullable=False, server_default="5"),
        sa.Column("retractado", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("url_pubmed", sa.String(200), nullable=False, server_default=""),
        sa.Column("url_doi", sa.String(200), nullable=False, server_default=""),
        sa.Column("actualizado_en", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_studies_pmid", "studies", ["pmid"])
    op.create_index("ix_studies_slug", "studies", ["slug"])
    op.create_table(
        "topics",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nombre", sa.String(60), nullable=False, unique=True),
    )
    op.create_index("ix_topics_nombre", "topics", ["nombre"])
    op.create_table(
        "study_topics",
        sa.Column("study_id", sa.Integer(), sa.ForeignKey("studies.id"), primary_key=True),
        sa.Column("topic_id", sa.Integer(), sa.ForeignKey("topics.id"), primary_key=True),
    )

    # Búsqueda de texto completo (solo PostgreSQL): columna tsvector
    # generada desde título + abstract, con índice GIN.
    if op.get_bind().dialect.name == "postgresql":
        op.execute(
            "ALTER TABLE studies ADD COLUMN search_vector tsvector "
            "GENERATED ALWAYS AS (to_tsvector('simple', titulo || ' ' || abstract)) STORED"
        )
        op.execute("CREATE INDEX ix_studies_search ON studies USING GIN (search_vector)")


def downgrade() -> None:
    op.drop_table("study_topics")
    op.drop_table("topics")
    op.drop_table("studies")
