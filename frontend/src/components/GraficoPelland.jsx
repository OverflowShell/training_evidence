import { useState } from 'react';
import Icono from './Icono.jsx';

// Dosis-respuesta de Pelland et al. (Sports Medicine, 2025; 67 estudios,
// 2.058 participantes). Datos reales del artículo:
// - Volumen e hipertrofia: modelo de raíz cuadrada; pendiente marginal
//   media +0,24 % de tamaño muscular por serie fraccionada semanal
//   (CrI 95 %: 0,15 a 0,33; probabilidad > 0: 100 %).
// - Volumen y fuerza: modelo recíproco con meseta funcional;
//   +0,21 % de fuerza máxima por serie (CrI 95 %: 0,16 a 0,26; 100 %).
// - Frecuencia e hipertrofia (volumen igualado): +0,32 % por sesión
//   semanal extra (CrI 95 %: -0,14 a 0,82; probabilidad > 0: 91,3 %),
//   compatible con un efecto despreciable.
// - Frecuencia y fuerza: +3,27 % por sesión semanal extra
//   (CrI 95 %: 2,74 a 3,84; probabilidad > 0: 100 %), con rendimientos
//   decrecientes (modelo recíproco).
// Las curvas del gráfico reproducen la FORMA de esos modelos (raíz
// cuadrada y recíproco) normalizada a un índice 0-100; no son los
// coeficientes exactos ni predicen ganancias individuales.

const MAX_SERIES = 42;
const gananciaHipertrofia = (series) => 100 * Math.sqrt(Math.min(series, MAX_SERIES) / MAX_SERIES);
const gananciaFuerza = (series) => 100 * (1 - 1 / (1 + series / 2.2));

const NIVELES_HIPERTROFIA = [
  ['Dosis mínima eficaz', '4', 'Suficiente para hipertrofia detectable'],
  ['Eficiencia alta', '5-10', '~6 series más para otra ganancia detectable'],
  ['Eficiencia intermedia', '11-18', '~8,5 series más por ganancia detectable'],
  ['Eficiencia baja', '19-29', '~10,75 series más por ganancia detectable'],
  ['Eficiencia mínima', '30-42', '~12,5 series más por ganancia detectable'],
  ['Incierto', '43+', 'Datos insuficientes'],
];
const NIVELES_FUERZA = [
  ['Dosis mínima eficaz', '1', 'Suficiente para ganancia de fuerza detectable'],
  ['Eficiencia alta', '2', '~0,75 series más para otra ganancia detectable'],
  ['Eficiencia intermedia', '3-4', '~2,25 series más por ganancia detectable'],
  ['Eficiencia baja', '5+', 'Más series no mejoran la fuerza de forma consistente (meseta)'],
];

function zona(series) {
  if (series <= 0) return 'Sin trabajo';
  if (series < 4) return 'Bajo la dosis mínima de hipertrofia';
  if (series <= 10) return 'Eficiencia alta';
  if (series <= 18) return 'Eficiencia intermedia';
  if (series <= 29) return 'Eficiencia baja';
  return 'Eficiencia mínima';
}

