import { useState } from 'react';
import Icono from './Icono.jsx';

// Gráficos ilustrativos de la forma dosis-respuesta que describe
// Pelland et al. 2026: más volumen semanal tiende a dar más
// hipertrofia y fuerza, con rendimientos decrecientes (más marcados
// en fuerza), y la frecuencia favorece sobre todo la fuerza.
// NO son los coeficientes exactos del artículo: son curvas
// exponenciales de saturación que reproducen esa forma para
// explorarla. Las curvas publicadas están en el artículo original.

const gananciaHipertrofia = (series) => 100 * (1 - Math.exp(-series / 12));
const gananciaFuerza = (series) => 100 * (1 - Math.exp(-series / 8));

function zona(series) {
  if (series <= 0) return 'Sin trabajo';
  if (series < 5) return 'Bajo';
  if (series < 10) return 'Moderado';
  if (series <= 20) return 'Alto';
  return 'Muy alto';
}

export default function GraficoPelland({ urlDoi, urlPubmed }) {
  const [series, setSeries] = useState(10);
  const [sesiones, setSesiones] = useState(2);

  const ancho = 560; const alto = 260; const margen = 40;
  const x = (s) => margen + (s / 30) * (ancho - margen - 14);
  const y = (g) => alto - 30 - (g / 100) * (alto - 58);
  const camino = (fn) => Array.from({ length: 31 }, (_, s) => s)
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${x(s).toFixed(1)},${y(fn(s)).toFixed(1)}`).join(' ');

  const hip = gananciaHipertrofia(series);
  const fue = gananciaFuerza(series);
  const marginalHip = gananciaHipertrofia(series + 1) - hip;
  const marginalFue = gananciaFuerza(series + 1) - fue;

  // Forma ilustrativa del efecto de la frecuencia (mismo volumen total).
  const frecFuerza = [70, 88, 96, 100];
  const frecHip = [88, 96, 99, 100];

  return (
    <div>
      <svg viewBox={`0 0 ${ancho} ${alto}`} className="grafico" role="img" aria-label="Curvas ilustrativas de dosis-respuesta de volumen semanal">
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line x1={margen} x2={ancho - 14} y1={y(g)} y2={y(g)} stroke="var(--borde)" strokeWidth="1" />
            <text x={margen - 6} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--tinta-suave)">{g}</text>
          </g>
        ))}
        {[0, 5, 10, 15, 20, 25, 30].map((s) => (
          <text key={s} x={x(s)} y={alto - 10} textAnchor="middle" fontSize="11" fill="var(--tinta-suave)">{s}</text>
        ))}
        <path d={camino(gananciaHipertrofia)} fill="none" stroke="var(--primario)" strokeWidth="2.5" />
        <path d={camino(gananciaFuerza)} fill="none" stroke="var(--acento)" strokeWidth="2.5" strokeDasharray="6 4" />
        <line x1={x(series)} x2={x(series)} y1={y(0)} y2={y(100)} stroke="var(--tinta-suave)" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx={x(series)} cy={y(hip)} r="5" fill="var(--primario)" />
        <circle cx={x(series)} cy={y(fue)} r="5" fill="var(--acento)" />
      </svg>
      <div className="leyenda-zonas">
        <span><span className="punto" style={{ background: 'var(--primario)' }} /> Hipertrofia (índice ilustrativo)</span>
        <span><span className="punto" style={{ background: 'var(--acento)' }} /> Fuerza (índice ilustrativo)</span>
        <span>eje horizontal: series fraccionadas por semana</span>
      </div>

      <div className="grafico-controles">
        <label>
          Series semanales por músculo: <strong>{series}</strong> (zona {zona(series)})
          <input type="range" min="0" max="30" value={series} onChange={(ev) => setSeries(Number(ev.target.value))} />
        </label>
        <label>
          Sesiones por semana: <strong>{sesiones}</strong>
          <input type="range" min="1" max="4" value={sesiones} onChange={(ev) => setSesiones(Number(ev.target.value))} />
        </label>
      </div>

      <div className="detalles-resumen" style={{ marginTop: '12px' }}>
        <div><strong>{hip.toFixed(0)}</strong><span>índice hipertrofia</span></div>
        <div><strong>{fue.toFixed(0)}</strong><span>índice fuerza</span></div>
        <div><strong>+{marginalHip.toFixed(1)}</strong><span>aporta la serie {series + 1} (hipertrofia)</span></div>
        <div><strong>+{marginalFue.toFixed(1)}</strong><span>aporta la serie {series + 1} (fuerza)</span></div>
      </div>
      <p className="detalles-nota">
        Mueve el control y mira el aporte de la siguiente serie: al principio cada serie suma
        mucho y luego el aporte se achica. Esa es la forma de rendimientos decrecientes que
        encontró el metaanálisis, más marcada en fuerza que en hipertrofia.
      </p>

      <h3 style={{ margin: '18px 0 8px' }}>Frecuencia: repartir el mismo volumen</h3>
      {[['Fuerza', frecFuerza, 'var(--acento)'], ['Hipertrofia', frecHip, 'var(--primario)']].map(([nombre, valores, color]) => (
        <div className="musculo-fila" key={nombre}>
          <div className="musculo-cabecera">
            <strong>{nombre}</strong>
            <span>{sesiones} {sesiones === 1 ? 'sesión' : 'sesiones'}/sem · índice {valores[sesiones - 1]}</span>
          </div>
          <div className="musculo-barra">
            <div className="relleno" style={{ width: `${valores[sesiones - 1]}%`, background: color }} />
          </div>
        </div>
      ))}
      <p className="detalles-nota">
        Con el volumen total fijo, entrenar un músculo más veces por semana favorece sobre
        todo la fuerza; para hipertrofia el efecto de la frecuencia es menor una vez
        igualado el volumen. Por eso la calculadora sugiere repartir volúmenes altos en
        2 o más sesiones.
      </p>

      <p className="detalles-nota">
        <Icono nombre="limitaciones" tamano={14} /> Estos gráficos son ilustrativos: reproducen
        la forma de la dosis-respuesta descrita por el estudio, no sus coeficientes exactos.
        Las curvas publicadas y sus intervalos están en el artículo original
        {urlDoi && <> (<a href={urlDoi}>DOI</a>)</>}
        {urlPubmed && <> · <a href={urlPubmed}>PubMed</a></>}.
      </p>
    </div>
  );
}
