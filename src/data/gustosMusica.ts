import { useSyncExternalStore } from 'react';
import { createStore } from './profile';
import { artistaId, toggleFavArtista, toggleFavCancion, type FavArtista, type FavCancion } from './favoritos';
import { getDeezer, getJson } from './red';

// Gustos de música y su historial predictivo. Todo se queda en el teléfono.
//
// Cuatro listas distintas:
// - «Me gusta» (canciones) y «Siguiendo» (artistas): marcas ligeras, aquí.
// - Canciones favoritas y artistas favoritos: los destacados, en favoritos.ts (salen en Inicio y en el
//   perfil compartido). Marcar una favorita también le da «me gusta» (o sigue al artista); quitar el
//   «me gusta» no la quita de favoritas.
//
// Historial: cada artista acumula puntos por letras añadidas, «me gusta», favoritas, seguidos y
// búsquedas; los puntos se desvanecen con el tiempo (vida media de 4 meses). Con eso, y con sus géneros
// (iTunes) y artistas parecidos (Deezer), se reordenan las búsquedas y se arman sugerencias.

// ── Me gusta y Siguiendo ──

interface Gustos { v: number; likes: FavCancion[]; seguidos: FavArtista[] }
const gustosStore = createStore<Gustos>('usisima:musica:gustos', { v: 0, likes: [], seguidos: [] });

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const leer = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
function sanaCanciones(raw: unknown): FavCancion[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((x): FavCancion[] => {
    if (!x || typeof x !== 'object') return [];
    const c = x as Record<string, unknown>;
    const id = str(c.id), title = str(c.title);
    if (!id || !title || seen.has(id)) return [];
    seen.add(id);
    return [{ id, title, artist: str(c.artist), cover: str(c.cover) }];
  });
}
function sanaArtistas(raw: unknown): FavArtista[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((x): FavArtista[] => {
    if (!x || typeof x !== 'object') return [];
    const a = x as Record<string, unknown>;
    const id = str(a.id), name = str(a.name);
    if (!id || !name || seen.has(id)) return [];
    seen.add(id);
    return [{ id, name, image: str(a.image) }];
  });
}
// Primera vez (v 0): antes solo existían las favoritas, que también cuentan como «me gusta» y como
// artistas seguidos. Después se sanea lo guardado sin perder lo válido.
{
  const g = gustosStore.get();
  if (g.v !== 1) {
    const fav = leer('usisima:favoritos') as { canciones?: unknown; artistas?: unknown } | null;
    gustosStore.set({
      v: 1,
      likes: sanaCanciones([...g.likes, ...(Array.isArray(fav?.canciones) ? fav.canciones : [])]),
      seguidos: sanaArtistas([...g.seguidos, ...(Array.isArray(fav?.artistas) ? fav.artistas : [])]),
    });
  } else {
    const likes = sanaCanciones(g.likes), seguidos = sanaArtistas(g.seguidos);
    if (likes.length !== g.likes.length || seguidos.length !== g.seguidos.length) gustosStore.set({ likes, seguidos });
  }
}

export const useGustos = () => useSyncExternalStore(gustosStore.subscribe, gustosStore.get);

export function alternarLike(c: FavCancion) {
  const l = gustosStore.get().likes;
  const on = l.some((x) => x.id === c.id);
  gustosStore.set({ likes: on ? l.filter((x) => x.id !== c.id) : [c, ...l] });
  if (!on) registrarArtista(c.artist, PESOS.like);
}
export function alternarSeguir(a: FavArtista) {
  const l = gustosStore.get().seguidos;
  const on = l.some((x) => x.id === a.id);
  gustosStore.set({ seguidos: on ? l.filter((x) => x.id !== a.id) : [a, ...l] });
  if (!on) registrarArtista(a.name, PESOS.seguir);
}
// Favoritas (favoritos.ts). `era`: si ya estaba marcada (lo sabe la pantalla con useFavoritos).
export function alternarFavCancion(c: FavCancion, era: boolean) {
  toggleFavCancion(c);
  if (era) return;
  registrarArtista(c.artist, PESOS.favCancion);
  if (!gustosStore.get().likes.some((x) => x.id === c.id)) gustosStore.set({ likes: [c, ...gustosStore.get().likes] });
}
export function alternarFavArtista(a: FavArtista, era: boolean) {
  toggleFavArtista(a);
  if (era) return;
  registrarArtista(a.name, PESOS.favArtista);
  if (!gustosStore.get().seguidos.some((x) => x.id === a.id)) gustosStore.set({ seguidos: [a, ...gustosStore.get().seguidos] });
}