export default function GraficoPelland({ urlDoi, urlPubmed }) {
  const [series, setSeries] = useState(10);
  const [sesiones, setSesiones] = useState(2);

  const ancho = 560; const alto = 260; const margen = 40;
  const x = (s) => margen + (s / MAX_SERIES) * (ancho - margen - 14);
  const y = (g) => alto - 30 - (g / 100) * (alto - 58);
  const camino = (fn) => Array.from({ length: MAX_SERIES + 1 }, (_, s) => s)
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${x(s).toFixed(1)},${y(fn(s)).toFixed(1)}`).join(' ');

  const hip = gananciaHipertrofia(series);
  const fue = gananciaFuerza(series);
  const marginalHip = gananciaHipertrofia(series + 1) - hip;
  const marginalFue = gananciaFuerza(series + 1) - fue;

  // Efecto de la frecuencia con el volumen total fijo, según el artículo:
  // hipertrofia casi plana (efecto compatible con despreciable) y fuerza
  // con subida clara y rendimientos decrecientes.
  const frecFuerza = [62, 84, 94, 100];
  const frecHip = [94, 97, 99, 100];

  return (
    <div>
      <svg viewBox={`0 0 ${ancho} ${alto}`} className="grafico" role="img" aria-label="Curvas de dosis-respuesta de volumen semanal según Pelland et al.">
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line x1={margen} x2={ancho - 14} y1={y(g)} y2={y(g)} stroke="var(--borde)" strokeWidth="1" />
            <text x={margen - 6} y={y(g) + 4} textAnchor="end" fontSize="11" fill="var(--tinta-suave)">{g}</text>
          </g>
        ))}
        {[0, 7, 14, 21, 28, 35, 42].map((s) => (
          <text key={s} x={x(s)} y={alto - 10} textAnchor="middle" fontSize="11" fill="var(--tinta-suave)">{s}</text>
        ))}
        <path d={camino(gananciaHipertrofia)} fill="none" stroke="var(--primario)" strokeWidth="2.5" />
        <path d={camino(gananciaFuerza)} fill="none" stroke="var(--acento)" strokeWidth="2.5" strokeDasharray="6 4" />
        <line x1={x(series)} x2={x(series)} y1={y(0)} y2={y(100)} stroke="var(--tinta-suave)" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx={x(series)} cy={y(hip)} r="5" fill="var(--primario)" />
        <circle cx={x(series)} cy={y(fue)} r="5" fill="var(--acento)" />
      </svg>
      <div className="leyenda-zonas">
        <span><span className="punto" style={{ background: 'var(--primario)' }} /> Hipertrofia (raíz cuadrada: sigue subiendo)</span>
        <span><span className="punto" style={{ background: 'var(--acento)' }} /> Fuerza (recíproco: meseta temprana)</span>
        <span>eje horizontal: series fraccionadas por semana (directa = 1, indirecta = 0,5)</span>
      </div>

      <div className="grafico-controles">
        <label>
          Series semanales por músculo: <strong>{series}</strong> ({zona(series)})
          <input type="range" min="0" max={MAX_SERIES} value={series} onChange={(ev) => setSeries(Number(ev.target.value))} />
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
        En el estudio, cada serie fraccionada semanal adicional se asoció en promedio con
        +0,24 % de tamaño muscular y +0,21 % de fuerza máxima (pendientes marginales medias;
        probabilidad de efecto positivo: 100 % en ambos). La diferencia está en la forma: la
        hipertrofia sigue creciendo con el volumen (modelo de raíz cuadrada, sin meseta clara
        hasta 42 series), mientras la fuerza llega a una meseta funcional: desde unas 5 series
        semanales, añadir más no mejora la fuerza de forma consistente.
      </p>

      <h3 style={{ margin: '18px 0 8px' }}>Niveles de eficiencia por volumen (datos del artículo)</h3>
      <p className="detalles-nota">
        Cuántas series semanales hacen falta para cada ganancia detectable adicional
        (tablas 3 y 4 del estudio). Fíjate en el contraste: para hipertrofia la dosis mínima
        eficaz es 4 series y cada salto pide cada vez más; para fuerza basta 1 serie y la
        meseta llega pronto.
      </p>
      {[['Hipertrofia', NIVELES_HIPERTROFIA], ['Fuerza', NIVELES_FUERZA]].map(([titulo, niveles]) => (
        <div key={titulo} style={{ marginBottom: '12px' }}>
          <strong>{titulo}</strong>
          {niveles.map(([nivel, rango, descripcion]) => (
            <div className="musculo-fila" key={nivel}>
              <div className="musculo-cabecera">
                <span>{nivel} · <strong>{rango} series/sem</strong></span>
                <span>{descripcion}</span>
              </div>
            </div>
          ))}
        </div>
      ))}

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
        Con el volumen total fijo, la frecuencia casi no mueve la hipertrofia: +0,32 % por
        sesión semanal extra, con intervalo de credibilidad del 95 % de -0,14 a 0,82 %, es
        decir, compatible con un efecto despreciable (probabilidad de efecto positivo:
        91,3 %). Por eso la barra de hipertrofia apenas cambia al mover el control: así lo
        encontró el estudio. En cambio, la fuerza sí responde a la frecuencia: +3,27 % por
        sesión extra (CrI 95 %: 2,74 a 3,84 %; probabilidad 100 %), con rendimientos
        decrecientes. En la práctica: reparte el volumen en más sesiones para ganar fuerza y
        para acumular series semanales con mejor calidad; para hipertrofia manda el total de
        series, no cómo las repartes.
      </p>

      <p className="detalles-nota">
        <Icono nombre="limitaciones" tamano={14} /> Las curvas reproducen la forma de los
        modelos del estudio (raíz cuadrada para hipertrofia, recíproco para fuerza)
        normalizada a un índice 0-100; los porcentajes y niveles citados sí son los valores
        publicados. Son promedios de 67 estudios y 2.058 participantes (79 % hombres, edad
        media 25 años), ajustados por duración y nivel de entrenamiento: no predicen tu
        ganancia individual. Curvas e intervalos completos en el artículo original
        {urlDoi && <> (<a href={urlDoi}>DOI</a>)</>}
        {urlPubmed && <> · <a href={urlPubmed}>PubMed</a></>}.
      </p>
    </div>
  );
}
