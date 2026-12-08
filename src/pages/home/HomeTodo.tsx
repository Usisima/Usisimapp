import type { CSSProperties } from 'react';
import type { Tab } from '../../components/BottomNav';
import { BLOQUES, SEMESTRES, materiaById, materiaColor, materiaImg, useMateriasRecientes, useMaterias, type Materia } from '../../data/materias';
import { mateById, type Mate } from '../../data/mates';
import { useProfile, useRecent } from '../../data/profile';
import { useTemasRecientes } from '../../data/temasRecientes';
import { MateriaCarousel, MatesCarousel, existe, rgb } from './piezas';
import ProfilePill, { SIN_NOMBRE } from './ProfilePill';

const SEGUIR_LEYENDO = 6;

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

// Saludo según la hora del día
function saludo() {
  const h = new Date().getHours();
  return h >= 6 && h < 12 ? 'Buenos días' : h >= 12 && h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

// Pestaña Todo: saludo, tarjeta de perfil, «Seguir leyendo» y los carruseles de materias y matemáticos
export default function HomeTodo({ onNavigate, onOpenMate, onOpenMateria }: {
  onNavigate: (t: Tab) => void; onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia, temaId?: string) => void;
}) {
  const { name } = useProfile();
  const { covers, custom } = useMaterias();
  // Solo los que aún existen (una optativa quitada del plan o un id viejo no deja hueco)
  const temasRec = useTemasRecientes()
    .map((t) => { const m = materiaById(t.materiaId); return m && { ...t, m }; })
    .filter(existe).slice(0, SEGUIR_LEYENDO);
  const recientes = useRecent().map(mateById).filter(existe);
  const materiasRec = useMateriasRecientes().map(materiaById).filter(existe);
  const matProps = { onAll: () => onNavigate('library'), onOpen: (m: Materia) => onOpenMateria(m) };
  const mateProps = { onAll: () => onNavigate('search'), onOpen: onOpenMate };
  // Al final de la página, las recomendadas y los populares que no estén ya entre los recientes
  const masMaterias = RECOMENDADAS.filter((m) => !materiasRec.some((r) => r.id === m.id));
  const masMates = POPULARES.filter((m) => !recientes.some((r) => r.id === m.id));

  return (
    <>
      <h1 className="greeting">{name === SIN_NOMBRE ? saludo() : `${saludo()}, ${name}`}</h1>
      <ProfilePill onOpen={() => onNavigate('profile')} />

      {/* Resultados leídos hace poco: tocar uno abre su materia en ese resultado */}
      <h2 className="fav-h">Seguir leyendo</h2>
      {temasRec.length > 0 ? (
        <div className="quick-grid">
          {temasRec.map(({ m, temaId, titulo }) => (
            <button key={`${m.id}:${temaId}`} type="button" className="quick" onClick={() => onOpenMateria(m, temaId)}
              style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
              <img className="cover xs quick-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" />
              <span>{titulo}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="quick-hint">Los resultados que leas de tus materias aparecerán aquí.</p>
      )}

      {/* Con historial, arriba van tus recientes; sin él, las recomendadas y los populares. Cuando ya
          hay recientes, recomendadas y populares bajan al final de la página. */}
      {materiasRec.length > 0
        ? <MateriaCarousel title="Materias recientes" list={materiasRec} {...matProps} />
        : <MateriaCarousel title="Materias recomendadas" list={RECOMENDADAS} {...matProps} />}
      {recientes.length > 0
        ? <MatesCarousel title="Matemáticos recientes" list={recientes} {...mateProps} />
        : <MatesCarousel title="Matemáticos populares" list={POPULARES} {...mateProps} />}

      {materiasRec.length > 0 && masMaterias.length > 0 && <MateriaCarousel title="Materias recomendadas" list={masMaterias} {...matProps} />}
      {recientes.length > 0 && masMates.length > 0 && <MatesCarousel title="Matemáticos populares" list={masMates} {...mateProps} />}
    </>
  );
}
