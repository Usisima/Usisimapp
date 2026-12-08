import { useLayoutEffect, useRef, type RefObject } from 'react';

// Reacomodo animado (FLIP): los hijos con [data-flip="clave"] que cambiaron de sitio se deslizan
// desde su posición anterior; los que aparecen entran con un leve zoom.
// - Solo se anima cuando cambia `trigger` (filtro, orden...). Los demás renders (escribir en la
//   búsqueda) actualizan al instante, sin saltos, y no miden nada.
// - Si `reset` cambia (otra sección), no se anima.
// - Las posiciones se miden respecto al contenedor (el scroll no cuenta) y sin animaciones en curso:
//   medir a medio deslizamiento daba orígenes falsos y las tarjetas salían fuera de los márgenes.
/** Posición de cada [data-flip] respecto al contenedor. */
function medir(root: HTMLElement): Map<string, DOMRect> {
  const base = root.getBoundingClientRect();
  const out = new Map<string, DOMRect>();
  root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
    const r = el.getBoundingClientRect();
    out.set(el.dataset.flip!, new DOMRect(r.left - base.left, r.top - base.top, r.width, r.height));
  });
  return out;
}

export function useFlip(ref: RefObject<HTMLElement | null>, trigger: unknown, reset?: unknown) {
  // Posiciones de antes del cambio que se anima, con el trigger al que van
  const prev = useRef<{ trigger: unknown; pos: Map<string, DOMRect> } | null>(null);
  const last = useRef({ trigger, reset });
  const running = useRef<Animation[]>([]);
  const stop = () => { running.current.forEach((a) => a.cancel()); running.current = []; };

  // Va a cambiar algo que se anima: se miden las posiciones durante el render, cuando el DOM aún
  // tiene el orden anterior. Solo entonces: medir después de cada render forzaba el layout de todas
  // las tarjetas (hasta 255) con cada letra de la búsqueda y al entrar o salir de la página.
  if (last.current.reset === reset && last.current.trigger !== trigger && prev.current?.trigger !== trigger && ref.current) {
    stop();
    prev.current = { trigger, pos: medir(ref.current) };
  }

  useLayoutEffect(() => {
    const animate = last.current.reset === reset && last.current.trigger !== trigger;
    last.current = { trigger, reset };
    const p = prev.current;
    const old = p && p.trigger === trigger ? p.pos : null;
    prev.current = null;
    const root = ref.current;
    if (!animate || !old || !root) return;
    stop();
    const next = medir(root);
    root.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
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
  }, [trigger, reset]); // eslint-disable-line react-hooks/exhaustive-deps
}
