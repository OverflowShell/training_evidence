"""Modelos de la base de datos (SQLAlchemy 2).

Tablas:
- studies: un estudio por fila, identificado por PMID (único).
- topics: temas (hipertrofia, fuerza, volumen...).
- study_topics: relación muchos-a-muchos estudio <-> tema.
"""

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Study(Base):
    __tablename__ = "studies"

    id: Mapped[int] = mapped_column(primary_key=True)
    pmid: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    doi: Mapped[str] = mapped_column(String(120), default="")
    slug: Mapped[str] = mapped_column(String(140), unique=True, index=True)
    titulo: Mapped[str] = mapped_column(Text)
    autores: Mapped[list] = mapped_column(JSON, default=list)
    revista: Mapped[str] = mapped_column(String(200), default="")
    anio: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tipos: Mapped[list] = mapped_column(JSON, default=list)
    abstract: Mapped[str] = mapped_column(Text, default="")
    mesh: Mapped[list] = mapped_column(JSON, default=list)
    puntaje: Mapped[int] = mapped_column(Integer, default=5)
    retractado: Mapped[bool] = mapped_column(Boolean, default=False)
    url_pubmed: Mapped[str] = mapped_column(String(200), default="")
    url_doi: Mapped[str] = mapped_column(String(200), default="")
    actualizado_en: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
    # Fase 4: resumen estructurado en español generado desde el abstract.
    resumen: Mapped[dict | None] = mapped_column(JSON, nullable=True, default=None)
    resumen_estado: Mapped[str] = mapped_column(String(30), default="")  # automatico | pendiente_revision | aprobado | rechazado
    resumen_modelo: Mapped[str] = mapped_column(String(60), default="")
    resumen_hash: Mapped[str] = mapped_column(String(64), default="")  # sha256 del abstract usado
    resumen_en: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, default=None)

    temas: Mapped[list["Topic"]] = relationship(
        secondary="study_topics", back_populates="estudios"
    )

    def a_dict(self) -> dict:
        return {
            "pmid": self.pmid,
            "doi": self.doi,
            "slug": self.slug,
            "titulo": self.titulo,
            "autores": self.autores,
            "revista": self.revista,
            "anio": self.anio,
            "tipos": self.tipos,
            "abstract": self.abstract,
            "temas": sorted(t.nombre for t in self.temas),
            "mesh": self.mesh,
            "puntaje": self.puntaje,
            "retractado": self.retractado,
            "url_pubmed": self.url_pubmed,
            "url_doi": self.url_doi,
            "resumen": self.resumen,
            "resumen_estado": self.resumen_estado,
        }


class Topic(Base):
    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(60), unique=True, index=True)

    estudios: Mapped[list[Study]] = relationship(
        secondary="study_topics", back_populates="temas"
    )


class StudyTopic(Base):
    __tablename__ = "study_topics"

    study_id: Mapped[int] = mapped_column(ForeignKey("studies.id"), primary_key=True)
    topic_id: Mapped[int] = mapped_column(ForeignKey("topics.id"), primary_key=True)
