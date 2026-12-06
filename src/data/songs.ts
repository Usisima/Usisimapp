// Muro de letras: búsqueda de canciones (catálogo de iTunes), letra (lrclib) y color dominante
// de la portada. Servicios sin clave y con CORS abierto. Todo se guarda en el teléfono (localStorage).

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover: string;
  color: string;
  lines: string[];
  added: number;
}

export interface SearchHit {
  title: string;
  artist: string;
  album: string;
  duration: number;
  cover: string;
  thumb: string;
}

export const MAX_LINES = 8;
const KEY = 'usisima:canciones';

export function loadSongs(): Song[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveSongs(list: Song[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

interface ITunesTrack {
  trackName: string;
  artistName: string;
  collectionName?: string;
  trackTimeMillis?: number;
  artworkUrl100?: string;
}

export async function searchSongs(q: string): Promise<SearchHit[]> {
  const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=12&country=MX`);
  if (!r.ok) throw new Error('búsqueda');
  const j: { results?: ITunesTrack[] } = await r.json();
  // La versión original primero: instrumentales, karaoke y en vivo se mandan al final
  const penalty = (t: ITunesTrack) => {
    const all = `${t.trackName} ${t.collectionName}`;
    return (/instrumental|karaoke|backing track|tribute|lullaby|muppets|cover/i.test(all) ? 10 : 0)
      + (/\b(live|en vivo|ao vivo|acoustic|acústico|a cappella|mix)\b/i.test(t.trackName) ? 4 : 0)
      + (/\blive\b|en vivo/i.test(t.collectionName || '') ? 2 : 0)
      + (/remix|sped up|slowed|\b8d\b|\bedit\b/i.test(t.trackName) ? 2 : 0);
  };
  return (j.results || [])
    .map((t, i) => [t, penalty(t), i] as const)
    .sort((x, y) => x[1] - y[1] || x[2] - y[2])
    .map(([t]) => ({
      title: t.trackName,
      artist: t.artistName,
      album: t.collectionName || '',
      duration: Math.round((t.trackTimeMillis || 0) / 1000),
      cover: (t.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
      thumb: (t.artworkUrl100 || '').replace('100x100bb', '160x160bb'),
    }));
}

export async function fetchLyrics(s: SearchHit): Promise<string[]> {
  const clean = (txt: string) => txt.split('\n').map((l) => l.replace(/^\[\d+:\d+(?:\.\d+)?\]\s*/, '').trim());
  const qs = (o: Record<string, string | number>) =>
    Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  type Hit = { plainLyrics?: string; syncedLyrics?: string };
  try {
    const r = await fetch(`https://lrclib.net/api/get?${qs({ artist_name: s.artist, track_name: s.title, album_name: s.album, duration: s.duration })}`);
    if (r.ok) {
      const j: Hit = await r.json();
      if (j.plainLyrics || j.syncedLyrics) return clean(j.plainLyrics || j.syncedLyrics || '');
    }
  } catch { /* se prueba la búsqueda */ }
  const r = await fetch(`https://lrclib.net/api/search?${qs({ track_name: s.title, artist_name: s.artist })}`);
  if (!r.ok) return [];
  const hit = ((await r.json()) as Hit[]).find((x) => x.plainLyrics || x.syncedLyrics);
  return hit ? clean(hit.plainLyrics || hit.syncedLyrics || '') : [];
}

const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export const FALLBACK_COLORS = ['#008fd1', '#549aab', '#8fc00c', '#cd6800'];

// Colores dominantes de la portada: se priorizan los vivos y se evitan casi negros y casi blancos
export function coverColors(url: string): Promise<string[]> {
  return new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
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
    img.onerror = () => ok([]);
    img.src = url;
  });
}

// Color del texto que se lee bien sobre el color de la tarjeta
export function inkFor(hex: string) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150 ? '#181818' : '#f5f5f5';
}
