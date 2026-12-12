// Abridor de la página del libro: App.tsx registra el abridor; cualquier pantalla llama a
// openLibro({ libroId, materiaId }) para mostrarla (como openPdf con el visor).
export interface LibroAbierto { libroId: string; materiaId?: string }
let opener: ((l: LibroAbierto) => void) | null = null;
export const setLibroOpener = (f: (l: LibroAbierto) => void) => { opener = f; };
export const openLibro = (l: LibroAbierto) => opener?.(l);
