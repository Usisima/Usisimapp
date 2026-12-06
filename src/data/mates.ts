import data from './matematicos.json';

// Matemáticos traídos de Ukishima99: datos y biografía, color de su ropa y el estado del modelo
// (piezas y colores) para el visor 3D. Las fotos están en public/mates/<id>.webp.
export interface Mate {
  id: string;
  name: string;
  full: string;
  vida: string;
  lugar: string;
  area: string;
  resumen: string;
  bio: string[];
  color: string;
  state: unknown;
  /** Maestros, alumnos, rivales... Con id enlaza a otro matemático de la lista; si no, va el nombre. */
  relaciones: Relacion[];
}

export type TipoRelacion = 'familia' | 'maestro' | 'alumno' | 'colega' | 'rival' | 'influencia' | 'legado';
export interface Relacion { id?: string; nombre?: string; tipos: TipoRelacion[]; nota?: string }

/** Cómo se lee cada tipo visto desde la página del matemático (la persona listada es su «maestro», etc.). */
export const TIPO_LABEL: Record<TipoRelacion, string> = {
  familia: 'Familia', maestro: 'Maestro', alumno: 'Alumno', colega: 'Colega',
  rival: 'Rival', influencia: 'Lo inspiró', legado: 'Inspiró a',
};

// Ordenados por el color de su ropa: de rojos a morados pasando por el arcoíris (degradado
// continuo) y al final los grises, de oscuro a claro.
function hsl(hex: string) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h / 6, s, l };
}
const colorKey = (m: Mate) => {
  const { h, s, l } = hsl(m.color);
  return s < 0.15 ? 10 + l : ((h + 0.97) % 1) * 1 + l * 0.001; // los rojos que dan la vuelta (h≈1) van al inicio
};
export const MATES = (data as Mate[]).slice().sort((a, b) => colorKey(a) - colorKey(b));

const BY_ID = new Map(MATES.map((m) => [m.id, m]));
export const mateById = (id: string) => BY_ID.get(id);

export const mateImg = (m: Mate) => `${import.meta.env.BASE_URL}mates/${m.id}.webp`;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Filtra por nombre, nombre completo, áreas o lugares (sin importar acentos). */
export function searchMates(q: string) {
  const t = norm(q.trim());
  if (!t) return MATES;
  return MATES.filter((m) => norm(`${m.name} ${m.full} ${m.area} ${m.lugar}`).includes(t));
}
