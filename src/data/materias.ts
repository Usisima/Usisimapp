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
// Semestre del plan de cada obligatoria
const SEM_PLAN: Record<string, number> = {};
SEMESTRES.forEach((s) => s.materias.forEach((m) => { SEM_PLAN[m.id] = s.semestre; }));

/** Cuántas optativas lleva cada semestre según el plan: cada semestre completa 4 materias, así que
 *  son 4 − obligatorias del plan (1.º 0, 2.º 1, 3.º 2, 4.º 1, 5.º 1, 6.º 3, 7.º 4, 8.º 4). */
export function ranurasOptativas(semestre: number): number {
  const s = SEMESTRES.find((x) => x.semestre === semestre);
  return s ? Math.max(0, 4 - s.materias.length) : 0;
}
// Comprobación del plan: las ranuras de cada bloque deben sumar sus créditos / 10 (BI 4, BII 4, BIII 8)
if (import.meta.env.DEV) {
  for (const b of BLOQUES) {
    if (!b.creditos) continue;
    const ranuras = SEMESTRES.filter((s) => bloqueDeSemestre(s.semestre) === b.key)
      .reduce((n, s) => n + ranurasOptativas(s.semestre), 0);
    if (ranuras !== b.creditos / 10) console.warn(`Plan: ${b.label} tiene ${ranuras} ranuras de optativa y pide ${b.creditos / 10}`);
  }
}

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
  estado: Record<string, EstadoMateria>; // materias que ya llevaste o estás llevando (sin entrada = pendiente)
  movidas: Record<string, number>; // obligatorias que llevas en otro semestre que el del plan (id → semestre)
}

/** Lo que el usuario dijo de cada materia en la bienvenida: ya la llevó o la está llevando. */
export type EstadoMateria = 'cursada' | 'cursando';
const esEstado = (v: unknown): v is EstadoMateria => v === 'cursada' || v === 'cursando';

const INICIAL: State = { filtro: null, orden: 'plan', agrupar: true, vista: 'lista', added: [], covers: {}, custom: {}, estado: {}, movidas: {} };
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
  const estado: Record<string, EstadoMateria> = {};
  if (esObjeto(raw.estado)) {
    for (const [id, e] of Object.entries(raw.estado)) if (materiaById(id) && esEstado(e)) estado[id] = e;
  }
  const movidas = limpiarMovidas(raw.movidas);
  return {
    // Al abrir la app, «Tus materias» vuelve a la vista de siempre (obligatorias + tus optativas)
    filtro: null,
    orden: ORDENES.some((o) => o.id === raw.orden) ? s.orden : INICIAL.orden,
    agrupar: typeof raw.agrupar === 'boolean' ? s.agrupar : INICIAL.agrupar,
    vista: raw.vista === 'portadas' || raw.vista === 'lista' ? s.vista : INICIAL.vista,
    added: [...added].map(([id, semestre]) => ({ id, semestre })),
    covers,
    custom,
    estado,
    movidas,
  };
}
/** Movidas válidas: solo obligatorias del plan, semestre que existe y distinto del suyo en el plan. */
function limpiarMovidas(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (esObjeto(v)) {
    for (const [id, n] of Object.entries(v)) {
      if (SEM_PLAN[id] !== undefined && SEM_NUMS.has(n as number) && n !== SEM_PLAN[id]) out[id] = n as number;
    }
  }
  return out;
}
{
  const antes = store.get();
  const limpio = limpiar(antes);
  const cambia = (Object.keys(limpio) as (keyof State)[]).some((k) => JSON.stringify(limpio[k]) !== JSON.stringify(antes[k]));
  if (cambia) store.set(limpio);
}

export const useMaterias = () => useSyncExternalStore(store.subscribe, store.get);
export const subscribeMaterias = store.subscribe; // para la precarga de portadas
export const setMaterias = (p: Partial<Omit<State, 'added' | 'covers' | 'custom' | 'estado' | 'movidas'>>) => store.set(p);

/** Añade la optativa al semestre (si ya estaba en otro, la mueve). */
export function addOptativa(id: string, semestre: number) {
  if (!OPT[id] || !SEM_NUMS.has(semestre)) return;
  const rest = store.get().added.filter((a) => a.id !== id);
  store.set({ added: [...rest, { id, semestre }] });
}
export function removeOptativa(id: string) {
  store.set({ added: store.get().added.filter((a) => a.id !== id) });
}