// ── Historial predictivo ──

export const PESOS = { letra: 5, like: 3, favCancion: 4, seguir: 4, favArtista: 6, busqueda: 2, consulta: 1 } as const;
const VIDA_MEDIA = 120 * 86400e3;
const decae = (score: number, t: number, now = Date.now()) => score * 0.5 ** (Math.max(0, now - t) / VIDA_MEDIA);

export interface Parecido { name: string; image: string }
interface Entrada {
  name: string; score: number; t: number;
  generos: string[]; genT?: number;      // géneros (iTunes) y cuándo se consultaron
  similares?: Parecido[]; simT?: number; // artistas parecidos (Deezer) y cuándo se consultaron
}
interface Historial { v: number; artistas: Record<string, Entrada>; generos: Record<string, { score: number; t: number }> }
const histStore = createStore<Historial>('usisima:musica:historial', { v: 0, artistas: {}, generos: {} });

// Saneo de lo guardado: se descartan entradas sin nombre o con puntos inválidos
{
  const h = histStore.get();
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const artistas: Record<string, Entrada> = {};
  for (const [k, x] of Object.entries(h.artistas)) {
    if (!x || typeof x !== 'object') continue;
    const e = x as Partial<Entrada>;
    if (!str(e.name)) continue;
    artistas[k] = {
      name: str(e.name), score: Math.max(0, num(e.score)), t: num(e.t),
      generos: Array.isArray(e.generos) ? e.generos.filter((g): g is string => typeof g === 'string' && !!g).slice(0, 4) : [],
      ...(num(e.genT) ? { genT: num(e.genT) } : {}),
      ...(Array.isArray(e.similares) && num(e.simT) ? {
        similares: e.similares.filter((p): p is Parecido => !!p && typeof p === 'object' && !!str((p as Parecido).name))
          .map((p) => ({ name: p.name, image: str(p.image) })).slice(0, 12),
        simT: num(e.simT),
      } : {}),
    };
  }
  const generos: Historial['generos'] = {};
  for (const [k, x] of Object.entries(h.generos)) {
    if (x && typeof x === 'object' && num((x as { score: unknown }).score) > 0) generos[k] = { score: num(x.score), t: num(x.t) };
  }
  const limpio = { artistas, generos };
  if (JSON.stringify(limpio) !== JSON.stringify({ artistas: h.artistas, generos: h.generos })) histStore.set(limpio);
}

export const useHistorialMusica = () => useSyncExternalStore(histStore.subscribe, histStore.get);
export const cuantosArtistasHistorial = () => Object.keys(histStore.get().artistas).length;
export const borrarHistorialMusica = () => histStore.set({ artistas: {}, generos: {} });

const normGen = (g: string) => g.trim();

