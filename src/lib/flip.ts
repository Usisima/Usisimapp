import { useLayoutEffect, useRef, type RefObject } from 'react';

// Reacomodo animado (FLIP): los hijos con [data-flip="clave"] que cambiaron de sitio se deslizan
// desde su posición anterior; los que aparecen entran con un leve zoom.
// - Solo se anima cuando cambia `trigger` (filtro, orden...). Los demás renders (escribir en la
//   búsqueda) actualizan al instante, sin saltos, y solo se guardan las posiciones.
// - Si `reset` cambia (otra sección), no se anima.
// - Las posiciones se miden respecto al contenedor (el scroll no cuenta) y sin animaciones en curso:
//   medir a medio deslizamiento daba orígenes falsos y las tarjetas salían fuera de los márgenes.
export function useFlip(ref: RefObject<HTMLElement | null>, trigger: unknown, reset?: unknown) {
  const prev = useRef<Map<string, DOMRect> | null>(null);
  const last = useRef({ trigger, reset });
  const running = useRef<Animation[]>([]);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    running.current.forEach((a) => a.cancel());
    running.current = [];

    const els = [...root.querySelectorAll<HTMLElement>('[data-flip]')];
    const base = root.getBoundingClientRect();
    const next = new Map<string, DOMRect>();
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      next.set(el.dataset.flip!, new DOMRect(r.left - base.left, r.top - base.top, r.width, r.height));
    });
    const animate = last.current.reset === reset && last.current.trigger !== trigger;
    const old = prev.current;
    prev.current = next;
    last.current = { trigger, reset };
    if (!animate || !old) return;

    els.forEach((el) => {
      const now = next.get(el.dataset.flip!)!;
      const was = old.get(el.dataset.flip!);
      if (!was) {
        running.current.push(el.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }],
          { duration: 260, easing: 'ease-out', delay: 90, fill: 'backwards' }));
        return;
      }
      const dx = was.left - now.left, dy = was.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      running.current.push(el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 380, easing: 'cubic-bezier(.32, .72, 0, 1)' }));
    });
  });
}
