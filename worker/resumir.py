"""Genera el resumen estructurado en español de cada estudio.

Reglas de oro (las mismas del blueprint):
- Solo se usa el abstract guardado; nada de inventar datos.
- Cada número del resumen debe existir en el abstract (validación
  automática); si un número no aparece en la fuente, el resumen se
  rechaza y se reintenta una vez corrigiendo.
- Lo que el abstract no dice se escribe como "No reportado en el resumen".
- Los estudios con respaldo >= 35 quedan "pendiente_revision" hasta
  que una persona los apruebe con --aprobar.

Modos:
- gemini:    resumen en español simple con Gemini (nivel gratuito).
             Necesita GEMINI_API_KEY en el entorno (nunca en el chat).
- extraccion: sin IA. Estructura el abstract por secciones y extrae
             datos clave (participantes, semanas, intensidad). El
             texto queda en su idioma original; sirve de base y de
             respaldo si no hay clave.

Uso:
    python resumir.py --modo extraccion            # todos los que faltan
    python resumir.py --modo gemini --limite 5     # prueba con 5
    python resumir.py --aprobar 41343037           # aprobar tras revisar
"""

import argparse
import hashlib
import json
import os
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from sqlalchemy import create_engine, select  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.models import Study  # noqa: E402

URL = os.environ.get(
    "DATABASE_URL",
    "postgresql+psycopg://evidencia:cambia-esta-clave@localhost:5432/evidencia",
)
# Neon entrega postgresql://...; el proyecto usa psycopg 3.
if URL.startswith("postgresql://"):
    URL = "postgresql+psycopg://" + URL.removeprefix("postgresql://")
elif URL.startswith("postgres://"):
    URL = "postgresql+psycopg://" + URL.removeprefix("postgres://")
MODELO = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
NO_REPORTADO = "No reportado en el resumen"

CAMPOS = ["objetivo", "entrenamiento", "poblacion", "resultados",
          "conclusion", "aplicacion_practica", "limitaciones"]


# ---------------------------------------------------------------- validación
def numeros(texto: str) -> set[str]:
    """Números de un texto, normalizados (coma decimal -> punto)."""
    encontrados = re.findall(r"\d+(?:[.,]\d+)?", texto or "")
    normalizados = set()
    for n in encontrados:
        n = n.replace(",", ".")
        if "." in n:
            n = n.rstrip("0").rstrip(".")
        normalizados.add(n)
    return normalizados


def validar(resumen: dict, abstract: str) -> list[str]:
    """Devuelve los números del resumen que NO existen en el abstract."""
    permitidos = numeros(abstract)
    texto_resumen = " ".join(str(resumen.get(c, "")) for c in CAMPOS)
    datos = resumen.get("datos_clave") or {}
    texto_resumen += " " + " ".join(str(v) for v in datos.values())
    return sorted(n for n in numeros(texto_resumen) if n not in permitidos)


# ---------------------------------------------------------------- extracción
ETIQUETAS = {
    "BACKGROUND": "objetivo", "OBJECTIVE": "objetivo", "OBJECTIVES": "objetivo",
    "PURPOSE": "objetivo", "METHODS": "entrenamiento", "METHOD": "entrenamiento",
    "RESULTS": "resultados", "CONCLUSIONS": "conclusion", "CONCLUSION": "conclusion",
}


def secciones(abstract: str) -> dict[str, str]:
    salida: dict[str, str] = {}
    for linea in (abstract or "").split("\n"):
        m = re.match(r"^([A-Z ]+):\s*(.*)$", linea, re.S)
        if m and m.group(1).strip() in ETIQUETAS:
            campo = ETIQUETAS[m.group(1).strip()]
            salida[campo] = (salida.get(campo, "") + " " + m.group(2)).strip()
    return salida


