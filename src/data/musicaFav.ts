import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { artistaId, cancionId, type FavArtista, type FavCancion } from './favoritos';

// Búsqueda de canciones y artistas para marcarlos como favoritos (sin letra).
// Canciones: iTunes (CORS abierto). Artistas: foto de Deezer —en el APK por CapacitorHttp, en el
// navegador por JSONP, porque su API no manda CORS— y, si falla, iTunes con la portada de un disco.

export class MusicError extends Error {
  kind: 'offline' | 'servicio';
  constructor(kind: 'offline' | 'servicio') { super(kind); this.kind = kind; }
}
const fail = (): never => { throw new MusicError(navigator.onLine === false ? 'offline' : 'servicio'); };

// JSON por petición nativa en el APK o fetch en el navegador; corta a los 8 s
async function getJson(url: string): Promise<unknown> {
  if (Capacitor.isNativePlatform()) {
    const r = await CapacitorHttp.get({ url, responseType: 'json', connectTimeout: 8000, readTimeout: 8000 });
    if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status}`);
    return typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
  }
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

// JSONP (solo navegador): un <script> que llama a una función global con los datos
let jsonpN = 0;
function jsonp(url: string): Promise<unknown> {
  return new Promise((ok, ko) => {
    const cb = `__usisimaJsonp${++jsonpN}`;
    const s = document.createElement('script');
    const w = window as unknown as Record<string, unknown>;
    const done = () => { clearTimeout(t); delete w[cb]; s.remove(); };
    const t = setTimeout(() => { done(); ko(new Error('tiempo')); }, 8000);
    w[cb] = (d: unknown) => { done(); ok(d); };
    s.onerror = () => { done(); ko(new Error('script')); };
    s.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${cb}`;
    document.head.appendChild(s);
  });
}

const big = (u = '') => u.replace('100x100bb', '600x600bb');

export async function searchCancionesFav(q: string): Promise<FavCancion[]> {
  type T = { trackName: string; artistName: string; artworkUrl100?: string };
  const d = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=15&country=MX`)
    .catch(fail) as { results?: T[] };
  const seen = new Set<string>();
  return (d.results ?? []).map((t) => ({ id: cancionId(t.trackName, t.artistName), title: t.trackName, artist: t.artistName, cover: big(t.artworkUrl100) }))
    .filter((c) => !seen.has(c.id) && !!seen.add(c.id));
}

async function deezer(q: string): Promise<FavArtista[]> {
  const url = `https://api.deezer.com/search/artist?q=${encodeURIComponent(q)}&limit=12`;
  const d = await (Capacitor.isNativePlatform() ? getJson(url) : jsonp(url)) as { data?: { name: string; picture_big?: string; picture_medium?: string }[] };
  if (!d.data) throw new Error('deezer');
  // Las de Deezer sin foto propia traen una silueta genérica (…/images/artist//…): se dejan sin imagen
  return d.data.map((a) => {
    const img = a.picture_big || a.picture_medium || '';
    return { id: artistaId(a.name), name: a.name, image: img.includes('/artist//') ? '' : img };
  });
}

async function itunes(q: string): Promise<FavArtista[]> {
  type A = { wrapperType: string; artistId: number; artistName: string; artworkUrl100?: string };
  const d = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=musicArtist&limit=10&country=MX`) as { results?: A[] };
  const arts = d.results ?? [];
  if (!arts.length) return [];
  // Portada del disco más reciente de cada uno, en una sola consulta
  const l = await getJson(`https://itunes.apple.com/lookup?id=${arts.map((a) => a.artistId).join(',')}&entity=album&limit=1&sort=recent&country=MX`)
    .catch(() => ({ results: [] })) as { results?: A[] };
  const img = new Map<number, string>();
  (l.results ?? []).forEach((r) => { if (r.wrapperType === 'collection' && !img.has(r.artistId)) img.set(r.artistId, big(r.artworkUrl100)); });
  return arts.map((a) => ({ id: artistaId(a.artistName), name: a.artistName, image: img.get(a.artistId) ?? '' }));
}

export async function searchArtistasFav(q: string): Promise<FavArtista[]> {
  let list: FavArtista[];
  try { list = await deezer(q); } catch {
    try { list = await itunes(q); } catch { return fail(); }
  }
  const seen = new Set<string>();
  return list.filter((a) => !seen.has(a.id) && !!seen.add(a.id));
}
