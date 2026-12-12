import { useSyncExternalStore } from 'react';

// PDF de libros vinculados desde el teléfono, PDF descargados de Drive y de arXiv, y portadas (primera página)
// en IndexedDB. La lista de libros con PDF propio va en localStorage para pintar las portadas sin
// esperar a la base.

const DB = 'usisima-libros';
type Store = 'pdf' | 'portada';
let dbP: Promise<IDBDatabase> | null = null;
function db() {
  return (dbP ??= new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('pdf'); r.result.createObjectStore('portada'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }).catch((e: unknown) => { dbP = null; throw e; })); // si falla al abrir, se reintenta la próxima vez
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
export const guardarPortada = (id: string, b: Blob) => tx('portada', 'readwrite', (s) => s.put(b, id)).then(() => emit());

// ── PDF descargados de Drive: misma base, con prefijo para no chocar con los vinculados ──
const claveDrive = (driveId: string) => `drive:${driveId}`;
export const leerDescargado = (driveId: string) => tx<Blob | undefined>('pdf', 'readonly', (s) => s.get(claveDrive(driveId)));
export const guardarDescargado = (driveId: string, b: Blob) =>
  tx('pdf', 'readwrite', (s) => s.put(b, claveDrive(driveId))).then(() => emit());
export const borrarDescargado = (driveId: string) =>
  tx('pdf', 'readwrite', (s) => s.delete(claveDrive(driveId))).then(() => emit());
/** Bytes del PDF de Drive guardado en el teléfono (0 si no está). */
export const pesoDescargado = (driveId: string) => leerDescargado(driveId).then((b) => b?.size ?? 0, () => 0);

// ── Artículos de arXiv: se guardan para releerlos sin red, pero solo los más recientes ──
// A diferencia de los libros (pocos y elegidos), de Noticias se abren muchos artículos de paso: sin
// límite llenarían el teléfono. Se guardan los últimos MAX_ARXIV y hasta MAX_ARXIV_BYTES en total;
// al pasarse se borran los que hace más que no se abren. El orden (del más viejo al más reciente) y
// el peso de cada uno van en localStorage para decidir sin recorrer la base.
const claveArxiv = (id: string) => `arxiv:${id}`;
const ARX_KEY = 'usisima:arxiv-guardados';
const MAX_ARXIV = 20;
const MAX_ARXIV_BYTES = 150 * 1024 * 1024;
interface Articulo { id: string; n: number }
function leerArticulos(): Articulo[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(ARX_KEY) ?? '[]');
    if (!Array.isArray(v)) return [];
    return v.filter((x): x is Articulo => !!x && typeof x.id === 'string' && typeof x.n === 'number');
  } catch { return []; }
}
function escribirArticulos(l: Articulo[]) {
  try { localStorage.setItem(ARX_KEY, JSON.stringify(l)); } catch { /* sin espacio: se pierde el orden, no los PDF */ }
}

/** El PDF de arXiv guardado (y lo marca como el más reciente para no borrarlo pronto). */
export async function leerArxiv(id: string): Promise<Blob | undefined> {
  const b = await tx<Blob | undefined>('pdf', 'readonly', (s) => s.get(claveArxiv(id)));
  if (b) {
    const l = leerArticulos().filter((x) => x.id !== id);
    escribirArticulos([...l, { id, n: b.size }]);
  }
  return b;
}
export const borrarArxiv = (id: string) => {
  escribirArticulos(leerArticulos().filter((x) => x.id !== id));
  return tx('pdf', 'readwrite', (s) => s.delete(claveArxiv(id)));
};
/** Guarda el artículo y borra los más viejos si se pasa del límite (nunca el recién guardado). */
export async function guardarArxiv(id: string, b: Blob) {
  await tx('pdf', 'readwrite', (s) => s.put(b, claveArxiv(id)));
  const l = [...leerArticulos().filter((x) => x.id !== id), { id, n: b.size }];
  let total = l.reduce((s, x) => s + x.n, 0);
  const fuera: string[] = [];
  while (l.length > 1 && (l.length > MAX_ARXIV || total > MAX_ARXIV_BYTES)) {
    const x = l.shift()!;
    total -= x.n; fuera.push(x.id);
  }
  escribirArticulos(l);
  await Promise.all(fuera.map((x) => tx('pdf', 'readwrite', (s) => s.delete(claveArxiv(x))).catch(() => {})));
}

// ── Libros con PDF propio ──
const KEY = 'usisima:libros-pdf';
function leerLista(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; // datos viejos o dañados
  } catch { return []; }
}
let vinculados = leerLista();
let version = 0; // sube también cuando cambia una portada o una descarga, para que se vuelva a leer
const subs = new Set<() => void>();
function emit() { version++; subs.forEach((f) => f()); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let snap = { vinculados, version };
const getSnap = () => (snap.vinculados === vinculados && snap.version === version ? snap : (snap = { vinculados, version }));

/** Libros con PDF vinculado (y un contador que cambia con cada portada o descarga nueva). */
export const useVinculados = () => useSyncExternalStore(subscribe, getSnap);
/** Libros con PDF vinculado, sin suscribirse (para leerlo fuera de React). */
export const vinculadosAhora = () => vinculados;

function setVinculados(v: string[]) {
  vinculados = v;
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin espacio: queda en memoria */ }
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
