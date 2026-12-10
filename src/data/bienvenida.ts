// Bienvenida: se muestra solo la primera vez que se abre la app. Se guarda en el teléfono si ya se
// completó u omitió. Este archivo es diminuto a propósito: se lee al arrancar, antes de pintar nada.

const CLAVE = 'usisima:bienvenida';

/** true si la bienvenida nunca se completó ni se omitió. Síncrona y barata (un solo localStorage). */
export function bienvenidaPendiente(): boolean {
  try {
    return localStorage.getItem(CLAVE) === null;
  } catch {
    return false; // sin almacenamiento no se podría recordar: mejor no mostrarla cada vez
  }
}

/** Anota que la bienvenida ya se vio (al terminarla u omitirla). */
export function marcarBienvenidaVista(): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ vista: Date.now() }));
  } catch { /* sin espacio: se volvería a mostrar, no rompe nada */ }
}
