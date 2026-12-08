import { useId, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { OBRA_LABEL, type Obra, type TipoObra } from '../data/mates';
import { useBackHandler } from '../lib/back';
import { rich } from '../lib/rich';
import { CloseIcon } from './Icons';

// Librero: cada obra es un lomo de libro de pie sobre las baldas de madera. Su aspecto depende del
// tipo (tapa dura, revista, cuero, legajo de cartas, conferencia) y el color y el tamaño salen del
// título, así cada libro es siempre igual. Al tocarlo se abre su portada con los detalles.

const PALETTE: Record<TipoObra, string[]> = {
  libro: ['#7a1f2b', '#1f3a5f', '#2f5d3a', '#5a3a22', '#6b2d5c', '#1e4d4d', '#8a5a14', '#3b3355', '#7c3a1d'],
  articulo: ['#d9cfb8', '#c6d0d6', '#e2d7bf', '#c2cbb6', '#d8c4b0'],
  manuscrito: ['#6e4a2a', '#5c3b20', '#7d5634', '#4e3420'],
  carta: ['#efe6d0', '#e8dcc0', '#f2ead8'],
  conferencia: ['#2c4a6e', '#4a2c6e', '#6e2c3e', '#2c6e5a'],
};
// [ancho mín, ancho máx, alto mín, alto máx] en px
const SIZE: Record<TipoObra, [number, number, number, number]> = {
  libro: [36, 48, 128, 156],
  articulo: [24, 30, 106, 124],
  manuscrito: [34, 44, 120, 146],
  carta: [20, 26, 92, 108],
  conferencia: [30, 38, 116, 136],
};

/** Hash FNV-1a del título: el mismo libro sale siempre con el mismo color y tamaño */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Año corto para el lomo: el número, «c.» encima si es aproximado y «a.C.» debajo si es antes de Cristo. */
function shortYear(año: string) {
  const n = año.match(/\d+/)?.[0];
  if (!n) return null;
  return { n, bc: /a\. C\./.test(año), approx: /^c\./.test(año) };
}

/** Color y tamaño (px) del lomo según su tipo y su título */
function looks(o: Obra) {
  const h = hash(o.titulo);
  const pal = PALETTE[o.tipo], [w0, w1, h0, h1] = SIZE[o.tipo];
  return {
    color: pal[h % pal.length],
    w: w0 + ((h >>> 8) % (w1 - w0 + 1)),
    h: h0 + ((h >>> 16) % (h1 - h0 + 1)),
  };
}

function Spine({ o, onOpen }: { o: Obra; onOpen: () => void }) {
  const { color, w, h } = looks(o);
  const y = shortYear(o.año);
  return (
    <span className="book-slot">
      <button type="button" className={`book ${o.tipo}`} onClick={onOpen} aria-label={`${o.titulo} (${o.año})`}
        style={{ '--bc': color, width: w, height: h } as CSSProperties}>
        <span className="book-title">{o.titulo}</span>
        {y && <span className="book-year">{y.approx && <i>c.</i>}{y.n}{y.bc && <i>a.C.</i>}</span>}
      </button>
    </span>
  );
}

// Portada abierta: la tapa con el título y, debajo, la página con la nota (se desliza si es larga).
// Se cierra con la ×, tocando fuera o con el botón atrás.
function BookDetail({ o, onClose }: { o: Obra; onClose: () => void }) {
  useBackHandler(true, onClose);
  const titleId = useId();
  const { color } = looks(o);
  const host = document.querySelector('.app') ?? document.body;
  return createPortal(
    <div className="book-modal" onClick={onClose}>
      <div className={`book-open ${o.tipo}`} style={{ '--bc': color } as CSSProperties} onClick={(e) => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="icon-btn book-close" aria-label="Cerrar" onClick={onClose}><CloseIcon /></button>
        <div className="book-cover">
          <span className="cover-type">{OBRA_LABEL[o.tipo]}</span>
          <b className="cover-title" id={titleId}>{rich(o.titulo)}</b>
          <span className="cover-rule" />
          <span className="cover-year">{o.año === '—' ? 'Sin fecha' : o.año}</span>
        </div>
        {o.nota && <div className="book-page"><p>{rich(o.nota)}</p></div>}
      </div>
    </div>,
    host,
  );
}

/** Librero con las obras dadas (en su orden) y un sujetalibros al final. */
export default function Bookshelf({ obras }: { obras: Obra[] }) {
  const [open, setOpen] = useState<Obra | null>(null);
  return (
    <>
      <div className="shelf">
        {obras.map((o, i) => <Spine key={`${o.titulo}-${i}`} o={o} onOpen={() => setOpen(o)} />)}
        <span className="book-slot bookend" aria-hidden><span /></span>
      </div>
      {open && <BookDetail o={open} onClose={() => setOpen(null)} />}
    </>
  );
}
