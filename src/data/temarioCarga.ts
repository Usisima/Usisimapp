import { useEffect, useState } from 'react';
import type { Temario } from './temario';
import { libro } from './libros';
import { extraDeMateria } from './libros/extra';

export type { Temario, Unidad, Ref } from './temario';

// El temario completo pesa ~130 KB: se carga aparte la primera vez que se abre una materia.
let cache: Record<string, Temario> | null = null;
let carga: Promise<Record<string, Temario>> | null = null;
const cargar = () => (carga ??= import('./temario').then((m) => (cache = m.TEMARIOS))
  .catch((e: unknown) => { carga = null; throw e; })); // si falla, la próxima materia que se abra lo reintenta

/** Temario de la materia: undefined mientras carga, null si no hay datos. */
export function useTemario(id: string): Temario | null | undefined {
  const [, tick] = useState(0);
  useEffect(() => { if (!cache) cargar().then(() => tick((n) => n + 1), () => {}); }, []);
  return cache ? cache[id] ?? null : undefined;
}


// ── Bibliografía completa de una materia: la oficial del temario más los libros añadidos aparte
// (src/data/libros/extra.ts), sin repetir (se compara por libro(r).id). Los añadidos van al final
// de su lista y llevan `extra: true`.
export interface RefBiblio { r: string; c?: string[]; extra?: true }

export function bibliografia(t: Temario | null | undefined, materiaId: string | undefined): { basica: RefBiblio[]; complementaria: RefBiblio[] } {
  const basica: RefBiblio[] = (t?.b ?? []).map((x) => ({ r: x.r, c: x.c }));
  const complementaria: RefBiblio[] = (t?.c ?? []).map((r) => ({ r }));
  if (!materiaId) return { basica, complementaria };
  const vistos = new Set([...basica, ...complementaria].map((x) => libro(x.r).id));
  const extra = extraDeMateria(materiaId);
  const sumar = (lista: RefBiblio[], rs: string[]) => {
    for (const r of rs) {
      const id = libro(r).id;
      if (vistos.has(id)) continue;
      vistos.add(id);
      lista.push({ r, extra: true });
    }
  };
  sumar(basica, extra.basica);
  sumar(complementaria, extra.complementaria);
  return { basica, complementaria };
}
