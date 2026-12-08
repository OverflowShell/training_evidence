// RSS 2.0 con los estudios más recientes. Se genera en el build:
// cada vez que el worker traiga estudios nuevos y se reconstruya el
// sitio, el feed se actualiza solo. La hoja rss.xsl hace que el
// navegador lo muestre legible para humanos; los lectores RSS leen
// el XML directamente.
import { cargarEstudios } from '../lib/estudios.js';

const escapar = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
   .replaceAll('"', '&quot;').replaceAll("'", '&apos;');

// Recorta en un límite de palabra y agrega puntos suspensivos.
function recortar(texto: string, max = 280) {
  if (texto.length <= max) return texto;
  const corte = texto.lastIndexOf(' ', max);
  return `${texto.slice(0, corte > 0 ? corte : max)}…`;
}

export async function GET({ site }: { site?: URL }) {
  const datos = await cargarEstudios();
  const base = (site?.toString() ?? 'http://localhost:4321/').replace(/\/?$/, '/');
  const items = [...datos.estudios]
    .sort((a, b) => (b.anio ?? 0) - (a.anio ?? 0) || b.puntaje - a.puntaje)
    .slice(0, 30)
    .map((e) => {
      const texto = e.resumen?.conclusion ?? e.abstract;
      return `
    <item>
      <title>${escapar(e.titulo)}</title>
      <link>${base}estudios/${e.slug}/</link>
      <guid isPermaLink="true">${base}estudios/${e.slug}/</guid>
      <description>${escapar(`${e.revista} (${e.anio}). Respaldo ${e.puntaje}/40. ${recortar(texto)}`)}</description>
      <category>${escapar(e.temas.join(', '))}</category>
    </item>`;
    })
    .join('');

  const generado = datos.generado_en ? new Date(datos.generado_en).toUTCString() : new Date().toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/rss.xsl"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Evidencia de Ejercicio — estudios recientes</title>
    <link>${base}</link>
    <atom:link href="${base}rss.xml" rel="self" type="application/rss+xml"/>
    <description>Estudios recientes sobre hipertrofia, fuerza y entrenamiento, con resumen y fuente original.</description>
    <language>es</language>
    <lastBuildDate>${generado}</lastBuildDate>${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
