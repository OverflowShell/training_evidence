"""Pruebas del worker de resúmenes (sin red ni clave de Gemini)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from resumir import datos_clave, numeros, resumen_extraccion, validar  # noqa: E402
from app.models import Study  # noqa: E402

ABSTRACT = (
    "BACKGROUND: Volume matters.\n"
    "METHODS: 295 older adults trained for 12 weeks at 80% 1RM.\n"
    "RESULTS: Strength rose 12.5%.\n"
    "CONCLUSIONS: Training to failure worked."
)


def test_numeros_normaliza_coma_decimal():
    assert numeros("subió 12,5% en 12 semanas") == {"12.5", "12"}


def test_validar_detecta_numero_inventado():
    resumen = {"resultados": "La fuerza subió 99%."}
    assert validar(resumen, ABSTRACT) == ["99"]
    resumen_ok = {"resultados": "La fuerza subió 12.5% en 12 semanas."}
    assert validar(resumen_ok, ABSTRACT) == []


def test_extraccion_y_datos_clave():
    e = Study(pmid="1", titulo="T", abstract=ABSTRACT)
    r = resumen_extraccion(e)
    assert r["conclusion"] == "Training to failure worked."
    assert r["datos_clave"]["participantes"] == "295"
    assert r["datos_clave"]["duracion_semanas"] == "12"
    assert r["datos_clave"]["intensidad_1rm"] == "80% 1RM"
    assert validar(r, ABSTRACT) == []
    assert datos_clave("67 total studies of 2058 participants")["estudios_incluidos"] == "67"
