import { useSyncExternalStore } from 'react';
import { createStore } from './profile';

// Lo que el estudiante lleva de cada materia: temas vistos, tareas, esquema de evaluación,
// calificaciones, apuntes (solo sus datos; los archivos van en IndexedDB) y su «teoremario».
// Todo en un solo almacén de localStorage, por id de materia.

export interface Tarea { id: string; texto: string; fecha?: string; hecha: boolean } // fecha: AAAA-MM-DD
export interface Componente { id: string; nombre: string; peso: number } // peso en %
export interface Calif { id: string; compId: string; nombre: string; nota: number } // nota de 0 a 10
export interface Apunte { id: string; nombre: string; tipo: 'img' | 'pdf'; fecha: number; size: number }
export const TIPOS_RESULTADO = ['Teorema', 'Lema', 'Proposición', 'Corolario', 'Definición'] as const;
export type TipoResultado = (typeof TIPOS_RESULTADO)[number];
export interface Resultado { id: string; tipo: TipoResultado; titulo: string; enunciado: string; demo?: string }

export interface AvanceMateria {
  vistos: string[]; // ids de subtemas leídos («3.2»)
  tareas: Tarea[];
  esquema: Componente[];
  califs: Calif[];
  apuntes: Apunte[];
  resultados: Resultado[];
}

const VACIO: AvanceMateria = { vistos: [], tareas: [], esquema: [], califs: [], apuntes: [], resultados: [] };
const store = createStore<{ m: Record<string, AvanceMateria> }>('usisima:avance', { m: {} });

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ── Datos guardados viejos o dañados: se completan los campos que falten y se descartan solo las
// entradas que no se pueden usar (sin texto, sin nota…). Nunca se borra nada al leer: lo limpio se
// guarda hasta el próximo cambio de esa materia. ──
type Crudo = Record<string, unknown>;
const esObj = (x: unknown): x is Crudo => !!x && typeof x === 'object' && !Array.isArray(x);
const lista = (x: unknown): Crudo[] => (Array.isArray(x) ? x.filter(esObj) : []);
const txt = (x: unknown) => (typeof x === 'string' ? x : x == null ? '' : String(x));
const num = (x: unknown) => { const n = typeof x === 'number' ? x : Number(x); return Number.isFinite(n) ? n : null; };
const idDe = (x: Crudo) => (typeof x.id === 'string' && x.id ? x.id : uid());

function normalizar(raw: unknown): AvanceMateria {
  if (!esObj(raw)) return VACIO;
  const esquema = lista(raw.esquema).map((c) => ({ id: idDe(c), nombre: txt(c.nombre), peso: Math.max(0, num(c.peso) ?? 0) }));
  return {
    vistos: Array.isArray(raw.vistos) ? [...new Set(raw.vistos.filter((x): x is string => typeof x === 'string'))] : [],
    tareas: lista(raw.tareas).filter((t) => txt(t.texto).trim()).map((t) => ({
      id: idDe(t), texto: txt(t.texto),
      fecha: typeof t.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.fecha) ? t.fecha : undefined,
      hecha: !!t.hecha,
    })),
    esquema,
    califs: lista(raw.califs).flatMap((k) => {
      const nota = num(k.nota);
      return nota == null ? [] : [{ id: idDe(k), compId: txt(k.compId), nombre: txt(k.nombre), nota: Math.min(10, Math.max(0, nota)) }];
    }),
    apuntes: lista(raw.apuntes).filter((a) => typeof a.id === 'string' && a.id).map((a) => ({
      id: a.id as string, nombre: txt(a.nombre) || 'Apunte', tipo: a.tipo === 'pdf' ? 'pdf' as const : 'img' as const,
      fecha: num(a.fecha) ?? 0, size: num(a.size) ?? 0,
    })),
    resultados: lista(raw.resultados).map((r) => ({
      id: idDe(r), titulo: txt(r.titulo), enunciado: txt(r.enunciado),
      tipo: (TIPOS_RESULTADO as readonly unknown[]).includes(r.tipo) ? (r.tipo as TipoResultado) : 'Teorema',
      ...(typeof r.demo === 'string' && r.demo ? { demo: r.demo } : {}),
    })),
  };
}

