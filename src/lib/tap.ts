import type { PointerEvent as RPointerEvent, MouseEvent as RMouseEvent } from 'react';

// Toques que funcionan aunque la página se esté deslizando todavía (inercia). En Android, el primer
// toque durante un desplazamiento solo lo frena y el navegador no genera el «click»; por eso el
// botón se activa al levantar el dedo si casi no se movió. El click queda para teclado y ratón
// cuando no hubo puntero (y se ignora si el toque ya lo activó).

let start: { x: number; y: number; id: number } | null = null;
let lastTap = 0;

export function tapProps(fn: () => void) {
  return {
    onPointerDown: (e: RPointerEvent) => { start = { x: e.clientX, y: e.clientY, id: e.pointerId }; },
    onPointerUp: (e: RPointerEvent) => {
      const s = start; start = null;
      if (!s || s.id !== e.pointerId || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 12) return;
      lastTap = e.timeStamp; // hora del evento, no de cuando se procesa: un render lento no cuela el click
      fn();
    },
    onPointerCancel: () => { start = null; },
    onClick: (e: RMouseEvent) => {
      if (e.timeStamp - lastTap < 600) { e.preventDefault(); return; }
      fn();
    },
  };
}

/** Frena en seco un desplazamiento con inercia: sin esto sigue moviendo la página nueva. */
export function stopScroll(el: HTMLElement | null | undefined) {
  if (!el) return;
  const top = el.scrollTop;
  el.style.overflowY = 'hidden';
  void el.offsetHeight; // fuerza el cambio: corta la inercia
  el.style.overflowY = '';
  el.scrollTop = top;
}
