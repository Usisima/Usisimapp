import data from './matematicos.json';
import { DISC_COLORS, DISC_ORDER, discBlur, hueKey } from './discos';

// Matemáticos traídos de Ukishima99: datos y biografía y el estado del modelo (piezas y colores)
// para el visor 3D, con ropa acorde a su época. Las fotos están en public/mates/<id>.webp y se
// generan con extras/fotos.
export interface Mate {
  id: string;
  name: string;
  full: string;
  vida: string;
  lugar: string;
  area: string;
  resumen: string;
  bio: string[];
  /** Color de su pill y de su página: el de su disco, apagado y oscuro para el texto blanco. */
  color: string;
  /** Su portada de disco desenfocada (public/discos/blur), fondo de su pill. */
  blur: string | null;
  state: unknown;
  /** Maestros, alumnos, rivales... Con id enlaza a otro matemático de la lista; si no, va el nombre. */
  relaciones: Relacion[];
  /** Libros, artículos, manuscritos, cartas y conferencias, por orden cronológico. */
  obras: Obra[];
  /** Teoremas, resultados o descubrimientos principales, del más al menos importante. */
  teoremas?: Teorema[];
  /** Edad exacta al morir, cuando se conocen las fechas completas. */
  edad?: number;
}

/** formula: texto Unicode (x^{2}, a_{n}); latex: la misma en LaTeX, para la pizarra (KaTeX). */
export interface Teorema { nombre: string; año?: string; enunciado: string; formula?: string; latex?: string; importancia?: string; fuente?: string }

export type TipoObra = 'libro' | 'articulo' | 'manuscrito' | 'carta' | 'conferencia';
export interface Obra { año: string; titulo: string; tipo: TipoObra; nota?: string }
export const OBRA_LABEL: Record<TipoObra, string> = {
  libro: 'Libro', articulo: 'Artículo', manuscrito: 'Manuscrito', carta: 'Carta', conferencia: 'Conferencia',
};

export type TipoRelacion = 'familia' | 'maestro' | 'alumno' | 'colega' | 'rival' | 'influencia' | 'legado';
export interface Relacion { id?: string; nombre?: string; tipos: TipoRelacion[]; nota?: string }

/** Cómo se lee cada tipo visto desde la página del matemático (la persona listada es su «maestro», etc.). */
export const TIPO_LABEL: Record<TipoRelacion, string> = {
  familia: 'Familia', maestro: 'Maestro', alumno: 'Alumno', colega: 'Colega',
  rival: 'Rival', influencia: 'Lo inspiró', legado: 'Inspiró a',
};
/** Título de cada grupo en la pestaña Relaciones. */
export const TIPO_GRUPO: Record<TipoRelacion, string> = {
  familia: 'Familia', maestro: 'Maestros', alumno: 'Alumnos', colega: 'Colegas y amigos',
  rival: 'Rivales y polémicas', influencia: 'Lo inspiraron', legado: 'Inspiró a',
};

// Orden alfabético (sin distinguir mayúsculas, acentos ni signos: «al-Juarismi» va con la A).
// A cada uno le toca un disco por posición a lo largo de los discos ordenados por color (sin la caja
// vacía, los grises ni los apagados: hay 89 vivos para 83 matemáticos): su pill lleva esa portada desenfocada y el muro recorre el arcoíris seguido.
function hslHex(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
/** El color del disco, con saturación y luz acotadas para que el texto blanco se lea encima. */
function tame(hex: string) {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = !d ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return hslHex(h, Math.min(s, 0.5), Math.min(Math.max(l, 0.3), 0.42));
}
/** Saturación y brillo (HSV) del color de un disco: los apagados o muy oscuros cortan el degradado. */
function vivid(hex: string) {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max >= 0.3 && (max - min) / max >= 0.25;
}
const COLORED = DISC_ORDER.filter((d) => d && hueKey(DISC_COLORS[d]) < 2 && vivid(DISC_COLORS[d]));
const byName = new Intl.Collator('es', { sensitivity: 'base', ignorePunctuation: true });
export const MATES: Mate[] = (data as Mate[]).slice()
  .sort((a, b) => byName.compare(a.name, b.name))
  .map((m, i, all) => {
    const disc = COLORED[Math.round(all.length > 1 ? (i * (COLORED.length - 1)) / (all.length - 1) : 0)];
    return { ...m, color: tame(DISC_COLORS[disc]), blur: discBlur(disc) };
  });

const BY_ID = new Map(MATES.map((m) => [m.id, m]));
export const mateById = (id: string) => BY_ID.get(id);

/** «76 años»; sin fechas exactas, aproximada por los años de nacimiento y muerte («≈ 70 años»). */
export function mateEdad(m: Mate): string {
  if (m.edad != null) return `${m.edad} años`;
  const [a, b] = m.vida.split('–');
  const na = Number(a?.match(/\d+/)?.[0]), nb = Number(b?.match(/\d+/)?.[0]);
  if (!na || !nb) return m.vida;
  const bcA = /a\. C\./.test(a), bcB = /a\. C\./.test(b);
  // «a. C.» al final vale para las dos fechas; solo en la primera, cruza el año 1
  const n = bcB ? na - nb : bcA ? na + nb : nb - na;
  return `≈ ${n} años`;
}

export const mateImg = (m: Mate) => `${import.meta.env.BASE_URL}mates/${m.id}.webp`;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Filtra por nombre, nombre completo, áreas o lugares (sin importar acentos). */
export function searchMates(q: string) {
  const t = norm(q.trim());
  if (!t) return MATES;
  return MATES.filter((m) => norm(`${m.name} ${m.full} ${m.area} ${m.lugar}`).includes(t));
}
