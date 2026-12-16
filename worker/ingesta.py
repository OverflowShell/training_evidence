"""Ingesta: trae estudios de ejercicio desde PubMed y actualiza estudios.json.

Usa la biblioteca estándar más defusedxml (parseo seguro del XML de
PubMed). La colección se fusiona por
PMID con lo ya guardado: crece con el tiempo y no pierde estudios clave.

Uso:
    python ingesta.py --max 15 --desde 2025   # carga inicial / amplia
    python ingesta.py --dias 7 --max 25       # actualización: solo lo nuevo
"""

from __future__ import annotations  # anotaciones perezosas (ET.Element)

import argparse
import json
import os
import re
import time
import unicodedata
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

# defusedxml parsea el XML de PubMed protegiendo contra ataques XML
# (entidades externas, bombas de entidades). La API es la misma que
# xml.etree.ElementTree, así que el resto del código no cambia.
from defusedxml import ElementTree as ET

BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
AQUI = Path(__file__).parent
ESPERA = 0.34  # ~3 peticiones/segundo, el límite de PubMed sin clave

TEMAS = {
    "hipertrofia": ["hypertrophy", "muscle growth", "muscle mass", "muscle size"],
    "fuerza": ["strength", "1rm", "one-repetition maximum", "force production"],
    "volumen": ["training volume", "weekly sets", "set volume", "dose-response", "dose response"],
    "frecuencia": ["training frequency", "weekly frequency", "sessions per week"],
    "cargas": ["load", "low-load", "high-load", "%1rm", "intensity"],
    "proximidad-al-fallo": ["failure", "repetitions in reserve", "rir", "to failure"],
    "descanso": ["rest interval", "inter-set rest", "intra-set rest", "rest period", "cluster set"],
    "rango-de-movimiento": ["range of motion", "partial", "full rom"],
    "ejercicios": ["squat", "deadlift", "bench press", "hip thrust", "leg press", "biceps curl"],
}

PUNTAJE_TIPO = {
    "Meta-Analysis": 40,
    "Systematic Review": 35,
    "Randomized Controlled Trial": 25,
    "Clinical Trial": 20,
    "Review": 10,
}


def pedir(url: str) -> bytes:
    # Solo HTTPS hacia NCBI: la URL se construye desde la constante
    # BASE de arriba, nunca desde datos del usuario.
    if not url.startswith("https://"):
        raise ValueError(f"URL no HTTPS rechazada: {url[:60]}")
    req = urllib.request.Request(url, headers={"User-Agent": "exercise-evidence/0.1"})
    # B310 aceptado: el esquema https ya se validó arriba y el host es fijo (NCBI).
    with urllib.request.urlopen(req, timeout=30) as r:  # nosec B310
        return r.read()


def parametros(extra: dict) -> str:
    p = {"tool": "exercise-evidence", **extra}
    email = os.environ.get("NCBI_EMAIL")
    if email:
        p["email"] = email
    if os.environ.get("NCBI_API_KEY"):
        p["api_key"] = os.environ["NCBI_API_KEY"]
    return urllib.parse.urlencode(p)


def buscar_ids(query: str, maximo: int, desde: int, dias: int = 0) -> list[str]:
    if dias > 0:
        # Modo actualización: solo lo publicado en los últimos N días.
        desde_fecha = datetime.now(timezone.utc).date() - timedelta(days=dias)
        params = {
            "db": "pubmed", "term": query, "retmax": maximo, "retmode": "json",
            "sort": "date", "datetype": "pdat",
            "mindate": desde_fecha.strftime("%Y/%m/%d"), "maxdate": "3000/12/31",
        }
    else:
        q = f"({query}) AND {desde}:3000[dp]"
        params = {"db": "pubmed", "term": q, "retmax": maximo, "retmode": "json", "sort": "date"}
    url = f"{BASE}/esearch.fcgi?" + parametros(params)
    datos = json.loads(pedir(url))
    time.sleep(ESPERA)
    return datos["esearchresult"]["idlist"]


