import { useSyncExternalStore } from 'react';
import { RedError } from '../red';
import { leerArxiv, leerRss } from './leer';
import { getTexto, urlPublica, type Origen } from './red';
import { DIVULGACION, NOMBRE_FUENTE, esNoticia, type FuenteDivulgacion, type Noticia } from './tipos';

// Noticias: carga de cada fuente, caché en el teléfono y estado (cargando / error) por fuente.
// Cada fuente es una «clave»: 'quanta', 'plus', 'gaussianos' o 'arxiv:<categorías>' (una consulta
// de arXiv por conjunto de categorías). Lo último de cada clave se guarda con su hora: se muestra
// al instante y se refresca si pasó más de REFRESCAR o al tocar «Actualizar». Cada fuente falla
// por separado.

export * from './tipos';
export { toggleGuardada, useGuardados, esGuardada } from './guardados';

export const REFRESCAR = 3 * 3600 * 1000;
const LS = 'usisima:noticias-cache';
const MAX_ARXIV = 6; // consultas de arXiv guardadas (por materia); se olvidan las más viejas
const ARXIV_N = 40;

const FEEDS: Record<FuenteDivulgacion, { origen: Origen; ruta: string }> = {
  quanta: { origen: 'quanta', ruta: 'mathematics/feed/' },
  plus: { origen: 'plus', ruta: 'content/rss.xml' },
  gaussianos: { origen: 'gaussianos', ruta: 'feed/' },
};

export interface Entrada { hora: number; items: Noticia[] }
export type EstadoCarga = 'cargando' | 'offline' | 'servicio';
export interface Noticias { cache: Record<string, Entrada>; estados: Record<string, EstadoCarga> }

/** Clave de la consulta de arXiv para unas categorías (ordenadas: el mismo conjunto, la misma clave) */
export const claveArxiv = (cats: string[]) => `arxiv:${[...new Set(cats)].sort().join(',')}`;
const catsDe = (clave: string) => clave.slice('arxiv:'.length).split(',').filter(Boolean);

// ── Caché ───────────────────────────────────────────────────────────────────

function leerCache(): Record<string, Entrada> {
  const out: Record<string, Entrada> = {};
  try {
    const raw = JSON.parse(localStorage.getItem(LS) ?? 'null') as unknown;
    if (typeof raw !== 'object' || raw === null) return out;
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const e = v as Partial<Entrada> | null;
      if (e && typeof e.hora === 'number' && Array.isArray(e.items)) out[k] = { hora: e.hora, items: e.items.filter(esNoticia) };
    }
  } catch { /* dañada: se empieza de cero */ }
  return out;
}
function guardarCache(c: Record<string, Entrada>) {
  try { localStorage.setItem(LS, JSON.stringify(c)); } catch { /* sin espacio: queda en memoria */ }
}

let estado: Noticias = { cache: leerCache(), estados: {} };
const subs = new Set<() => void>();
function set(patch: Partial<Noticias>) {
  estado = { ...estado, ...patch };
  titular = undefined;
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const get = () => estado;
export const useNoticias = () => useSyncExternalStore(subscribe, get);

// ── Carga ───────────────────────────────────────────────────────────────────

// arXiv pide no más de una petición cada 3 s: las consultas se forman en fila
let turnoArxiv = 0;
async function esperarTurno() {
  const ahora = Date.now();
  const mio = Math.max(ahora, turnoArxiv + 3100);
  turnoArxiv = mio;
  if (mio > ahora) await new Promise((r) => setTimeout(r, mio - ahora));
}

async function pedir(clave: string): Promise<Noticia[]> {
  if (clave.startsWith('arxiv:')) {
    await esperarTurno();
    const q = catsDe(clave).map((c) => `cat:${c}`).join('+OR+');
    const xml = await getTexto('arxiv-api', `api/query?search_query=${q}&sortBy=submittedDate&sortOrder=descending&max_results=${ARXIV_N}`, 20000);
    return leerArxiv(xml);
  }
  const f = FEEDS[clave as FuenteDivulgacion];
  if (!f) return [];
  const xml = await getTexto(f.origen, f.ruta);
  return leerRss(xml, clave as FuenteDivulgacion, urlPublica(f.origen, ''));
}

/** ¿La caché de esta clave está vieja (o no existe)? */
export const vieja = (clave: string, s = estado) => {
  const e = s.cache[clave];
  return !e || Date.now() - e.hora > REFRESCAR;
};

/** Carga una fuente si su caché está vieja (o siempre, con forzar). No lanza: el error queda en estados. */
export async function cargar(clave: string, forzar = false): Promise<void> {
  if (estado.estados[clave] === 'cargando' || (!forzar && !vieja(clave))) return;
  set({ estados: { ...estado.estados, [clave]: 'cargando' } });
  let fallo: EstadoCarga | null = null;
  let items: Noticia[] | null = null;
  try {
    items = await pedir(clave);
  } catch (e) {
    fallo = e instanceof RedError ? e.kind : 'servicio';
  }
  const estados = { ...estado.estados };
  if (fallo) estados[clave] = fallo; else delete estados[clave];
  if (!items) { set({ estados }); return; }
  const cache = { ...estado.cache, [clave]: { hora: Date.now(), items } };
  // Solo se conservan las consultas de arXiv más recientes
  const arxiv = Object.keys(cache).filter((k) => k.startsWith('arxiv:')).sort((a, b) => cache[b].hora - cache[a].hora);
  for (const k of arxiv.slice(MAX_ARXIV)) delete cache[k];
  guardarCache(cache);
  set({ cache, estados });
}

/** Carga varias fuentes a la vez (cada una falla por separado). */
export const cargarVarias = (claves: string[], forzar = false) => Promise.all(claves.map((c) => cargar(c, forzar)));

export const CLAVES_DIVULGACION: string[] = DIVULGACION;

// ── Titular para la pill de Inicio ───────────────────────────────────────────

export interface Titular { titulo: string; fuente: string }
let titular: Titular | null | undefined;

const masReciente = (l: Noticia[]) => l.reduce<Noticia | null>((m, n) => (!m || n.fecha > m.fecha ? n : m), null);

/** La noticia de divulgación más reciente de la caché (o, si no hay, la de arXiv). Síncrono. */
export function titularReciente(): Titular | null {
  if (titular !== undefined) return titular;
  const { cache } = estado;
  const div = masReciente(DIVULGACION.flatMap((f) => cache[f]?.items ?? []));
  const n = div ?? masReciente(Object.keys(cache).filter((k) => k.startsWith('arxiv:')).flatMap((k) => cache[k].items));
  titular = n ? { titulo: n.titulo.replace(/\$/g, ''), fuente: NOMBRE_FUENTE[n.fuente] } : null;
  return titular;
}

/** Igual que titularReciente, pero se vuelve a dibujar cuando se refresca alguna fuente. */
export const useTitularReciente = () => useSyncExternalStore(subscribe, titularReciente);