def datos_clave(abstract: str) -> dict:
    t = abstract or ""
    datos = {}
    m = re.search(r"(\d[\d,]*)\s+(?:\w+\s+){0,2}?(?:participants|subjects|adults|men|women|patients)", t, re.I)
    if m:
        datos["participantes"] = m.group(1)
    m = re.search(r"(\d+)[-\s]week", t, re.I)
    if m:
        datos["duracion_semanas"] = m.group(1)
    m = re.search(r"(\d+(?:\.\d+)?)\s*%\s*1\s?RM", t, re.I)
    if m:
        datos["intensidad_1rm"] = f"{m.group(1)}% 1RM"
    m = re.search(r"(\d+)\s+(?:\w+\s+){0,2}?(?:studies|trials)", t, re.I)
    if m:
        datos["estudios_incluidos"] = m.group(1)
    return datos


def resumen_extraccion(estudio: Study) -> dict:
    sec = secciones(estudio.abstract)
    return {
        "objetivo": sec.get("objetivo", NO_REPORTADO),
        "entrenamiento": sec.get("entrenamiento", NO_REPORTADO),
        "poblacion": NO_REPORTADO,
        "resultados": sec.get("resultados", NO_REPORTADO),
        "conclusion": sec.get("conclusion", NO_REPORTADO),
        "aplicacion_practica": NO_REPORTADO,
        "limitaciones": NO_REPORTADO,
        "datos_clave": datos_clave(estudio.abstract),
    }


# ---------------------------------------------------------------- Gemini
PROMPT = """Eres un divulgador científico. Resume el estudio SOLO con la información del abstract. No inventes nada.

Reglas estrictas:
- Escribe en español simple y claro, para alguien que entrena en el gimnasio.
- Copia los números EXACTAMENTE como aparecen en el abstract (participantes, semanas, porcentajes, efectos). No calcules ni redondees.
- Si un dato no está en el abstract, escribe: "No reportado en el resumen".
- "aplicacion_practica": qué puede aplicar un lector en su entrenamiento, con cautela y sin dar consejo médico ni personalizado.
- "limitaciones": límites que el propio abstract mencione o que sean evidentes del diseño (p. ej. muestra pequeña); si no hay, "No reportado en el resumen".

Devuelve SOLO un JSON con estas claves:
{"objetivo": "...", "entrenamiento": "ejercicio, series x repeticiones, %1RM, frecuencia y semanas si constan", "poblacion": "quiénes participaron", "resultados": "efectos principales con sus números", "conclusion": "conclusión principal de los autores", "aplicacion_practica": "...", "limitaciones": "...", "datos_clave": {"participantes": "...", "duracion_semanas": "...", "intensidad_1rm": "...", "estudios_incluidos": "..."}}

Título: {titulo}
Abstract:
{abstract}"""


