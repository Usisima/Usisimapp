import { useRef, useState, type CSSProperties } from 'react';
import { CloseIcon, SearchIcon } from '../components/Icons';
import MateWall from '../components/MateWall';
import { MATES, mateImg, searchMates, type Mate, type Teorema } from '../data/mates';
import {
  BLOQUES, SEMESTRES, materiaColor, materiaImg, semestreOOptativa, useMaterias, type Materia,
} from '../data/materias';
import { isFavMate, useFavoritos } from '../data/favoritos';
import { rich } from '../lib/rich';

// Lo escrito se conserva al volver de un resultado (matemático o materia); al irse a otra
// pantalla, App la borra con clearSearch
let lastQ = '', gen = 0;
export const clearSearch = () => { lastQ = ''; gen++; };

// Sin acentos, mayúsculas ni espacios de más; los ^{2} y _{n} de las fórmulas, como texto
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  .replace(/[\^_]\{([^}]*)\}/g, '$1').replace(/\s+/g, ' ');

const TODAS: Materia[] = [...SEMESTRES.flatMap((s) => s.materias), ...BLOQUES.flatMap((b) => b.materias)];
const TEMAS: { t: Teorema; mate: Mate }[] = MATES.flatMap((mate) => (mate.teoremas ?? []).map((t) => ({ t, mate })));

/** Primero los títulos que empiezan con lo buscado, luego donde empieza una palabra, luego donde
 *  solo lo contienen y al final los que lo tienen en el resto (clave, enunciado). */
function rank<T>(list: T[], q: string, title: (x: T) => string, rest: (x: T) => string = () => ''): T[] {
  const scored: { x: T; s: number }[] = [];
  for (const x of list) {
    const t = fold(title(x));
    const s = t.startsWith(q) ? 0 : t.includes(` ${q}`) ? 1 : t.includes(q) ? 2 : fold(rest(x)).includes(q) ? 3 : -1;
    if (s >= 0) scored.push({ x, s });
  }
  return scored.sort((a, b) => a.s - b.s).map((r) => r.x);
}

const FEW = 6; // cuántos se ven de cada sección antes de «Ver todos»

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

// Búsqueda global: materias, luego temas (teoremas y resultados de los matemáticos) y al final los
// matemáticos. Sin texto, el muro con todos los matemáticos.
export default function Search({ active = true, onOpenMate, onOpenMateria }: {
  active?: boolean; onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia) => void;
}) {
  const [q, setQ] = useState(lastQ);
  // Si se vuelve antes de que termine de salir (misma instancia), también llega borrada
  const [seen, setSeen] = useState(gen);
  if (active && seen !== gen) { setSeen(gen); setQ(lastQ); }
  const [open, setOpen] = useState<{ q: string; s: Set<string> }>({ q: '', s: new Set() });
  const { covers, custom } = useMaterias();
  const favs = useFavoritos();
  const inputRef = useRef<HTMLInputElement>(null);
  const write = (v: string) => { lastQ = v; setQ(v); };
  // Los matemáticos favoritos van primero (el resto conserva su orden)
  const favFirst = (list: typeof MATES) => [...list.filter((m) => isFavMate(m.id, favs)), ...list.filter((m) => !isFavMate(m.id, favs))];
  const fq = fold(q.trim());
  // «Ver todos» de una sección vale para lo escrito en ese momento; al cambiar la búsqueda se recogen
  const shown = open.q === fq ? open.s : new Set<string>();
  const more = (k: string) => setOpen({ q: fq, s: new Set([...shown, k]) });

  const input = (
    <label className="search-box">
      <SearchIcon />
      <input ref={inputRef} value={q} onChange={(e) => write(e.target.value)} placeholder="Busca materias, temas o matemáticos" />
      {q && (
        <button type="button" className="search-clear" aria-label="Borrar búsqueda"
          onClick={(e) => { e.preventDefault(); write(''); inputRef.current?.focus(); }}>
          <CloseIcon />
        </button>
      )}
    </label>
  );

  if (!fq) {
    return (
      <div className="page">
        <h1 className="page-title">Buscar</h1>
        {input}
        <h2>Matemáticos</h2>
        <MateWall mates={favFirst(MATES)} onOpen={onOpenMate} />
      </div>
    );
  }

  const materias = rank(TODAS, fq, (m) => m.name, (m) => m.clave ?? '');
  const temas = rank(TEMAS, fq, ({ t }) => t.nombre, ({ t }) => `${t.enunciado} ${t.importancia ?? ''}`);
  const mates = favFirst(searchMates(q));
  const cut = <T,>(k: string, list: T[]) => (shown.has(k) ? list : list.slice(0, FEW));
  const head = (k: string, title: string, n: number) => (
    <div className="sec-head">
      <h2>{title} <small className="sr-count">{n}</small></h2>
      {n > FEW && !shown.has(k) && <button type="button" className="see-all" onClick={() => more(k)}>Ver todos</button>}
    </div>
  );

  return (
    <div className="page">
      <h1 className="page-title">Buscar</h1>
      {input}

      {materias.length > 0 && (
        <section>
          {head('materias', 'Materias', materias.length)}
          <div className="sr-list">
            {cut('materias', materias).map((m) => (
              <button key={m.id} type="button" className="sr-row" onClick={() => onOpenMateria(m)}
                style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
                <img className="sr-disc" src={materiaImg(m, covers, custom)} alt="" loading="lazy" decoding="async" />
                <span className="sr-text">
                  <b>{m.name}</b>
                  <small>{semestreOOptativa(m)} · {m.creditos} créditos{m.clave ? ` · ${m.clave}` : ''}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {temas.length > 0 && (
        <section>
          {head('temas', 'Temas', temas.length)}
          <div className="sr-list">
            {cut('temas', temas).map(({ t, mate }) => (
              <button key={`${mate.id}:${t.nombre}`} type="button" className="sr-row" onClick={() => onOpenMate(mate)}>
                <span className="face sr-face" style={{ '--c': mate.color } as CSSProperties}>
                  <img src={mateImg(mate)} alt="" loading="lazy" decoding="async" />
                </span>
                <span className="sr-text">
                  <b>{rich(t.nombre)}</b>
                  <small>{mate.name}{t.año && t.año !== '—' ? ` · ${t.año}` : ''}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {mates.length > 0 && (
        <section>
          <div className="sec-head"><h2>Matemáticos <small className="sr-count">{mates.length}</small></h2></div>
          <MateWall mates={mates} onOpen={onOpenMate} />
        </section>
      )}

      {!materias.length && !temas.length && !mates.length && <p className="empty">Nada coincide con “{q}”</p>}
    </div>
  );
}