// Suma puntos a un artista (y a su género, si se conoce)
export function registrarArtista(name: string, peso: number, genero?: string, now = Date.now()) {
  const n = name.trim();
  if (!n) return;
  const id = artistaId(n);
  const h = histStore.get();
  const prev = h.artistas[id];
  const g = genero ? normGen(genero) : '';
  const generos = prev?.generos ?? [];
  const e: Entrada = {
    ...prev, name: prev?.name || n, score: (prev ? decae(prev.score, prev.t, now) : 0) + peso, t: now,
    generos: g && !generos.includes(g) ? [g, ...generos].slice(0, 4) : generos,
  };
  const gs = { ...h.generos };
  for (const gg of g ? [g] : e.generos.slice(0, 1)) {
    const p = gs[gg];
    gs[gg] = { score: (p ? decae(p.score, p.t, now) : 0) + peso * (g ? 1 : 0.5), t: now };
  }
  histStore.set({ artistas: { ...h.artistas, [id]: e }, generos: gs });
}

// Primera vez: el historial parte de lo que ya estaba guardado (letras y favoritas)
{
  const h = histStore.get();
  if (h.v !== 1) {
    const letras = leer('usisima:canciones');
    for (const s of Array.isArray(letras) ? letras : []) {
      if (s && typeof s === 'object') registrarArtista(str(s.artist), PESOS.letra, str(s.genre) || undefined, typeof s.added === 'number' && s.added ? s.added : Date.now());
    }
    const fav = leer('usisima:favoritos') as { canciones?: unknown[]; artistas?: unknown[] } | null;
    for (const c of sanaCanciones(fav?.canciones)) registrarArtista(c.artist, PESOS.favCancion);
    for (const a of sanaArtistas(fav?.artistas)) registrarArtista(a.name, PESOS.favArtista);
    histStore.set({ v: 1 });
  }
}

// Artistas del historial, del más afín al menos, con sus puntos de hoy
export function artistasTop(n = 8): (Entrada & { id: string; hoy: number })[] {
  const now = Date.now();
  return Object.entries(histStore.get().artistas)
    .map(([id, e]) => ({ ...e, id, hoy: decae(e.score, e.t, now) }))
    .filter((e) => e.hoy > 0.3)
    .sort((a, b) => b.hoy - a.hoy)
    .slice(0, n);
}
export function generosTop(n = 3): string[] {
  const now = Date.now();
  return Object.entries(histStore.get().generos)
    .map(([g, x]) => [g, decae(x.score, x.t, now)] as const)
    .filter(([, s]) => s > 0.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([g]) => g);
}

// Afinidad de 0 a 1 con un artista: sus propios puntos, si se parece a uno de tus favoritos, y su género
export function afinidad(artista: string, genero?: string): number {
  const h = histStore.get();
  const now = Date.now();
  const top = artistasTop(10);
  if (!top.length) return 0;
  const max = top[0].hoy;
  const id = artistaId(artista);
  const propio = h.artistas[id] ? Math.min(1, decae(h.artistas[id].score, h.artistas[id].t, now) / max) : 0;
  const parecido = top.some((e) => e.similares?.some((p) => artistaId(p.name) === id)) ? 0.45 : 0;
  let gen = 0;
  const gens = genero ? [normGen(genero)] : h.artistas[id]?.generos ?? [];
  if (gens.length) {
    const gmax = Math.max(0.01, ...Object.values(h.generos).map((x) => decae(x.score, x.t, now)));
    gen = Math.max(0, ...gens.map((g) => (h.generos[g] ? decae(h.generos[g].score, h.generos[g].t, now) / gmax : 0))) * 0.3;
  }
  return Math.min(1, propio + parecido + gen);
}

// Reordena una lista de resultados para que suban los artistas afines, sin perder del todo el orden de
// relevancia del buscador: cada punto de afinidad equivale a `fuerza` puestos.
export function priorizar<T>(list: T[], artistaDe: (x: T) => string, generoDe?: (x: T) => string | undefined, fuerza = 6): T[] {
  if (!artistasTop(1).length) return list;
  const cache = new Map<string, number>();
  const af = (x: T) => {
    const k = `${artistaDe(x)}|${generoDe?.(x) ?? ''}`;
    if (!cache.has(k)) cache.set(k, afinidad(artistaDe(x), generoDe?.(x)));
    return cache.get(k)!;
  };
  return list.map((x, i) => [x, i - af(x) * fuerza] as const).sort((a, b) => a[1] - b[1]).map(([x]) => x);
}

