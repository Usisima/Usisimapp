import { useSyncExternalStore } from 'react';
import { createStore } from './profile';
import { fallo, getJson, RedError, sinConexion } from './red';

// Películas (como en Ukishima99): «Vistas», con tu calificación en estrellas (sin reseña escrita), y
// «Por ver», sin estrellas. Calificar una de «Por ver» la pasa a «Vistas». También series de TV:
// `tipo: 'serie'` y sus años de emisión (`anios`, p. ej. «2008–2013»); lo guardado antes, sin `tipo`,
// cuenta como película.

export type MovieStatus = 'vista' | 'porver';
export type TipoObra = 'pelicula' | 'serie';
export interface Movie {
  id: string; title: string; year: number | null; cast: string; poster: string | null; stars: number; added: number; status?: MovieStatus;
  tipo?: TipoObra; anios?: string;
}
export interface MovieHit { id: string; title: string; year: number | null; cast: string; poster: string | null; kind: string; tipo?: TipoObra; anios?: string }
export const esSerie = (m: { tipo?: TipoObra }) => m.tipo === 'serie';
// Años para mostrar: los de emisión de una serie («2008–2013») o el año de estreno
export const fechaDe = (m: { year: number | null; anios?: string }) => m.anios || (m.year ? String(m.year) : '');

export const moviesStore = createStore<{ list: Movie[] }>('usisima:peliculas', { list: [] });
// Datos guardados viejos o dañados: se descartan las entradas sin id ni título y los repetidos, y se
// corrigen estrellas y estado fuera de rango. Solo se reescribe si había algo que arreglar.
{
  const raw: unknown = moviesStore.get().list;
  const seen = new Set<string>();
  const list = (Array.isArray(raw) ? raw : []).flatMap((x): Movie[] => {
    if (!x || typeof x !== 'object') return [];
    const m = x as Partial<Movie>;
    if (typeof m.id !== 'string' || !m.id || typeof m.title !== 'string' || seen.has(m.id)) return [];
    seen.add(m.id);
    const stars = typeof m.stars === 'number' ? Math.max(0, Math.min(5, Math.round(m.stars))) : 0;
    const status: MovieStatus = m.status === 'porver' ? 'porver' : 'vista';
    return [{
      id: m.id, title: m.title, year: typeof m.year === 'number' ? m.year : null, cast: typeof m.cast === 'string' ? m.cast : '',
      poster: typeof m.poster === 'string' && m.poster ? m.poster : null, status, stars: status === 'vista' ? stars : 0,
      added: typeof m.added === 'number' ? m.added : 0,
      tipo: m.tipo === 'serie' ? 'serie' : 'pelicula', ...(typeof m.anios === 'string' && m.anios ? { anios: m.anios } : {}),
    }];
  });
  if (JSON.stringify(list) !== JSON.stringify(raw)) moviesStore.set({ list });
}
export const useMovies = () => useSyncExternalStore(moviesStore.subscribe, moviesStore.get).list;
// Las guardadas antes de existir «Por ver» no tenían status: son vistas (el saneo de arriba ya se lo pone)
export const isVista = (m: Movie) => (m.status ?? 'vista') === 'vista';

// Añade (o vuelve a guardar) una película; si ya estaba, sube al principio y conserva su fecha
export function addMovie(h: MovieHit, status: MovieStatus, stars = 0) {
  const all = moviesStore.get().list;
  const prev = all.find((m) => m.id === h.id);
  const item: Movie = {
    id: h.id, title: h.title, year: h.year, cast: h.cast, poster: h.poster, status, stars: status === 'vista' ? stars : 0, added: prev?.added || Date.now(),
    tipo: h.tipo === 'serie' ? 'serie' : 'pelicula', ...(h.anios ? { anios: h.anios } : {}),
  };
  moviesStore.set({ list: [item, ...all.filter((m) => m.id !== h.id)] });
}
const patch = (id: string, f: (m: Movie) => Movie) =>
  moviesStore.set({ list: moviesStore.get().list.map((m) => (m.id === id ? f(m) : m)) });
// Calificar marca como vista
export const rateMovie = (id: string, stars: number) => patch(id, (m) => ({ ...m, stars, status: stars || isVista(m) ? 'vista' : 'porver' }));
export const setMovieStatus = (id: string, status: MovieStatus) => patch(id, (m) => ({ ...m, status, stars: status === 'vista' ? m.stars : 0 }));
export const removeMovie = (id: string) => moviesStore.set({ list: moviesStore.get().list.filter((m) => m.id !== id) });

