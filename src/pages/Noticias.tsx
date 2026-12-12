import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackIcon } from '../components/Icons';
import { materiaById, useEstadosMaterias } from '../data/materias';
import {
  CLAVES_DIVULGACION, NOMBRE_FUENTE, cargarVarias, claveArxiv, toggleGuardada, useGuardados, useNoticias, vieja,
  type EstadoCarga, type FuenteId, type Noticia,
} from '../data/noticias';
import { CATEGORIAS_GENERALES, categoriasDe, filtroDivulgacion } from '../data/noticias/categorias';
import { goBack } from '../lib/back';
import { ActualizarIcon, Esqueleto, Tarjeta, haceCuanto } from './noticias/Tarjeta';

// Noticias: muro de lo nuevo en matemáticas. Mezcla arXiv (por las categorías de tus materias en
// curso, o de la materia elegida) con divulgación (Quanta, Plus, Gaussianos). Guardados sin red.
// Los datos, la caché y la carga viven en data/noticias/.

type Segmento = 'todo' | 'arxiv' | 'divulgacion' | 'guardados';
const SEGMENTOS: { id: Segmento; label: string }[] = [
  { id: 'todo', label: 'Todo' },
  { id: 'arxiv', label: 'arXiv' },
  { id: 'divulgacion', label: 'Divulgación' },
  { id: 'guardados', label: 'Guardados' },
];

const porFecha = (a: Noticia, b: Noticia) => b.fecha - a.fecha;

// En «Todo», arXiv publica decenas de artículos al día y las revistas unos pocos a la semana: si se
// ordenara todo por fecha, la divulgación quedaría enterrada. Se intercalan las dos corrientes (cada
// una por fecha): una nota de divulgación cada dos artículos de arXiv.
function intercalar(div: Noticia[], arx: Noticia[]): Noticia[] {
  const out: Noticia[] = [];
  let i = 0, j = 0;
  while (i < div.length || j < arx.length) {
    if (i < div.length) out.push(div[i++]);
    for (let k = 0; k < 2 && j < arx.length; k++) out.push(arx[j++]);
  }
  return out;
}

const nombreFuente = (clave: string) => (clave.startsWith('arxiv:') ? 'arXiv' : NOMBRE_FUENTE[clave as FuenteId] ?? clave);
const motivo = (e: EstadoCarga) => (e === 'offline' ? 'sin conexión' : 'el servicio no respondió');

