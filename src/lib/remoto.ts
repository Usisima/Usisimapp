import { useSyncExternalStore } from 'react';

// Contenido remoto: las clases (demostraciones y ejercicios) y las explicaciones de los libros ya no van
// dentro del paquete. Se publican como JSON en Firebase Hosting (hosting/contenido/, generado por
// scripts/contenido-remoto.mjs) y se bajan al abrirlos, con caché en IndexedDB para usarlos sin red.
// En desarrollo salen de este equipo: vite.config.ts sirve /contenido/* y lo regenera al guardar.
//
// indice.json dice qué hay y su versión (hash corto del JSON). Cada archivo se pide con ?v=<v>: si la
// versión guardada coincide no se toca la red, y si cambió se baja la nueva.

export interface IndiceContenido {
  version: string;
  materias: Record<string, { v: string }>;
  libros: Record<string, { v: string; archivo: string }>;
  acomodo?: { v: string };
}

const RED = 'https://usisima-99092.web.app/contenido';
/** Base de las URL: en desarrollo '/contenido' (este equipo); en build, import.meta.env.VITE_CONTENIDO_URL o 'https://usisima-99092.web.app/contenido'. */
export const CONTENIDO_URL: string = (import.meta.env.DEV
  ? '/contenido'
  : (import.meta.env.VITE_CONTENIDO_URL as string | undefined) || RED).replace(/\/+$/, '');

/** URL absoluta (o relativa en dev) de un archivo del contenido: urlContenido('libros/shively/c1-f1.svg'). */
export function urlContenido(ruta: string): string {
  return `${CONTENIDO_URL}/${ruta.replace(/^\/+/, '')}`;
}

// ---- Índice -------------------------------------------------------------------------------------

const CLAVE_INDICE = 'usisima:contenido-indice';
let indice: IndiceContenido | null = leerGuardado();
const oyentes = new Set<() => void>();

function valido(x: unknown): x is IndiceContenido {
  const i = x as IndiceContenido | null;
  return !!i && typeof i === 'object' && typeof i.version === 'string'
    && !!i.materias && typeof i.materias === 'object' && !!i.libros && typeof i.libros === 'object';
}

function leerGuardado(): IndiceContenido | null {
  try {
    const crudo = localStorage.getItem(CLAVE_INDICE);
    const i: unknown = crudo ? JSON.parse(crudo) : null;
    return valido(i) ? i : null;
  } catch { return null; }
}

/** Índice ya conocido, sincrónico: el último bajado o el guardado (localStorage) de la sesión anterior; null si nunca se ha bajado. */
export function indiceListo(): IndiceContenido | null {
  return indice;
}

const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

/** Hook: el índice (se vuelve a pintar cuando llega uno nuevo). null si aún no hay ninguno. */
export function useIndice(): IndiceContenido | null {
  return useSyncExternalStore(suscribir, indiceListo, indiceListo);
}

let pidiendo: Promise<IndiceContenido | null> | null = null;

/** Pide el índice a la red (cache: 'no-cache'); al arrancar la app y al volver a primer plano. Sin red, se queda el guardado. */
export function refrescarIndice(): Promise<IndiceContenido | null> {
  if (pidiendo) return pidiendo;
  pidiendo = (async () => {
    try {
      const r = await fetch(urlContenido('indice.json'), { cache: 'no-cache' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const nuevo: unknown = await r.json();
      if (!valido(nuevo)) throw new Error('índice inválido');
      // Mismo contenido: no se vuelve a pintar nada
      if (!indice || JSON.stringify(indice) !== JSON.stringify(nuevo)) {
        indice = nuevo;
        try { localStorage.setItem(CLAVE_INDICE, JSON.stringify(nuevo)); } catch { /* sin espacio: queda en memoria */ }
        oyentes.forEach((f) => f());
      }
    } catch {
      // Sin red (o el servidor falló): se queda el guardado
    }
    return indice;
  })().finally(() => { pidiendo = null; });
  return pidiendo;
}

// En desarrollo, vite.config.ts avisa cuando regenera el contenido (al guardar una clase o un libro)
if (import.meta.hot) import.meta.hot.on('usisima:contenido', () => { void refrescarIndice(); });

// ---- Archivos (IndexedDB) -----------------------------------------------------------------------

interface Guardado { v: string; datos: unknown }

const BASE = 'usisima-contenido';
const ALMACEN = 'json';
let base: Promise<IDBDatabase | null> | null = null;

function abrir(): Promise<IDBDatabase | null> {
  if (!base) {
    base = new Promise((ok) => {
      try {
        if (typeof indexedDB === 'undefined') { ok(null); return; }
        const q = indexedDB.open(BASE, 1);
        q.onupgradeneeded = () => { q.result.createObjectStore(ALMACEN); };
        q.onsuccess = () => {
          const db = q.result;
          // Si otra pestaña la borra o la actualiza, se vuelve a abrir la próxima vez
          db.onversionchange = () => { db.close(); base = null; };
          ok(db);
        };
        q.onerror = q.onblocked = () => ok(null);
      } catch { ok(null); }
    });
  }
  return base;
}

async function leer(ruta: string): Promise<Guardado | undefined> {
  const db = await abrir();
  if (!db) return undefined;
  return new Promise((ok) => {
    try {
      const q = db.transaction(ALMACEN, 'readonly').objectStore(ALMACEN).get(ruta);
      q.onsuccess = () => ok(q.result as Guardado | undefined);
      q.onerror = () => ok(undefined);
    } catch { ok(undefined); }
  });
}

async function guardar(ruta: string, g: Guardado): Promise<void> {
  const db = await abrir();
  if (!db) return;
  await new Promise<void>((ok) => {
    try {
      const t = db.transaction(ALMACEN, 'readwrite');
      t.objectStore(ALMACEN).put(g, ruta);
      t.oncomplete = t.onerror = t.onabort = () => ok();
    } catch { ok(); }
  });
}

// Lo ya leído en esta sesión (por ruta) y las bajadas en curso (por ruta y versión)
const memoria = new Map<string, Guardado>();
const enCurso = new Map<string, Promise<unknown>>();

/** Baja un JSON del contenido (ruta relativa: 'materias/calculo_1.json'), versión v del índice. Guarda en IndexedDB por ruta; si la v guardada coincide, no toca la red. Sin red devuelve lo guardado aunque sea de otra versión; si no hay nada, lanza. */
export function cargarJson<T>(ruta: string, v: string): Promise<T> {
  ruta = ruta.replace(/^\/+/, '');
  const m = memoria.get(ruta);
  if (m && m.v === v) return Promise.resolve(m.datos as T);
  const clave = `${ruta}?${v}`;
  let p = enCurso.get(clave);
  if (!p) {
    p = (async () => {
      const previo = m ?? await leer(ruta);
      if (previo && previo.v === v) { memoria.set(ruta, previo); return previo.datos; }
      try {
        const r = await fetch(`${urlContenido(ruta)}?v=${encodeURIComponent(v)}`);
        if (!r.ok) throw new Error(`No se pudo bajar ${ruta} (HTTP ${r.status})`);
        const datos: unknown = await r.json();
        const g = { v, datos };
        memoria.set(ruta, g);
        void guardar(ruta, g);
        return datos;
      } catch (e) {
        // Sin red: lo guardado, aunque sea de otra versión
        if (previo) { memoria.set(ruta, previo); return previo.datos; }
        throw e instanceof Error ? e : new Error(String(e));
      }
    })().finally(() => { enCurso.delete(clave); });
    enCurso.set(clave, p);
  }
  return p as Promise<T>;
}
