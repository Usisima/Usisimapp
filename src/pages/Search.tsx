import { Fragment, useDeferredValue, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject, type TouchEvent } from 'react';
import { CloseIcon, SearchIcon } from '../components/Icons';
import MateWall from '../components/MateWall';
import { MATES, cargarDetallesMates, hayDetallesMates, mateImg, useDetallesMates, type Mate, type Teorema } from '../data/mates';
import {
  BLOQUES, SEMESTRES, materiaColor, materiaImg, semestreOOptativa, useMaterias, type Materia,
} from '../data/materias';
import { isFavMate, useFavoritos } from '../data/favoritos';
import { containsAll, fold, prepare, score, type Prepared } from '../lib/fuzzy';
import type { CustomCover } from '../lib/customCover';
import { rich } from '../lib/rich';

// Lo escrito se conserva al volver de un resultado (matemático o materia); al irse a otra
// pantalla, App la borra con clearSearch
let lastQ = '', gen = 0;
export const clearSearch = () => { lastQ = ''; gen++; };

const FEW = 6; // cuántos se ven de cada sección antes de «Ver todos»

/* ---------- Índice de búsqueda ---------- */

type Tema = { t: Teorema; mate: Mate };
/** Lo que se compara de cada resultado: el título, preparado para la búsqueda difusa, y el resto
 *  (clave, enunciado, área…) ya pasado por fold, donde solo vale lo escrito tal cual. */
interface Entry<T> { item: T; title: Prepared; extra: string }
interface Index { materias: Entry<Materia>[]; temas: Entry<Tema>[]; mates: Entry<Mate>[] }

const ROMANOS: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4' };
/** Un título preparado; el número romano del final («Cálculo II») también vale como cifra («calculo 2»). */
function titulo(s: string): Prepared {
  const p = prepare(s);
  const n = ROMANOS[p.words[p.words.length - 1]];
  return n ? { text: p.text, words: [...p.words, n] } : p;
}

// Se arma la primera vez que se busca algo (no al abrir la app) y luego se reutiliza. Los teoremas
// llegan con los detalles de los matemáticos (se cargan aparte): si aún no están, el índice se rehace
// cuando lleguen.
let index: Index | null = null;
let indexConTemas = false;
function getIndex(): Index {
  if (index && !indexConTemas && hayDetallesMates()) index = null;
  if (!index) { indexConTemas = hayDetallesMates(); if (!indexConTemas) cargarDetallesMates().catch(() => {}); }
  return index ??= {
    materias: [...SEMESTRES.flatMap((s) => s.materias), ...BLOQUES.flatMap((b) => b.materias)]
      .map((m) => ({ item: m, title: titulo(m.name), extra: m.clave ?? '' })),
    temas: MATES.flatMap((mate) => (mate.teoremas ?? []).map((t) => ({
      item: { t, mate }, title: titulo(t.nombre), extra: fold(`${t.enunciado} ${t.importancia ?? ''}`),
    }))),
    mates: MATES.map((m) => ({ item: m, title: titulo(`${m.name} ${m.full}`), extra: fold(`${m.area} ${m.lugar}`) })),
  };
}

/** Lo que solo coincide en el resto (no en el título) va después de cualquier coincidencia del título. */
const EXTRA = 100;
/** Grupos de calidad: 0 = el título lo contiene o sus palabras empiezan así; 1 = trozos en medio de
 *  palabras o con errores de tecleo; 2 = solo en el resto. Dentro de cada grupo van primero los
 *  `primero` (matemáticos favoritos) y luego por puntuación. */
const grupo = (s: number) => (s < 1 ? 0 : s < EXTRA ? 1 : 2);

