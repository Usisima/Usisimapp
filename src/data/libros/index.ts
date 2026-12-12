import { useEffect, useState } from 'react';
import { cargarJson, indiceListo, refrescarIndice, type IndiceContenido } from '../../lib/remoto';
import type { LibroContenido } from './tipos';
import type { Acomodo } from './acomodo';

export type { Capitulo, Figura, LibroContenido, Subtema, Tema } from './tipos';
export type { Acomodo } from './acomodo';

// Explicaciones de los libros: un archivo por libro en esta carpeta (export default un
// LibroContenido), con sus capítulos en subcarpetas (shively/). Esos .ts son la fuente: la app ya
// no los importa. El generador de `nucleo` los publica como JSON en el servidor de contenido
// (<base>/libros/<archivo>.json) y la app los baja al abrir el libro, con caché para leerlos sin
// red (cargarJson de src/lib/remoto.ts). Así se suben explicaciones nuevas sin actualizar la app.
// El nombre del archivo es el id del libro con «:» cambiado por «__» (Windows no admite «:»):
// «spivak:calculo-infinitesimal» → spivak__calculo-infinitesimal.ts

/** Nombre del archivo (sin extensión) que lleva la explicación de un libro. */
export const archivoDe = (libroId: string) => libroId.replace(/:/g, '__');

/** Entrada del libro en el índice del contenido (versión y archivo), si hay explicación. */
const entrada = (idx: IndiceContenido | null, libroId: string) => idx?.libros[libroId];

/** ¿Hay explicación de este libro? (no carga nada; según el índice ya guardado). */
export const tieneContenido = (libroId: string) => !!entrada(indiceListo(), libroId);

const cache = new Map<string, { v: string; c: LibroContenido }>();
const cargas = new Map<string, Promise<LibroContenido | null>>();

/** Lo ya cargado (para pintar al instante al volver a abrir el libro). */
export const contenidoListo = (libroId: string) => cache.get(libroId)?.c;

/** Versión de lo ya cargado (para saber si el índice trae una más nueva). */
export const versionLista = (libroId: string) => cache.get(libroId)?.v;

/** El índice del contenido: el guardado o, si nunca se bajó, el del servidor. Sin red y sin nada
 *  guardado, lanza (la página muestra el aviso con «Reintentar»). */
async function indice(): Promise<IndiceContenido> {
  const idx = indiceListo() ?? await refrescarIndice();
  if (!idx) throw new Error('Sin conexión: el contenido aún no se ha descargado.');
  return idx;
}

/** Carga la explicación del libro; null si aún no hay. Si falla la carga, se puede reintentar. */
export function cargarContenido(libroId: string): Promise<LibroContenido | null> {
  let p = cargas.get(libroId);
  if (!p) {
    p = indice().then(async (idx) => {
      const e = entrada(idx, libroId);
      if (!e) return null;
      const c = await cargarJson<LibroContenido>(`libros/${e.archivo || archivoDe(libroId)}.json`, e.v);
      cache.set(libroId, { v: e.v, c });
      return c;
    }).finally(() => { cargas.delete(libroId); });
    cargas.set(libroId, p);
  }
  return p;
}

// ---- Acomodo ---------------------------------------------------------------------------------
// Los datos de acomodo.ts (a qué materia y unidad va cada capítulo) también se publican aparte,
// en <base>/acomodo.json ({ ACOMODO: [...] }), y se leen de ahí. acomodo.ts sigue siendo la fuente.

let acomodo: Acomodo[] | null = null;
let acomodoV = '';
let cargaAcomodo: Promise<Acomodo[]> | null = null;

/** Lo ya cargado del acomodo (sincrónico; null si aún no llegó). */
export const acomodoListo = () => acomodo;

/** Carga el acomodo (lista vacía si el servidor aún no lo publica). */
export function cargarAcomodo(): Promise<Acomodo[]> {
  const v = indiceListo()?.acomodo?.v;
  if (acomodo && (v == null || v === acomodoV)) return Promise.resolve(acomodo);
  cargaAcomodo ??= indice().then(async (idx) => {
    if (!idx.acomodo) return (acomodo = []);
    const datos = await cargarJson<{ ACOMODO?: Acomodo[] }>('acomodo.json', idx.acomodo.v);
    acomodoV = idx.acomodo.v;
    return (acomodo = datos.ACOMODO ?? []);
  }).finally(() => { cargaAcomodo = null; });
  return cargaAcomodo;
}

/** Hook: el acomodo, null mientras carga (o sin red y sin nada guardado). */
export function useAcomodo(): Acomodo[] | null {
  const [a, setA] = useState<Acomodo[] | null>(acomodo);
  useEffect(() => {
    let dead = false;
    cargarAcomodo().then((x) => { if (!dead) setA(x); }, () => { /* sin red: queda lo que haya */ });
    return () => { dead = true; };
  }, []);
  return a;
}

/** Lo acomodado en una materia (para mostrarlo desde su temario). */
export const acomodoDeMateria = (lista: Acomodo[], materiaId: string) => lista.filter((a) => a.materiaId === materiaId);

/** Materias a las que va un libro (o un capítulo suyo). */
export const materiasDeLibro = (lista: Acomodo[], libroId: string, capituloId?: string) =>
  [...new Set(lista.filter((a) => a.libroId === libroId && (!capituloId || !a.capituloId || a.capituloId === capituloId))
    .map((a) => a.materiaId))];