/** Estado de cada materia (id → cursada / cursando); las que no aparecen están pendientes. */
export const useEstadosMaterias = (): Record<string, EstadoMateria> =>
  useSyncExternalStore(store.subscribe, () => store.get().estado);
/** Marca una materia como cursada o cursando (null = quitar la marca). */
export function setEstadoMateria(id: string, estado: EstadoMateria | null): void {
  setEstadosMaterias({ [id]: estado });
}
/** Varios cambios de estado a la vez, con un solo guardado. Ignora ids fuera del plan y valores inválidos. */
export function setEstadosMaterias(cambios: Record<string, EstadoMateria | null>): void {
  const sig = { ...store.get().estado };
  let cambia = false;
  for (const [id, e] of Object.entries(cambios)) {
    if (!materiaById(id)) continue;
    if (e === null) { if (id in sig) { delete sig[id]; cambia = true; } }
    else if (esEstado(e) && sig[id] !== e) { sig[id] = e; cambia = true; }
  }
  if (cambia) store.set({ estado: sig });
}

/** Obligatorias que el usuario lleva en otro semestre (id → semestre). */
export const useMovidas = (): Record<string, number> =>
  useSyncExternalStore(store.subscribe, () => store.get().movidas);

/** Semestre en que el usuario lleva la materia: el movido si lo movió, el de `added` si es optativa,
 *  o el del plan. null si es una optativa que no añadió (o un id que no existe). */
export function semestreDe(id: string): number | null {
  const { movidas, added } = store.get();
  if (SEM_PLAN[id] !== undefined) return movidas[id] ?? SEM_PLAN[id];
  return added.find((a) => a.id === id)?.semestre ?? null;
}

/** Mueve una obligatoria a otro semestre (null = vuelve a su semestre del plan). Para optativas usa addOptativa. */
export function moverMateria(id: string, semestre: number | null): void {
  if (SEM_PLAN[id] === undefined) return;
  if (semestre !== null && !SEM_NUMS.has(semestre)) return;
  const movidas = { ...store.get().movidas };
  if (semestre === null || semestre === SEM_PLAN[id]) {
    if (!(id in movidas)) return;
    delete movidas[id];
  } else {
    if (movidas[id] === semestre) return;
    movidas[id] = semestre;
  }
  store.set({ movidas });
}

/** Aplica de un golpe lo que armó la bienvenida (un solo guardado): estados (null = pendiente),
 *  optativas (reemplazan las añadidas) y obligatorias movidas de semestre (null = vuelve al del plan). */
export function aplicarPlan(p: {
  estados: Record<string, EstadoMateria | null>;
  optativas: { id: string; semestre: number }[];
  movidas: Record<string, number | null>;
}): void {
  const actual = store.get();
  const estado = { ...actual.estado };
  for (const [id, e] of Object.entries(p.estados)) {
    if (!materiaById(id)) continue;
    if (e === null) delete estado[id];
    else if (esEstado(e)) estado[id] = e;
  }
  const added = new Map<string, number>();
  for (const a of p.optativas) {
    if (!OPT[a.id] || !SEM_NUMS.has(a.semestre)) continue;
    added.delete(a.id);
    added.set(a.id, a.semestre);
  }
  const mov: Record<string, number | null> = { ...actual.movidas };
  for (const [id, n] of Object.entries(p.movidas)) mov[id] = n;
  const movidas = limpiarMovidas(Object.fromEntries(Object.entries(mov).filter(([, n]) => n !== null)));
  store.set({ estado, added: [...added].map(([id, semestre]) => ({ id, semestre })), movidas });
}

/** Bloque que corresponde a un semestre (las del 1.º también son del Bloque I). */
export function bloqueDeSemestre(s: number) { return s <= 4 ? 'BI' : s <= 6 ? 'BII' : 'BIII'; }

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

/** Título del semestre en que llevas la obligatoria («Primer Semestre»), contando si la moviste. */
const tituloObligatoria = (id: string) => {
  if (SEM_PLAN[id] === undefined) return undefined;
  const n = semestreDe(id);
  return SEMESTRES.find((s) => s.semestre === n)?.titulo;
};

/** Dónde va la materia: «Primer Semestre · Obligatoria» u «Optativa · Bloque I» (y en qué semestre la metiste). */
export function ubicacion(m: Materia): string {
  const sem = tituloObligatoria(m.id);
  if (sem) return `${sem} · Obligatoria`;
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
  return tituloObligatoria(m.id) ?? 'Optativa';
}
