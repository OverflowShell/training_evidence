"""API v1 (solo lectura): PostgreSQL si hay DATABASE_URL, JSON si no.

La búsqueda expande sinónimos ES -> EN: buscar "sentadilla" encuentra
estudios con "squat". Ejecutar:
    uvicorn app.main:app --reload --port 8000
"""

import json
import os
import time
from collections import Counter, defaultdict, deque
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, or_, select

from .db import Sesion, engine, hay_base
from .models import Study, Topic
from .sinonimos import expandir

PRODUCCION = os.environ.get("ENV", "desarrollo") == "produccion"

app = FastAPI(
    title="Exercise Evidence API",
    version="0.3.0",
    # En producción no exponemos la documentación interactiva.
    docs_url=None if PRODUCCION else "/docs",
    redoc_url=None if PRODUCCION else "/redoc",
    openapi_url=None if PRODUCCION else "/openapi.json",
)

# Orígenes permitidos: en producción se fijan con CORS_ORIGINS
# (separados por comas), p. ej. "https://tu-dominio.com".
ORIGENES = [
    o.strip() for o in os.environ.get(
        "CORS_ORIGINS", "http://localhost:4321"
    ).split(",") if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENES,
    allow_methods=["GET"],
    allow_headers=["*"],
)

# Límite simple por IP (en memoria): protege la API pública de abusos.
# RATE_LIMIT_PER_MIN=0 lo desactiva.
LIMITE_POR_MINUTO = int(os.environ.get("RATE_LIMIT_PER_MIN", "120"))
_ventanas: dict[str, deque] = defaultdict(deque)


@app.middleware("http")
async def seguridad_y_limite(request: Request, call_next):
    if LIMITE_POR_MINUTO > 0:
        ip = request.client.host if request.client else "desconocida"
        ahora = time.monotonic()
        ventana = _ventanas[ip]
        while ventana and ahora - ventana[0] > 60:
            ventana.popleft()
        if len(ventana) >= LIMITE_POR_MINUTO:
            return JSONResponse(
                {"detail": "Demasiadas peticiones; intenta en un minuto."},
                status_code=429,
            )
        ventana.append(ahora)
    respuesta = await call_next(request)
    respuesta.headers["X-Content-Type-Options"] = "nosniff"
    respuesta.headers["X-Frame-Options"] = "DENY"
    respuesta.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return respuesta

RUTA_DATOS = Path(os.environ.get(
    "ESTUDIOS_JSON",
    Path(__file__).resolve().parents[2] / "worker" / "data" / "estudios.json",
))


def cargar_json() -> list[dict]:
    if not RUTA_DATOS.exists():
        return []
    return json.loads(RUTA_DATOS.read_text(encoding="utf-8"))["estudios"]


def coincide(estudio: dict, terminos: list[str]) -> bool:
    texto = f"{estudio['titulo']} {estudio['abstract']}".lower()
    return any(t in texto for t in terminos)


@app.get("/health")
def health():
    if hay_base():
        with Sesion() as s:
            total = s.scalar(select(func.count()).select_from(Study)) or 0
            ultima = s.scalar(select(func.max(Study.actualizado_en)))
        return {
            "ok": True,
            "fuente": engine.dialect.name,
            "estudios": total,
            "ultima_actualizacion": ultima.isoformat() if ultima else None,
        }
    datos = cargar_json()
    generado = None
    if RUTA_DATOS.exists():
        generado = json.loads(RUTA_DATOS.read_text(encoding="utf-8")).get("generado_en")
    return {"ok": True, "fuente": "json", "estudios": len(datos), "ultima_actualizacion": generado}


# Grupos de población detectables en el abstract (en inglés).
POBLACIONES = {
    "mayores": ["older adults", "elderly", "seniors", "aged 60", "aged 65"],
    "mujeres": ["women", "female"],
    "hombres": [" men ", " male ", "males"],
    "atletas": ["athletes", "trained men", "trained women", "competitive"],
    "principiantes": ["untrained", "novice", "beginners"],
    "jovenes": ["adolescents", "youth", "young adults", "teenagers"],
}


def coincide_poblacion(estudio: dict, grupo: str) -> bool:
    terminos = POBLACIONES.get(grupo)
    if not terminos:
        return True
    texto = f" {estudio['titulo']} {estudio['abstract']} ".lower()
    return any(t in texto for t in terminos)


@app.get("/api/studies")
def studies(
    q: str = Query("", max_length=120),
    tema: str = Query("", max_length=60),
    tipo: str = Query("", max_length=60),
    poblacion: str = Query("", max_length=30),
    anio_desde: int = Query(0, ge=0, le=2100),
    anio_hasta: int = Query(0, ge=0, le=2100),
    respaldo_min: int = Query(0, ge=0, le=40),
    orden: str = Query("reciente", max_length=20),
    limite: int = Query(20, ge=1, le=500),
):
    terminos = expandir(q)
    if hay_base():
        with Sesion() as s:
            consulta = select(Study).order_by(Study.anio.desc(), Study.puntaje.desc())
            if tema:
                consulta = consulta.join(Study.temas).where(Topic.nombre == tema)
            if terminos:
                consulta = consulta.where(or_(*[
                    or_(Study.titulo.ilike(f"%{t}%"), Study.abstract.ilike(f"%{t}%"))
                    for t in terminos
                ]))
            filas = s.scalars(consulta).unique().all()
            resultado = [f.a_dict() for f in filas]
    else:
        resultado = cargar_json()
        if tema:
            resultado = [e for e in resultado if tema in e["temas"]]
        if terminos:
            resultado = [e for e in resultado if coincide(e, terminos)]
    # Filtros avanzados (iguales para base de datos y JSON).
    if tipo:
        resultado = [e for e in resultado if tipo in e["tipos"]]
    if anio_desde:
        resultado = [e for e in resultado if e["anio"] >= anio_desde]
    if anio_hasta:
        resultado = [e for e in resultado if e["anio"] <= anio_hasta]
    if respaldo_min:
        resultado = [e for e in resultado if e["puntaje"] >= respaldo_min]
    if poblacion:
        resultado = [e for e in resultado if coincide_poblacion(e, poblacion)]
    if orden == "respaldo":
        resultado.sort(key=lambda e: (-e["puntaje"], -e["anio"]))
    elif orden == "titulo":
        resultado.sort(key=lambda e: e["titulo"].lower())
    else:  # reciente
        resultado.sort(key=lambda e: (-e["anio"], -e["puntaje"]))
    return {"total": len(resultado), "estudios": resultado[:limite]}


@app.get("/api/studies/{slug}")
def study(slug: str):
    if hay_base():
        with Sesion() as s:
            fila = s.scalar(select(Study).where(Study.slug == slug))
            if fila:
                return fila.a_dict()
    else:
        for e in cargar_json():
            if e["slug"] == slug:
                return e
    raise HTTPException(status_code=404, detail="Estudio no encontrado")


@app.get("/api/topics")
def topics():
    if hay_base():
        with Sesion() as s:
            filas = s.execute(
                select(Topic.nombre, func.count(Study.id))
                .join(Study.temas)
                .group_by(Topic.nombre)
                .order_by(func.count(Study.id).desc())
            ).all()
        return [{"tema": t, "total": n} for t, n in filas]
    conteo = Counter(t for e in cargar_json() for t in e["temas"])
    return [{"tema": t, "total": n} for t, n in conteo.most_common()]
