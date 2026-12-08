"""Pruebas de la API con una base SQLite temporal (sin Docker).

Ejecutar desde backend/:  python -m pytest test_api.py -v
Requiere: pip install pytest httpx2
"""

import os
import sys
import tempfile
from pathlib import Path

_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"
sys.path.insert(0, str(Path(__file__).parent))

from fastapi.testclient import TestClient  # noqa: E402

from app.db import Sesion, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Base, Study, Topic  # noqa: E402

Base.metadata.create_all(engine)
with Sesion() as s:
    t = Topic(nombre="ejercicios")
    s.add(Study(
        pmid="1", doi="", slug="squat-2026", titulo="Squat training and hypertrophy",
        autores=["Ana Prueba"], revista="Journal of Testing", anio=2026,
        tipos=["Randomized Controlled Trial"], abstract="Squat volume increased muscle size.",
        mesh=[], puntaje=25, retractado=False,
        url_pubmed="https://pubmed.ncbi.nlm.nih.gov/1/", url_doi="", temas=[t],
    ))
    s.commit()

cliente = TestClient(app)


def test_health_desde_base():
    r = cliente.get("/health").json()
    assert r["ok"] is True and r["fuente"] == "sqlite" and r["estudios"] == 1
    assert r["ultima_actualizacion"]  # fecha de la última ingesta guardada


def test_busqueda_con_sinonimo():
    # Buscar en español "sentadilla" debe encontrar el estudio de "squat".
    r = cliente.get("/api/studies", params={"q": "sentadilla"}).json()
    assert r["total"] == 1
    assert r["estudios"][0]["slug"] == "squat-2026"


def test_sinonimos_nuevos():
    from app.sinonimos import expandir

    assert "fatigue" in expandir("fatiga")
    assert "injury" in expandir("lesión de rodilla")
    assert "knee" in expandir("lesión de rodilla")


def test_filtros_avanzados():
    r = cliente.get("/api/studies", params={"tipo": "Randomized Controlled Trial"}).json()
    assert r["total"] == 1
    r = cliente.get("/api/studies", params={"tipo": "Meta-Analysis"}).json()
    assert r["total"] == 0
    r = cliente.get("/api/studies", params={"respaldo_min": 30}).json()
    assert r["total"] == 0  # el estudio de prueba tiene 25
    r = cliente.get("/api/studies", params={"respaldo_min": 20}).json()
    assert r["total"] == 1
    r = cliente.get("/api/studies", params={"anio_desde": 2027}).json()
    assert r["total"] == 0
    r = cliente.get("/api/studies", params={"orden": "respaldo"}).json()
    assert r["total"] == 1 and r["estudios"][0]["puntaje"] == 25


def test_cabeceras_de_seguridad():
    r = cliente.get("/health")
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert "strict-origin" in r.headers["referrer-policy"]


def test_limite_por_ip(monkeypatch):
    import app.main as main

    monkeypatch.setattr(main, "LIMITE_POR_MINUTO", 3)
    main._ventanas.clear()
    codigos = [cliente.get("/health").status_code for _ in range(5)]
    assert codigos[:3] == [200, 200, 200]
    assert codigos[3] == 429
    main._ventanas.clear()


def test_filtro_tema_y_detalle():
    r = cliente.get("/api/studies", params={"tema": "ejercicios"}).json()
    assert r["total"] == 1
    assert cliente.get("/api/studies/squat-2026").status_code == 200
    assert cliente.get("/api/studies/no-existe").status_code == 404
    assert cliente.get("/api/topics").json() == [{"tema": "ejercicios", "total": 1}]
