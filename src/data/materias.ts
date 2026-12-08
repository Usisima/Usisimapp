import { useSyncExternalStore } from 'react';
import { createStore } from './profile';
import { BLOQUES, SEMESTRES, type Bloque, type Materia } from './plan';
import { DISC_COLORS, discBlur, discImg } from './discos';
import type { CustomCover } from '../lib/customCover';

export { BLOQUES, SEMESTRES, type Bloque, type Materia };

export type Filtro = 'obligatorias' | 'optativas' | null;
export type Orden = 'plan' | 'nombre' | 'creditos';

export const ORDENES: { id: Orden; label: string }[] = [
  { id: 'plan', label: 'Plan de estudios' },
  { id: 'nombre', label: 'Nombre (A–Z)' },
  { id: 'creditos', label: 'Más créditos' },
];

// Optativas que el usuario metió en sus semestres (cada una en uno solo) y cómo ve «Tus materias»
interface State {
  filtro: Filtro;
  orden: Orden;
  agrupar: boolean; // por semestre / por bloque; false = todas juntas
  vista: 'portadas' | 'lista'; // cuadrícula de portadas o filas con píldora horizontal
  added: { id: string; semestre: number }[];
  covers: Record<string, number>; // portada elegida por el usuario (id de materia → nº de disco)
  custom: Record<string, CustomCover>; // portada hecha con una foto (tiene prioridad sobre covers)
}

const store = createStore<State>('usisima:materias', { filtro: null, orden: 'plan', agrupar: true, vista: 'lista', added: [], covers: {}, custom: {} });
// Al abrir la app, «Tus materias» vuelve a la vista de siempre (obligatorias + tus optativas)
if (store.get().filtro !== null) store.set({ filtro: null });
export const useMaterias = () => useSyncExternalStore(store.subscribe, store.get);
export const subscribeMaterias = store.subscribe; // para la precarga de portadas
export const setMaterias = (p: Partial<Omit<State, 'added' | 'covers' | 'custom'>>) => store.set(p);

const OPT: Record<string, { m: Materia; bloque: Bloque }> = {};
BLOQUES.forEach((b) => b.materias.forEach((m) => { OPT[m.id] = { m, bloque: b }; }));
export const optativa = (id: string) => OPT[id];

/** Añade la optativa al semestre (si ya estaba en otro, la mueve). */
export function addOptativa(id: string, semestre: number) {
  const rest = store.get().added.filter((a) => a.id !== id);
  store.set({ added: [...rest, { id, semestre }] });
}
export function removeOptativa(id: string) {
  store.set({ added: store.get().added.filter((a) => a.id !== id) });
}

/** Bloque que corresponde a un semestre (las del 1.º también son del Bloque I). */
export const bloqueDeSemestre = (s: number) => (s <= 4 ? 'BI' : s <= 6 ? 'BII' : 'BIII');

/** Disco de la materia: el que eligió el usuario o el del plan. */
export const discOf = (m: Materia, covers = store.get().covers) =>
  covers[m.id] ?? Number(/d(\d+)\.webp$/.exec(m.cover)![1]);
export const defaultDisc = (m: Materia) => discOf(m, {});
export const materiaImg = (m: Materia, covers?: Record<string, number>, custom = store.get().custom) =>
  custom[m.id]?.src ?? discImg(discOf(m, covers));
export const materiaColor = (m: Materia, covers?: Record<string, number>, custom = store.get().custom) =>
  custom[m.id]?.color ?? DISC_COLORS[discOf(m, covers)];

export const materiaBlur = (m: Materia, covers?: Record<string, number>, custom = store.get().custom) =>
  custom[m.id] ? custom[m.id].blur ?? null : discBlur(discOf(m, covers));

/** Asigna una portada (null = volver a la del plan). Quita la portada de foto si había. */
export function setCover(id: string, disc: number | null) {
  const covers = { ...store.get().covers };
  const { [id]: _, ...custom } = store.get().custom;
  if (disc === null) delete covers[id]; else covers[id] = disc;
  store.set({ covers, custom });
}
/** Portada hecha con una foto (ver lib/customCover). */
export function setCustomCover(id: string, cover: CustomCover) {
  store.set({ custom: { ...store.get().custom, [id]: cover } });
}

/** Tus materias: obligatorias + optativas añadidas (para saber quién usa cada portada). */
export function misMaterias(): Materia[] {
  const opt = store.get().added.map((a) => OPT[a.id]?.m).filter(Boolean);
  return [...SEMESTRES.flatMap((s) => s.materias), ...opt];
}
export const ordinal = (n: number) => `${n}.º`;

const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ');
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

/** Dónde va la materia: «Primer Semestre · Obligatoria» u «Optativa · Bloque I» (y en qué semestre la metiste). */
export function ubicacion(m: Materia): string {
  const sem = SEMESTRES.find((s) => s.materias.some((x) => x.id === m.id));
  if (sem) return `${sem.titulo} · Obligatoria`;
  const o = OPT[m.id];
  const en = store.get().added.find((a) => a.id === m.id);
  return `Optativa · ${o?.bloque.label ?? ''}${en ? ` · en ${ordinal(en.semestre)} semestre` : ''}`;
}

const OBL: Record<string, Materia> = {};
SEMESTRES.forEach((s) => s.materias.forEach((m) => { OBL[m.id] = m; }));
export const materiaById = (id: string): Materia | undefined => OBL[id] ?? OPT[id]?.m;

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
  return SEMESTRES.find((s) => s.materias.some((x) => x.id === m.id))?.titulo ?? 'Optativa';
}