export default function Noticias({ active }: { active: boolean }) {
  const { cache, estados } = useNoticias();
  const guardados = useGuardados();
  const estadosMaterias = useEstadosMaterias();
  const [seg, setSeg] = useState<Segmento>('todo');
  const [materiaSel, setMateriaSel] = useState<string | null>(null);

  // Materias en curso que tienen categorías de arXiv (las demás no salen como chip)
  const materias = useMemo(() => Object.entries(estadosMaterias)
    .filter(([id, e]) => e === 'cursando' && categoriasDe(id).length > 0)
    .map(([id]) => ({ id, nombre: materiaById(id)?.name ?? id }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')), [estadosMaterias]);
  // Si la elegida ya no está en curso, vuelve a «Todas»
  const materia = materias.some((m) => m.id === materiaSel) ? materiaSel : null;

  // Categorías de arXiv: las de la materia elegida; en «Todas», las de tus materias en curso (o un panorama general)
  const cats = useMemo(() => {
    if (materia) return categoriasDe(materia);
    const deCurso = [...new Set(materias.flatMap((m) => categoriasDe(m.id)))];
    return deCurso.length ? deCurso : CATEGORIAS_GENERALES;
  }, [materia, materias]);
  const kArxiv = claveArxiv(cats);

  // Fuentes que necesita el segmento actual
  const claves = useMemo(() => (
    seg === 'todo' ? [kArxiv, ...CLAVES_DIVULGACION]
      : seg === 'arxiv' ? [kArxiv]
      : seg === 'divulgacion' ? CLAVES_DIVULGACION
      : []
  ), [seg, kArxiv]);

  // Al entrar (o al cambiar de segmento o materia): refresca lo que tenga la caché vieja. Nada
  // nuevo mientras la página sale.
  useEffect(() => {
    if (!active) return;
    cargarVarias(claves.filter((c) => vieja(c)));
  }, [active, claves]);

  const actualizar = useCallback(() => { cargarVarias(seg === 'guardados' ? [kArxiv, ...CLAVES_DIVULGACION] : claves, true); }, [seg, claves, kArxiv]);

  // Muro
  const muro = useMemo(() => {
    if (seg === 'guardados') {
      if (!materia) return guardados;
      const f = filtroDivulgacion(cats);
      return guardados.filter((n) => (n.fuente === 'arxiv' ? n.categorias?.some((c) => cats.includes(c)) : f(n)));
    }
    const arx = seg === 'divulgacion' ? [] : [...(cache[kArxiv]?.items ?? [])].sort(porFecha);
    let div = seg === 'arxiv' ? [] : CLAVES_DIVULGACION.flatMap((k) => cache[k]?.items ?? []).sort(porFecha);
    if (materia) div = div.filter(filtroDivulgacion(cats));
    return seg === 'todo' ? intercalar(div, arx) : [...div, ...arx];
  }, [seg, materia, cats, cache, kArxiv, guardados]);

  const guardadosIds = useMemo(() => new Set(guardados.map((n) => n.id)), [guardados]);

  // Estado de las fuentes del segmento
  const cargando = claves.some((c) => estados[c] === 'cargando');
  const fallidas = claves.filter((c) => estados[c] === 'offline' || estados[c] === 'servicio');
  const sinDatos = claves.every((c) => !cache[c]);
  const horas = claves.map((c) => cache[c]?.hora).filter((h): h is number => !!h);
  const hora = horas.length ? Math.min(...horas) : null;

  // «Actualizado hace…» se pone al día cada minuto con la página abierta
  const [, setTic] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setTic((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, [active]);

  const sub = seg === 'guardados' ? `${guardados.length} guardada${guardados.length === 1 ? '' : 's'}`
    : cargando ? 'Actualizando…'
    : hora ? `Actualizado ${haceCuanto(hora)}`
    : '';

  let cuerpo;
  if (muro.length) {
    cuerpo = (
      <div className="nt-muro">
        {muro.map((n) => <Tarjeta key={n.id} n={n} guardada={guardadosIds.has(n.id)} onGuardar={toggleGuardada} />)}
      </div>
    );
  } else if (seg === 'guardados') {
    cuerpo = (
      <div className="nt-estado">
        <p>{materia ? 'No tienes guardados de esta materia.' : 'Toca la estrella de una noticia para guardarla y leerla sin conexión.'}</p>
      </div>
    );
  } else if (cargando && sinDatos) {
    cuerpo = <div className="nt-muro" aria-busy="true">{[0, 1, 2, 3].map((i) => <Esqueleto key={i} />)}</div>;
  } else if (fallidas.length && sinDatos) {
    const offline = fallidas.every((c) => estados[c] === 'offline');
    cuerpo = (
      <div className="nt-estado" role="alert">
        <p>{offline ? 'Sin conexión. Conéctate a internet para ver las noticias.' : 'No se pudieron cargar las noticias. Intenta de nuevo en un rato.'}</p>
        <button type="button" className="nt-reintentar" onClick={actualizar}>Reintentar</button>
      </div>
    );
  } else {
    cuerpo = (
      <div className="nt-estado">
        <p>{materia && seg === 'divulgacion' ? 'No hay notas de divulgación sobre esta materia por ahora.' : 'No hay noticias por ahora.'}</p>
      </div>
    );
  }

  return (
    <div className="page nt-page">
      <header className="sub-header nt-head">
        <button type="button" className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <div className="nt-head-txt">
          <h1 className="page-title nt-titulo">Noticias</h1>
          {sub && <small className="nt-sub" aria-live="polite">{sub}</small>}
        </div>
        <button type="button" className={'icon-btn nt-actualizar' + (cargando ? ' cargando' : '')} aria-label="Actualizar" disabled={cargando} onClick={actualizar}>
          <ActualizarIcon />
        </button>
      </header>

      <div className="nt-seg" role="tablist">
        {SEGMENTOS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={seg === s.id} className={seg === s.id ? 'nt-seg-btn on' : 'nt-seg-btn'}
            onClick={() => setSeg(s.id)}>{s.label}</button>
        ))}
      </div>

      {materias.length > 0 && (
        <div className="chips nt-materias" role="tablist" aria-label="Filtrar por materia">
          <button type="button" role="tab" aria-selected={!materia} className={!materia ? 'chip sm active' : 'chip sm'}
            onClick={() => setMateriaSel(null)}>Todas</button>
          {materias.map((m) => (
            <button key={m.id} type="button" role="tab" aria-selected={materia === m.id} className={materia === m.id ? 'chip sm active' : 'chip sm'}
              onClick={() => setMateriaSel(m.id)}>{m.nombre}</button>
          ))}
        </div>
      )}

      {fallidas.length > 0 && !sinDatos && seg !== 'guardados' && (
        <p className="nt-aviso" role="status">
          No se pudo actualizar {fallidas.map(nombreFuente).join(', ')} ({motivo(estados[fallidas[0]])}).{' '}
          <button type="button" className="nt-reintentar" onClick={() => cargarVarias(fallidas, true)}>Reintentar</button>
        </p>
      )}

      {cuerpo}
    </div>
  );
}
