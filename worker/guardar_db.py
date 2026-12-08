"""Guarda en la base de datos los estudios de data/estudios.json.

Uso (con PostgreSQL levantado por Docker Compose):
    python guardar_db.py           # inserta/actualiza
    python guardar_db.py --podar   # además borra de la base los estudios
                                   # que ya no están en el JSON (p. ej.
                                   # los que el filtro de calidad excluyó)

La URL de conexión sale de DATABASE_URL. Por defecto apunta al
PostgreSQL local del docker-compose.yml. Es idempotente: correrlo
dos veces actualiza los estudios existentes, no los duplica.
"""

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from sqlalchemy import create_engine, select  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.models import Base, Study, Topic  # noqa: E402

URL = os.environ.get(
    "DATABASE_URL",
    "postgresql+psycopg://evidencia:cambia-esta-clave@localhost:5432/evidencia",
)
# Neon entrega postgresql://...; el proyecto usa psycopg 3.
if URL.startswith("postgresql://"):
    URL = "postgresql+psycopg://" + URL.removeprefix("postgresql://")
elif URL.startswith("postgres://"):
    URL = "postgresql+psycopg://" + URL.removeprefix("postgres://")
DATOS = Path(__file__).parent / "data" / "estudios.json"


def main() -> None:
    podar = "--podar" in sys.argv
    engine = create_engine(URL)
    Base.metadata.create_all(engine)  # en producción manda Alembic; esto ayuda en local
    Sesion = sessionmaker(bind=engine)

    estudios = json.loads(DATOS.read_text(encoding="utf-8"))["estudios"]
    nuevos = actualizados = 0

    with Sesion() as s:
        for e in estudios:
            fila = s.scalar(select(Study).where(Study.pmid == e["pmid"]))
            if fila is None:
                fila = Study(pmid=e["pmid"])
                s.add(fila)
                nuevos += 1
            else:
                actualizados += 1

            fila.doi = e["doi"]
            fila.slug = e["slug"]
            fila.titulo = e["titulo"]
            fila.autores = e["autores"]
            fila.revista = e["revista"]
            fila.anio = e["anio"]
            fila.tipos = e["tipos"]
            fila.abstract = e["abstract"]
            fila.mesh = e["mesh"]
            fila.puntaje = e["puntaje"]
            fila.retractado = e["retractado"]
            fila.url_pubmed = e["url_pubmed"]
            fila.url_doi = e["url_doi"]
            fila.actualizado_en = datetime.now(timezone.utc)

            temas = []
            for nombre in e["temas"]:
                tema = s.scalar(select(Topic).where(Topic.nombre == nombre))
                if tema is None:
                    tema = Topic(nombre=nombre)
                    s.add(tema)
                temas.append(tema)
            fila.temas = temas

        podados = 0
        if podar:
            pmids_vigentes = {e["pmid"] for e in estudios}
            for fila in s.scalars(select(Study)).all():
                if fila.pmid not in pmids_vigentes:
                    s.delete(fila)
                    podados += 1
        s.commit()

    extra = f", {podados} podados" if podar else ""
    print(f"Listo: {nuevos} nuevos, {actualizados} actualizados{extra}, {len(estudios)} en total.")


if __name__ == "__main__":
    main()
