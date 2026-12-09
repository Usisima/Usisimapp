import { fallo, getJson, sinConexion, RedError } from './red';
import { artistasTop, completarHistorial, generosTop, priorizar } from './gustosMusica';

// Muro de letras: búsqueda de canciones (catálogo de iTunes), letra (lrclib) y color dominante
// de la portada. Servicios sin clave. Todo se guarda en el teléfono (localStorage).

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover: string;
  color: string;
  lines: string[];
  added: number;
  genre?: string;   // género de iTunes (para el historial de gustos); falta en las guardadas antes
  pinned?: boolean; // fijada arriba del muro
}

export interface SearchHit {
  title: string;
  artist: string;
  album: string;
  duration: number;
  cover: string;
  thumb: string;
  genre?: string;
}

export const MAX_LINES = 8;
const KEY = 'usisima:canciones';
export const FALLBACK_COLORS = ['#008fd1', '#549aab', '#8fc00c', '#cd6800'];

// Una canción guardada leída del teléfono: se completan los campos que falten o vengan dañados
// (versiones viejas, datos editados a mano) para que el muro nunca se rompa al dibujarla.
// Solo se descartan las entradas que no son canciones (sin título ni artista).
function sanear(x: unknown, i: number): Song | null {
  if (!x || typeof x !== 'object') return null;
  const s = x as Partial<Record<keyof Song, unknown>>;
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const title = str(s.title).trim(), artist = str(s.artist).trim();
  if (!title && !artist) return null;
  return {
    id: str(s.id) || `old${i}`,
    title: title || 'Sin título',
    artist,
    album: str(s.album),
    cover: str(s.cover),
    color: /^#[0-9a-f]{6}$/i.test(str(s.color)) ? str(s.color) : FALLBACK_COLORS[i % FALLBACK_COLORS.length],
    lines: Array.isArray(s.lines) ? s.lines.filter((l): l is string => typeof l === 'string') : [],
    added: typeof s.added === 'number' ? s.added : 0,
    ...(str(s.genre) ? { genre: str(s.genre) } : {}),
    ...(s.pinned === true ? { pinned: true } : {}),
  };
}

// Orden del muro: el que eligió el usuario (el de la lista guardada), con las fijadas siempre arriba.
// Partición estable: dentro de cada grupo se respeta el orden.
export const ordenarMuro = <T extends { pinned?: boolean }>(list: T[]): T[] =>
  [...list.filter((s) => s.pinned), ...list.filter((s) => !s.pinned)];

export function loadSongs(): Song[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    return ordenarMuro(raw.map(sanear).filter((s): s is Song => {
      if (!s) return false;
      if (seen.has(s.id)) s.id = `${s.id}-${seen.size}`; // ids repetidos: React y el borrado los necesitan únicos
      seen.add(s.id);
      return true;
    }));
  } catch {
    return [];
  }
}

// Devuelve false si el teléfono no tiene espacio (la lista queda solo en memoria hasta cerrar la app)
export function saveSongs(list: Song[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(ordenarMuro(list)));
    return true;
  } catch (e) {
    console.warn('No se pudieron guardar las letras:', e);
    return false;
  }
}

// Letra que pidió ampliar otra pantalla (el perfil) antes de ir a Letras. Lyrics la mira al montarse
// (`verLetraPendiente`, sin borrarla: en desarrollo StrictMode monta dos veces) y la borra al usarla
// (`soltarLetraPendiente`). Caduca a los 5 s por si nunca se llegó a Letras.
let letraPendiente: { id: string; t: number } | null = null;
export const pedirAbrirLetra = (id: string) => { letraPendiente = { id, t: Date.now() }; };
export const verLetraPendiente = (): string | null =>
  (letraPendiente && Date.now() - letraPendiente.t < 5000 ? letraPendiente.id : null);
export const soltarLetraPendiente = () => { letraPendiente = null; };

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Misma canción aunque cambien mayúsculas o acentos (para avisar si ya está en el muro)
const clave = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();
export const songKey = (s: { title: string; artist: string }) => `${clave(s.artist)}::${clave(s.title)}`;

