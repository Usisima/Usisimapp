import { useSyncExternalStore } from 'react';
import { createStore } from './profile';
import { BLOQUES, SEMESTRES, type Bloque, type Materia } from './plan';
import { DISC_COLORS, discBlur, discImg, isDisc } from './discos';
import type { CustomCover } from '../lib/customCover';

export { BLOQUES, SEMESTRES, type Bloque, type Materia };

export type Filtro = 'obligatorias' | 'optativas' | null;
export type Orden = 'plan' | 'nombre' | 'creditos';
export type Vista = 'portadas' | 'lista';

export const ORDENES: { id: Orden; label: string }[] = [
  { id: 'plan', label: 'Plan de estudios' },
  { id: 'nombre', label: 'Nombre (A–Z)' },
  { id: 'creditos', label: 'Más créditos' },
];

// Índices del plan: obligatorias y optativas por id (cada optativa con su bloque)
const OBL: Record<string, Materia> = {};
SEMESTRES.forEach((s) => s.materias.forEach((m) => { OBL[m.id] = m; }));
const OPT: Record<string, { m: Materia; bloque: Bloque }> = {};
BLOQUES.forEach((b) => b.materias.forEach((m) => { OPT[m.id] = { m, bloque: b }; }));
const SEM_NUMS = new Set(SEMESTRES.map((s) => s.semestre));

export const optativa = (id: string) => OPT[id];
export const materiaById = (id: string): Materia | undefined => OBL[id] ?? OPT[id]?.m;

// Optativas que el usuario metió en sus semestres (cada una en uno solo) y cómo ve «Tus materias»
interface State {
  filtro: Filtro;
  orden: Orden;
  agrupar: boolean; // por semestre / por bloque; false = todas juntas
  vista: Vista; // cuadrícula de portadas o filas con píldora horizontal
  added: { id: string; semestre: number }[];
  covers: Record<string, number>; // portada elegida por el usuario (id de materia → nº de disco)
  custom: Record<string, CustomCover>; // portada hecha con una foto (tiene prioridad sobre covers)
}

const INICIAL: State = { filtro: null, orden: 'plan', agrupar: true, vista: 'lista', added: [], covers: {}, custom: {} };
const store = createStore<State>('usisima:materias', INICIAL);

const esColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Lo guardado, revisado campo por campo: datos de versiones viejas o dañados no deben romper la
 *  Biblioteca (un disco que no existe, un color mal escrito o un orden desconocido tiraban la página).
 *  - Optativas: solo las que siguen en el plan y en un semestre que existe; si una está repetida,
 *    queda la última (es la que se añadió después).
 *  - Portadas: solo de materias del plan y discos que existen; fotos solo si traen imagen y color. */
function limpiar(s: State): State {
  const raw = s as unknown as Record<string, unknown>;
  const added = new Map<string, number>();
  if (Array.isArray(raw.added)) {
    for (const a of raw.added as unknown[]) {
      if (!esObjeto(a) || typeof a.id !== 'string' || !OPT[a.id] || !SEM_NUMS.has(a.semestre as number)) continue;
      added.delete(a.id); // repetida: se vuelve a poner al final
      added.set(a.id, a.semestre as number);
    }
  }
  const covers: Record<string, number> = {};
  if (esObjeto(raw.covers)) {
    for (const [id, d] of Object.entries(raw.covers)) if (materiaById(id) && isDisc(d)) covers[id] = d;
  }
  const custom: Record<string, CustomCover> = {};
  if (esObjeto(raw.custom)) {
    for (const [id, c] of Object.entries(raw.custom)) {
      if (!materiaById(id) || !esObjeto(c) || typeof c.src !== 'string' || !c.src || !esColor(c.color)) continue;
      custom[id] = { src: c.src, color: c.color, ...(typeof c.blur === 'string' ? { blur: c.blur } : {}) };
    }
  }
  return {
    // Al abrir la app, «Tus materias» vuelve a la vista de siempre (obligatorias + tus optativas)
    filtro: null,
    orden: ORDENES.some((o) => o.id === raw.orden) ? s.orden : INICIAL.orden,
    agrupar: typeof raw.agrupar === 'boolean' ? s.agrupar : INICIAL.agrupar,
    vista: raw.vista === 'portadas' || raw.vista === 'lista' ? s.vista : INICIAL.vista,
    added: [...added].map(([id, semestre]) => ({ id, semestre })),
    covers,
    custom,
  };
}
{
  const antes = store.get();
  const limpio = limpiar(antes);
  const cambia = (Object.keys(limpio) as (keyof State)[]).some((k) => JSON.stringify(limpio[k]) !== JSON.stringify(antes[k]));
  if (cambia) store.set(limpio);
}

export const useMaterias = () => useSyncExternalStore(store.subscribe, store.get);
export const subscribeMaterias = store.subscribe; // para la precarga de portadas
export const setMaterias = (p: Partial<Omit<State, 'added' | 'covers' | 'custom'>>) => store.set(p);

