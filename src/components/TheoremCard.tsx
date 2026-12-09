import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StarIcon } from './Icons';
import type { Mate, Teorema } from '../data/mates';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { useBackHandler } from '../lib/back';
import { reaccionMate } from '../lib/hearthling/eventos';
import { rich, tex, useKatex } from '../lib/rich';

// Clave de favorito de un teorema de un matemático
export const temaKey = (mate: Mate, t: Teorema) => `mate:${mate.id}:${t.nombre}`;

// Botón de favorito: marcar es inmediato; quitar pide confirmación en un globo debajo, como el
// reproductor (clases .mini-confirm de base.css). El globo se cierra con «atrás», al tocar fuera o
// si el favorito se quita desde otro sitio.
export function FavToggle({ on, onToggle, className }: { on: boolean; onToggle: () => void; className: string }) {
  const [asking, setAsking] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  useBackHandler(asking, () => setAsking(false));
  useEffect(() => { if (!on) setAsking(false); }, [on]);
  useEffect(() => {
    if (!asking) return;
    const close = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setAsking(false); };
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [asking]);
  return (
    <span ref={wrap} className="fav-wrap">
      <button type="button" className={`${className}${on ? ' on' : ''}`} aria-pressed={on}
        aria-label={on ? 'Quitar de favoritos' : 'Añadir a favoritos'} aria-expanded={on ? asking : undefined}
        onClick={(e) => { e.stopPropagation(); if (on) setAsking((a) => !a); else onToggle(); }}>
        <StarIcon filled={on} />
      </button>
      {asking && (
        <div className="mini-confirm glass" role="dialog" aria-label="¿Quitar de favoritos?">
          <span>¿Quitar de favoritos?</span>
          <button type="button" className="mini-confirm-cancel" onClick={() => setAsking(false)}>Cancelar</button>
          <button type="button" className="mini-confirm-ok" onClick={() => { onToggle(); setAsking(false); }}>Quitar</button>
        </div>
      )}
    </span>
  );
}

// Estrella para marcar un teorema como favorito
export function TemaStar({ mate, t }: { mate: Mate; t: Teorema }) {
  const favs = useFavoritos();
  const key = temaKey(mate, t);
  const on = isFavTema(key, favs);
  // Al marcarlo, el modelo de su página (si está a la vista) lo celebra
  return (
    <FavToggle className="fav-star" on={on}
      onToggle={() => { toggleFavTema({ key, titulo: t.nombre, sub: mate.name, mateId: mate.id }); if (!on) reaccionMate('teorema-favorito'); }} />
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

// Ficha de un teorema o resultado: número de importancia, nombre y año; la fórmula en una pizarra
// (LaTeX); qué dice y por qué importa. Con mate, lleva estrella de favorito.
export default function TheoremCard({ t, n, mate }: { t: Teorema; n: number; mate?: Mate }) {
  // Mientras llega KaTeX (se carga aparte) se ve la fórmula en texto; al llegar, la pizarra
  const katexOk = useKatex();
  const html = useMemo(() => (t.latex && katexOk ? tex(t.latex, true) : null), [t.latex, katexOk]);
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
