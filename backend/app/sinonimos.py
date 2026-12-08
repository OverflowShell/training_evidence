"""Sinónimos ES -> EN para buscar en español estudios escritos en inglés.

La búsqueda expande cada término: buscar "sentadilla" también busca
"squat". Es la misma idea de la tabla de sinónimos de Medicina Herbal.
"""

SINONIMOS = {
    "hipertrofia": ["hypertrophy", "muscle growth"],
    "fuerza": ["strength"],
    "volumen": ["volume", "sets"],
    "frecuencia": ["frequency"],
    "cargas": ["load", "loads"],
    "carga": ["load"],
    "descanso": ["rest"],
    "fallo": ["failure"],
    "sentadilla": ["squat"],
    "peso muerto": ["deadlift"],
    "press banca": ["bench press"],
    "banca": ["bench press"],
    "dominadas": ["pull-up", "pull up", "chin-up"],
    "gemelos": ["calf", "calves", "gastrocnemius"],
    "biceps": ["biceps", "bicep"],
    "bíceps": ["biceps", "bicep"],
    "triceps": ["triceps"],
    "tríceps": ["triceps"],
    "hombro": ["shoulder", "deltoid"],
    "espalda": ["back", "latissimus"],
    "pierna": ["leg", "quadriceps", "hamstring"],
    "mujeres": ["women", "female"],
    "principiantes": ["untrained", "beginner", "novice"],
    "mayores": ["older adults", "elderly", "aging"],
    "creatina": ["creatine"],
    "proteina": ["protein"],
    "proteína": ["protein"],
    "fatiga": ["fatigue"],
    "dolor": ["pain", "soreness"],
    "lesion": ["injury"],
    "lesión": ["injury"],
    "rodilla": ["knee"],
    "cadera": ["hip"],
    "gluteo": ["glute", "gluteal", "hip thrust"],
    "glúteo": ["glute", "gluteal", "hip thrust"],
    "cuadriceps": ["quadriceps"],
    "cuádriceps": ["quadriceps"],
    "isquiotibiales": ["hamstring"],
    "pantorrilla": ["calf", "calves"],
    "abdomen": ["core", "abdominal"],
    "cardio": ["aerobic", "cardiovascular"],
    "grasa": ["fat loss", "body fat", "weight loss"],
    "sueño": ["sleep"],
    "sueno": ["sleep"],
}


def expandir(consulta: str) -> list[str]:
    """Devuelve los términos a buscar: el original + sus sinónimos."""
    q = consulta.strip().lower()
    if not q:
        return []
    terminos = [q]
    for es, en in SINONIMOS.items():
        if es in q:
            terminos.extend(en)
    return list(dict.fromkeys(terminos))
