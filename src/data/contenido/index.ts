import { useCallback, useEffect, useState } from 'react';
import type { ContenidoMateria } from './tipos';
import { cargarJson, indiceListo, useIndice, type IndiceContenido } from '../../lib/remoto';

export * from './tipos';

// El contenido de clase no va dentro del paquete: cada materia se publica como JSON en Firebase
// Hosting (materias/<idMateria>.json) y se baja al abrirla, con caché para usarla sin red. El índice
// (lib/remoto.ts) dice qué materias tienen contenido y en qué versión; los .ts de ./materias/ son solo
// la fuente de esos JSON. Subir clases nuevas = publicar el JSON y el índice, sin actualizar la app.

const versionDe = (ind: IndiceContenido | null, id: string) => ind?.materias[id]?.v ?? null;

const cache = new Map<string, { v: string; c: ContenidoMateria }>();
const cargando = new Map<string, Promise<ContenidoMateria>>(); // clave: id@v

/** true si la materia tiene contenido de clase según el índice guardado (sin cargarlo). */
export const tieneContenido = (materiaId: string) => versionDe(indiceListo(), materiaId) != null;

/** Como tieneContenido, pero se repinta al llegar un índice nuevo (p. ej. la primera vez, sin índice guardado). */
export function useTieneContenido(materiaId: string): boolean {
  return versionDe(useIndice(), materiaId) != null;
}

function cargar(id: string, v: string) {
  const k = `${id}@${v}`;
  let p = cargando.get(k);
  if (!p) {
    p = cargarJson<ContenidoMateria>(`materias/${id}.json`, v)
      .then((c: ContenidoMateria) => { cache.set(id, { v, c }); return c; })
      .finally(() => cargando.delete(k)); // si falla, se puede reintentar
    cargando.set(k, p);
  }
  return p;
}

export interface EstadoContenido {
  /** undefined mientras carga, null si la materia no tiene contenido o no se pudo bajar */
  contenido: ContenidoMateria | null | undefined;
  /** true si no se pudo bajar y no hay copia guardada (p. ej. sin red la primera vez) */
  error: boolean;
  /** vuelve a intentar la descarga tras un error */
  reintentar: () => void;
}

/** Contenido de clase con su estado de error y un reintento. */
export function useContenidoEstado(materiaId: string): EstadoContenido {
  const v = versionDe(useIndice(), materiaId);
  const [, tick] = useState(0);
  const [fallo, setFallo] = useState<string | null>(null); // `${id}@${v}` que falló
  const [intento, setIntento] = useState(0);
  const k = `${materiaId}@${v}`;
  const enCache = cache.get(materiaId);
  const alDia = !!enCache && enCache.v === v;

  useEffect(() => {
    if (v == null || alDia) return;
    let dead = false;
    cargar(materiaId, v).then(
      () => { if (!dead) { setFallo(null); tick((n) => n + 1); } },
      () => { if (!dead) setFallo(`${materiaId}@${v}`); },
    );
    return () => { dead = true; };
  }, [materiaId, v, alDia, intento]);

  const reintentar = useCallback(() => { setFallo(null); setIntento((n) => n + 1); }, []);

  if (v == null) return { contenido: null, error: false, reintentar };
  // Versión nueva en camino: mientras baja se sigue viendo la anterior
  if (enCache) return { contenido: enCache.c, error: false, reintentar };
  if (fallo === k) return { contenido: null, error: true, reintentar };
  return { contenido: undefined, error: false, reintentar };
}

/** Contenido fijo de la materia: undefined mientras carga, null si no tiene (o no se pudo cargar). */
export function useContenido(materiaId: string): ContenidoMateria | null | undefined {
  return useContenidoEstado(materiaId).contenido;
}

/** Nombre de una pieza ya cargada (para «Seguir leyendo» y favoritos); null si no está cargada o no existe. */
export function nombreItem(materiaId: string, itemId: string): string | null {
  for (const t of cache.get(materiaId)?.c.temas ?? []) {
    const it = t.items.find((x) => x.id === itemId);
    if (it) return it.titulo;
  }
  return null;
}
