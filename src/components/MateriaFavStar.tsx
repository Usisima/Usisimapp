import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { StarIcon } from './Icons';
import { useBackHandler } from '../lib/back';

const parar = (e: RPointerEvent) => e.stopPropagation();

// Estrella de favoritos del temario, los resultados y el contenido. Marcar es inmediato; quitar pide
// confirmación en un globo junto a la estrella (como el reproductor: clases .mini-confirm de base.css).
// El globo va fuera de la página (portal, posición fija) para que ninguna tarjeta o unidad plegada lo
// recorte; se cierra con «atrás», al tocar fuera, al desplazar la página o con «Cancelar». Los toques
// no llegan a la fila o tarjeta de abajo (que se abriría o marcaría como leída).
export default function FavStar({ on, onToggle, className = '' }: { on: boolean; onToggle: () => void; className?: string }) {
  const [pos, setPos] = useState<CSSProperties | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const globo = useRef<HTMLSpanElement>(null);
  const asking = pos !== null;
  const cerrar = () => setPos(null);
  useBackHandler(asking, cerrar);
  useEffect(() => { if (!on) setPos(null); }, [on]); // se quitó desde otra parte
  useEffect(() => {
    if (!asking) return;
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!globo.current?.contains(t) && !btn.current?.contains(t)) setPos(null);
    };
    const mover = (e: Event) => { if (!globo.current?.contains(e.target as Node)) setPos(null); };
    document.addEventListener('pointerdown', fuera, true);
    window.addEventListener('scroll', mover, true);
    window.addEventListener('resize', cerrar);
    return () => {
      document.removeEventListener('pointerdown', fuera, true);
      window.removeEventListener('scroll', mover, true);
      window.removeEventListener('resize', cerrar);
    };
  }, [asking]);

  // Debajo de la estrella, alineado a su borde derecho; si no cabe abajo, encima
  const preguntar = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const abajo = r.bottom + 76 < window.innerHeight;
    setPos({
      position: 'fixed', right: Math.max(8, window.innerWidth - r.right - 2), left: 'auto',
      ...(abajo ? { top: r.bottom + 4, bottom: 'auto', transformOrigin: '90% 0' } : { bottom: window.innerHeight - r.top + 4, top: 'auto' }),
    });
  };

  return (
    <>
      <button ref={btn} type="button" className={`tm-star${on ? ' on' : ''}${asking ? ' asking' : ''} ${className}`.trim()}
        aria-pressed={on} aria-label={on ? 'Quitar de favoritos' : 'Añadir a favoritos'} aria-expanded={on ? asking : undefined}
        onPointerDown={parar} onPointerUp={parar}
        onClick={(e) => { e.stopPropagation(); if (!on) onToggle(); else if (asking) cerrar(); else preguntar(); }}>
        <StarIcon filled={on} />
      </button>
      {pos && createPortal(
        <span ref={globo} className="mini-confirm glass mp-confirm" role="dialog" aria-label="¿Quitar de favoritos?" style={pos}
          onPointerDown={parar} onPointerUp={parar} onClick={(e) => e.stopPropagation()}>
          <span>¿Quitar de favoritos?</span>
          <button type="button" className="mini-confirm-cancel" onClick={cerrar}>Cancelar</button>
          <button type="button" className="mini-confirm-ok" onClick={() => { cerrar(); onToggle(); }}>Quitar</button>
        </span>,
        document.body,
      )}
    </>
  );
}
