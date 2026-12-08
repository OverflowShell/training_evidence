// Carga los estudios para generar las páginas.
//
// Al compilar (npm run build / npm run dev), intenta leerlos de la API:
// así, cada reconstrucción incluye los estudios nuevos que la ingesta
// haya guardado en la base de datos, con sus resúmenes. Si la API no
// responde, usa el JSON local de respaldo (que resumir.py mantiene
// actualizado desde la base, resúmenes incluidos).
//
// La API gratuita de Render duerme sin tráfico y tarda ~1 minuto en
// despertar: por eso primero se le da un toque a /health y la lectura
// se reintenta. Sin esto, la compilación en Vercel caería al respaldo
// aunque la API estuviera sana, solo dormida.
import respaldo from '../data/estudios.json';

const API = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:8000';

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedirEstudios() {
  const control = new AbortController();
  const corte = setTimeout(() => control.abort(), 90_000);
  try {
    const r = await fetch(`${API}/api/studies?limite=500`, { signal: control.signal });
    if (!r.ok) throw new Error('API no disponible');
    const datos = await r.json();
    if (!datos.estudios?.length) throw new Error('API sin estudios');
    return datos.estudios;
  } finally {
    clearTimeout(corte);
  }
}

async function cargar() {
  // Toque de despertar: no importa si falla, solo inicia el arranque.
  fetch(`${API}/health`).catch(() => {});
  for (const pausa of [0, 3_000, 8_000]) {
    if (pausa) await esperar(pausa);
    try {
      const estudios = await pedirEstudios();
      return { estudios, generado_en: new Date().toISOString(), fuente: 'api' };
    } catch {
      // Se reintenta; si la API sigue sin responder, manda el respaldo.
    }
  }
  return { estudios: respaldo.estudios, generado_en: respaldo.generado_en, fuente: 'json' };
}

// Caché corta: la compilación genera decenas de páginas en segundos
// y no debe repetir los reintentos por página; en desarrollo, un
// minuto después se vuelve a leer la API y se ven los estudios nuevos.
let cache = null;
export async function cargarEstudios() {
  if (!cache || Date.now() - cache.en > 60_000) {
    cache = { en: Date.now(), promesa: cargar() };
  }
  return cache.promesa;
}
