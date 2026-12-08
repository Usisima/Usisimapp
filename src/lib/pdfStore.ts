import { useSyncExternalStore } from 'react';

// PDF de libros vinculados desde el teléfono y portadas (primera página) en IndexedDB.
// La lista de libros con PDF propio va en localStorage para pintar las portadas sin esperar a la base.

const DB = 'usisima-libros';
type Store = 'pdf' | 'portada';
let dbP: Promise<IDBDatabase> | null = null;
function db() {
  return (dbP ??= new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('pdf'); r.result.createObjectStore('portada'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }));
}
function tx<T>(os: Store, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) {
  return db().then((d) => new Promise<T>((ok, fail) => {
    const r = f(d.transaction(os, mode).objectStore(os));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }));
}

export const leerPdf = (id: string) => tx<Blob | undefined>('pdf', 'readonly', (s) => s.get(id));
export const leerPortada = (id: string) => tx<Blob | undefined>('portada', 'readonly', (s) => s.get(id));
// PDF descargados de Drive: misma base, con prefijo para no chocar con los vinculados
export const leerDescargado = (driveId: string) => tx<Blob | undefined>('pdf', 'readonly', (s) => s.get(`drive:${driveId}`));
export const guardarDescargado = (driveId: string, b: Blob) => tx('pdf', 'readwrite', (s) => s.put(b, `drive:${driveId}`));
export const guardarPortada = (id: string, b: Blob) => tx('portada', 'readwrite', (s) => s.put(b, id)).then(() => emit());

// ── Libros con PDF propio ──
const KEY = 'usisima:libros-pdf';
let vinculados: string[] = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } })();
let version = 0; // sube también cuando cambia una portada, para que se vuelva a leer
const subs = new Set<() => void>();
function emit() { version++; subs.forEach((f) => f()); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let snap = { vinculados, version };
const getSnap = () => (snap.vinculados === vinculados && snap.version === version ? snap : (snap = { vinculados, version }));

/** Libros con PDF vinculado (y un contador que cambia con cada portada nueva). */
export const useVinculados = () => useSyncExternalStore(subscribe, getSnap);

function setVinculados(v: string[]) {
  vinculados = v;
  localStorage.setItem(KEY, JSON.stringify(v));
  emit();
}

/** Guarda una copia del PDF elegido en el teléfono para este libro. */
export async function vincularPdf(id: string, f: Blob) {
  await tx('pdf', 'readwrite', (s) => s.put(f, id));
  await tx('portada', 'readwrite', (s) => s.delete(id)); // la de un PDF anterior ya no sirve
  setVinculados([...vinculados.filter((x) => x !== id), id]);
}

export async function desvincularPdf(id: string) {
  await tx('pdf', 'readwrite', (s) => s.delete(id));
  await tx('portada', 'readwrite', (s) => s.delete(id));
  setVinculados(vinculados.filter((x) => x !== id));
}