interface Hits<T> { list: T[]; best: number }
function buscar<T>(entries: Entry<T>[], q: string, primero?: (x: T) => boolean): Hits<T> {
  const hits: { x: T; s: number; g: number; p: number }[] = [];
  for (const e of entries) {
    let s = score(q, e.title);
    if (s === Infinity && e.extra && containsAll(q, e.extra)) s = EXTRA;
    if (s < Infinity) hits.push({ x: e.item, s, g: grupo(s), p: primero?.(e.item) ? 0 : 1 });
  }
  hits.sort((a, b) => a.g - b.g || a.p - b.p || a.s - b.s);
  return { list: hits.map((h) => h.x), best: hits.length ? Math.min(...hits.map((h) => h.s)) : Infinity };
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

/* ---------- Piezas ---------- */

function SearchBox({ q, inputRef, onChange }: {
  q: string; inputRef: RefObject<HTMLInputElement | null>; onChange: (v: string) => void;
}) {
  return (
    <label className="search-box">
      <SearchIcon />
      {/* Teclado de búsqueda (con lupa en Intro) y sin autocorrector ni mayúscula inicial: la
          búsqueda ya perdona acentos, mayúsculas y errores de tecleo */}
      <input ref={inputRef} value={q} onChange={(e) => onChange(e.target.value)}
        placeholder="Busca materias, temas o matemáticos" aria-label="Buscar"
        inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      {q && (
        // preventDefault al tocar: el campo no pierde el foco y el teclado no se cierra y se vuelve a abrir
        <button type="button" className="search-clear" aria-label="Borrar búsqueda"
          onPointerDown={(e) => e.preventDefault()}
          onClick={(e) => { e.preventDefault(); onChange(''); inputRef.current?.focus(); }}>
          <CloseIcon />
        </button>
      )}
    </label>
  );
}

/** Una sección de resultados con su título, el número de coincidencias y «Ver todos» si no caben. */
function Section({ title, n, expanded, onMore, children }: {
  title: string; n: number; expanded: boolean; onMore: () => void; children: ReactNode;
}) {
  return (
    <section className="sr-section">
      <div className="sec-head">
        <h2>{title} <small className="sr-count">{n}</small></h2>
        {n > FEW && !expanded && <button type="button" className="see-all" onClick={onMore}>Ver todos</button>}
      </div>
      {children}
    </section>
  );
}

function MateriaRow({ m, covers, custom, onOpen }: {
  m: Materia; covers: Record<string, number>; custom: Record<string, CustomCover>; onOpen: () => void;
}) {
  return (
    <button type="button" className="sr-row" onClick={onOpen}
      style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
      <img className="sr-disc" src={materiaImg(m, covers, custom)} alt="" loading="lazy" decoding="async" />
      <span className="sr-text">
        <b>{m.name}</b>
        <small>{semestreOOptativa(m)} · {m.creditos} créditos{m.clave ? ` · ${m.clave}` : ''}</small>
      </span>
    </button>
  );
}

function TemaRow({ tema: { t, mate }, onOpen }: { tema: Tema; onOpen: () => void }) {
  return (
    <button type="button" className="sr-row" onClick={onOpen}>
      <span className="face sr-face" style={{ '--c': mate.color } as CSSProperties}>
        <img src={mateImg(mate)} alt="" loading="lazy" decoding="async" />
      </span>
      <span className="sr-text">
        <b>{rich(t.nombre)}</b>
        <small>{mate.name}{t.año && t.año !== '—' ? ` · ${t.año}` : ''}</small>
      </span>
    </button>
  );
}

function SinResultados({ q, onClear }: { q: string; onClear: () => void }) {
  return (
    <div className="empty sr-empty" role="status">
      <span className="sr-empty-icon"><SearchIcon /></span>
      <b>Nada coincide con «{q}»</b>
      <small>Prueba con el nombre de una materia, un teorema o un matemático, o con menos palabras.</small>
      <button type="button" className="chip sr-empty-clear" onClick={onClear}>Borrar búsqueda</button>
    </div>
  );
}

/* ---------- Página ---------- */

type Clave = 'materias' | 'temas' | 'mates';

// Búsqueda global de materias, temas (teoremas y resultados de los matemáticos) y matemáticos; las
// secciones se ordenan por su mejor coincidencia. Sin texto, el muro con todos los matemáticos.
export default function Search({ active = true, onOpenMate, onOpenMateria }: {
  active?: boolean; onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia) => void;
}) {
  const [q, setQ] = useState(lastQ);
  // Si se vuelve antes de que termine de salir (misma instancia), también llega borrada
  const [seen, setSeen] = useState(gen);
  if (active && seen !== gen) { setSeen(gen); setQ(lastQ); }
  const [open, setOpen] = useState<{ q: string; s: Set<Clave> }>({ q: '', s: new Set() });
  const { covers, custom } = useMaterias();
  const favs = useFavoritos();
  const conTemas = useDetallesMates();
  const inputRef = useRef<HTMLInputElement>(null);
  const write = (v: string) => { lastQ = v; setQ(v); };
  const isFav = (m: Mate) => isFavMate(m.id, favs);
  const fq = fold(q);
  // «Ver todos» de una sección vale para lo escrito en ese momento; al cambiar la búsqueda se recogen
  const shown = open.q === fq ? open.s : new Set<Clave>();
  const more = (k: Clave) => setOpen({ q: fq, s: new Set([...shown, k]) });
  const cut = <T,>(k: Clave, list: T[]) => (shown.has(k) ? list : list.slice(0, FEW));
  // Al deslizar los resultados se cierra el teclado, para ver más (no si se arrastra dentro del campo)
  const hideKeyboard = (e: TouchEvent<HTMLElement>) => {
    const input = inputRef.current;
    if (input && document.activeElement === input && e.target !== input) input.blur();
  };

  const box = <SearchBox q={q} inputRef={inputRef} onChange={write} />;
  // Resultados: se recalculan solo si cambia lo buscado o los favoritos. Mientras se escribe rápido,
  // la búsqueda va con un ligero retraso (useDeferredValue) para que el campo responda al instante;
  // con la primera letra (sin búsqueda previa) se calcula ya
  const dq = useDeferredValue(fq);
  const sq = dq || fq;
  const res = useMemo(() => {
    if (!sq) return null;
    const idx = getIndex();
    const fav = (m: Mate) => isFavMate(m.id, favs);
    return { materias: buscar(idx.materias, sq), temas: buscar(idx.temas, sq), mates: buscar(idx.mates, sq, fav) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sq, favs, conTemas]);

  if (!fq) {
    // Los favoritos van primero (el resto conserva el orden alfabético)
    const wall = [...MATES.filter(isFav), ...MATES.filter((m) => !isFav(m))];
    return (
      <div className="page search-page" onTouchMove={hideKeyboard}>
        <h1 className="page-title">Buscar</h1>
        {box}
        <h2 className="sr-wall-title">Matemáticos <small className="sr-count">{MATES.length}</small></h2>
        <MateWall mates={wall} onOpen={onOpenMate} />
      </div>
    );
  }

  const { materias, temas, mates } = res!;

  const sections: { k: Clave; best: number; node: ReactNode }[] = [];
  if (materias.list.length) sections.push({ k: 'materias', best: materias.best, node: (
    <Section title="Materias" n={materias.list.length} expanded={shown.has('materias')} onMore={() => more('materias')}>
      <div className="sr-list">
        {cut('materias', materias.list).map((m) => (
          <MateriaRow key={m.id} m={m} covers={covers} custom={custom} onOpen={() => onOpenMateria(m)} />
        ))}
      </div>
    </Section>
  ) });
  if (temas.list.length) sections.push({ k: 'temas', best: temas.best, node: (
    <Section title="Temas" n={temas.list.length} expanded={shown.has('temas')} onMore={() => more('temas')}>
      <div className="sr-list">
        {cut('temas', temas.list).map((tema) => (
          <TemaRow key={`${tema.mate.id}:${tema.t.nombre}`} tema={tema} onOpen={() => onOpenMate(tema.mate)} />
        ))}
      </div>
    </Section>
  ) });
  if (mates.list.length) sections.push({ k: 'mates', best: mates.best, node: (
    <Section title="Matemáticos" n={mates.list.length} expanded={shown.has('mates')} onMore={() => more('mates')}>
      <MateWall mates={cut('mates', mates.list)} onOpen={onOpenMate} />
    </Section>
  ) });
  // Primero la sección que mejor coincide («gauss» abre con el matemático, «álgebra» con las
  // materias); si empatan, el orden de siempre: materias, temas, matemáticos
  sections.sort((a, b) => a.best - b.best);

  return (
    <div className="page search-page" onTouchMove={hideKeyboard}>
      <h1 className="page-title">Buscar</h1>
      {box}
      {sections.length
        ? sections.map((s) => <Fragment key={s.k}>{s.node}</Fragment>)
        : <SinResultados q={q.trim()} onClear={() => { write(''); inputRef.current?.focus(); }} />}
    </div>
  );
}
