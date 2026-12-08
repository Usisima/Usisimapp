import { Capacitor, CapacitorHttp } from '@capacitor/core';

// Peticiones a los buscadores públicos (iTunes, lrclib, IMDb, Wikipedia, Wikidata, Deezer) que usan
// las letras, la música favorita y las películas.

// Error de búsqueda: 'offline' (sin internet) o 'servicio' (los servidores no respondieron bien)
export class RedError extends Error {
  kind: 'offline' | 'servicio';
  constructor(kind: 'offline' | 'servicio') { super(kind); this.kind = kind; }
}

export const sinConexion = () => typeof navigator !== 'undefined' && navigator.onLine === false;
// Convierte cualquier fallo de red en un RedError que distingue «sin internet» de «servicio caído»
export const fallo = (): never => { throw new RedError(sinConexion() ? 'offline' : 'servicio'); };

// Pide un JSON. En el APK va por CapacitorHttp (petición nativa: sin CORS ni bloqueos del WebView);
// en el navegador, fetch normal. Corta a los 8 s.
export async function getJson(url: string): Promise<unknown> {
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
