import type { TipoRelacion } from '../../data/mates';

// Eventos de la página biográfica a los que reacciona el modelo 3D (marcar favorito, abrir los
// teoremas…). Módulo aparte y diminuto: lo importan MatePage, TheoremCard y MateRelaciones sin
// arrastrar three.js; MateStage escucha y se lo pasa al visor (viewer.ts) que esté montado.

export type EventoMate =
  | 'favorito'          // lo marcó como favorito: celebra
  | 'favorito-quitado'  // lo quitó: se entristece
  | 'teoremas'          // abrió la pestaña de sus teoremas: orgullo o explicación
  | 'teorema-favorito'; // marcó uno de sus teoremas como favorito

const oyentes = new Set<(e: EventoMate) => void>();
/** Avisa al modelo de la página (si hay uno montado; si no, no pasa nada). */
export function reaccionMate(e: EventoMate) { for (const f of oyentes) f(e); }
/** Escucha los eventos; devuelve la función que deja de escuchar. */
export function escucharMate(f: (e: EventoMate) => void) {
  oyentes.add(f);
  return () => { oyentes.delete(f); };
}

// Relación por la que se llega a la página de otro matemático (desde «Conectado con» o la pestaña
// Relaciones): el recién abierto saluda según ella (desdén a quien viene de su rival, saludo cálido
// a quien viene de su maestro o colega). Caduca enseguida: solo vale para la página que se abre.
const LLEGADA_MS = 4000;
let llegada: { id: string; tipos: TipoRelacion[]; t: number } | null = null;
export function llegarPorRelacion(id: string, tipos: TipoRelacion[]) { llegada = { id, tipos, t: Date.now() }; }
export function relacionDeLlegada(id: string): TipoRelacion[] | null {
  return llegada && llegada.id === id && Date.now() - llegada.t < LLEGADA_MS ? llegada.tipos : null;
}