// Lo normalizado se recuerda por objeto guardado: misma referencia mientras no cambie (lo pide
// useSyncExternalStore) y los ids que se hayan tenido que inventar no cambian entre lecturas
const limpios = new WeakMap<object, AvanceMateria>();
const todas = (): Record<string, unknown> => { const m: unknown = store.get().m; return esObj(m) ? m : {}; };
export function avanceDe(id: string): AvanceMateria {
  const raw = todas()[id];
  if (!esObj(raw)) return VACIO;
  let a = limpios.get(raw);
  if (!a) limpios.set(raw, (a = normalizar(raw)));
  return a;
}
export const useAvance = (id: string) => useSyncExternalStore(store.subscribe, () => avanceDe(id));

/** Nombre actual de un resultado guardado, por su id (las referencias guardan el id: si se renombra,
 *  se muestra el nombre nuevo). Sin nombre: su tipo («Teorema»). null si ya no existe. */
export function nombreResultado(materiaId: string, id: string): string | null {
  const r = avanceDe(materiaId).resultados.find((x) => x.id === id);
  return r ? r.titulo.trim() || r.tipo : null;
}
/** nombreResultado para listas (p. ej. «Seguir leyendo»): el componente se vuelve a dibujar cuando
 *  cambia cualquier avance, así un resultado renombrado o borrado se actualiza solo. */
export function useNombreResultado(): typeof nombreResultado {
  useSyncExternalStore(store.subscribe, store.get);
  return nombreResultado;
}

/** Cambia el avance de una materia con una función sobre su estado actual. */
export function editAvance(id: string, f: (a: AvanceMateria) => Partial<AvanceMateria>) {
  const a = avanceDe(id);
  store.set({ m: { ...todas(), [id]: { ...a, ...f(a) } } as Record<string, AvanceMateria> });
}

export function toggleVisto(id: string, temaId: string) {
  editAvance(id, (a) => ({ vistos: a.vistos.includes(temaId) ? a.vistos.filter((x) => x !== temaId) : [...a.vistos, temaId] }));
}

/** Promedio de cada componente y calificación final ponderada (sobre los componentes con notas). */
export function calcular(a: AvanceMateria) {
  const comps = a.esquema.map((c) => {
    const notas = a.califs.filter((k) => k.compId === c.id).map((k) => k.nota);
    return { ...c, n: notas.length, prom: notas.length ? notas.reduce((s, x) => s + x, 0) / notas.length : null };
  });
  const total = a.esquema.reduce((s, c) => s + c.peso, 0);
  const con = comps.filter((c) => c.prom != null);
  const pesoCon = con.reduce((s, c) => s + c.peso, 0);
  const final = pesoCon > 0 ? con.reduce((s, c) => s + c.prom! * c.peso, 0) / pesoCon : null;
  return { comps, total, final, cubierto: pesoCon };
}

// ── Archivos de apuntes en IndexedDB (localStorage no aguanta imágenes ni PDF) ──
const DB = 'usisima-apuntes', OS = 'archivos';
let dbP: Promise<IDBDatabase> | null = null;
function db() {
  return (dbP ??= new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(OS);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }));
}
function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) {
  return db().then((d) => new Promise<T>((ok, fail) => {
    const r = f(d.transaction(OS, mode).objectStore(OS));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }));
}
export const leerArchivo = (id: string) => tx<Blob | undefined>('readonly', (s) => s.get(id));
const guardarArchivo = (id: string, b: Blob) => tx('readwrite', (s) => s.put(b, id));
const borrarArchivo = (id: string) => tx('readwrite', (s) => s.delete(id));

// Imagen → lado mayor de 1600 px en JPEG (una foto del pizarrón queda en ~200-400 KB)
function reducir(file: File): Promise<Blob> {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? ok(b) : fail(new Error('imagen'))), 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('imagen')); };
    img.src = url;
  });
}

export const MAX_PDF = 20 * 1024 * 1024;

/** Guarda un apunte (imagen reducida o PDF tal cual, hasta 20 MB). */
export async function addApunte(materiaId: string, file: File) {
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (pdf && file.size > MAX_PDF) throw new Error('El PDF pesa más de 20 MB');
  const blob = pdf ? file : await reducir(file);
  const ap: Apunte = { id: uid(), nombre: file.name.replace(/\.[^.]+$/, ''), tipo: pdf ? 'pdf' : 'img', fecha: Date.now(), size: blob.size };
  await guardarArchivo(ap.id, blob);
  editAvance(materiaId, (a) => ({ apuntes: [ap, ...a.apuntes] }));
}
export async function removeApunte(materiaId: string, id: string) {
  editAvance(materiaId, (a) => ({ apuntes: a.apuntes.filter((x) => x.id !== id) }));
  await borrarArchivo(id).catch(() => {});
}