def traer_articulos(ids: list[str]):
    """Descarga el XML de PubMed y devuelve su raíz ya parseada."""
    url = f"{BASE}/efetch.fcgi?" + parametros(
        {"db": "pubmed", "id": ",".join(ids), "retmode": "xml"}
    )
    raiz = ET.fromstring(pedir(url))
    time.sleep(ESPERA)
    return raiz


def texto(nodo, ruta: str) -> str:
    el = nodo.find(ruta)
    return "".join(el.itertext()).strip() if el is not None else ""


def slugificar(titulo: str, anio: str) -> str:
    s = unicodedata.normalize("NFKD", titulo).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:70].strip("-")
    return f"{s}-{anio}" if anio else s


NUCLEO = ["resistance training", "strength training", "weight lifting", "weightlifting",
          "hypertrophy", "muscle strength", "muscle mass", "squat", "deadlift",
          "bench press", "hip thrust", "leg press", "biceps curl", "knee extension"]


EXCLUIDOS_TITULO = ["case report", "case series", "tendon repair", "surgical repair"]


def es_relevante(titulo: str, abstract: str, tipos: list[str] | None = None) -> bool:
    """Filtro de calidad: entrenamiento de fuerza/ejercicio con evidencia real.

    Excluye reportes de caso (evidencia anecdótica) y series quirúrgicas
    (p. ej. reparación de tendón), que mencionan fuerza o ejercicios pero
    no estudian entrenamiento.
    """
    if tipos and "Case Reports" in tipos:
        return False
    if any(x in titulo.lower() for x in EXCLUIDOS_TITULO):
        return False
    t = f"{titulo} {abstract}".lower()
    return any(c in t for c in NUCLEO)


def clasificar(titulo: str, abstract: str) -> list[str]:
    t = f"{titulo} {abstract}".lower()
    return [tema for tema, claves in TEMAS.items() if any(c in t for c in claves)]


def puntuar(tipos: list[str]) -> int:
    mejor = max((PUNTAJE_TIPO.get(t, 0) for t in tipos), default=0)
    return mejor if mejor > 0 else 5  # base para tipos no clasificados


def parsear(art: ET.Element) -> dict:
    cit = art.find("MedlineCitation")
    a = cit.find("Article")
    pmid = texto(cit, "PMID")
    titulo = texto(a, "ArticleTitle")

    partes = []
    for ab in a.findall("Abstract/AbstractText"):
        etiqueta = ab.get("Label")
        cuerpo = "".join(ab.itertext()).strip()
        partes.append(f"{etiqueta}: {cuerpo}" if etiqueta else cuerpo)
    abstract = "\n".join(partes)

    autores = []
    for au in a.findall("AuthorList/Author"):
        nombre = f"{texto(au, 'ForeName')} {texto(au, 'LastName')}".strip()
        if nombre:
            autores.append(nombre)

    doi = ""
    for aid in art.findall("PubmedData/ArticleIdList/ArticleId"):
        if aid.get("IdType") == "doi":
            doi = (aid.text or "").strip()

    fecha = a.find("Journal/JournalIssue/PubDate")
    anio = texto(fecha, "Year") if fecha is not None else ""
    tipos = [t.text for t in a.findall("PublicationTypeList/PublicationType") if t.text]
    mesh = [m.text for m in cit.findall("MeshHeadingList/MeshHeading/DescriptorName") if m.text]
    retractado = "Retracted Publication" in tipos or "Retraction of Publication" in tipos

    return {
        "pmid": pmid,
        "doi": doi,
        "slug": slugificar(titulo, anio),
        "titulo": titulo,
        "autores": autores,
        "revista": texto(a, "Journal/Title"),
        "anio": int(anio) if anio.isdigit() else None,
        "tipos": tipos,
        "abstract": abstract,
        "temas": clasificar(titulo, abstract),
        "mesh": mesh[:12],
        "puntaje": puntuar(tipos),
        "retractado": retractado,
        "url_pubmed": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
        "url_doi": f"https://doi.org/{doi}" if doi else "",
    }


