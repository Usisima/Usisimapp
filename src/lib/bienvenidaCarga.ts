import type { ComponentType } from 'react';

// Trozo de la bienvenida de la primera vez (src/pages/bienvenida/, con sus estilos). Solo se pide si
// la bienvenida está pendiente: main.tsx lo carga en el hueco de la pantalla de carga (trazos del logo
// ya dibujados) y monta la app cuando llegó, así App lo dibuja directo, sin Suspense ni cuadro vacío.
// Las demás veces nadie llama a esto y el arranque no paga nada.
// Los estilos (src/styles/bienvenida.css) van con el trozo y no en main.tsx: en el arranque normal
// serían ~18 KB de CSS que el navegador analiza y cruza con todo el DOM sin usarlos nunca. Al llegar
// después quedan detrás de tipografia.css; no comparten selectores, así que el orden no cambia nada.

type Props = { onTerminar: () => void; onPaso?: (paso: 1 | 2) => void };
let comp: ComponentType<Props> | null = null;
let promesa: Promise<ComponentType<Props>> | null = null;

/** Descarga el trozo de la bienvenida y sus estilos (una vez; si falla, se puede volver a pedir). */
export function cargarBienvenida(): Promise<ComponentType<Props>> {
  return promesa ??= Promise.all([import('../pages/bienvenida/Bienvenida'), import('../styles/bienvenida.css')])
    .then(([m]) => (comp = m.default), (e) => { promesa = null; throw e; });
}

/** El componente, si ya llegó (null si no). */
export const bienvenidaLista = () => comp;