/** Añade la optativa al semestre (si ya estaba en otro, la mueve). */
export function addOptativa(id: string, semestre: number) {
  if (!OPT[id] || !SEM_NUMS.has(semestre)) return;
  const rest = store.get().added.filter((a) => a.id !== id);
  store.set({ added: [...rest, { id, semestre }] });
}
export function removeOptativa(id: string) {
  store.set({ added: store.get().added.filter((a) => a.id !== id) });
}

/** Bloque que corresponde a un semestre (las del 1.º también son del Bloque I). */
export const bloqueDeSemestre = (s: number) => (s <= 4 ? 'BI' : s <= 6 ? 'BII' : 'BIII');

/** Disco de la materia: el que eligió el usuario o el del plan (d0, la caja vacía, si no se lee). */
export const discOf = (m: Materia, covers = store.get().covers) =>
  covers[m.id] ?? Number(/d(\d+)\.webp$/.exec(m.cover)?.[1] ?? 0);
export const defaultDisc = (m: Materia) => discOf(m, {});
export const materiaImg = (m: Materia, covers?: Record<string, number>, custom = store.get().custom) =>
  custom[m.id]?.src ?? discImg(discOf(m, covers));
export const materiaColor = (m: Materia, covers?: Record<string, number>, custom = store.get().custom) =>
  custom[m.id]?.color ?? DISC_COLORS[discOf(m, covers)] ?? DISC_COLORS[0];
/** Fondo borroso de la píldora: el de la foto propia (las viejas pueden no tenerlo) o el del disco. */
export const materiaBlur = (m: Materia, covers?: Record<string, number>, custom = store.get().custom) =>
  custom[m.id] ? custom[m.id].blur ?? null : discBlur(discOf(m, covers));

/** Asigna una portada (null = volver a la del plan). Quita la portada de foto si había. */
export function setCover(id: string, disc: number | null) {
  const covers = { ...store.get().covers };
  const { [id]: _, ...custom } = store.get().custom;
  if (disc === null || !isDisc(disc)) delete covers[id]; else covers[id] = disc;
  store.set({ covers, custom });
}
/** Portada hecha con una foto (ver lib/customCover). */
export function setCustomCover(id: string, cover: CustomCover) {
  store.set({ custom: { ...store.get().custom, [id]: cover } });
}

/** Tus materias: obligatorias + optativas añadidas (para saber quién usa cada portada). */
export function misMaterias(): Materia[] {
  const opt = store.get().added.map((a) => OPT[a.id]?.m).filter((m): m is Materia => !!m);
  return [...SEMESTRES.flatMap((s) => s.materias), ...opt];
}
export const ordinal = (n: number) => `${n}.º`;

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ');
/** ¿La materia coincide con lo buscado? Por nombre (sin acentos ni mayúsculas) o por clave. */
export function matches(m: Materia, q: string) {
  const qq = fold(q.trim());
  return !qq || fold(m.name).includes(qq) || (!!m.clave && m.clave.includes(qq));
}

export function sortBy<T>(list: T[], orden: Orden, get: (x: T) => Materia): T[] {
  if (orden === 'plan') return list;
  const out = [...list];
  if (orden === 'nombre') out.sort((a, b) => get(a).name.localeCompare(get(b).name, 'es'));
  else out.sort((a, b) => get(b).creditos - get(a).creditos || get(a).name.localeCompare(get(b).name, 'es'));
  return out;
}

const semestreDe = (m: Materia) => SEMESTRES.find((s) => s.materias.some((x) => x.id === m.id));

/** Dónde va la materia: «Primer Semestre · Obligatoria» u «Optativa · Bloque I» (y en qué semestre la metiste). */
export function ubicacion(m: Materia): string {
  const sem = semestreDe(m);
  if (sem) return `${sem.titulo} · Obligatoria`;
  const o = OPT[m.id];
  const en = store.get().added.find((a) => a.id === m.id);
  return `Optativa${o ? ` · ${o.bloque.label}` : ''}${en ? ` · en ${ordinal(en.semestre)} semestre` : ''}`;
}

// Materias que abriste hace poco (la más reciente primero), para el carrusel de Inicio
const recentes = createStore<{ ids: string[] }>('usisima:materias-recientes', { ids: [] });
export const useMateriasRecientes = () => useSyncExternalStore(recentes.subscribe, recentes.get).ids;
export function pushMateriaReciente(id: string) {
  const ids = recentes.get().ids;
  if (ids[0] === id) return;
  recentes.set({ ids: [id, ...ids.filter((x) => x !== id)].slice(0, 15) });
}

/** Para el reproductor: «Primer Semestre» si es obligatoria, o solo «Optativa». */
export function semestreOOptativa(m: Materia): string {
  return semestreDe(m)?.titulo ?? 'Optativa';
}