def fusionar(existentes: list[dict], nuevos: list[dict]) -> tuple[list[dict], int]:
    """Une los estudios guardados con los recién traídos.

    Clave: PMID. Si un estudio ya existía, se queda la versión nueva
    (PubMed puede corregir datos); los demás se conservan. Así la
    colección crece con el tiempo y nunca pierde los estudios clave.
    Devuelve (lista fusionada, cuántos son realmente nuevos).
    """
    por_pmid = {e["pmid"]: e for e in existentes}
    agregados = 0
    for e in nuevos:
        if e["pmid"] not in por_pmid:
            agregados += 1
        por_pmid[e["pmid"]] = e
    fusion = sorted(por_pmid.values(), key=lambda e: (e["anio"] or 0, e["puntaje"]), reverse=True)
    return fusion, agregados


def main() -> None:
    ap = argparse.ArgumentParser(description="Ingesta de estudios desde PubMed")
    ap.add_argument("--max", type=int, default=15, help="máximo por consulta")
    ap.add_argument("--desde", type=int, default=2025, help="año desde el que buscar")
    ap.add_argument("--dias", type=int, default=0,
                    help="si es >0, busca solo estudios de los últimos N días (modo actualización)")
    ap.add_argument("--salida", default=str(AQUI / "data" / "estudios.json"))
    args = ap.parse_args()

    config = json.loads((AQUI / "consultas.json").read_text(encoding="utf-8"))
    ids: list[str] = list(config.get("semilla_pmids", []))
    for c in config["consultas"]:
        encontrados = buscar_ids(c["query"], args.max, args.desde, args.dias)
        print(f"[{c['nombre']}] {len(encontrados)} estudios")
        ids.extend(encontrados)

    ids = list(dict.fromkeys(ids))  # deduplica conservando el orden
    raiz = traer_articulos(ids)
    estudios = [parsear(art) for art in raiz.findall("PubmedArticle")]

    semillas = set(config.get("semilla_pmids", []))
    landmarks = set(config.get("landmark_pmids", []))
    estudios = [e for e in estudios
                if e["pmid"] in semillas or es_relevante(e["titulo"], e["abstract"], e["tipos"])]

    vistos, unicos = set(), []
    for e in estudios:
        clave = e["doi"] or e["pmid"]
        if clave not in vistos:
            vistos.add(clave)
            unicos.append(e)

    # Fusión con lo ya guardado: la colección crece y no pierde estudios.
    ruta_salida = Path(args.salida)
    existentes = []
    if ruta_salida.exists():
        try:
            existentes = json.loads(ruta_salida.read_text(encoding="utf-8"))["estudios"]
        except (json.JSONDecodeError, KeyError):
            existentes = []
    fusion, agregados = fusionar(existentes, unicos)
    # La colección guardada también pasa el filtro actual: si el filtro
    # se endurece, los estudios fuera de alcance salen en la siguiente
    # actualización (las semillas siempre se conservan).
    fusion = [e for e in fusion
              if e["pmid"] in semillas or es_relevante(e["titulo"], e["abstract"], e["tipos"])]
    for e in fusion:
        e["landmark"] = e["pmid"] in landmarks

    salida = {
        "generado_en": datetime.now(timezone.utc).isoformat(),
        "total": len(fusion),
        "estudios": fusion,
    }
    ruta_salida.parent.mkdir(parents=True, exist_ok=True)
    ruta_salida.write_text(json.dumps(salida, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nListo: {agregados} estudios nuevos, {len(fusion)} en total -> {args.salida}")
    for e in fusion[:5]:
        print(f"  - ({e['anio']}) {e['titulo'][:80]}")


if __name__ == "__main__":
    main()