// Póster de Amazon (IMDb) reescalado: la URL admite el ancho en el sufijo «._V1_…»
const sized = (url: string, w: number) => url.replace(/\._V1_.*\.jpg$/, `._V1_QL75_UX${w}_.jpg`);

interface Sug { id: string; l?: string; y?: number; yr?: string; s?: string; qid?: string; i?: { imageUrl: string } }

const KINDS: Record<string, string> = { movie: 'Película', tvMovie: 'Película de TV', tvSeries: 'Serie', tvMiniSeries: 'Miniserie' };
// Un resultado del autocompletado de IMDb (búsqueda y sugerencias)
function deSug(s: Sug): MovieHit {
  const serie = s.qid === 'tvSeries' || s.qid === 'tvMiniSeries';
  // «2008-2013» → «2008–2013»; una serie que sigue al aire llega como «2019-» → «2019–»
  const anios = serie && s.yr ? s.yr.replace('-', '–') : '';
  return {
    id: s.id, title: s.l!, year: s.y ?? null, cast: s.s ?? '',
    poster: s.i ? sized(s.i.imageUrl, 300) : null,
    kind: KINDS[s.qid ?? ''] ?? 'Película', tipo: serie ? 'serie' : 'pelicula', ...(anios ? { anios } : {}),
  };
}

// 1) El autocompletado público de IMDb (el mismo que usan las películas de Ukishima99), sin clave.
// Películas y series; sin póster ni año son entradas vacías.
async function searchImdb(term: string): Promise<MovieHit[]> {
  const data = await getJson(`https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(term)}.json`) as { d?: Sug[] };
  return (data.d ?? [])
    .filter((s) => s.id.startsWith('tt') && s.l && (s.qid ?? '') in KINDS && (s.i || s.y))
    .map(deSug);
}

interface WikiPage { pageid: number; title: string; index: number; description?: string; thumbnail?: { source: string } }

// 2) Respaldo: Wikipedia en inglés, solo artículos con ficha de película (trae póster y «2001 film by…»)
async function searchWiki(term: string): Promise<MovieHit[]> {
  const qs = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', generator: 'search', gsrlimit: '12',
    gsrsearch: `${term} hastemplate:"Infobox film"`,
    prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: '400', pilicense: 'any',
  });
  const data = await getJson(`https://en.wikipedia.org/w/api.php?${qs}`) as { query?: { pages?: Record<string, WikiPage> } };
  return Object.values(data.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .map((p) => {
      const y = (p.description ?? p.title).match(/\b(18[89]\d|19\d\d|20\d\d)\b/);
      const by = p.description?.match(/\bby (.+)$/);
      return {
        id: `wp${p.pageid}`, title: p.title.replace(/ \([^)]*\)$/, ''), year: y ? +y[1] : null,
        cast: by ? by[1] : '', poster: p.thumbnail?.source.replace(/\?.*$/, '') ?? null, kind: 'Película', tipo: 'pelicula' as const,
      };
    });
}

// Busca en IMDb y, si falla o no encuentra nada, en Wikipedia. Lanza RedError si fallan los dos.
export async function searchMovies(q: string): Promise<MovieHit[]> {
  if (sinConexion()) throw new RedError('offline');
  const term = q.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let failed = 0;
  for (const source of [searchImdb, searchWiki]) {
    try {
      const res = await source(term);
      if (res.length) return res;
    } catch (e) {
      failed++;
      console.warn('Búsqueda de películas falló:', source.name, e);
    }
  }
  if (failed === 2) fallo();
  return [];
}

// ── Datos de una serie (Wikidata, sin clave): temporadas y episodios. Caché en memoria. ──
export interface InfoSerie { temporadas: number | null; episodios: number | null }
const serieCache = new Map<string, Promise<InfoSerie | null>>();
export function infoSerie(id: string): Promise<InfoSerie | null> {
  if (!id.startsWith('tt') || sinConexion()) return Promise.resolve(null);
  let p = serieCache.get(id);
  if (!p) {
    const q = `SELECT (MAX(?t) AS ?temporadas) (MAX(?e) AS ?episodios) WHERE { ?s wdt:P345 "${id}". OPTIONAL { ?s wdt:P2437 ?t } OPTIONAL { ?s wdt:P1113 ?e } }`;
    p = sparql(q).then((b) => {
      const n = (v?: { value: string }) => (v && Number.isFinite(+v.value) && +v.value > 0 ? Math.round(+v.value) : null);
      const r = { temporadas: n(b[0]?.temporadas), episodios: n(b[0]?.episodios) };
      return r.temporadas || r.episodios ? r : null;
    }).catch(() => { serieCache.delete(id); return null; });
    serieCache.set(id, p);
  }
  return p;
}

