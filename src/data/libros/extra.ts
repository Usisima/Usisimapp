// Libros añadidos por nosotros, aparte del temario oficial: o bien un libro del temario que
// sumamos a la bibliografía de otra materia (p. ej. Shively, básica de Geometría Moderna II, como
// complementaria de Geometría Moderna I), o bien un libro nuevo que pasó el usuario y que no está
// en el temario de ninguna materia (esos forman la «biblioteca aparte»).
// `r` usa el formato del temario («Autor — Título. Editorial, año.»): el id sale de libro(r), así el
// mismo libro comparte PDF y portada en todas partes.

import { useEffect, useState } from 'react';
import { libro, type Libro } from '../libros';

export interface LibroExtra { r: string; materias?: { materiaId: string; tipo: 'basica' | 'complementaria' }[] }

export const LIBROS_EXTRA: LibroExtra[] = [
  { r: 'Shively, L.S. — Introducción a la Geometría Moderna. CECSA, 1968.', materias: [{ materiaId: 'geo_moderna_1', tipo: 'complementaria' }] },
];

/** Referencias `r` añadidas a la bibliografía de una materia, además de las del temario oficial. */
export function extraDeMateria(materiaId: string): { basica: string[]; complementaria: string[] } {
  const out = { basica: [] as string[], complementaria: [] as string[] };
  for (const x of LIBROS_EXTRA) {
    for (const m of x.materias ?? []) {
      if (m.materiaId !== materiaId) continue;
      const lista = m.tipo === 'basica' ? out.basica : out.complementaria;
      if (!lista.includes(x.r)) lista.push(x.r);
    }
  }
  return out;
}

let porId: Map<string, Libro> | null = null;
const indice = () => (porId ??= new Map(LIBROS_EXTRA.map((x) => { const l = libro(x.r); return [l.id, l] as const; })));

/** Datos del libro por id si está en LIBROS_EXTRA. */
export function libroExtra(libroId: string): Libro | null {
  return indice().get(libroId) ?? null;
}

/** Materias de LIBROS_EXTRA que usan el libro (con su tipo). */
export function materiasExtra(libroId: string): { materiaId: string; tipo: 'basica' | 'complementaria' }[] {
  return LIBROS_EXTRA.filter((x) => libro(x.r).id === libroId).flatMap((x) => x.materias ?? []);
}

let aparte: Promise<Libro[]> | null = null;
let aparteListo: Libro[] | null = null;

/** Libros de LIBROS_EXTRA que no están en el temario oficial de ninguna materia (la biblioteca aparte). Asíncrona porque carga el temario. */
export function librosAparte(): Promise<Libro[]> {
  aparte ??= import('../temario').then(({ TEMARIOS }) => {
    const oficiales = new Set<string>();
    for (const t of Object.values(TEMARIOS)) {
      for (const x of t.b ?? []) oficiales.add(libro(x.r).id);
      for (const r of t.c ?? []) oficiales.add(libro(r).id);
    }
    const vistos = new Set<string>();
    const res: Libro[] = [];
    for (const x of LIBROS_EXTRA) {
      const l = libro(x.r);
      if (oficiales.has(l.id) || vistos.has(l.id)) continue;
      vistos.add(l.id);
      res.push(l);
    }
    aparteListo = res;
    return res;
  }).catch((e: unknown) => { aparte = null; throw e; });
  return aparte;
}

/** Hook: null mientras carga. */
export function useLibrosAparte(): Libro[] | null {
  const [l, setL] = useState<Libro[] | null>(aparteListo);
  useEffect(() => {
    if (aparteListo) return;
    let dead = false;
    librosAparte().then((x) => { if (!dead) setL(x); }, () => { /* sin conexión: queda en null */ });
    return () => { dead = true; };
  }, []);
  return l;
}
