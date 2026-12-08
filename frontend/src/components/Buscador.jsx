import { useEffect, useState } from 'react';
import Icono from './Icono.jsx';
import {
  ICONO_TEMA, NOMBRE_TEMA, POBLACIONES, TIPOS_FILTRO,
  coincidePoblacion, nivelRespaldo, tipoPrincipal,
} from '../lib/formato.js';

const API = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:8000';

export default function Buscador({ estudios }) {
  const [texto, setTexto] = useState('');
  const [tema, setTema] = useState('');
  const [tipo, setTipo] = useState('');
  const [poblacion, setPoblacion] = useState('');
  const [respaldoMin, setRespaldoMin] = useState(0);
  const [anioDesde, setAnioDesde] = useState(0);
  const [orden, setOrden] = useState('reciente');
  const [visibles, setVisibles] = useState(estudios);
  const [total, setTotal] = useState(estudios.length);
  const [fuente, setFuente] = useState('local');
  const [actualizado, setActualizado] = useState('');
  const [reintentos, setReintentos] = useState(0);

  const temas = [...new Set(estudios.flatMap((e) => e.temas))].sort();
  const anios = [...new Set(estudios.map((e) => e.anio))].sort((a, b) => b - a);
  const hayFiltros = tipo || poblacion || respaldoMin > 0 || anioDesde > 0 || tema || texto;

  useEffect(() => {
    fetch(`${API}/health`)
      .then((r) => r.json())
      .then((h) => {
        if (h.ultima_actualizacion) {
          setActualizado(new Date(h.ultima_actualizacion).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' }));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          q: texto, tema, tipo, poblacion, orden,
          respaldo_min: String(respaldoMin),
          anio_desde: String(anioDesde),
          limite: '500',
        });
        const ctrl = new AbortController();
        const limite = setTimeout(() => ctrl.abort(), 20000);
        const r = await fetch(`${API}/api/studies?${params}`, { signal: ctrl.signal });
        clearTimeout(limite);
        if (!r.ok) throw new Error('API no disponible');
        const datos = await r.json();
        setVisibles(datos.estudios);
        setTotal(datos.total);
        setFuente('api');
        setReintentos(0);
      } catch {
        const t = texto.toLowerCase();
        let filtrados = estudios.filter((e) => {
          const okTema = !tema || e.temas.includes(tema);
          const okTipo = !tipo || e.tipos.includes(tipo);
          const okRespaldo = e.puntaje >= respaldoMin;
          const okAnio = !anioDesde || e.anio >= anioDesde;
          const okPoblacion = coincidePoblacion(e, poblacion);
          const okTexto = !t || e.titulo.toLowerCase().includes(t) || e.abstract.toLowerCase().includes(t);
          return okTema && okTipo && okRespaldo && okAnio && okPoblacion && okTexto;
        });
        if (orden === 'respaldo') filtrados.sort((a, b) => b.puntaje - a.puntaje || b.anio - a.anio);
        else if (orden === 'titulo') filtrados.sort((a, b) => a.titulo.localeCompare(b.titulo));
        else filtrados.sort((a, b) => b.anio - a.anio || b.puntaje - a.puntaje);
        setVisibles(filtrados);
        setTotal(filtrados.length);
        // La API gratuita duerme tras 15 min sin tráfico y despertar
        // puede tomar ~1 minuto: reintenta sola cada 10 s hasta 18
        // veces (3 min) para pasar a modo API en vivo sin que el
        // visitante tenga que escribir algo.
        if (reintentos < 18) {
          setFuente('despertando');
          setTimeout(() => setReintentos((r) => r + 1), 10000);
        } else {
          setFuente('local');
        }
      }
    }, 300);
    return () => clearTimeout(id);
  }, [texto, tema, tipo, poblacion, respaldoMin, anioDesde, orden, reintentos]);

  function limpiar() {
    setTexto(''); setTema(''); setTipo(''); setPoblacion('');
    setRespaldoMin(0); setAnioDesde(0); setOrden('reciente');
  }

  return (
    <section>
      <div className="tarjeta buscador-caja">
        <div className="filtros">
          <label className="campo">
            <Icono nombre="buscar" tamano={18} />
            <input
              type="search"
              placeholder="Busca en español: sentadilla, hipertrofia, descanso…"
              value={texto}
              onChange={(ev) => setTexto(ev.target.value)}
              aria-label="Buscar estudios"
            />
          </label>
          <label className="campo">
            <select value={tema} onChange={(ev) => setTema(ev.target.value)} aria-label="Filtrar por tema">
              <option value="">Todos los temas</option>
              {temas.map((t) => <option key={t} value={t}>{NOMBRE_TEMA[t] ?? t}</option>)}
            </select>
          </label>
        </div>
        <div className="filtros-avanzados">
          <label className="campo">
            <select value={tipo} onChange={(ev) => setTipo(ev.target.value)} aria-label="Tipo de estudio">
              <option value="">Tipo: todos</option>
              {TIPOS_FILTRO.map((t) => <option key={t.valor} value={t.valor}>{t.nombre}</option>)}
            </select>
          </label>
          <label className="campo">
            <select value={poblacion} onChange={(ev) => setPoblacion(ev.target.value)} aria-label="Población">
              <option value="">Población: todas</option>
              {Object.entries(POBLACIONES).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}
            </select>
          </label>
          <label className="campo">
            <select value={respaldoMin} onChange={(ev) => setRespaldoMin(Number(ev.target.value))} aria-label="Respaldo mínimo">
              <option value={0}>Respaldo: cualquiera</option>
              <option value={10}>Respaldo 10+</option>
              <option value={20}>Respaldo 20+ (medio)</option>
              <option value={25}>Respaldo 25+</option>
              <option value={35}>Respaldo 35+ (alto)</option>
            </select>
          </label>
          <label className="campo">
            <select value={anioDesde} onChange={(ev) => setAnioDesde(Number(ev.target.value))} aria-label="Año desde">
              <option value={0}>Año: todos</option>
              {anios.map((a) => <option key={a} value={a}>Desde {a}</option>)}
            </select>
          </label>
          <label className="campo">
            <select value={orden} onChange={(ev) => setOrden(ev.target.value)} aria-label="Ordenar por">
              <option value="reciente">Más recientes</option>
              <option value="respaldo">Mayor respaldo</option>
              <option value="titulo">Título A-Z</option>
            </select>
          </label>
          {hayFiltros && (
            <button type="button" className="boton-limpiar" onClick={limpiar}>
              <Icono nombre="cerrar" tamano={14} /> Limpiar filtros
            </button>
          )}
        </div>
        <p className="estado-busqueda">
          <span><Icono nombre="libro" tamano={14} /> {total} estudios</span>
          <span><Icono nombre="base" tamano={14} /> {fuente === 'api' ? 'Buscando en la API en vivo (acepta español)' : fuente === 'despertando' ? 'Despertando la API, puede tardar ~1 minuto…' : 'Modo local: la API no responde'}</span>
          {actualizado && <span><Icono nombre="reloj" tamano={14} /> Colección actualizada el {actualizado}</span>}
        </p>
      </div>

      <div className="rejilla" style={{ marginTop: '16px' }}>
        {visibles.map((e) => {
          const nivel = nivelRespaldo(e.puntaje);
          return (
            <article className="tarjeta estudio" key={e.pmid}>
              <div className="fila-meta">
                <span className="chip tipo"><Icono nombre="ciencia" tamano={13} /> {tipoPrincipal(e.tipos)}</span>
                <span className="chip"><Icono nombre="calendario" tamano={13} /> {e.anio}</span>
                <span className={`respaldo ${nivel.clase}`} title={`${nivel.etiqueta}: ${e.puntaje}/40`}>
                  <span className="barra"><span className="relleno" style={{ display: 'block', width: `${(e.puntaje / 40) * 100}%` }} /></span>
                  {e.puntaje}/40
                </span>
              </div>
              <h3><a href={`/estudios/${e.slug}/`}>{e.titulo}</a></h3>
              <p>{(e.resumen?.conclusion ?? e.abstract).slice(0, 220)}…</p>
              <div className="fila-meta">
                {e.temas.map((t) => (
                  <a className="chip" key={t} href={`/temas/${t}/`}>
                    <Icono nombre={ICONO_TEMA[t] ?? 'actividad'} tamano={12} /> {NOMBRE_TEMA[t] ?? t}
                  </a>
                ))}
              </div>
              <div className="estudio-pie">
                <span className="pmid">PMID {e.pmid} · {e.revista}</span>
                <span style={{ display: 'inline-flex', gap: '12px' }}>
                  <a className="ver-ficha" href={`/comparar/?a=${e.slug}`}><Icono nombre="comparar" tamano={15} /> Comparar</a>
                  <a className="ver-ficha" href={`/estudios/${e.slug}/`}>Ver ficha <Icono nombre="flecha" tamano={15} /></a>
                </span>
              </div>
            </article>
          );
        })}
      </div>
      {visibles.length === 0 && (
        <div className="tarjeta sin-resultados">
          <Icono nombre="buscar" tamano={40} />
          <p>Ningún estudio pasa esos filtros. Prueba bajar el respaldo mínimo o limpiar los filtros.</p>
        </div>
      )}
    </section>
  );
}