def pedir_gemini(prompt: str) -> dict:
    clave = os.environ.get("GEMINI_API_KEY", "")
    if not clave:
        raise RuntimeError("Falta GEMINI_API_KEY en el entorno")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODELO}:generateContent"
    cuerpo = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
    }).encode()
    req = urllib.request.Request(url, data=cuerpo, headers={
        "Content-Type": "application/json", "x-goog-api-key": clave,
    })
    # B310 aceptado: URL https fija de Google; la clave va en la cabecera.
    with urllib.request.urlopen(req, timeout=60) as r:  # nosec B310
        datos = json.loads(r.read())
    texto = datos["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(texto)


def resumen_gemini(estudio: Study) -> dict:
    prompt = PROMPT.replace("{titulo}", estudio.titulo).replace("{abstract}", estudio.abstract)
    resumen = pedir_gemini(prompt)
    invalidos = validar(resumen, estudio.abstract)
    if invalidos:
        correccion = prompt + (
            f"\n\nCORRECCIÓN: tu resumen anterior usó números que NO están en el "
            f"abstract: {', '.join(invalidos)}. Reescríbelo usando solo números "
            f"que aparezcan literalmente en el abstract."
        )
        resumen = pedir_gemini(correccion)
    return resumen


# ---------------------------------------------------------------- exportación
def exportar_json(s) -> int:
    """Escribe el JSON de respaldo desde la base, resúmenes incluidos.

    El frontend compila desde la API, pero si la API duerme (Render
    free) usa este JSON. Sin exportar, el respaldo quedaría con los
    datos crudos de la ingesta y las fichas perderían su resumen en
    español. Se escribe la misma copia en worker/data y en el
    frontend, que es la que viaja en el repo.
    """
    filas = s.scalars(
        select(Study).order_by(Study.anio.desc(), Study.puntaje.desc())
    ).all()
    datos = {
        "generado_en": datetime.now(timezone.utc).isoformat(),
        "estudios": [f.a_dict() for f in filas],
    }
    texto = json.dumps(datos, ensure_ascii=False, indent=2)
    destinos = [
        Path(__file__).parent / "data" / "estudios.json",
        Path(__file__).resolve().parents[1] / "frontend" / "src" / "data" / "estudios.json",
    ]
    for destino in destinos:
        if destino.parent.exists():
            destino.write_text(texto, encoding="utf-8")
    return len(filas)


# ---------------------------------------------------------------- principal
def main() -> None:
    ap = argparse.ArgumentParser(description="Resúmenes estructurados en español")
    ap.add_argument("--modo", choices=["gemini", "extraccion"], default="extraccion")
    ap.add_argument("--limite", type=int, default=0, help="máximo de estudios (0 = todos)")
    ap.add_argument("--pmid", default="", help="procesar solo este PMID")
    ap.add_argument("--aprobar", default="", help="marcar este PMID como revisado/aprobado")
    args = ap.parse_args()

    engine = create_engine(URL)
    Sesion = sessionmaker(bind=engine)

    with Sesion() as s:
        if args.aprobar:
            fila = s.scalar(select(Study).where(Study.pmid == args.aprobar))
            if fila is None or not fila.resumen:
                print("Ese PMID no tiene resumen para aprobar.")
                return
            fila.resumen_estado = "aprobado"
            s.commit()
            total = exportar_json(s)
            print(f"Aprobado: {fila.titulo[:80]}")
            print(f"Respaldo JSON actualizado con {total} estudios.")
            return

        consulta = select(Study).order_by(Study.puntaje.desc(), Study.anio.desc())
        if args.pmid:
            consulta = consulta.where(Study.pmid == args.pmid)
        estudios = s.scalars(consulta).all()

        procesados = 0
        for e in estudios:
            huella = hashlib.sha256(e.abstract.encode()).hexdigest()
            if e.resumen and e.resumen_hash == huella and not args.pmid:
                continue  # ya tiene resumen vigente
            if args.limite and procesados >= args.limite:
                break
            try:
                resumen = resumen_gemini(e) if args.modo == "gemini" else resumen_extraccion(e)
            except Exception as exc:  # noqa: BLE001
                print(f"  ERROR {e.pmid}: {exc}")
                continue
            invalidos = validar(resumen, e.abstract)
            if invalidos:
                e.resumen, e.resumen_estado = None, "rechazado"
                print(f"  RECHAZADO {e.pmid}: números fuera del abstract {invalidos}")
            else:
                e.resumen = resumen
                e.resumen_estado = "pendiente_revision" if e.puntaje >= 35 else "automatico"
                e.resumen_modelo = MODELO if args.modo == "gemini" else "extraccion"
                e.resumen_hash = huella
                e.resumen_en = datetime.now(timezone.utc)
                print(f"  OK {e.pmid} ({e.resumen_estado}): {e.titulo[:60]}")
            procesados += 1
            s.commit()
            if args.modo == "gemini":
                time.sleep(1)  # ritmo prudente para el nivel gratuito

        total = exportar_json(s)

    print(f"\nListo: {procesados} estudios procesados en modo {args.modo}.")
    print(f"Respaldo JSON actualizado con {total} estudios (resúmenes incluidos).")


if __name__ == "__main__":
    main()
