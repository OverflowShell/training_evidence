// Etiquetas y niveles en español para mostrar los estudios.

const TIPOS_ES = {
  'Meta-Analysis': 'Metaanálisis',
  'Systematic Review': 'Revisión sistemática',
  'Randomized Controlled Trial': 'Ensayo controlado aleatorizado',
  'Clinical Trial': 'Ensayo clínico',
  'Controlled Clinical Trial': 'Ensayo clínico controlado',
  Review: 'Revisión',
  'Journal Article': 'Artículo',
  'Scoping Review': 'Revisión de alcance',
  'Network Meta-Analysis': 'Metaanálisis en red',
  'Observational Study': 'Estudio observacional',
  'Comparative Study': 'Estudio comparativo',
  'Evaluation Study': 'Estudio de evaluación',
  'Multicenter Study': 'Estudio multicéntrico',
  'Validation Study': 'Estudio de validación',
  'Case Reports': 'Reporte de caso',
  'Historical Article': 'Artículo histórico',
  Guideline: 'Guía',
  'Practice Guideline': 'Guía de práctica',
  'Consensus Statement': 'Consenso',
  Letter: 'Carta',
  Editorial: 'Editorial',
  Comment: 'Comentario',
  'Published Erratum': 'Fe de erratas',
  'Research Support, Non-U.S. Gov\'t': 'Financiación',
};

export function tipoPrincipal(tipos) {
  const orden = [
    'Meta-Analysis', 'Network Meta-Analysis', 'Systematic Review',
    'Randomized Controlled Trial', 'Clinical Trial',
    'Controlled Clinical Trial', 'Scoping Review', 'Review',
  ];
  const elegido = orden.find((t) => tipos.includes(t))
    ?? tipos.find((t) => t !== 'Journal Article')
    ?? 'Journal Article';
  return TIPOS_ES[elegido] ?? elegido;
}

export function nivelRespaldo(puntaje) {
  if (puntaje >= 35) return { etiqueta: 'Respaldo alto', clase: 'alto' };
  if (puntaje >= 20) return { etiqueta: 'Respaldo medio', clase: 'medio' };
  return { etiqueta: 'Respaldo bajo', clase: 'bajo' };
}

export const ICONO_TEMA = {
  hipertrofia: 'musculo',
  fuerza: 'logo',
  volumen: 'capas',
  frecuencia: 'repetir',
  cargas: 'peso',
  'proximidad-al-fallo': 'llama',
  descanso: 'temporizador',
  'rango-de-movimiento': 'rango',
  ejercicios: 'actividad',
};

export const NOMBRE_TEMA = {
  hipertrofia: 'Hipertrofia',
  fuerza: 'Fuerza',
  volumen: 'Volumen',
  frecuencia: 'Frecuencia',
  cargas: 'Cargas',
  'proximidad-al-fallo': 'Proximidad al fallo',
  descanso: 'Descanso',
  'rango-de-movimiento': 'Rango de movimiento',
  ejercicios: 'Ejercicios específicos',
};

export const TIPOS_FILTRO = [
  { valor: 'Meta-Analysis', nombre: 'Metaanálisis' },
  { valor: 'Systematic Review', nombre: 'Revisión sistemática' },
  { valor: 'Randomized Controlled Trial', nombre: 'Ensayo controlado aleatorizado' },
  { valor: 'Clinical Trial', nombre: 'Ensayo clínico' },
  { valor: 'Review', nombre: 'Revisión' },
  { valor: 'Journal Article', nombre: 'Artículo' },
];

export const POBLACIONES = {
  mayores: { nombre: 'Adultos mayores', terminos: ['older adults', 'elderly', 'seniors', 'aged 60', 'aged 65'] },
  mujeres: { nombre: 'Mujeres', terminos: ['women', 'female'] },
  hombres: { nombre: 'Hombres', terminos: [' men ', ' male ', 'males'] },
  atletas: { nombre: 'Atletas / entrenados', terminos: ['athletes', 'trained men', 'trained women', 'competitive'] },
  principiantes: { nombre: 'Principiantes', terminos: ['untrained', 'novice', 'beginners'] },
  jovenes: { nombre: 'Jóvenes / adolescentes', terminos: ['adolescents', 'youth', 'young adults', 'teenagers'] },
};

export function coincidePoblacion(e, grupo) {
  const g = POBLACIONES[grupo];
  if (!g) return true;
  const texto = ` ${e.titulo} ${e.abstract} `.toLowerCase();
  return g.terminos.some((t) => texto.includes(t));
}

// PubMed entrega "Joshua C Pelland" o "Pelland JC"; APA pide
// "Pelland, J. C.". Soporta ambos formatos.
function autorAPA(autor) {
  const partes = autor.trim().split(/\s+/);
  if (partes.length < 2) return autor;
  const ultimo = partes[partes.length - 1];
  if (/^[A-Z]{1,4}$/.test(ultimo)) {
    // Formato "Apellido INICIALES"
    return `${partes.slice(0, -1).join(' ')}, ${[...ultimo].map((l) => `${l}.`).join(' ')}`;
  }
  // Formato "Nombre(s) Apellido": apellido = última palabra.
  const iniciales = partes.slice(0, -1).map((p) => `${p[0]}.`).join(' ');
  return `${ultimo}, ${iniciales}`;
}

function apellidoDe(autor) {
  const partes = autor.trim().split(/\s+/);
  const ultimo = partes[partes.length - 1];
  return /^[A-Z]{1,4}$/.test(ultimo) ? partes[0] : ultimo;
}

export function citaAPA(e) {
  const autores = e.autores.map(autorAPA);
  const lista = autores.length > 1
    ? `${autores.slice(0, -1).join(', ')}, & ${autores[autores.length - 1]}`
    : autores[0] ?? 'Autor desconocido';
  const enlace = e.url_doi || e.url_pubmed;
  return `${lista} (${e.anio}). ${e.titulo.replace(/\.$/, '')}. ${e.revista}. ${enlace}`;
}

export function citaBibtex(e) {
  const primero = apellidoDe(e.autores[0] ?? 'estudio').toLowerCase().replace(/[^a-z]/g, '');
  const clave = `${primero}${e.anio}pmid${e.pmid}`;
  const lineas = [
    `@article{${clave},`,
    `  author = {${e.autores.join(' and ')}},`,
    `  title = {${e.titulo.replace(/\.$/, '')}},`,
    `  journal = {${e.revista}},`,
    `  year = {${e.anio}},`,
  ];
  if (e.doi) lineas.push(`  doi = {${e.doi}},`);
  lineas.push(`  pmid = {${e.pmid}},`, `  url = {${e.url_pubmed}}`, '}');
  return lineas.join('\n');
}

export function fechaLarga(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('es-PE', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}
