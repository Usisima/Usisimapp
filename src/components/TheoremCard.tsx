import { useLayoutEffect, useMemo, useRef } from 'react';
import { StarIcon } from './Icons';
import type { Mate, Teorema } from '../data/mates';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { rich, tex, useKatex } from '../lib/rich';

// Clave de favorito de un teorema de un matemático
export const temaKey = (mate: Mate, t: Teorema) => `mate:${mate.id}:${t.nombre}`;

// Estrella para marcar un teorema como favorito
export function TemaStar({ mate, t }: { mate: Mate; t: Teorema }) {
  const favs = useFavoritos();
  const key = temaKey(mate, t);
  const on = isFavTema(key, favs);
  return (
    <button type="button" className={`fav-star${on ? ' on' : ''}`} aria-pressed={on}
      aria-label={on ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      onClick={(e) => { e.stopPropagation(); toggleFavTema({ key, titulo: t.nombre, sub: mate.name, mateId: mate.id }); }}>
      <StarIcon filled={on} />
    </button>
  );
}

/** Encogimiento mínimo de una fórmula que no cabe; más larga que eso, se desliza */
const MIN_FIT = 0.6;

// Fórmula en la pizarra: si no cabe a lo ancho se encoge (hasta 60 %); más larga, se desliza
function Board({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    let alive = true, width = -1;
    const fit = (force = false) => {
      // Solo importa el ancho: encoger la fórmula cambia el alto y volvería a avisar al observador
      if (!alive || (!force && box.clientWidth === width)) return;
      width = box.clientWidth;
      box.style.setProperty('--fit', '1');
      const k = box.querySelector<HTMLElement>('.katex');
      if (!k) return;
      const cs = getComputedStyle(box);
      const free = width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), need = k.scrollWidth;
      if (need > free) box.style.setProperty('--fit', String(Math.max(MIN_FIT, free / need)));
    };
    fit(true);
    const ro = new ResizeObserver(() => fit());
    ro.observe(box);
    document.fonts?.ready.then(() => fit(true)); // las fuentes de KaTeX cambian el ancho al cargar
    return () => { alive = false; ro.disconnect(); };
  }, [html]);
  return <div ref={ref} className="thm-board tex" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Nombre corto del sitio de una fuente: «Wikipedia», «mathshistory.st-andrews.ac.uk»… */
function sitio(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return /(^|\.)wikipedia\.org$/.test(host) ? 'Wikipedia' : host;
  } catch {
    return null;
  }
}

// Ficha de un teorema o resultado: número de importancia, nombre y año; la fórmula en una pizarra
// (LaTeX); qué dice, por qué importa y de dónde sale (se abre en el navegador). Con mate, lleva
// estrella de favorito.
export default function TheoremCard({ t, n, mate }: { t: Teorema; n: number; mate?: Mate }) {
  // Mientras llega KaTeX (se carga aparte) se ve la fórmula en texto; al llegar, la pizarra
  const katexOk = useKatex();
  const html = useMemo(() => (t.latex && katexOk ? tex(t.latex, true) : null), [t.latex, katexOk]);
  const fuente = t.fuente ? sitio(t.fuente) : null;
  return (
    <article className="thm">
      <header className="thm-head">
        <span className="thm-n">{n}</span>
        <div>
          <b className="thm-name">{rich(t.nombre)}</b>
          {t.año && t.año !== '—' && <span className="thm-year">{t.año}</span>}
        </div>
        {mate && <TemaStar mate={mate} t={t} />}
      </header>
      {html
        ? <Board html={html} />
        : t.formula && <div className="thm-board"><span className="thm-formula">{rich(t.formula)}</span></div>}
      <p className="thm-text">{rich(t.enunciado)}</p>
      {t.importancia && (
        <p className="thm-why"><b>Por qué importa</b>{rich(t.importancia)}</p>
      )}
      {fuente && (
        <a className="thm-src" href={t.fuente} target="_blank" rel="noopener noreferrer">
          Fuente: {fuente}<span aria-hidden> ↗</span>
        </a>
      )}
    </article>
  );
}