interface ITunesTrack {
  trackName: string;
  artistName: string;
  collectionName?: string;
  trackTimeMillis?: number;
  artworkUrl100?: string;
  primaryGenreName?: string;
}

const aHit = (t: ITunesTrack): SearchHit => ({
  title: t.trackName,
  artist: t.artistName,
  album: t.collectionName || '',
  duration: Math.round((t.trackTimeMillis || 0) / 1000),
  cover: (t.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
  thumb: (t.artworkUrl100 || '').replace('100x100bb', '160x160bb'),
  ...(t.primaryGenreName ? { genre: t.primaryGenreName } : {}),
});

// Lanza RedError ('offline' o 'servicio') si no se pudo buscar
export async function searchSongs(q: string): Promise<SearchHit[]> {
  if (sinConexion()) throw new RedError('offline');
  const j = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=12&country=MX`)
    .catch(fallo) as { results?: ITunesTrack[] };
  // La versión original primero: instrumentales, karaoke y en vivo se mandan al final
  const penalty = (t: ITunesTrack) => {
    const all = `${t.trackName} ${t.collectionName}`;
    return (/instrumental|karaoke|backing track|tribute|lullaby|muppets|cover/i.test(all) ? 10 : 0)
      + (/\b(live|en vivo|ao vivo|acoustic|acústico|a cappella|mix)\b/i.test(t.trackName) ? 4 : 0)
      + (/\blive\b|en vivo/i.test(t.collectionName || '') ? 2 : 0)
      + (/remix|sped up|slowed|\b8d\b|\bedit\b/i.test(t.trackName) ? 2 : 0);
  };
  // Dentro de cada nivel de penalización, suben los artistas que te gustan y los de tus géneros
  const ok = (j.results || []).filter((t) => t.trackName && t.artistName);
  const orden = new Map(priorizar(ok, (t) => t.artistName, (t) => t.primaryGenreName).map((t, i) => [t, i]));
  return ok
    .map((t) => [t, penalty(t), orden.get(t)!] as const)
    .sort((x, y) => x[1] - y[1] || x[2] - y[2])
    .map(([t]) => aHit(t));
}

// «Para ti»: canciones de tus artistas más afines y de artistas parecidos (y, si el historial apenas
// empieza, de tus géneros). `excluir`: claves songKey que ya tienes. Caché de la sesión.
let sugCache: { key: string; hits: SearchHit[] } | null = null;
export async function sugerirCanciones(excluir: Set<string>, n = 12): Promise<SearchHit[]> {
  if (sinConexion()) throw new RedError('offline');
  await completarHistorial().catch(() => undefined);
  const top = artistasTop(6);
  const propios = top.slice(0, 3).map((e) => e.name);
  const yaTop = new Set(top.map((e) => e.id));
  const parecidos = top.flatMap((e) => (e.similares ?? []).slice(0, 2).map((p) => p.name))
    .filter((nm, i, l) => l.indexOf(nm) === i && !yaTop.has(clave(nm))).slice(0, 3);
  const semillas = [...propios, ...parecidos];
  const generos = semillas.length < 3 ? generosTop(2) : [];
  if (!semillas.length && !generos.length) return [];
  const key = [...semillas, ...generos].join('|');
  if (!sugCache || sugCache.key !== key) {
    const porSemilla = await Promise.all([
      ...semillas.map((a) => getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(a)}&entity=song&attribute=artistTerm&limit=8&country=MX`)
        .then((j) => ((j as { results?: ITunesTrack[] }).results ?? []).filter((t) => t.trackName && clave(t.artistName).includes(clave(a))))
        .catch(() => [] as ITunesTrack[])),
      ...generos.map((g) => getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(g)}&entity=song&limit=8&country=MX`)
        .then((j) => ((j as { results?: ITunesTrack[] }).results ?? []).filter((t) => t.trackName && t.artistName))
        .catch(() => [] as ITunesTrack[])),
    ]);
    if (porSemilla.every((l) => !l.length)) fallo();
    // Una de cada semilla por vuelta, sin versiones karaoke ni en vivo
    const hits: SearchHit[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      for (const l of porSemilla) {
        const t = l[i];
        if (!t || /karaoke|instrumental|live|en vivo/i.test(`${t.trackName} ${t.collectionName}`)) continue;
        const h = aHit(t), k = songKey(h);
        if (seen.has(k)) continue;
        seen.add(k);
        hits.push(h);
      }
    }
    sugCache = { key, hits };
  }
  return sugCache.hits.filter((h) => !excluir.has(songKey(h))).slice(0, n);
}

// Letra en versos: sin marcas de tiempo, sin huecos repetidos ni al principio o al final
// (un verso vacío separa estrofas). [] si no hay letra; RedError si no se pudo consultar.
export async function fetchLyrics(s: SearchHit): Promise<string[]> {
  const clean = (txt: string) => {
    const out: string[] = [];
    for (const raw of txt.split('\n')) {
      const l = raw.replace(/^\[\d+:\d+(?:\.\d+)?\]\s*/, '').trim();
      if (l || (out.length && out[out.length - 1])) out.push(l);
    }
    while (out.length && !out[out.length - 1]) out.pop();
    return out;
  };
  const qs = (o: Record<string, string | number>) =>
    Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  type Hit = { plainLyrics?: string; syncedLyrics?: string };
  if (sinConexion()) throw new RedError('offline');
  try {
    const j = await getJson(`https://lrclib.net/api/get?${qs({ artist_name: s.artist, track_name: s.title, album_name: s.album, duration: s.duration })}`) as Hit;
    if (j.plainLyrics || j.syncedLyrics) return clean(j.plainLyrics || j.syncedLyrics || '');
  } catch { /* no la encontró exacta (404) o falló: se prueba la búsqueda */ }
  const list = await getJson(`https://lrclib.net/api/search?${qs({ track_name: s.title, artist_name: s.artist })}`).catch(fallo);
  const hit = (Array.isArray(list) ? list as Hit[] : []).find((x) => x.plainLyrics || x.syncedLyrics);
  return hit ? clean(hit.plainLyrics || hit.syncedLyrics || '') : [];
}

