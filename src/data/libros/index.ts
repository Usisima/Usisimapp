import type { LibroContenido } from './tipos';

export type { Capitulo, Figura, LibroContenido, Subtema, Tema } from './tipos';

// Explicaciones de los libros: un archivo por libro en esta carpeta, con export default un
// LibroContenido. Cada uno es su propio trozo y se pide solo al abrir la página de ese libro.
// El nombre del archivo es el id del libro con «:» cambiado por «__» (Windows no admite «:»):
// «spivak:calculo-infinitesimal» → spivak__calculo-infinitesimal.ts

const archivos = import.meta.glob<{ default: LibroContenido }>(['./*.ts', '!./index.ts', '!./tipos.ts', '!./acomodo.ts', '!./extra.ts']);

/** Nombre del archivo (sin extensión) que lleva la explicación de un libro. */
export const archivoDe = (libroId: string) => libroId.replace(/:/g, '__');

const ruta = (libroId: string) => `./${archivoDe(libroId)}.ts`;

/** ¿Hay explicación de este libro? (no carga nada) */
export const tieneContenido = (libroId: string) => ruta(libroId) in archivos;

const cache = new Map<string, LibroContenido>();
const cargas = new Map<string, Promise<LibroContenido | null>>();

/** Lo ya cargado (para pintar al instante al volver a abrir el libro). */
export const contenidoListo = (libroId: string) => cache.get(libroId);

/** Carga la explicación del libro; null si aún no hay. Si falla la carga, se puede reintentar. */
export function cargarContenido(libroId: string): Promise<LibroContenido | null> {
  const f = archivos[ruta(libroId)];
  if (!f) return Promise.resolve(null);
  let p = cargas.get(libroId);
  if (!p) {
    p = f().then((m) => { cache.set(libroId, m.default); return m.default; },
      (e: unknown) => { cargas.delete(libroId); throw e; });
    cargas.set(libroId, p);
  }
  return p;
}
