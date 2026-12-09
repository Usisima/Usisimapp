// Subir al principio de la pantalla con una animación suave: al tocar otra vez la pestaña en la que ya
// estás (barra inferior, o las pestañas de una página como Letras o Películas). Desplaza el
// contenedor de las páginas (`main.content`), que es el que tiene el scroll.

/** Sube al tope de la pantalla actual, animado. Si ya está arriba, no hace nada. */
export function alTope() {
  const box = document.querySelector<HTMLElement>('main.content');
  if (!box || box.scrollTop <= 0) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' });
}