// ── Sugerencias «por ver» según lo que has visto ──
// 1) Wikidata (lógica de Ukishima99): películas del mismo director (pesa ×3) y películas o series con
//    géneros en común con tus mejor calificadas. Se guarda la lista ordenada de IDs de IMDb y cada «otras» avanza en ella.
// 2) Respaldo: Wikipedia «morelike» con algunos títulos tuyos al azar.

const SUG_KEY = 'usisima:peliculas:sug';
export const SUG_N = 9;
const titleCache = new Map<string, MovieHit | null>();

async function sparql(q: string) {
  const data = await getJson(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`) as
    { results: { bindings: Record<string, { value: string }>[] } };
  return data.results.bindings;
}

async function imdbTitle(id: string): Promise<MovieHit | null> {
  if (titleCache.has(id)) return titleCache.get(id)!;
  const data = await getJson(`https://v3.sg.media-imdb.com/suggestion/t/${id}.json`) as { d?: Sug[] };
  const s = (data.d ?? []).find((e) => e.id === id);
  const hit = s?.l && s.i ? deSug(s) : null;
  titleCache.set(id, hit);
  return hit;
}

function seedsOf(list: Movie[]) {
  return list.slice().sort((a, b) => Number(isVista(b)) - Number(isVista(a)) || b.stars - a.stars || b.added - a.added).slice(0, 12);
}

// IDs candidatos, de más a menos afines (caché de 6 h por semillas)
async function wikidataPool(list: Movie[]): Promise<string[]> {
  const seeds = seedsOf(list).map((m) => m.id).filter((id) => id.startsWith('tt'));
  if (!seeds.length) return [];
  const key = seeds.slice().sort().join(',');
  try {
    const c = JSON.parse(localStorage.getItem(SUG_KEY) || 'null');
    if (c && c.key === key && Date.now() - c.t < 6 * 3600e3 && c.ids.length) return c.ids;
  } catch { /* sin caché */ }
  const vals = seeds.map((s) => `"${s}"`).join(' ');
  const qDir = `SELECT DISTINCT ?imdb ?links WHERE { VALUES ?s { ${vals} } ?seed wdt:P345 ?s; wdt:P57 ?d. ?film wdt:P57 ?d; wdt:P31 wd:Q11424; wdt:P345 ?imdb; wikibase:sitelinks ?links. FILTER(?film != ?seed) } LIMIT 80`;
  const qGen = `SELECT ?imdb ?links (COUNT(DISTINCT ?g) AS ?n) WHERE { VALUES ?s { ${vals} } ?seed wdt:P345 ?s; wdt:P136 ?g. FILTER(?g NOT IN (wd:Q130232, wd:Q157443, wd:Q1257444, wd:Q645928)) ?film wdt:P136 ?g; wikibase:sitelinks ?links. FILTER(?links > 70) VALUES ?clase { wd:Q11424 wd:Q5398426 } ?film wdt:P31 ?clase; wdt:P345 ?imdb. FILTER(?film != ?seed) } GROUP BY ?imdb ?links ORDER BY DESC(?n) DESC(?links) LIMIT 80`;
  const [dir, gen] = await Promise.all([sparql(qDir).catch(() => []), sparql(qGen).catch(() => [])]);
  const score = new Map<string, { pts: number; links: number }>();
  const add = (id: string, pts: number, links: string) => {
    const e = score.get(id) ?? { pts: 0, links: 0 };
    e.pts += pts; e.links = Math.max(e.links, +links || 0); score.set(id, e);
  };
  for (const b of dir) add(b.imdb.value, 3, b.links.value);
  for (const b of gen) add(b.imdb.value, +b.n.value, b.links.value);
  const ids = [...score].sort((a, b) => b[1].pts - a[1].pts || b[1].links - a[1].links).map(([id]) => id);
  try { localStorage.setItem(SUG_KEY, JSON.stringify({ key, t: Date.now(), ids })); } catch { /* sin espacio */ }
  return ids;
}

async function wikiMoreLike(list: Movie[], have: Set<string>): Promise<MovieHit[]> {
  const pool = seedsOf(list);
  if (!pool.length) return [];
  const picked = pool.sort(() => Math.random() - 0.5).slice(0, 3).map((m) => m.title);
  const qs = new URLSearchParams({
    action: 'query', format: 'json', origin: '*', generator: 'search', gsrlimit: '40',
    gsrsearch: `morelike:${picked.join('|')}`,
    prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: '400', pilicense: 'any',
  });
  const data = await getJson(`https://en.wikipedia.org/w/api.php?${qs}`) as { query?: { pages?: Record<string, WikiPage> } };
  return Object.values(data.query?.pages ?? {})
    .filter((p) => p.thumbnail && /^\d{4}\b.*\bfilm\b/i.test(p.description ?? ''))
    .sort((a, b) => a.index - b.index)
    .map((p) => {
      const by = p.description!.match(/\bby (.+)$/);
      return {
        id: `wp${p.pageid}`, title: p.title.replace(/ \([^)]*\)$/, ''), year: +p.description!.slice(0, 4),
        cast: by ? by[1] : '', poster: p.thumbnail!.source.replace(/\?.*$/, ''), kind: 'Película',
      };
    })
    .filter((h) => !have.has(h.id) && !have.has(h.title.toLowerCase()));
}

