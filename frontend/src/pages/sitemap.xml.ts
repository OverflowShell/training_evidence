// Sitemap XML: lista todas las páginas para que Google las indexe.
// Usa la URL de `site` en astro.config.mjs; al desplegar, cambia ese
// valor por tu dominio real y el sitemap saldrá correcto.
import { cargarEstudios } from '../lib/estudios.js';

export async function GET({ site }: { site?: URL }) {
  const datos = await cargarEstudios();
  const base = (site?.toString() ?? 'http://localhost:4321/').replace(/\/?$/, '/');
  const temas = [...new Set(datos.estudios.flatMap((e) => e.temas))];
  const rutas = [
    '',
    'temas/',
    'calculadora/',
    'calculadora-1rm/',
    'comparar/',
    'metodologia/',
    ...temas.map((t) => `temas/${t}/`),
    ...datos.estudios.map((e) => `estudios/${e.slug}/`),
  ];
  const urls = rutas.map((r) => `  <url><loc>${base}${r}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
