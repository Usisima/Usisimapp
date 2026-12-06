import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import LyricCard from './LyricCard';
import type { Song } from '../data/songs';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';

const EASE = 'cubic-bezier(.2,.8,.2,1)';
const DUR = 420;

// Vista grande de una tarjeta del muro. Para que sea fluida:
// - La tarjeta se dibuja YA a su tamaño final (su diseño escala con el ancho) y se anima desde
//   pequeña (scale < 1): el navegador la rasteriza una vez, nítida, y solo la mueve en la GPU.
// - El fondo desenfocado tiene el radio fijo; solo se anima su opacidad, al mismo ritmo que la
//   tarjeta, así al volver termina a la vez y no da tirones.
// Se cierra con «atrás», con la ✕, tocando fuera o arrastrando la tarjeta hacia arriba o abajo.
export default function SongDetail({ song, src, onClose, onDelete }: {
  song: Song;
  src: HTMLElement;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const lbRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const geo = useRef({ W: 0, H: 0, left: 0, top: 0, ox: 0, oy: 0 });
  const closing = useRef(false);
  const [shown, setShown] = useState(false);
  const [asking, setAsking] = useState(false);

  // Rectángulo de la tarjeta del muro sin el encogido de :active (se mide el layout, no el transform)
  const srcRect = () => {
    const r = src.getBoundingClientRect(), w = src.offsetWidth, h = src.offsetHeight;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, w, h };
  };
  // Transform que coloca la tarjeta grande sobre un rectángulo de pantalla (x, y, ancho)
  const over = (x: number, y: number, w: number) => {
    const g = geo.current;
    return `translate(${x - g.ox - g.left}px, ${y - g.oy - g.top}px) scale(${w / g.W})`;
  };

  useLayoutEffect(() => {
    const lb = lbRef.current!, card = cardRef.current!;
    const box = lb.getBoundingClientRect();
    const from = srcRect();
    const K = Math.min((box.width - 40) / from.w, (box.height * 0.68) / from.h, 2.6);
    const W = from.w * K, H = from.h * K;
    const left = (box.width - W) / 2;
    const top = Math.max(70, (box.height - H) / 2 - 30);
    geo.current = { W, H, left, top, ox: box.left, oy: box.top };
    Object.assign(card.style, {
      position: 'absolute', left: `${left}px`, top: `${top}px`, width: `${W}px`, margin: '0',
      transformOrigin: '0 0', transform: 'none',
    });
    src.style.visibility = 'hidden';
    setShown(true);
    card.animate([{ transform: over(from.left, from.top, from.w) }, { transform: 'none' }], { duration: DUR, easing: EASE });
    scrimRef.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR, easing: 'ease-out', fill: 'forwards' });
    return () => { src.style.visibility = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fadeScrim = (duration: number) => {
    const s = scrimRef.current!;
    const from = getComputedStyle(s).opacity;
    s.getAnimations().forEach((a) => a.cancel());
    s.style.opacity = '';
    return s.animate([{ opacity: from }, { opacity: 0 }], { duration, easing: 'ease-out', fill: 'forwards' });
  };

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    const card = cardRef.current!;
    const cur = card.style.transform || 'none'; // por si venía arrastrada
    const dur = DUR * 0.85;
    fadeScrim(dur);
    const anim = src.isConnected
      ? (() => { const b = srcRect(); return card.animate([{ transform: cur }, { transform: over(b.left, b.top, b.w) }], { duration: dur, easing: EASE, fill: 'forwards' }); })()
      : card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    // Relevo con la tarjeta del muro: el fondo y la sombra de la copia (idénticos) se quitan en el
    // mismo fotograma, y solo su texto y portada se funden 120 ms encima de los del muro. Así la
    // diferencia de redondeo de las líneas (menos de un píxel) no se percibe como un salto.
    anim.finished.then(() => {
      src.style.visibility = '';
      if (!src.isConnected) { onClose(); return; }
      card.classList.add('ghost');
      card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out', fill: 'forwards' })
        .finished.then(onClose);
    });
  };

  useBackHandler(true, close);
  useDrag(lbRef, {
    axis: 'y',
    onMove: (d) => {
      if (closing.current) return;
      cardRef.current!.style.transform = `translate3d(0, ${d}px, 0)`;
      scrimRef.current!.style.opacity = String(Math.max(0, 1 - Math.abs(d) / 320));
    },
    onEnd: (d, v) => {
      if (closing.current) return;
      if (Math.abs(d) > 110 || Math.abs(v) > 0.6) { close(); return; }
      const card = cardRef.current!, scrim = scrimRef.current!;
      const cur = card.style.transform, op = scrim.style.opacity;
      card.style.transform = 'none';
      scrim.style.opacity = '';
      card.animate([{ transform: cur }, { transform: 'none' }], { duration: 220, easing: EASE });
      scrim.animate([{ opacity: op }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    },
  });

  const remove = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    const { W, H } = geo.current;
    fadeScrim(260);
    cardRef.current!.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate(${W * 0.075}px, ${H * 0.075}px) scale(.85)` }],
      { duration: 260, easing: 'ease-in', fill: 'forwards' },
    ).finished.then(() => onDelete(song.id));
  };

  const outside = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget || e.target === scrimRef.current) close();
  };

  return createPortal(
    <div ref={lbRef} className={shown ? 'lb in' : 'lb'} onClick={outside}>
      <div ref={scrimRef} className="lb-scrim" />
      <LyricCard cardRef={cardRef} className="lb-card" song={song} />
      <div className="lb-actions">
        {asking ? (
          <>
            <span className="lb-ask">¿Borrar esta canción?</span>
            <button className="ss-btn" type="button" onClick={() => setAsking(false)}>Cancelar</button>
            <button className="ss-btn lb-del lb-yes" type="button" onClick={remove}>Borrar</button>
          </>
        ) : (
          <button className="ss-btn lb-del" type="button" onClick={() => setAsking(true)}>Borrar</button>
        )}
      </div>
      <button className="ss-btn ss-close lb-close" type="button" aria-label="Cerrar" onClick={close}>✕</button>
    </div>,
    document.querySelector('.app')!,
  );
}