// Búsquedas que terminaron en un artista exacto cuentan una sola vez por sesión
const consultados = new Set<string>();
export function registrarConsulta(q: string, artistas: string[]) {
  const id = artistaId(q);
  const hit = artistas.find((a) => artistaId(a) === id);
  if (!hit || consultados.has(id)) return;
  consultados.add(id);
  registrarArtista(hit, PESOS.consulta);
}

// ── Completar el historial: géneros (iTunes) y artistas parecidos (Deezer) de los más afines ──
// Pocas consultas y con caché larga: se revisa cada 30 días por artista, y una sola vez a la vez.

const MES = 30 * 86400e3;
let completando: Promise<void> | null = null;

async function generosDe(name: string): Promise<string[]> {
  type A = { artistName: string; primaryGenreName?: string };
  const d = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=musicArtist&limit=3&country=MX`) as { results?: A[] };
  const a = (d.results ?? []).find((x) => artistaId(x.artistName) === artistaId(name)) ?? d.results?.[0];
  return a?.primaryGenreName ? [a.primaryGenreName] : [];
}
async function parecidosDe(name: string): Promise<Parecido[]> {
  const s = await getDeezer(`https://api.deezer.com/search/artist?q=${encodeURIComponent(name)}&limit=1`) as { data?: { id: number; name: string }[] };
  const a = s.data?.[0];
  if (!a) return [];
  const r = await getDeezer(`https://api.deezer.com/artist/${a.id}/related?limit=10`) as { data?: { name: string; picture_medium?: string; picture_big?: string }[] };
  return (r.data ?? []).filter((x) => x.name).map((x) => {
    const img = x.picture_big || x.picture_medium || '';
    return { name: x.name, image: img.includes('/artist//') ? '' : img };
  });
}

export function completarHistorial(n = 4): Promise<void> {
  if (completando) return completando;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve();
  completando = (async () => {
    const now = Date.now();
    for (const e of artistasTop(n)) {
      const cambios: Partial<Entrada> = {};
      if (!e.generos.length && (!e.genT || now - e.genT > MES)) {
        cambios.generos = await generosDe(e.name).catch(() => []);
        cambios.genT = now;
      }
      if (!e.simT || now - e.simT > MES) {
        const sim = await parecidosDe(e.name).catch(() => null);
        if (sim) { cambios.similares = sim; cambios.simT = now; }
      }
      if (!Object.keys(cambios).length) continue;
      const h = histStore.get();
      const cur = h.artistas[e.id];
      if (!cur) continue;
      const gs = { ...h.generos };
      for (const g of cambios.generos ?? []) if (!gs[g]) gs[g] = { score: cur.score * 0.5, t: cur.t };
      histStore.set({ artistas: { ...h.artistas, [e.id]: { ...cur, ...cambios } }, generos: gs });
    }
  })().finally(() => { completando = null; });
  return completando;
}

// Artistas parecidos a los tuyos que aún no sigues (para sugerir en «Siguiendo»/favoritos)
export function artistasSugeridos(excluir: Set<string>, n = 10): FavArtista[] {
  const out: FavArtista[] = [];
  const seen = new Set(excluir);
  const tops = artistasTop(6);
  tops.forEach((e) => seen.add(e.id));
  // Uno de cada artista afín por vuelta: así salen variados
  const listas = tops.map((e) => e.similares ?? []);
  for (let i = 0; out.length < n && listas.some((l) => i < l.length); i++) {
    for (const l of listas) {
      const p = l[i];
      if (!p) continue;
      const id = artistaId(p.name);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, name: p.name, image: p.image });
      if (out.length >= n) break;
    }
  }
  return out;
}
