import { useState } from 'react';
import Icono from './Icono.jsx';

// Fórmulas publicadas de estimación del 1RM desde una serie submáxima.
// Ninguna es exacta: coinciden razonablemente hasta ~10 repeticiones
// y divergen con series largas, por eso se muestran todas y el promedio.
const FORMULAS = [
  { nombre: 'Epley', calcular: (w, r) => w * (1 + r / 30) },
  { nombre: 'Brzycki', calcular: (w, r) => (r >= 37 ? NaN : (w * 36) / (37 - r)) },
  { nombre: 'Lombardi', calcular: (w, r) => w * Math.pow(r, 0.1) },
  { nombre: "O'Conner", calcular: (w, r) => w * (1 + r / 40) },
  { nombre: 'Wathan', calcular: (w, r) => (w * 100) / (48.8 + 53.8 * Math.exp(-0.075 * r)) },
];

const PORCENTAJES = [100, 95, 92.5, 90, 87.5, 85, 82.5, 80, 77.5, 75, 72.5, 70, 67.5, 65, 60, 55, 50];

export default function Calculadora1RM() {
  const [peso, setPeso] = useState(100);
  const [reps, setReps] = useState(5);
  const [rir, setRir] = useState(0);
  const [unidad, setUnidad] = useState('kg');

  const repsEfectivas = Math.max(1, Math.min(20, reps + rir));
  const resultados = FORMULAS.map((f) => ({ nombre: f.nombre, valor: f.calcular(peso, repsEfectivas) }))
    .filter((r) => Number.isFinite(r.valor) && r.valor > 0);
  const promedio = resultados.length
    ? resultados.reduce((s, r) => s + r.valor, 0) / resultados.length
    : 0;
  const fmt = (n) => n.toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

  // Curva %1RM según repeticiones (Brzycki y Epley) para el gráfico.
  const ancho = 560; const alto = 240; const margen = 36;
  const x = (r) => margen + ((r - 1) / 14) * (ancho - margen * 1.4);
  const y = (pct) => alto - 28 - ((pct - 50) / 50) * (alto - 56);
  const camino = (fn) => Array.from({ length: 15 }, (_, i) => i + 1)
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${x(r).toFixed(1)},${y(fn(r)).toFixed(1)}`).join(' ');
  const pctBrzycki = (r) => ((37 - r) / 36) * 100;
  const pctEpley = (r) => 100 / (1 + r / 30);

  return (
    <div className="calc-rejilla">
      <section className="tarjeta">
        <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '9px' }}>
          <Icono nombre="peso" tamano={20} /> Tu serie de referencia
        </h2>
        <p style={{ color: 'var(--tinta-suave)', fontSize: '.92rem' }}>
          Ingresa un peso que puedas mover con buena técnica y cuántas repeticiones
          completaste. Si te quedaron repeticiones en reserva, súmalas en RIR: la
          estimación usa repeticiones efectivas.
        </p>
        <div className="calc-fila" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          <div>
            <label>Peso ({unidad})</label>
            <input type="number" min="1" max="1000" value={peso} onChange={(ev) => setPeso(Math.max(0, Number(ev.target.value) || 0))} />
          </div>
          <div>
            <label>Repeticiones</label>
            <input type="number" min="1" max="20" value={reps} onChange={(ev) => setReps(Math.max(1, Math.min(20, Number(ev.target.value) || 1)))} />
          </div>
          <div>
            <label>RIR (en reserva)</label>
            <input type="number" min="0" max="10" value={rir} onChange={(ev) => setRir(Math.max(0, Math.min(10, Number(ev.target.value) || 0)))} />
          </div>
        </div>
        <div className="fila-botones">
          <button type="button" className={`boton ${unidad === 'kg' ? 'primario' : ''}`} onClick={() => setUnidad('kg')}>Kilogramos</button>
          <button type="button" className={`boton ${unidad === 'lb' ? 'primario' : ''}`} onClick={() => setUnidad('lb')}>Libras</button>
        </div>

        <div className="rm-resultado">
          <span>1RM estimado (promedio)</span>
          <strong>{fmt(promedio)} {unidad}</strong>
          <small>con {repsEfectivas} repeticiones efectivas</small>
        </div>

        <table className="tabla-rm">
          <thead><tr><th>Fórmula</th><th>1RM estimado</th></tr></thead>
          <tbody>
            {resultados.map((r) => (
              <tr key={r.nombre}><td>{r.nombre}</td><td>{fmt(r.valor)} {unidad}</td></tr>
            ))}
          </tbody>
        </table>

        {repsEfectivas > 10 && (
          <p className="detalles-nota">
            <Icono nombre="limitaciones" tamano={14} /> Con más de 10 repeticiones las fórmulas
            pierden precisión y se separan entre sí. Para una estimación más confiable usa una
            serie de 3 a 8 repeticiones.
          </p>
        )}
        <p className="detalles-nota">
          Estimar el 1RM con series submáximas evita el riesgo y la fatiga de probar un máximo
          real. Si pruebas tu 1RM directamente, hazlo con técnica sólida, calentamiento
          progresivo y alguien que te asista.
        </p>
      </section>

      <section className="tarjeta">
        <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '9px' }}>
          <Icono nombre="resultados" tamano={20} /> Cargas según tu 1RM
        </h2>
        <table className="tabla-rm">
          <thead><tr><th>% del 1RM</th><th>Carga</th><th>Reps aprox.</th></tr></thead>
          <tbody>
            {PORCENTAJES.map((p) => (
              <tr key={p}>
                <td>{p}%</td>
                <td>{fmt((promedio * p) / 100)} {unidad}</td>
                <td>{Math.max(1, Math.round(37 - 36 * (p / 100)))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="detalles-nota">
          Las repeticiones aproximadas salen de la relación inversa de Brzycki y varían por
          ejercicio y persona: úsalas como referencia para planificar, no como promesa.
        </p>

        <h3 style={{ margin: '18px 0 6px' }}>% del 1RM según repeticiones</h3>
        <svg viewBox={`0 0 ${ancho} ${alto}`} className="grafico" role="img" aria-label="Gráfico del porcentaje del 1RM según repeticiones">
          {[50, 60, 70, 80, 90, 100].map((p) => (
            <g key={p}>
              <line x1={margen} x2={ancho - 12} y1={y(p)} y2={y(p)} stroke="var(--borde)" strokeWidth="1" />
              <text x={margen - 6} y={y(p) + 4} textAnchor="end" fontSize="11" fill="var(--tinta-suave)">{p}%</text>
            </g>
          ))}
          {[1, 3, 5, 8, 10, 12, 15].map((r) => (
            <text key={r} x={x(r)} y={alto - 8} textAnchor="middle" fontSize="11" fill="var(--tinta-suave)">{r}</text>
          ))}
          <path d={camino(pctBrzycki)} fill="none" stroke="var(--primario)" strokeWidth="2.5" />
          <path d={camino(pctEpley)} fill="none" stroke="var(--acento)" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx={x(repsEfectivas)} cy={y(pctBrzycki(repsEfectivas))} r="5" fill="var(--primario)" />
          <text x={x(repsEfectivas)} y={y(pctBrzycki(repsEfectivas)) - 10} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primario)">
            {fmt(pctBrzycki(repsEfectivas))}%
          </text>
        </svg>
        <div className="leyenda-zonas">
          <span><span className="punto" style={{ background: 'var(--primario)' }} /> Brzycki</span>
          <span><span className="punto" style={{ background: 'var(--acento)' }} /> Epley</span>
          <span>eje horizontal: repeticiones</span>
        </div>
      </section>
    </div>
  );
}
