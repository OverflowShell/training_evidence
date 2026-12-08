import { useEffect, useState } from 'react';
import Icono from './Icono.jsx';
import { ALIAS_ANTIGUOS, EJERCICIOS, MUSCULOS, SPLITS } from '../lib/ejercicios.js';

const EJEMPLO = [
  { ejercicio: 'Sentadilla con barra', series: 4, sesiones: 2 },
  { ejercicio: 'Press banca', series: 4, sesiones: 2 },
  { ejercicio: 'Peso muerto rumano', series: 3, sesiones: 2 },
  { ejercicio: 'Dominadas', series: 4, sesiones: 2 },
  { ejercicio: 'Hip thrust', series: 3, sesiones: 1 },
  { ejercicio: 'Curl con barra', series: 3, sesiones: 2 },
  { ejercicio: 'Extensión en polea con barra', series: 3, sesiones: 2 },
];

function zona(series) {
  if (series <= 0) return { etiqueta: 'Sin trabajo', color: 'var(--bajo)' };
  if (series < 5) return { etiqueta: 'Bajo', color: '#94a3b8' };
  if (series < 10) return { etiqueta: 'Moderado', color: '#d97706' };
  if (series <= 20) return { etiqueta: 'Alto', color: 'var(--alto)' };
  return { etiqueta: 'Muy alto', color: '#c2410c' };
}

const porNombre = new Map(EJERCICIOS.map((e) => [e.nombre, e]));
const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

// Reparte una rutina libre (series × sesiones) en los días de un split:
// cada ejercicio va a los primeros días cuyo grupo sugerido coincide,
// hasta cubrir sus sesiones.
function repartir(filas, dias) {
  const resultado = dias.map(() => []);
  for (const f of filas) {
    const ej = porNombre.get(f.ejercicio);
    if (!ej) continue;
    const coincidentes = dias
      .map((d, i) => (d.grupos.includes(ej.grupo) ? i : -1))
      .filter((i) => i >= 0);
    const destinos = (coincidentes.length ? coincidentes : [0]).slice(0, Math.max(1, f.sesiones));
    for (const i of destinos) {
      const existente = resultado[i].find((x) => x.ejercicio === f.ejercicio);
      if (existente) existente.series = Math.min(30, existente.series + f.series);
      else resultado[i].push({ ejercicio: f.ejercicio, series: f.series });
    }
  }
  return resultado;
}

