import { useEffect, useRef, type RefObject } from 'react';

interface DragOptions {
  axis: 'x' | 'y';
  /** Mientras se arrastra: desplazamiento en px a lo largo del eje. */
  onMove: (d: number) => void;
  /** Al soltar: desplazamiento final y velocidad (px/ms, con signo). */
  onEnd: (d: number, v: number) => void;
  enabled?: boolean;
}

// Arrastre con el dedo a lo largo de un eje. Solo se activa si el gesto va claramente en ese eje
// (así no estorba al scroll en el otro) y, si hubo arrastre, se anula el clic que viene después.
export function useDrag(ref: RefObject<HTMLElement | null>, opts: DragOptions) {
  const o = useRef(opts);
  o.current = opts;

  useEffect(() => {
    const el = ref.current;
    if (!el || opts.enabled === false) return;
    let id = -1, x0 = 0, y0 = 0, state: 'idle' | 'maybe' | 'drag' = 'idle', last = 0, lastT = 0, v = 0, d = 0;
    let swallow = false;

    const down = (e: PointerEvent) => {
      if (state !== 'idle' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; state = 'maybe'; d = 0; v = 0;
      last = 0; lastT = e.timeStamp;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id || state === 'idle') return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      const along = o.current.axis === 'x' ? dx : dy, across = o.current.axis === 'x' ? dy : dx;
      if (state === 'maybe') {
        if (Math.hypot(dx, dy) < 8) return;
        if (Math.abs(along) < Math.abs(across) * 1.2) { state = 'idle'; return; }
        state = 'drag';
        try { el.setPointerCapture(id); } catch { /* el dedo ya se levantó: se sigue sin captura */ }
      }
      d = along;
      const dt = e.timeStamp - lastT;
      if (dt > 0) { v = 0.7 * ((d - last) / dt) + 0.3 * v; last = d; lastT = e.timeStamp; }
      o.current.onMove(d);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (state === 'drag') {
        swallow = true;
        setTimeout(() => { swallow = false; }, 60);
        o.current.onEnd(d, v);
      }
      state = 'idle'; id = -1;
    };
    const click = (e: MouseEvent) => {
      if (swallow) { e.stopPropagation(); e.preventDefault(); swallow = false; }
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
    };
  }, [ref, opts.enabled]);
}
