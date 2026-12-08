import { useEffect, useState } from 'react';
import Icono from './Icono.jsx';
import { nivelRespaldo, tipoPrincipal } from '../lib/formato.js';

const FILAS = [
  { etiqueta: 'Tipo de estudio', valor: (e) => tipoPrincipal(e.tipos) },
  { etiqueta: 'Año', valor: (e) => e.anio },
  { etiqueta: 'Revista', valor: (e) => e.revista },
  { etiqueta: 'Respaldo', valor: (e) => `${e.puntaje}/40 · ${nivelRespaldo(e.puntaje).etiqueta}` },
  { etiqueta: 'Población', valor: (e) => e.resumen?.poblacion ?? 'No reportado en el resumen' },
  { etiqueta: 'Entrenamiento', valor: (e) => e.resumen?.entrenamiento ?? 'No reportado en el resumen' },
  { etiqueta: 'Resultados', valor: (e) => e.resumen?.resultados ?? 'No reportado en el resumen' },
  { etiqueta: 'Conclusión', valor: (e) => e.resumen?.conclusion ?? e.abstract.slice(0, 400) },
  { etiqueta: 'Aplicación práctica', valor: (e) => e.resumen?.aplicacion_practica ?? 'No reportado en el resumen' },
  { etiqueta: 'Limitaciones', valor: (e) => e.resumen?.limitaciones ?? 'No reportado en el resumen' },
  {
    etiqueta: 'Datos clave',
    valor: (e) => {
      const d = e.resumen?.datos_clave ?? {};
      const partes = Object.entries(d).map(([k, v]) => `${k.replaceAll('_', ' ')}: ${v}`);
      return partes.length ? partes.join(' · ') : 'No reportado en el resumen';
    },
  },
];

export default function Comparador({ estudios }) {
  const [elegidos, setElegidos] = useState(['', '', '']);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slugs = ['a', 'b', 'c'].map((k) => params.get(k) ?? '');
    if (slugs.some(Boolean)) setElegidos(slugs);
  }, []);

  const porSlug = new Map(estudios.map((e) => [e.slug, e]));
  const seleccionados = elegidos.map((s) => porSlug.get(s)).filter(Boolean);

  function cambiar(indice, slug) {
    const nuevos = [...elegidos];
    nuevos[indice] = slug;
    setElegidos(nuevos);
    const params = new URLSearchParams();
    nuevos.forEach((s, i) => { if (s) params.set('abc'[i], s); });
    window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
  }

  return (
    <section>
      <div className="comparador-selectores">
        {[0, 1, 2].map((i) => (
          <label className="campo" key={i}>
            <select
              value={elegidos[i]}
              onChange={(ev) => cambiar(i, ev.target.value)}
              aria-label={`Estudio ${i + 1}`}
              style={{ paddingLeft: '14px' }}
            >
              <option value="">Estudio {i + 1}: elegir…</option>
              {estudios.map((e) => (
                <option key={e.slug} value={e.slug}>{e.titulo.slice(0, 70)}… ({e.anio})</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {seleccionados.length < 2 ? (
        <div className="tarjeta sin-resultados">
          <Icono nombre="comparar" tamano={40} />
          <p>Elige al menos dos estudios para compararlos lado a lado: población, entrenamiento, resultados, conclusión y respaldo.</p>
        </div>
      ) : (
        <div className="tabla-comparar">
          <table>
            <thead>
              <tr>
                <th> </th>
                {seleccionados.map((e) => (
                  <th key={e.slug}>
                    <a href={`/estudios/${e.slug}/`}>{e.titulo}</a>
                    <div style={{ fontWeight: 500, color: 'var(--tinta-suave)', marginTop: '4px' }}>
                      PMID {e.pmid}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FILAS.map((f) => (
                <tr key={f.etiqueta}>
                  <td>{f.etiqueta}</td>
                  {seleccionados.map((e) => <td key={e.slug}>{f.valor(e)}</td>)}
                </tr>
              ))}
              <tr>
                <td>Fuente</td>
                {seleccionados.map((e) => (
                  <td key={e.slug}>
                    <a href={e.url_pubmed}>Ver en PubMed</a>
                    {e.url_doi && <> · <a href={e.url_doi}>DOI</a></>}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <p style={{ color: 'var(--tinta-suave)', fontSize: '.9rem' }}>
        La comparación usa los resúmenes estructurados de cada ficha. Los datos no reportados
        en el abstract se muestran como “No reportado en el resumen”; verifica siempre en PubMed.
      </p>
    </section>
  );
}