export default function Calculadora({ slugPelland }) {
  const [splitId, setSplitId] = useState('libre');
  const [filasLibre, setFilasLibre] = useState([]);
  const [porDia, setPorDia] = useState({});
  const [diaActivo, setDiaActivo] = useState(0);
  const [grupo, setGrupo] = useState('Pecho');
  const [busqueda, setBusqueda] = useState('');
  const [mostrarDetalles, setMostrarDetalles] = useState(false);
  const [mostrarConsejos, setMostrarConsejos] = useState(false);
  const [resumenCopiado, setResumenCopiado] = useState(false);

  const split = SPLITS.find((s) => s.id === splitId) ?? SPLITS[0];
  const esLibre = splitId === 'libre';
  const dias = split.dias;
  const entradasDia = porDia[splitId] ?? dias.map(() => []);

  useEffect(() => {
    try {
      const v2 = JSON.parse(localStorage.getItem('calculadora-rutina-v2') ?? 'null');
      if (v2) {
        setSplitId(v2.splitId ?? 'libre');
        setFilasLibre(v2.filasLibre ?? []);
        setPorDia(v2.porDia ?? {});
        return;
      }
      const viejo = JSON.parse(localStorage.getItem('calculadora-volumen') ?? 'null');
      if (Array.isArray(viejo) && viejo.length) {
        setFilasLibre(viejo.map((f) => ({ ...f, ejercicio: ALIAS_ANTIGUOS[f.ejercicio] ?? f.ejercicio })));
      }
    } catch { /* sin guardado */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('calculadora-rutina-v2', JSON.stringify({ splitId, filasLibre, porDia }));
    } catch { /* modo privado */ }
  }, [splitId, filasLibre, porDia]);

  // ---- Aportes unificados: series semanales por ejercicio ----
  const aportes = esLibre
    ? filasLibre.map((f) => ({ ejercicio: f.ejercicio, seriesSem: f.series * f.sesiones, sesiones: f.sesiones, dias: null }))
    : (() => {
        const mapa = new Map();
        entradasDia.forEach((entradas, dia) => {
          for (const e of entradas) {
            const actual = mapa.get(e.ejercicio) ?? { ejercicio: e.ejercicio, seriesSem: 0, dias: [] };
            actual.seriesSem += e.series;
            actual.dias.push(dia);
            mapa.set(e.ejercicio, actual);
          }
        });
        return [...mapa.values()];
      })();

  const totales = Object.fromEntries(MUSCULOS.map((m) => [m, { series: 0, sesiones: 0 }]));
  for (const a of aportes) {
    const ej = porNombre.get(a.ejercicio);
    if (!ej) continue;
    for (const m of ej.directos) totales[m].series += a.seriesSem;
    for (const m of ej.indirectos) totales[m].series += a.seriesSem * 0.5;
  }
  for (const m of MUSCULOS) {
    if (esLibre) {
      totales[m].sesiones = Math.max(0, ...aportes
        .filter((a) => { const ej = porNombre.get(a.ejercicio); return ej && (ej.directos.includes(m) || ej.indirectos.includes(m)); })
        .map((a) => a.sesiones));
    } else {
      const diasDirectos = new Set();
      const diasIndirectos = new Set();
      entradasDia.forEach((entradas, dia) => {
        for (const e of entradas) {
          const ej = porNombre.get(e.ejercicio);
          if (!ej) continue;
          if (ej.directos.includes(m)) diasDirectos.add(dia);
          if (ej.indirectos.includes(m)) diasIndirectos.add(dia);
        }
      });
      totales[m].sesiones = diasDirectos.size || diasIndirectos.size;
    }
  }
  const conTrabajo = MUSCULOS.filter((m) => totales[m].series > 0);

  // ---- Análisis por día (solo splits) ----
  const resumenDias = esLibre ? [] : dias.map((d, i) => {
    const entradas = entradasDia[i] ?? [];
    const seriesDia = entradas.reduce((s, e) => s + e.series, 0);
    const directosDia = {};
    const indirectosDia = {};
    for (const e of entradas) {
      const ej = porNombre.get(e.ejercicio);
      if (!ej) continue;
      for (const m of ej.directos) directosDia[m] = (directosDia[m] ?? 0) + e.series;
      for (const m of ej.indirectos) indirectosDia[m] = (indirectosDia[m] ?? 0) + e.series;
    }
    return { nombre: d.nombre, series: seriesDia, minutos: seriesDia * 3, directosDia, indirectosDia, ejercicios: entradas.length };
  });

  // ---- Detalles: desglose fraccional ----
  const desglose = {};
  for (const m of MUSCULOS) {
    const directas = [];
    const indirectas = [];
    for (const a of aportes) {
      const ej = porNombre.get(a.ejercicio);
      if (!ej) continue;
      if (ej.directos.includes(m)) directas.push({ nombre: a.ejercicio, series: a.seriesSem });
      if (ej.indirectos.includes(m)) indirectas.push({ nombre: a.ejercicio, series: a.seriesSem });
    }
    const totalDirectas = directas.reduce((s, x) => s + x.series, 0);
    const totalIndirectas = indirectas.reduce((s, x) => s + x.series, 0);
    desglose[m] = {
      directas, indirectas, totalDirectas, totalIndirectas,
      totalFraccional: totalDirectas + totalIndirectas * 0.5,
      sesiones: totales[m].sesiones,
    };
  }
  const seriesCrudas = aportes.reduce((s, a) => s + a.seriesSem, 0);
  const seriesFraccionales = conTrabajo.reduce((s, m) => s + desglose[m].totalFraccional, 0);
  const sinTrabajo = MUSCULOS.filter((m) => totales[m].series === 0);

  const observaciones = [];
  for (const m of conTrabajo) {
    const d = desglose[m];
    if (d.totalFraccional > 20) {
      observaciones.push(`${m}: ${fmt(d.totalFraccional)} series fraccionadas. Es la zona de rendimientos decrecientes: cada serie extra aporta menos y la fatiga se acumula; vigila recuperación y rendimiento antes de subir más.`);
    }
    if (d.sesiones === 1 && d.totalFraccional >= 10) {
      observaciones.push(`${m}: todo el volumen (${fmt(d.totalFraccional)} series) cae en 1 sesión. Pelland et al. encontraron que repartir el volumen en más sesiones favorece sobre todo la fuerza; además, las últimas series de una sesión muy larga suelen perder calidad.`);
    }
    if (d.sesiones > 0 && d.totalFraccional / d.sesiones > 10) {
      observaciones.push(`${m}: unas ${fmt(d.totalFraccional / d.sesiones)} series por sesión. Volúmenes por sesión tan altos tienden a rendir menos por serie; repartir entre sesiones suele ser mejor uso del mismo total.`);
    }
    if (d.totalDirectas === 0 && d.totalFraccional > 0) {
      observaciones.push(`${m}: solo recibe trabajo indirecto (${fmt(d.totalFraccional)} series fraccionadas, ninguna directa). Si es un objetivo de tu rutina, agrega un ejercicio directo.`);
    }
    if (d.totalFraccional < 5) {
      observaciones.push(`${m}: ${fmt(d.totalFraccional)} series, zona baja. Alcanza para mantener, pero si es prioridad probablemente necesite más volumen directo.`);
    }
  }
  const pares = [['Pecho', 'Espalda'], ['Cuádriceps', 'Isquiotibiales'], ['Bíceps', 'Tríceps']];
  for (const [a, b] of pares) {
    const ta = desglose[a].totalFraccional;
    const tb = desglose[b].totalFraccional;
    if (ta > 0 && tb > 0) {
      const ratio = ta / tb;
      if (ratio > 1.5 || ratio < 0.67) {
        observaciones.push(`Balance ${a}/${b}: ${fmt(ta)} vs ${fmt(tb)} series (relación ${ratio.toFixed(1)}:1). No hay una relación “correcta” fijada por la evidencia, pero desequilibrios grandes entre músculos opuestos son una señal práctica para revisar la rutina.`);
      }
    }
  }

  // ---- Consejos ----
  const consejos = [];
  const porGrupo = {};
  for (const a of aportes) {
    const ej = porNombre.get(a.ejercicio);
    if (ej) porGrupo[ej.grupo] = (porGrupo[ej.grupo] ?? 0) + 1;
  }
  for (const [g, n] of Object.entries(porGrupo)) {
    if (n >= 3) {
      consejos.push({
        titulo: `${n} ejercicios de ${g.toLowerCase()}: revisa la redundancia`,
        texto: 'Variar ejercicios puede ayudar a estimular regiones distintas del músculo, pero en grupos pequeños gran parte del estímulo se solapa: más ejercicios no siempre es más crecimiento, y sí es más fatiga y tiempo de sesión.',
        accion: `Considera quedarte con 2 ejercicios de ${g.toLowerCase()} y mover esas series a otro grupo o repartirlas en otra sesión.`,
      });
    }
  }
  const flexores = aportes.filter((a) => {
    const ej = porNombre.get(a.ejercicio);
    return ej && (ej.directos.includes('Bíceps') || ej.directos.includes('Antebrazos'));
  });
  if (flexores.length >= 4) {
    consejos.push({
      titulo: 'Mucho trabajo de flexores (bíceps y antebrazos)',
      texto: `Tienes ${flexores.length} ejercicios directos de bíceps/antebrazos (${flexores.map((a) => a.ejercicio).join(', ')}), además del trabajo indirecto que ya reciben de dominadas y remos. La evidencia de dosis-respuesta muestra rendimientos decrecientes: pasado cierto volumen, las series extra aportan poco y la fatiga de agarre puede limitar tus ejercicios de espalda.`,
      accion: 'Deja 2 ejercicios de flexores con series de calidad y usa el tiempo ahorrado en un grupo grande o en descanso.',
    });
  }
  for (const m of conTrabajo) {
    const d = desglose[m];
    if (d.totalFraccional > 20) {
      const mayor = [...d.directas].sort((a, b) => b.series - a.series)[0];
      consejos.push({
        titulo: `${m} supera las 20 series reales (${fmt(d.totalFraccional)})`,
        texto: 'En la curva dosis-respuesta de Pelland et al., más volumen tiende a dar más ganancia pero con rendimientos decrecientes: las series por encima de ~20 aportan cada vez menos y cuestan más recuperación.',
        accion: mayor
          ? `Prueba bajar unas ${Math.ceil(d.totalFraccional - 20)} series empezando por ${mayor.nombre} y observa si tu rendimiento se mantiene o mejora.`
          : 'Prueba bajar algunas series indirectas y observa si tu rendimiento se mantiene.',
      });
    }
    if (d.sesiones === 1 && d.totalFraccional >= 8) {
      consejos.push({
        titulo: `${m}: todo en una sola sesión`,
        texto: 'Repartir el mismo volumen en 2 sesiones suele rendir más para fuerza (hallazgo de Pelland et al.) y mantiene la calidad de las series; una sesión muy larga acumula fatiga que baja el estímulo de las últimas series.',
        accion: `Divide las ${fmt(d.totalFraccional)} series de ${m.toLowerCase()} en dos días (por ejemplo ${Math.ceil(d.totalFraccional / 2)} y ${Math.floor(d.totalFraccional / 2)}).`,
      });
    }
    if (d.indirectas.length >= 4) {
      consejos.push({
        titulo: `${m} recibe trabajo indirecto de ${d.indirectas.length} ejercicios`,
        texto: `Aunque no lo entrenes directo, ${m.toLowerCase()} acumula ${fmt(d.totalIndirectas * 0.5)} series fraccionadas de otros ejercicios. Esa fatiga oculta cuenta: es la razón de ser del método fraccional.`,
        accion: `Antes de agregar un ejercicio directo de ${m.toLowerCase()}, resta mentalmente ese volumen indirecto de tu objetivo semanal.`,
      });
    }
  }
  const grandes = ['Cuádriceps', 'Espalda', 'Pecho', 'Glúteos'];
  const pequenos = ['Antebrazos', 'Bíceps', 'Tríceps', 'Gemelos'];
  for (const p of pequenos) {
    for (const g of grandes) {
      if (desglose[p].totalFraccional > 0 && desglose[g].totalFraccional > 0
        && desglose[p].totalFraccional > desglose[g].totalFraccional) {
        consejos.push({
          titulo: `${p} recibe más volumen que ${g.toLowerCase()}`,
          texto: `${p}: ${fmt(desglose[p].totalFraccional)} series reales contra ${fmt(desglose[g].totalFraccional)} de ${g.toLowerCase()}. No es un error en sí (puede ser tu prioridad), pero en la mayoría de rutinas los grupos grandes toleran y aprovechan más volumen total.`,
          accion: 'Si no es una prioridad deliberada, equilibra moviendo 2-4 series hacia el grupo grande.',
        });
        break;
      }
    }
  }
  if (aportes.length >= 5) {
    const grandesSinDirecto = ['Pecho', 'Espalda', 'Cuádriceps', 'Isquiotibiales', 'Glúteos']
      .filter((m) => desglose[m].totalDirectas === 0);
    if (grandesSinDirecto.length > 0) {
      consejos.push({
        titulo: `Grupos grandes sin trabajo directo: ${grandesSinDirecto.join(', ')}`,
        texto: 'El trabajo indirecto suma (0.5 por serie), pero los compuestos directos son la base del estímulo y la progresión en grupos grandes.',
        accion: `Agrega un ejercicio compuesto directo para ${grandesSinDirecto[0].toLowerCase()} si ese grupo forma parte de tu objetivo.`,
      });
    }
  }
  const nombres = aportes.map((a) => a.ejercicio);
  if (nombres.includes('Peso muerto') && nombres.includes('Sentadilla con barra')) {
    const seriesPesadas = aportes
      .filter((a) => ['Peso muerto', 'Sentadilla con barra'].includes(a.ejercicio))
      .reduce((s, a) => s + a.seriesSem, 0);
    if (seriesPesadas >= 14) {
      consejos.push({
        titulo: 'Sentadilla y peso muerto pesados en la misma semana',
        texto: `Sumas ${seriesPesadas} series semanales entre ambos: es mucha fatiga axial y de cadena posterior. La evidencia práctica de programación sugiere separarlos en días distintos y no llevar ambos al máximo la misma semana.`,
        accion: 'Alterna el énfasis: una semana sentadilla pesada y peso muerto moderado, y viceversa.',
      });
    }
  }
  // Consejos propios de splits: días largos y solapamiento entre días seguidos
  if (!esLibre) {
    for (const d of resumenDias) {
      if (d.series > 28) {
        consejos.push({
          titulo: `${d.nombre}: sesión muy larga (${d.series} series, ~${d.minutos} min)`,
          texto: 'Sesiones tan largas acumulan fatiga: las últimas series se hacen con menos carga y peor técnica, así que rinden menos por serie. La dosis-respuesta premia el volumen semanal, no concentrarlo todo en un día.',
          accion: 'Mueve 1-2 ejercicios de este día a otro día del split o reduce series de los ejercicios accesorios.',
        });
      }
    }
    for (let i = 0; i + 1 < resumenDias.length; i++) {
      const hoy = resumenDias[i];
      const manana = resumenDias[i + 1];
      for (const m of Object.keys(hoy.directosDia)) {
        const mananaDirecto = manana.directosDia[m] ?? 0;
        const mananaIndirecto = manana.indirectosDia[m] ?? 0;
        if (mananaDirecto > 0) {
          consejos.push({
            titulo: `${m} se entrena dos días seguidos (${hoy.nombre} y ${manana.nombre})`,
            texto: `El músculo recibe trabajo directo en días consecutivos, sin las ~48 horas de recuperación que suele necesitar para rendir al máximo. En un split eso suele pasar por un ejercicio mal ubicado.`,
            accion: `Mueve el trabajo directo de ${m.toLowerCase()} de uno de los dos días a otro día del split.`,
          });
        } else if (mananaIndirecto >= 3) {
          consejos.push({
            titulo: `${m} llega fatigado a ${manana.nombre}`,
            texto: `${m} se entrena directo en ${hoy.nombre} y al día siguiente recibe ${mananaIndirecto} series indirectas en ${manana.nombre}. Ese trabajo indirecto rinde menos con el músculo aún recuperándose y suma fatiga oculta.`,
            accion: 'Si puedes, separa esos dos días con un descanso o reordena los ejercicios que más indirecto aportan.',
          });
        }
      }
    }
  }
  if (aportes.length > 0 && consejos.length === 0) {
    consejos.push({
      titulo: 'Tu rutina se ve bien repartida',
      texto: 'Ningún grupo supera las 20 series reales, no hay redundancia clara de ejercicios ni desproporciones grandes, y el volumen está repartido en sesiones razonables. Según la dosis-respuesta, el siguiente paso no es agregar series a ciegas: es progresar carga o repeticiones manteniendo la técnica.',
      accion: 'Registra tu rendimiento 2-3 semanas; si un músculo se estanca, sube 1-2 series solo en ese grupo.',
    });
  }

  // ---- Acciones ----
  function agregar(nombre) {
    if (esLibre) {
      const i = filasLibre.findIndex((f) => f.ejercicio === nombre);
      if (i >= 0) {
        const nuevas = [...filasLibre];
        nuevas[i] = { ...nuevas[i], series: Math.min(30, nuevas[i].series + 1) };
        setFilasLibre(nuevas);
      } else {
        setFilasLibre([...filasLibre, { ejercicio: nombre, series: 3, sesiones: 2 }]);
      }
    } else {
      const nuevos = entradasDia.map((d) => [...d]);
      const i = nuevos[diaActivo].findIndex((e) => e.ejercicio === nombre);
      if (i >= 0) nuevos[diaActivo][i] = { ...nuevos[diaActivo][i], series: Math.min(30, nuevos[diaActivo][i].series + 1) };
      else nuevos[diaActivo].push({ ejercicio: nombre, series: 3 });
      setPorDia({ ...porDia, [splitId]: nuevos });
    }
  }

  function cambiarLibre(i, campo, valor) {
    const nuevas = [...filasLibre];
    nuevas[i] = { ...nuevas[i], [campo]: Math.max(0, Math.min(30, Number(valor) || 0)) };
    setFilasLibre(nuevas);
  }

  function cambiarDia(i, valor) {
    const nuevos = entradasDia.map((d) => [...d]);
    nuevos[diaActivo][i] = { ...nuevos[diaActivo][i], series: Math.max(0, Math.min(30, Number(valor) || 0)) };
    setPorDia({ ...porDia, [splitId]: nuevos });
  }

  function quitarDia(i) {
    const nuevos = entradasDia.map((d) => [...d]);
    nuevos[diaActivo] = nuevos[diaActivo].filter((_, j) => j !== i);
    setPorDia({ ...porDia, [splitId]: nuevos });
  }

  function cargarEjemplo() {
    if (esLibre) setFilasLibre(EJEMPLO);
    else setPorDia({ ...porDia, [splitId]: repartir(EJEMPLO, dias) });
  }

  function repartirLibre() {
    setPorDia({ ...porDia, [splitId]: repartir(filasLibre, dias) });
  }

  function vaciar() {
    if (esLibre) setFilasLibre([]);
    else setPorDia({ ...porDia, [splitId]: dias.map(() => []) });
  }

  function textoResumen() {
    const lineas = [`Mi volumen semanal (método fraccional de Pelland et al. 2026) — ${split.nombre}`, ''];
    for (const m of conTrabajo) {
      const d = desglose[m];
      lineas.push(`${m}: ${fmt(d.totalFraccional)} series/sem (${fmt(d.totalDirectas)} directas + ${fmt(d.totalIndirectas)} indirectas × 0.5) · ${d.sesiones} sesiones`);
    }
    lineas.push('', `Total: ${seriesCrudas} series semanales en ${aportes.length} ejercicios.`);
    return lineas.join('\n');
  }

  async function copiarResumen() {
    try {
      await navigator.clipboard.writeText(textoResumen());
      setResumenCopiado(true);
      setTimeout(() => setResumenCopiado(false), 2000);
    } catch { /* portapapeles no disponible */ }
  }

  const gruposSugeridos = esLibre ? [] : (dias[diaActivo]?.grupos ?? []);
  const gruposOrdenados = [...MUSCULOS].sort((a, b) =>
    (gruposSugeridos.includes(b) ? 1 : 0) - (gruposSugeridos.includes(a) ? 1 : 0));
  const visibles = busqueda
    ? EJERCICIOS.filter((e) => e.nombre.toLowerCase().includes(busqueda.toLowerCase()))
    : EJERCICIOS.filter((e) => e.grupo === grupo);
  const hayRutina = aportes.length > 0;
  const splitVacio = !esLibre && entradasDia.every((d) => d.length === 0);

  return (
    <div className="calc-rejilla">
      <section className="tarjeta">
        <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '9px' }}>
          <Icono nombre="calculadora" tamano={20} /> Tu rutina semanal
        </h2>

        <label className="campo" style={{ display: 'block' }}>
          <select
            value={splitId}
            onChange={(ev) => { setSplitId(ev.target.value); setDiaActivo(0); }}
            aria-label="Estructura de la rutina"
            style={{ paddingLeft: '14px', width: '100%' }}
          >
            {SPLITS.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
          </select>
        </label>
        <p style={{ color: 'var(--tinta-suave)', fontSize: '.92rem' }}>{split.descripcion}</p>

        {!esLibre && (
          <>
            <div className="grupos-musculo" role="tablist" aria-label="Días de entrenamiento" style={{ marginBottom: '10px' }}>
              {dias.map((d, i) => (
                <button
                  key={d.nombre}
                  type="button"
                  role="tab"
                  aria-selected={diaActivo === i}
                  className={`grupo-boton ${diaActivo === i ? 'activo' : ''}`}
                  onClick={() => { setDiaActivo(i); if (d.grupos.length) setGrupo(d.grupos[0]); }}
                >
                  {d.nombre} · {resumenDias[i]?.series ?? 0} series
                </button>
              ))}
            </div>
            {splitVacio && filasLibre.length > 0 && (
              <button type="button" className="boton" onClick={repartirLibre} style={{ marginBottom: '10px' }}>
                <Icono nombre="capas" tamano={15} /> Repartir mi rutina libre en estos días
              </button>
            )}
          </>
        )}

        <p style={{ color: 'var(--tinta-suave)', fontSize: '.92rem' }}>
          {esLibre
            ? 'Elige un grupo muscular y toca un ejercicio para agregarlo. Las series indirectas cuentan 0.5, el método fraccional de Pelland et al. 2026.'
            : `Estás editando ${dias[diaActivo]?.nombre}. Toca un ejercicio para agregarlo a este día; las sesiones de cada músculo salen de los días.`}
        </p>

        <div className="grupos-musculo" role="tablist" aria-label="Grupos musculares">
          {gruposOrdenados.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={!busqueda && grupo === m}
              className={`grupo-boton ${!busqueda && grupo === m ? 'activo' : ''} ${gruposSugeridos.includes(m) ? 'sugerido' : ''}`}
              onClick={() => { setGrupo(m); setBusqueda(''); }}
            >
              {m}
            </button>
          ))}
        </div>

        <label className="campo" style={{ display: 'block', margin: '12px 0' }}>
          <Icono nombre="buscar" tamano={18} />
          <input
            type="search"
            placeholder="Buscar ejercicio: katana, martillo, declinado…"
            value={busqueda}
            onChange={(ev) => setBusqueda(ev.target.value)}
            aria-label="Buscar ejercicio"
          />
        </label>

        <div className="lista-ejercicios">
          {visibles.map((e) => (
            <button key={e.nombre} type="button" className="ejercicio-boton" onClick={() => agregar(e.nombre)}>
              <span>
                {e.nombre}
                <small>{e.directos.join(' · ')}{e.indirectos.length ? ` (+ ${e.indirectos.join(', ')})` : ''}</small>
              </span>
              <Icono nombre="mas" tamano={16} />
            </button>
          ))}
          {visibles.length === 0 && <p style={{ color: 'var(--tinta-suave)' }}>Ningún ejercicio coincide con esa búsqueda.</p>}
        </div>

        <h3 style={{ margin: '18px 0 8px' }}>
          {esLibre ? 'Ejercicios en tu rutina' : `Ejercicios de ${dias[diaActivo]?.nombre}`}
        </h3>
        {esLibre ? (
          <>
            {filasLibre.length === 0 && <p style={{ color: 'var(--tinta-suave)', fontSize: '.92rem' }}>Todavía no agregaste ejercicios. Toca uno de la lista o carga el ejemplo.</p>}
            {filasLibre.map((f, i) => (
              <div className="calc-fila" key={`${f.ejercicio}-${i}`}>
                <div>
                  <label>Ejercicio</label>
                  <div className="calc-nombre">{f.ejercicio}</div>
                </div>
                <div>
                  <label>Series/sesión</label>
                  <input type="number" min="0" max="30" value={f.series} onChange={(ev) => cambiarLibre(i, 'series', ev.target.value)} />
                </div>
                <div>
                  <label>Sesiones/sem</label>
                  <input type="number" min="0" max="7" value={f.sesiones} onChange={(ev) => cambiarLibre(i, 'sesiones', ev.target.value)} />
                </div>
                <button type="button" className="calc-quitar" onClick={() => setFilasLibre(filasLibre.filter((_, j) => j !== i))} aria-label="Quitar ejercicio">
                  <Icono nombre="borrar" tamano={16} />
                </button>
              </div>
            ))}
          </>
        ) : (
          <>
            {(entradasDia[diaActivo] ?? []).length === 0 && (
              <p style={{ color: 'var(--tinta-suave)', fontSize: '.92rem' }}>
                Este día está vacío. Grupos sugeridos: {gruposSugeridos.join(', ')}.
              </p>
            )}
            {(entradasDia[diaActivo] ?? []).map((e, i) => (
              <div className="calc-fila" key={`${e.ejercicio}-${i}`} style={{ gridTemplateColumns: '1fr 92px 36px' }}>
                <div>
                  <label>Ejercicio</label>
                  <div className="calc-nombre">{e.ejercicio}</div>
                </div>
                <div>
                  <label>Series</label>
                  <input type="number" min="0" max="30" value={e.series} onChange={(ev) => cambiarDia(i, ev.target.value)} />
                </div>
                <button type="button" className="calc-quitar" onClick={() => quitarDia(i)} aria-label="Quitar ejercicio">
                  <Icono nombre="borrar" tamano={16} />
                </button>
              </div>
            ))}
            <p style={{ color: 'var(--tinta-suave)', fontSize: '.88rem' }}>
              {resumenDias[diaActivo]?.series ?? 0} series este día · duración estimada ~{resumenDias[diaActivo]?.minutos ?? 0} min
              (a ~3 min por serie con descansos).
            </p>
          </>
        )}

        <div className="fila-botones">
          <button type="button" className="boton" onClick={cargarEjemplo}>
            <Icono nombre="zap" tamano={15} /> Cargar ejemplo
          </button>
          {hayRutina && (
            <button type="button" className="boton" onClick={vaciar}>
              <Icono nombre="borrar" tamano={15} /> Vaciar rutina
            </button>
          )}
        </div>
        <p style={{ color: 'var(--tinta-suave)', fontSize: '.88rem', marginTop: '14px' }}>
          Tu rutina se guarda en este navegador. Las zonas son una referencia práctica de la
          dosis-respuesta: más volumen tiende a dar más hipertrofia y fuerza, con rendimientos
          decrecientes; repartir el volumen en más sesiones favorece sobre todo la fuerza
          {slugPelland && <> (<a href={`/estudios/${slugPelland}/`}>ver el estudio de Pelland</a>)</>}.
        </p>

        <button
          type="button"
          className="boton primario detalles-boton"
          onClick={() => setMostrarConsejos(!mostrarConsejos)}
          aria-expanded={mostrarConsejos}
        >
          <Icono nombre="aplicacion" tamano={16} /> {mostrarConsejos ? 'Ocultar consejos' : 'Consejos según la evidencia'}
        </button>

        {mostrarConsejos && (
          <div className="consejos-panel">
            {!hayRutina ? (
              <p style={{ color: 'var(--tinta-suave)' }}>Agrega ejercicios a tu rutina para recibir consejos sobre ella.</p>
            ) : (
              consejos.map((c, i) => (
                <article className="consejo" key={i}>
                  <h3><Icono nombre="aplicacion" tamano={16} /> {c.titulo}</h3>
                  <p>{c.texto}</p>
                  <p className="consejo-accion"><strong>Qué probar:</strong> {c.accion}</p>
                </article>
              ))
            )}
            <p className="detalles-nota">
              Los consejos salen de tu rutina actual y de la dosis-respuesta de volumen y
              frecuencia (Pelland et al. 2026) más principios prácticos de programación.
              Son orientación educativa, no una prescripción: tu recuperación y rendimiento
              real mandan.
            </p>
          </div>
        )}
      </section>

      <div>
      <section className="tarjeta">
        <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '9px' }}>
          <Icono nombre="resultados" tamano={20} /> Volumen por músculo
        </h2>
        {conTrabajo.length === 0 && <p style={{ color: 'var(--tinta-suave)' }}>Agrega ejercicios para ver tu volumen semanal por músculo.</p>}
        {conTrabajo.map((m) => {
          const t = totales[m];
          const z = zona(t.series);
          return (
            <div className="musculo-fila" key={m}>
              <div className="musculo-cabecera">
                <strong>{m}</strong>
                <span>
                  <span className="musculo-zona" style={{ color: z.color }}>{z.etiqueta}</span>
                  {' · '}{fmt(t.series)} series/sem
                  {' · '}{t.sesiones} {t.sesiones === 1 ? 'sesión' : 'sesiones'}
                </span>
              </div>
              <div className="musculo-barra">
                <div className="relleno" style={{ width: `${Math.min(100, (t.series / 24) * 100)}%`, background: z.color }} />
              </div>
            </div>
          );
        })}
        <div className="leyenda-zonas">
          <span><span className="punto" style={{ background: '#94a3b8' }} /> Bajo (&lt;5)</span>
          <span><span className="punto" style={{ background: '#d97706' }} /> Moderado (5-9)</span>
          <span><span className="punto" style={{ background: 'var(--alto)' }} /> Alto (10-20)</span>
          <span><span className="punto" style={{ background: '#c2410c' }} /> Muy alto (&gt;20)</span>
        </div>
        <p style={{ color: 'var(--tinta-suave)', fontSize: '.88rem', marginTop: '12px' }}>
          Herramienta educativa: el volumen óptimo varía por persona, ejercicio y cercanía al
          fallo. Si un músculo queda en “Muy alto”, vigila tu recuperación antes de subir más.
        </p>
      </section>

      <button
        type="button"
        className="boton primario detalles-boton"
        onClick={() => setMostrarDetalles(!mostrarDetalles)}
        aria-expanded={mostrarDetalles}
      >
        <Icono nombre="resultados" tamano={16} /> {mostrarDetalles ? 'Ocultar detalles' : 'Detalles'}
      </button>

      {mostrarDetalles && (
        <section className="tarjeta detalles-panel" aria-label="Detalles de la rutina">
          <h2 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '9px' }}>
            <Icono nombre="ciencia" tamano={20} /> Detalles de tu rutina
          </h2>

          {conTrabajo.length === 0 ? (
            <p style={{ color: 'var(--tinta-suave)' }}>Agrega ejercicios para ver el desglose completo.</p>
          ) : (
            <>
              <div className="detalles-resumen">
                <div><strong>{aportes.length}</strong><span>ejercicios</span></div>
                <div><strong>{seriesCrudas}</strong><span>series semanales (crudas)</span></div>
                <div><strong>{fmt(conTrabajo.reduce((s, m) => s + desglose[m].totalDirectas, 0))}</strong><span>series directas sumadas</span></div>
                <div><strong>{fmt(seriesFraccionales)}</strong><span>series fraccionadas sumadas</span></div>
                <div><strong>{conTrabajo.length}</strong><span>músculos con trabajo</span></div>
              </div>
              <p className="detalles-nota">
                Las series fraccionadas sumadas superan a las crudas porque una misma serie
                alimenta a varios músculos a la vez: cuenta 1 para el músculo directo y 0.5
                para cada indirecto. Ese es el método que Pelland et al. 2026 compararon
                contra contar solo directas o contar todo como 1, y el fraccional fue el
                que mejor predijo hipertrofia y fuerza.
              </p>

              {!esLibre && (
                <>
                  <h3>Volumen por día</h3>
                  <div className="tabla-grupos" role="table" aria-label="Volumen por día">
                    <div className="tabla-grupos-fila cabecera" role="row" style={{ gridTemplateColumns: '1.4fr .7fr .9fr 1.2fr' }}>
                      <span>Día</span><span>Series</span><span>Duración est.</span><span>Músculos directos</span>
                    </div>
                    {resumenDias.map((d) => (
                      <div className="tabla-grupos-fila" role="row" key={d.nombre} style={{ gridTemplateColumns: '1.4fr .7fr .9fr 1.2fr' }}>
                        <span><strong>{d.nombre}</strong></span>
                        <span>{d.series}</span>
                        <span>~{d.minutos} min</span>
                        <span>{Object.keys(d.directosDia).join(', ') || '—'}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <h3>Series reales por grupo muscular</h3>
              <div className="tabla-grupos" role="table" aria-label="Series reales por grupo muscular">
                <div className="tabla-grupos-fila cabecera" role="row">
                  <span>Grupo</span><span>Directas</span><span>Indirectas</span><span>Total real</span><span>Sesiones</span>
                </div>
                {conTrabajo.map((m) => {
                  const d = desglose[m];
                  const z = zona(d.totalFraccional);
                  return (
                    <div className="tabla-grupos-fila" role="row" key={m}>
                      <span><strong>{m}</strong></span>
                      <span>{fmt(d.totalDirectas)}</span>
                      <span>{fmt(d.totalIndirectas)} × 0.5</span>
                      <span><strong style={{ color: z.color }}>{fmt(d.totalFraccional)}</strong></span>
                      <span>{d.sesiones}</span>
                    </div>
                  );
                })}
                <div className="tabla-grupos-fila total" role="row">
                  <span><strong>Total</strong></span>
                  <span>{fmt(conTrabajo.reduce((s, m) => s + desglose[m].totalDirectas, 0))}</span>
                  <span>{fmt(conTrabajo.reduce((s, m) => s + desglose[m].totalIndirectas, 0))} × 0.5</span>
                  <span><strong>{fmt(seriesFraccionales)}</strong></span>
                  <span> </span>
                </div>
              </div>
              <p className="detalles-nota">
                El “total real” de cada grupo es su volumen verdadero con el método
                fraccional: directas completas más la mitad de las indirectas.
              </p>

              <h3>Desglose por músculo</h3>
              {conTrabajo.map((m) => {
                const d = desglose[m];
                const z = zona(d.totalFraccional);
                const pctIndirecto = d.totalFraccional > 0
                  ? Math.round(((d.totalIndirectas * 0.5) / d.totalFraccional) * 100)
                  : 0;
                return (
                  <div className="desglose-musculo" key={m}>
                    <div className="musculo-cabecera">
                      <strong>{m}</strong>
                      <span>
                        <span className="musculo-zona" style={{ color: z.color }}>{z.etiqueta}</span>
                        {' · '}{fmt(d.totalFraccional)} series/sem · {d.sesiones} {d.sesiones === 1 ? 'sesión' : 'sesiones'}
                      </span>
                    </div>
                    <p className="desglose-formula">
                      {fmt(d.totalDirectas)} directas + {fmt(d.totalIndirectas)} indirectas × 0.5
                      = <strong>{fmt(d.totalFraccional)}</strong>
                      {pctIndirecto > 0 && <> · el {pctIndirecto}% viene de trabajo indirecto</>}
                      {d.sesiones > 0 && <> · ~{fmt(d.totalFraccional / d.sesiones)} por sesión</>}
                    </p>
                    {d.directas.length > 0 && (
                      <ul className="desglose-lista">
                        {d.directas.map((x) => <li key={`d-${x.nombre}`}>{x.nombre}: {x.series} series × 1 = {x.series}</li>)}
                      </ul>
                    )}
                    {d.indirectas.length > 0 && (
                      <ul className="desglose-lista indirectas">
                        {d.indirectas.map((x) => <li key={`i-${x.nombre}`}>{x.nombre}: {x.series} series × 0.5 = {fmt(x.series * 0.5)}</li>)}
                      </ul>
                    )}
                  </div>
                );
              })}

              <h3>Observaciones según la evidencia</h3>
              {observaciones.length === 0 ? (
                <p className="detalles-nota">
                  Sin alertas: ningún músculo supera las 20 series, el volumen está repartido
                  en sesiones razonables y los pares opuestos están equilibrados. Recuerda que
                  el conteo supone series cercanas al fallo, como en los estudios analizados.
                </p>
              ) : (
                <ul className="observaciones">
                  {observaciones.map((o, i) => (
                    <li key={i}><Icono nombre="limitaciones" tamano={15} /><span>{o}</span></li>
                  ))}
                </ul>
              )}

              {sinTrabajo.length > 0 && (
                <>
                  <h3>Sin trabajo esta semana</h3>
                  <p className="detalles-nota">
                    {sinTrabajo.join(', ')}. No todo músculo necesita trabajo directo cada
                    semana; esto solo te muestra qué queda fuera de la rutina actual.
                  </p>
                </>
              )}

              <h3>Supuestos del cálculo</h3>
              <ul className="observaciones">
                <li><Icono nombre="check" tamano={15} /><span>Las series se cuentan como cercanas al fallo, el contexto de la mayoría de estudios del metaanálisis. Series muy lejos del fallo probablemente aportan menos.</span></li>
                <li><Icono nombre="check" tamano={15} /><span>Las zonas (Bajo/Moderado/Alto/Muy alto) son una referencia práctica sobre la curva dosis-respuesta, no cortes publicados por Pelland: su hallazgo es que más volumen tiende a dar más ganancia, con rendimientos decrecientes.</span></li>
                <li><Icono nombre="check" tamano={15} /><span>La frecuencia importa más para fuerza que para hipertrofia cuando el volumen total es el mismo: repartir en 2+ sesiones es la palanca para fuerza.</span></li>
                <li><Icono nombre="check" tamano={15} /><span>El conteo no mide carga, rango de movimiento ni técnica: dos rutinas con el mismo volumen fraccionado pueden diferir mucho en estímulo real.</span></li>
              </ul>

              <div className="fila-botones">
                <button type="button" className="boton" onClick={copiarResumen}>
                  <Icono nombre="copiar" tamano={15} /> Copiar resumen
                </button>
                {resumenCopiado && <span className="copiado"><Icono nombre="check" tamano={14} /> Copiado</span>}
              </div>
            </>
          )}
        </section>
      )}
      </div>
    </div>
  );
}
