"""Conexión a la base de datos.

Si DATABASE_URL no está definida, la API usa el JSON de la fase 1
(modo de respaldo para desarrollar sin Docker).
"""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

DATABASE_URL = os.environ.get("DATABASE_URL", "")

engine = create_engine(DATABASE_URL) if DATABASE_URL else None
Sesion = sessionmaker(bind=engine) if engine else None


def hay_base() -> bool:
    return engine is not None
