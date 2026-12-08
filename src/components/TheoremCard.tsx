import { useLayoutEffect, useMemo, useRef } from 'react';
import { StarIcon } from './Icons';
import type { Mate, Teorema } from '../data/mates';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { rich, tex } from '../lib/rich';

// Clave de favorito de un teorema de un matemático
export const temaKey = (mate: Mate, t: Teorema) => `mate:${mate.id}:${t.nombre}`;

// Estrella para marcar un teorema como favorito
export function TemaStar({ mate, t }: { mate: Mate; t: Teorema }) {
  const favs = useFavoritos();
  const key = temaKey(mate, t);
  const on = isFavTema(key, favs);
  return (
    <button type="button" className={`fav-star${on ? ' on' : ''}`} aria-pressed={on}
      aria-label={on ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      onClick={(e) => { e.stopPropagation(); toggleFavTema({ key, titulo: t.nombre, sub: mate.name, mateId: mate.id }); }}>
      <StarIcon filled={on} />
    </button>
  );
}

// Fórmula en la pizarra: si no cabe a lo ancho se encoge (hasta 60 %); más larga, se desliza
function Board({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const fit = () => {
      box.style.setProperty('--fit', '1');
      const k = box.querySelector<HTMLElement>('.katex');
      if (!k) return;
      const cs = getComputedStyle(box);
      const free = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), need = k.scrollWidth;
      if (need > free) box.style.setProperty('--fit', String(Math.max(0.6, free / need)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    document.fonts?.ready.then(fit); // las fuentes de KaTeX cambian el ancho al cargar
    return () => ro.disconnect();
  }, [html]);
  return <div ref={ref} className="thm-board tex" dangerouslySetInnerHTML={{ __html: html }} />;
}

// Ficha de un teorema o resultado: número de importancia, nombre y año; la fórmula en una pizarra
// (LaTeX); qué dice y por qué importa. Con mate, lleva estrella de favorito.
export default function TheoremCard({ t, n, mate }: { t: Teorema; n: number; mate?: Mate }) {
  const html = useMemo(() => (t.latex ? tex(t.latex, true) : null), [t.latex]);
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
    </article>
  );
}
