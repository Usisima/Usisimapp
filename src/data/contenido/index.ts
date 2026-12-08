import { useEffect, useState } from 'react';
import type { ContenidoMateria } from './tipos';

export * from './tipos';

// Un archivo por materia en ./materias/<idMateria>.ts; cada uno queda en su propio trozo del build y
// se pide solo al abrir esa materia. Añadir una materia = crear su archivo (no hay lista que tocar).
const archivos = import.meta.glob<{ default: ContenidoMateria }>('./materias/*.ts');
const ruta = (id: string) => `./materias/${id}.ts`;

const cache = new Map<string, ContenidoMateria>();
const cargando = new Map<string, Promise<ContenidoMateria>>();

/** true si la materia tiene contenido fijo (sin cargarlo). */
export const tieneContenido = (materiaId: string) => ruta(materiaId) in archivos;

function cargar(id: string) {
  let p = cargando.get(id);
  if (!p) {
    p = archivos[ruta(id)]().then((m) => { cache.set(id, m.default); return m.default; })
      .catch((e: unknown) => { cargando.delete(id); throw e; }); // si falla, se reintenta al volver
    cargando.set(id, p);
  }
  return p;
}

/** Contenido fijo de la materia: undefined mientras carga, null si no tiene (o no se pudo cargar). */
export function useContenido(materiaId: string): ContenidoMateria | null | undefined {
  const hay = tieneContenido(materiaId);
  const [, tick] = useState(0);
  const [fallo, setFallo] = useState<string | null>(null);
  useEffect(() => {
    if (!hay || cache.has(materiaId)) return;
    let dead = false;
    cargar(materiaId).then(() => { if (!dead) tick((n) => n + 1); }, () => { if (!dead) setFallo(materiaId); });
    return () => { dead = true; };
  }, [materiaId, hay]);
  if (!hay || fallo === materiaId) return null;
  return cache.get(materiaId);
}

/** Nombre de una pieza ya cargada (para «Seguir leyendo» y favoritos); null si no está cargada o no existe. */
export function nombreItem(materiaId: string, itemId: string): string | null {
  for (const t of cache.get(materiaId)?.temas ?? []) {
    const it = t.items.find((x) => x.id === itemId);
    if (it) return it.titulo;
  }
  return null;
}
