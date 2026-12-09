// Carácter de cada residente para el campus: temple, energía, ganas de charlar y de enseñar, gestos.
// La fuente es src/data/caracter.ts (de pagina-mate). Se lee con import.meta.glob para que el campus
// compile y funcione aunque ese archivo todavía no exista: entonces se usa un carácter derivado del id
// (estable entre sesiones) para que cada uno tenga su manera de ser.
export type Temple = 'alegre' | 'serio' | 'timido' | 'excentrico' | 'grunon' | 'apasionado';
export interface Caracter {
  temple: Temple;
  energia: number;
  sociable: number;
  ensenar: number;
  gestos: string[];
}
type Fuente = { caracterDe?: (id: string) => Caracter };

const modulos = import.meta.glob<Fuente>('../../data/caracter.ts', { eager: true });
const fuente: Fuente | undefined = Object.values(modulos)[0];

const TEMPLES: Temple[] = ['alegre', 'serio', 'timido', 'excentrico', 'grunon', 'apasionado'];
/** Visitante sin datos (personaje al azar del recorrido). */
export const CARACTER_VISITANTE: Caracter = { temple: 'alegre', energia: 0.5, sociable: 0.6, ensenar: 0.2, gestos: [] };

// Número pseudoaleatorio estable a partir de un texto (0 … 1)
function hash01(s: string, sal: number): number {
  let h = 2166136261 ^ sal;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10007) / 10007;
}
function derivado(id: string): Caracter {
  return {
    temple: TEMPLES[Math.floor(hash01(id, 1) * TEMPLES.length)],
    energia: 0.25 + hash01(id, 2) * 0.65,
    sociable: 0.25 + hash01(id, 3) * 0.7,
    ensenar: hash01(id, 4),
    gestos: [],
  };
}

/** Siempre devuelve un carácter completo y con valores acotados. */
export function caracterDe(id: string | null | undefined): Caracter {
  if (!id) return CARACTER_VISITANTE;
  let c: Caracter | undefined;
  try { c = fuente?.caracterDe?.(id); } catch { c = undefined; }
  const d = c ?? derivado(id);
  const k = (x: unknown, def: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : def);
  return {
    temple: TEMPLES.includes(d.temple) ? d.temple : 'serio',
    energia: k(d.energia, 0.5), sociable: k(d.sociable, 0.5), ensenar: k(d.ensenar, 0.3),
    gestos: Array.isArray(d.gestos) ? d.gestos.filter((g) => typeof g === 'string') : [],
  };
}
/** true si los datos vienen de src/data/caracter.ts (y no del carácter derivado). */
export const hayCaracterReal = () => !!fuente?.caracterDe;
