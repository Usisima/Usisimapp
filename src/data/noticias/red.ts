import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { fallo } from '../red';

// Peticiones de texto (XML de los feeds y de la API de arXiv). En el APK van por CapacitorHttp
// (petición nativa, sin CORS); en el navegador (desarrollo) por los proxies de Vite /px/<origen>/,
// que conservan el resto de la ruta. Cualquier fallo se vuelve RedError ('offline' o 'servicio').

const ORIGENES = {
  'arxiv-api': 'https://export.arxiv.org/',
  arxiv: 'https://arxiv.org/',
  'arxiv-rss': 'https://rss.arxiv.org/',
  quanta: 'https://www.quantamagazine.org/',
  plus: 'https://plus.maths.org/',
  gaussianos: 'https://www.gaussianos.com/',
} as const;
export type Origen = keyof typeof ORIGENES;

/** Dirección pública (para abrir en el navegador) */
export const urlPublica = (origen: Origen, ruta: string) => ORIGENES[origen] + ruta;

const ACEPTA = 'application/atom+xml, application/rss+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5';

/** Pide un texto; corta a los `ms` milisegundos. */
export async function getTexto(origen: Origen, ruta: string, ms = 15000): Promise<string> {
  try {
    if (Capacitor.isNativePlatform()) {
      const r = await CapacitorHttp.get({
        url: ORIGENES[origen] + ruta, responseType: 'text', connectTimeout: ms, readTimeout: ms, headers: { Accept: ACEPTA },
      });
      if (r.status < 200 || r.status >= 300) throw new Error(`HTTP ${r.status}`);
      return typeof r.data === 'string' ? r.data : String(r.data ?? '');
    }
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(`/px/${origen}/${ruta}`, { signal: ctl.signal, headers: { Accept: ACEPTA } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } finally { clearTimeout(t); }
  } catch {
    return fallo();
  }
}

/** Abre un enlace fuera de la app (navegador del sistema), igual que los <a target="_blank"> del resto. */
export function abrirFuera(url: string) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.click();
}