// Una tanda de sugerencias; `round` cambia la tanda (cada «otras» pide la siguiente). `exclude`: ids o
// títulos (en minúsculas) que tampoco deben salir, p. ej. los de la tanda que se está viendo.
export async function suggestMovies(list: Movie[], round: number, exclude: Iterable<string> = []): Promise<MovieHit[]> {
  if (!list.length) return [];
  const have = new Set([...list.flatMap((m) => [m.id, m.title.toLowerCase()]), ...exclude]);
  let ids: string[] = [];
  try { ids = (await wikidataPool(list)).filter((id) => !have.has(id)); } catch { /* respaldo */ }
  if (ids.length >= SUG_N) {
    // Ventana que avanza por la lista (da la vuelta al llegar al final), un poco revuelta
    const start = (round * SUG_N * 2) % ids.length;
    const win = [...ids.slice(start), ...ids.slice(0, start)].slice(0, SUG_N * 2).sort(() => Math.random() - 0.5);
    const hits = (await Promise.all(win.map((id) => imdbTitle(id).catch(() => null))))
      .filter((h): h is MovieHit => !!h && !have.has(h.title.toLowerCase()));
    if (hits.length >= 3) return hits.slice(0, SUG_N);
  }
  return (await wikiMoreLike(list, have)).sort(() => Math.random() - 0.5).slice(0, SUG_N);
}

// ── Tandas de sugerencias: solo cambian al tocar «Otras» ──
// Se guarda la tanda mostrada y la siguiente ya precargada (datos y pósters), así al volver o reiniciar
// se ven las mismas, y al tocar el botón la siguiente aparece al instante mientras se precarga otra.

interface Tandas { shown: MovieHit[]; next: MovieHit[]; round: number; init: boolean }
const tandasStore = createStore<Tandas>('usisima:peliculas:tandas', { shown: [], next: [], round: 0, init: false });
// Estado de esta sesión (no se guarda): cargando por el botón, error al pedir, precarga fallida
export interface SugEstado { loading: boolean; error: boolean }
const estadoStore = createStore<SugEstado>(null, { loading: false, error: false });

// Validación de lo guardado: solo aciertos con id y título, sin repetidos
function sanaHits(raw: unknown): MovieHit[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? raw : []).flatMap((x): MovieHit[] => {
    if (!x || typeof x !== 'object') return [];
    const h = x as Partial<MovieHit>;
    if (typeof h.id !== 'string' || !h.id || typeof h.title !== 'string' || !h.title || seen.has(h.id)) return [];
    seen.add(h.id);
    return [{
      id: h.id, title: h.title, year: typeof h.year === 'number' ? h.year : null, cast: typeof h.cast === 'string' ? h.cast : '',
      poster: typeof h.poster === 'string' && h.poster ? h.poster : null, kind: typeof h.kind === 'string' ? h.kind : 'Película',
      tipo: h.tipo === 'serie' ? 'serie' : 'pelicula', ...(typeof h.anios === 'string' && h.anios ? { anios: h.anios } : {}),
    }];
  });
}
{
  const t = tandasStore.get();
  const fixed: Tandas = {
    shown: sanaHits(t.shown), next: sanaHits(t.next),
    round: Number.isFinite(t.round) && t.round >= 0 ? Math.floor(t.round) : 0, init: t.init === true,
  };
  if (JSON.stringify(fixed) !== JSON.stringify(t)) tandasStore.set(fixed);
}

