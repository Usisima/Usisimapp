import type { CSSProperties } from 'react';
import type { Tab } from '../../components/BottomNav';
import { avanceDe } from '../../data/avance';
import { BLOQUES, SEMESTRES, materiaById, materiaColor, materiaImg, useMateriasRecientes, useMaterias, type Materia } from '../../data/materias';
import { mateById, type Mate } from '../../data/mates';
import { useProfile, useRecent } from '../../data/profile';
import { useTemasRecientes } from '../../data/temasRecientes';
import { abrirLibroReciente, useLibrosRecientes, type LibroReciente } from '../../lib/librosRecientes';
import { MateriaCarousel, MatesCarousel, existe, rgb } from './piezas';
import { CalendarioPill, CampusPill, PendienteBotones } from './Pills';
import ProfilePill, { SIN_NOMBRE } from './ProfilePill';

const SEGUIR_LEYENDO = 6;
const LIBROS_RECIENTES = 3;

// Sin historial: materias del primer semestre y unas optativas al azar (sobre todo del Bloque I,
// el que toca primero), elegidas una vez por sesión; y los matemáticos más conocidos.
const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const RECOMENDADAS: Materia[] = [
  ...SEMESTRES[0].materias,
  ...shuffle(BLOQUES.find((b) => b.key === 'BI')?.materias ?? []).slice(0, 4),
  ...shuffle(BLOQUES.filter((b) => b.key !== 'BI').flatMap((b) => b.materias)).slice(0, 3),
];
const POPULARES: Mate[] = ['euler', 'gauss', 'newton', 'arquimedes', 'pitagoras', 'euclides', 'leibniz', 'riemann',
  'fermat', 'descartes', 'hipatia', 'noether', 'ramanujan', 'turing', 'galois', 'ada-lovelace', 'pascal', 'fibonacci']
  .map(mateById).filter(existe);

// Recomendadas y populares se fijan la primera vez que se pinta Inicio en la sesión (sin los que ya
// eran recientes entonces): elegir uno no los reordena ni los quita, siempre se ven los mismos.
let fijos: { materias: Materia[]; mates: Mate[] } | null = null;
function fijarUnaVez(materiasRec: Materia[], recientes: Mate[]) {
  return (fijos ??= {
    materias: RECOMENDADAS.filter((m) => !materiasRec.some((r) => r.id === m.id)),
    mates: POPULARES.filter((m) => !recientes.some((r) => r.id === m.id)),
  });
}

/** Nombre actual del resultado (si se renombró en la materia, sale el nuevo); null si ya no existe. */
function tituloActual(materiaId: string, temaId: string): string | null {
  const r = avanceDe(materiaId).resultados.find((x) => x.id === temaId);
  return r ? r.titulo || r.tipo : null;
}

// Saludo según la hora del día
function saludo() {
  const h = new Date().getHours();
  return h >= 6 && h < 12 ? 'Buenos días' : h >= 12 && h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

// Pestaña Todo: saludo, tarjeta de perfil, calendario, «Seguir leyendo», los carruseles de materias
// y matemáticos y, al final, la pill del campus
export default function HomeTodo({ onNavigate, onOpenMate, onOpenMateria }: {
  onNavigate: (t: Tab) => void; onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia, temaId?: string) => void;
}) {
  const { name } = useProfile();
  const { covers, custom } = useMaterias();
  // Solo los que aún existen (una optativa quitada del plan, un id viejo o un resultado borrado no
  // dejan hueco). El nombre se lee al pintar: si se renombró en Resultados, sale el nuevo
  const temasRec = useTemasRecientes()
    .map((t) => {
      const m = materiaById(t.materiaId), titulo = m && tituloActual(t.materiaId, t.temaId);
      return m && titulo ? { m, temaId: t.temaId, titulo } : null;
    })
    .filter(existe).slice(0, SEGUIR_LEYENDO);
  const librosRec = useLibrosRecientes()
    .map((l) => { const m = materiaById(l.materiaId); return m ? { l, m } : null; })
    .filter(existe).slice(0, LIBROS_RECIENTES);
  const recientes = useRecent().map(mateById).filter(existe);
  const materiasRec = useMateriasRecientes().map(materiaById).filter(existe);
  const matProps = { onAll: () => onNavigate('library'), onOpen: (m: Materia) => onOpenMateria(m) };
  const mateProps = { onAll: () => onNavigate('search'), onOpen: onOpenMate };
  const { materias: masMaterias, mates: masMates } = fijarUnaVez(materiasRec, recientes);
  // El libro se abre en el visor donde te quedaste; si ya no se puede, su materia
  const abrirLibro = (l: LibroReciente, m: Materia) => { if (!abrirLibroReciente(l.libroId)) onOpenMateria(m); };

  return (
    <>
      <h1 className="greeting">{name === SIN_NOMBRE ? saludo() : `${saludo()}, ${name}`}</h1>
      <ProfilePill onOpen={() => onNavigate('profile')} />
      <CalendarioPill onOpen={() => onNavigate('calendario')} />
      <PendienteBotones />

      {/* Libros abiertos hace poco, con la página donde te quedaste, y resultados leídos hace poco
          (tocar uno abre su materia en ese resultado) */}
      <h2 className="fav-h">Seguir leyendo</h2>
      {temasRec.length + librosRec.length > 0 ? (
        <div className="quick-grid">
          {librosRec.map(({ l, m }) => {
            const pct = l.total ? Math.min(100, Math.round((l.pagina / l.total) * 100)) : null;
            return (
              <button key={`libro:${l.libroId}`} type="button" className="quick quick-libro" onClick={() => abrirLibro(l, m)}
                style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)), '--pct': `${pct ?? 0}%` } as CSSProperties}>
                <i className="quick-disc-wrap" aria-hidden><img className="cover xs quick-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" /></i>
                <span className="quick-libro-text">
                  <b>{l.titulo}</b>
                  <small>Página {l.pagina}{l.total ? ` de ${l.total}` : ''} · {m.name}</small>
                  {pct !== null && <i className="quick-libro-bar" aria-hidden><i /></i>}
                </span>
              </button>
            );
          })}
          {temasRec.map(({ m, temaId, titulo }) => (
            <button key={`${m.id}:${temaId}`} type="button" className="quick" onClick={() => onOpenMateria(m, temaId)}
              style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
              <i className="quick-disc-wrap" aria-hidden><img className="cover xs quick-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" /></i>
              <span>{titulo}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="quick-hint">Los resultados y libros que leas de tus materias aparecerán aquí.</p>
      )}

      {/* Con historial, arriba van tus recientes; sin él, las recomendadas y los populares. Cuando ya
          hay recientes, recomendadas y populares bajan al final de la página. */}
      {materiasRec.length > 0
        ? <MateriaCarousel title="Materias recientes" list={materiasRec} {...matProps} />
        : <MateriaCarousel title="Materias recomendadas" list={masMaterias} {...matProps} />}
      {recientes.length > 0
        ? <MatesCarousel title="Matemáticos recientes" list={recientes} {...mateProps} />
        : <MatesCarousel title="Matemáticos populares" list={masMates} {...mateProps} />}

      {materiasRec.length > 0 && masMaterias.length > 0 && <MateriaCarousel title="Materias recomendadas" list={masMaterias} {...matProps} />}
      {recientes.length > 0 && masMates.length > 0 && <MatesCarousel title="Matemáticos populares" list={masMates} {...mateProps} />}

      <CampusPill onOpen={() => onNavigate('campus')} />
    </>
  );
}
