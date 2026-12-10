// Piezas pequeñas que comparten las pantallas de la bienvenida.

/** «#rrggbb» o «#rgb» → «r, g, b», para rgba(var(--c-rgb), α) del tinte del disco; otro formato: gris. */
export function rgb(hex: string): string {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  if (!/^[0-9a-f]{6}$/i.test(h)) return '128, 128, 128';
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/** Dónde se pintan las hojas: en .bv (fuera de las pantallas, que se animan con transform). */
export const capaBv = (): Element => document.querySelector('.bv') ?? document.body;