const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// Colores dominantes de la portada: se priorizan los vivos y se evitan casi negros y casi blancos.
// [] si la portada no carga (sin internet) o no deja leer sus píxeles.
export function coverColors(url: string): Promise<string[]> {
  return new Promise((ok) => {
    if (!url) { ok([]); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const t = setTimeout(() => ok([]), 8000);
    img.onload = () => {
      clearTimeout(t);
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 48;
        const g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(img, 0, 0, 48, 48);
        const d = g.getImageData(0, 0, 48, 48).data;
        const bins = new Map<number, { w: number; r: number; g: number; b: number }>();
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
          const l = (mx + mn) / 510, s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
          const w = (l < 0.08 || l > 0.94 ? 0.15 : 1) * (0.35 + s);
          const k = ((r >> 5) << 6) | ((gg >> 5) << 3) | (b >> 5);
          const e = bins.get(k) || { w: 0, r: 0, g: 0, b: 0 };
          e.w += w; e.r += r * w; e.g += gg * w; e.b += b * w;
          bins.set(k, e);
        }
        const top = [...bins.values()].sort((a, b) => b.w - a.w).map((e) => [e.r / e.w, e.g / e.w, e.b / e.w]);
        const picked: number[][] = [];
        for (const col of top) {
          if (picked.every((p) => Math.hypot(p[0] - col[0], p[1] - col[1], p[2] - col[2]) > 60)) picked.push(col);
          if (picked.length === 4) break;
        }
        ok(picked.map(toHex));
      } catch {
        ok([]);
      }
    };
    img.onerror = () => { clearTimeout(t); ok([]); };
    img.src = url;
  });
}

// Color del texto que se lee bien sobre el color de la tarjeta (claro si el color no es válido)
export function inkFor(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#f5f5f5';
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150 ? '#181818' : '#f5f5f5';
}
