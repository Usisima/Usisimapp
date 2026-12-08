import { useEffect, useState } from 'react';
import type { Temario } from './temario';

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