export const useTandas = () => useSyncExternalStore(tandasStore.subscribe, tandasStore.get);
export const useSugEstado = () => useSyncExternalStore(estadoStore.subscribe, estadoStore.get);

// Descarga los pósters (con tope de espera: un póster lento no retiene la tanda)
function precargaPosters(hits: MovieHit[], ms = 6000): Promise<void> {
  const one = (src: string) => new Promise<void>((res) => {
    const img = new Image();
    const t = setTimeout(res, ms);
    img.onload = img.onerror = () => { clearTimeout(t); res(); };
    img.src = src;
  });
  return Promise.all(hits.flatMap((h) => (h.poster ? [one(h.poster)] : []))).then(() => undefined);
}

const enMuro = (list: Movie[]) => new Set(list.flatMap((m) => [m.id, m.title.toLowerCase()]));
const fuera = (hits: MovieHit[], no: Set<string>) => hits.filter((h) => !no.has(h.id) && !no.has(h.title.toLowerCase()));

// Una sola petición a la vez: si ya hay una en curso, se reutiliza
let pendiente: Promise<MovieHit[]> | null = null;
let precargaFallo = false;

// Pide la tanda que sigue a la mostrada (sin repetir la mostrada ni las del muro) y precarga sus pósters
function pedirSiguiente(): Promise<MovieHit[]> {
  if (pendiente) return pendiente;
  const { shown, round, init } = tandasStore.get();
  const exclude = shown.flatMap((h) => [h.id, h.title.toLowerCase()]);
  const p = (async () => {
    if (sinConexion()) throw new RedError('offline');
    const hits = await suggestMovies(moviesStore.get().list, init ? round + 1 : 0, exclude);
    await precargaPosters(hits);
    return hits;
  })();
  pendiente = p;
  // Se suelta antes que los demás .then de `p`, para que estos puedan pedir ya la siguiente
  const suelta = (ok: boolean) => { if (pendiente === p) pendiente = null; precargaFallo = !ok; };
  p.then(() => suelta(true), () => suelta(false));
  return p;
}

// Precarga en segundo plano la siguiente tanda (si no está ya lista o pidiéndose). Sin reintentos
// automáticos: si falla, se vuelve a intentar al tocar el botón.
function precargar() {
  if (tandasStore.get().next.length || pendiente || precargaFallo || !moviesStore.get().list.length) return;
  const base = tandasStore.get().shown;
  pedirSiguiente()
    .then((hits) => { if (tandasStore.get().shown === base) tandasStore.set({ next: hits }); })
    .catch((e) => console.warn('Precarga de sugerencias falló:', e));
}

// Pone una tanda en pantalla y empieza a precargar la siguiente
function mostrar(hits: MovieHit[], avanza: boolean) {
  const t = tandasStore.get();
  tandasStore.set({ shown: hits, next: [], round: avanza ? t.round + 1 : 0, init: true });
  estadoStore.set({ loading: false, error: false });
  precargar();
}

// Al montar la sección: la primera vez carga la tanda inicial; si ya hay una, solo prepara la siguiente.
// Nunca cambia lo que se ve.
export function iniciarSugerencias() {
  if (!moviesStore.get().list.length) return;
  const t = tandasStore.get();
  if (!t.init) {
    if (estadoStore.get().loading || estadoStore.get().error) return;
    estadoStore.set({ loading: true, error: false });
    pedirSiguiente().then((hits) => mostrar(hits, false), () => estadoStore.set({ loading: false, error: true }));
    return;
  }
  if (t.next.length) void precargaPosters(t.next); // tras reiniciar: los pósters vuelven a la caché
  else precargar();
}

// Botón «Otras»: muestra la siguiente al instante si está lista; si no, espera la precarga en curso (o la
// pide). Si falla, lo que se ve no se borra y queda el aviso para reintentar.
export function otrasSugerencias() {
  if (estadoStore.get().loading) return;
  const t = tandasStore.get();
  const lista = fuera(t.next, enMuro(moviesStore.get().list));
  if (lista.length) return mostrar(lista, t.init);
  if (sinConexion() && !pendiente) return estadoStore.set({ loading: false, error: true });
  precargaFallo = false;
  estadoStore.set({ loading: true, error: false });
  pedirSiguiente().then((hits) => mostrar(hits, tandasStore.get().init), () => estadoStore.set({ loading: false, error: true }));
}
