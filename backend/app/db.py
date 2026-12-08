"""Conexión a la base de datos.

Si DATABASE_URL no está definida, la API usa el JSON de la fase 1
(modo de respaldo para desarrollar sin Docker).
"""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.environ.get("DATABASE_URL", "")

# Neon entrega la cadena como postgresql://...; SQLAlchemy la
# interpretaría con el driver psycopg2, pero el proyecto usa
# psycopg 3: se normaliza el esquema para aceptar ambas formas.
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL.removeprefix("postgresql://")
elif DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL.removeprefix("postgres://")

engine = create_engine(DATABASE_URL) if DATABASE_URL else None
Sesion = sessionmaker(bind=engine) if engine else None


def hay_base() -> bool:
    return engine is not None
