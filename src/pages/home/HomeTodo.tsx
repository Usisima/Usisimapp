import type { CSSProperties } from 'react';
import type { Tab } from '../../components/BottomNav';
import { avanceDe } from '../../data/avance';
import { BLOQUES, SEMESTRES, materiaById, materiaColor, materiaImg, useMateriasRecientes, useMaterias, type Materia } from '../../data/materias';
import { mateById, type Mate } from '../../data/mates';
import { useProfile, useRecent } from '../../data/profile';
import { nombreItem } from '../../data/contenido';
import { useTemasRecientes } from '../../data/temasRecientes';
import { abrirLibroReciente, useLibrosRecientes, type LibroReciente } from '../../lib/librosRecientes';
import { MateriaCarousel, MatesCarousel, existe, rgb } from './piezas';
import { CalendarioPill, CampusPill, NoticiasPill, PendienteBotones } from './Pills';
import ProfilePill, { SIN_NOMBRE } from './ProfilePill';

const SEGUIR_TILES = 6; // la cuadrícula bajo el héroe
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

/** Título y tipo a mostrar de un tema reciente: si es un resultado de Avance, su nombre y tipo
 *  actuales (si se renombró, sale el nuevo); si es una pieza de Clase («c:<id>»), su nombre en el
 *  contenido cargado o, si aún no se cargó, el guardado; si es del temario, el guardado. null si no
 *  hay título que mostrar. */
function temaVisible(materiaId: string, temaId: string, titulo?: string, tipo?: string): { titulo: string; tipo?: string } | null {
  const r = avanceDe(materiaId).resultados.find((x) => x.id === temaId);
  if (r) return { titulo: r.titulo || r.tipo, tipo: r.tipo };
  const t = temaId.startsWith('c:') ? nombreItem(materiaId, temaId.slice(2)) || titulo : titulo;
  return t ? { titulo: t, tipo } : null;
}

type Seguir =
  | { libro: LibroReciente; m: Materia }
  | { libro?: undefined; m: Materia; temaId: string; titulo: string; tipo?: string };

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
    .map((t): Seguir | null => {
      const m = materiaById(t.materiaId), v = m && temaVisible(t.materiaId, t.temaId, t.titulo, t.tipo);
      return m && v ? { m, temaId: t.temaId, ...v } : null;
    })
    .filter(existe);
  const librosRec = useLibrosRecientes()
    .map((l): Seguir | null => { const m = materiaById(l.materiaId); return m ? { libro: l, m } : null; })
    .filter(existe).slice(0, LIBROS_RECIENTES);
  // Héroe: el libro más reciente (o, sin libros, el tema más reciente); la cuadrícula, el resto
  const [hero, ...tiles] = [...librosRec, ...temasRec].slice(0, 1 + SEGUIR_TILES);
  const totalSeguir = hero ? 1 + tiles.length : 0;
  const colorDe = (m: Materia) => rgb(materiaColor(m, covers, custom));
  const abrirSeguir = (x: Seguir) => (x.libro ? abrirLibro(x.libro, x.m) : onOpenMateria(x.m, x.temaId));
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

      {/* Libros abiertos hace poco, con la página donde te quedaste, y temas, demostraciones y
          ejercicios leídos hace poco (tocar uno abre su materia en ese punto). El más reciente va
          grande arriba (un libro si hay) y los demás en una cuadrícula de dos columnas */}
      <div className="sl-head">
        <h2 className="fav-h">Seguir leyendo</h2>
        {totalSeguir > 0 && <span className="sl-count">{totalSeguir} {totalSeguir === 1 ? 'reciente' : 'recientes'}</span>}
      </div>
      {hero ? (
        <div className="sl">
          {(() => {
            const l = hero.libro;
            const pct = l?.total ? Math.min(100, Math.round((l.pagina / l.total) * 100)) : null;
            const kicker = l
              ? `Libro · Pág. ${l.pagina}${l.total ? ` de ${l.total}` : ''}`
              : hero.tipo ? `${hero.tipo} · ${hero.m.name}` : hero.m.name;
            const titulo = l ? l.titulo : hero.titulo;
            return (
              <button type="button" className="sl-hero" onClick={() => abrirSeguir(hero)}
                style={{ '--c-rgb': colorDe(hero.m), '--pct': `${pct ?? 0}%` } as CSSProperties}>
                <span className="sl-hero-text">
                  <small className="sl-kicker">{kicker}</small>
                  <b className="sl-hero-title">{titulo}</b>
                  {pct !== null && <i className="sl-bar" aria-hidden><i /></i>}
                </span>
                <img className="sl-hero-img" src={materiaImg(hero.m, covers, custom)} alt="" decoding="async" />
              </button>
            );
          })()}
          {tiles.length > 0 && (
            <div className="sl-grid">
              {tiles.map((x) => {
                const titulo = x.libro ? x.libro.titulo : x.titulo;
                const tipo = x.libro ? 'Libro' : x.tipo ?? x.m.name;
                return (
                  <button key={x.libro ? `libro:${x.libro.libroId}` : `${x.m.id}:${x.temaId}`} type="button" className="sl-tile"
                    aria-label={`${tipo}: ${titulo}`} onClick={() => abrirSeguir(x)}
                    style={{ '--c-rgb': colorDe(x.m) } as CSSProperties}>
                    <span className="sl-tile-title">{titulo}</span>
                    <img className="sl-tile-img" src={materiaImg(x.m, covers, custom)} alt="" decoding="async" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <p className="quick-hint">Las demostraciones, temas y libros que leas de tus materias aparecerán aquí.</p>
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
      <NoticiasPill onOpen={() => onNavigate('noticias')} />
    </>
  );
}
