import { Capacitor, CapacitorHttp } from '@capacitor/core';

// Lectura de una carpeta pública de Google Drive sin clave de API ni cuenta, con la vista
// «embeddedfolderview» (la que Drive usa para incrustar carpetas en páginas web): un HTML con el
// nombre y el id de cada archivo y subcarpeta. No es una API oficial: si Google cambia el formato,
// solo hay que ajustar analizarVistaCarpeta (más abajo), que está aislada del resto.
//
// En el APK se pide por HTTP nativo (CapacitorHttp: sin CORS). En el navegador Drive no manda
// cabeceras CORS: en desarrollo pasa por el proxy /gdrive-web de vite.config.ts.

export interface EntradaDrive { id: string; nombre: string; tipo: 'pdf' | 'carpeta' | 'otro' }
export interface VistaCarpeta { titulo: string; entradas: EntradaDrive[] }
export interface PdfEnCarpeta { id: string; nombre: string; ruta: string } // ruta: subcarpetas («Cálculo/Vol 2»)

export type MotivoCarpeta = 'enlace' | 'sin-conexion' | 'red' | 'privada' | 'no-existe' | 'formato' | 'navegador';
const MENSAJES: Record<MotivoCarpeta, string> = {
  enlace: 'Ese enlace no parece de una carpeta de Google Drive. Copia el enlace de la carpeta (Compartir → Copiar enlace).',
  'sin-conexion': 'Sin conexión. Conéctate a internet para leer la carpeta; lo que ya está vinculado se conserva.',
  red: 'No se pudo leer la carpeta (falló la conexión con Drive). Inténtalo de nuevo.',
  privada: 'La carpeta no es pública. Pide a quien la comparte que active «Cualquier persona con el enlace».',
  'no-existe': 'Esa carpeta no existe o ya no está compartida. Revisa el enlace.',
  formato: 'Google Drive respondió en un formato que la app no reconoce. Puede que haya cambiado; avisa para actualizar la app.',
  navegador: 'Leer carpetas de Drive solo funciona en la app del teléfono (o en el servidor de desarrollo).',
};
export class CarpetaError extends Error {
  constructor(readonly motivo: MotivoCarpeta) { super(MENSAJES[motivo]); this.name = 'CarpetaError'; }
}

// ── Enlace → id ──
const ID = /^[\w-]{10,}$/;
/** Id de la carpeta a partir del enlace que se pega: …/drive/folders/<ID>?usp=sharing,
 *  …/drive/u/0/folders/<ID>, …/open?id=<ID>, …/embeddedfolderview?id=<ID>, o el id solo. null si no lo es. */
export function idDeCarpeta(texto: string): string | null {
  const t = texto.trim();
  if (ID.test(t)) return t;
  const m = /\/folders\/([\w-]{10,})/.exec(t) ?? /[?&]id=([\w-]{10,})/.exec(t);
  if (m) return m[1];
  return null;
}
export const enlaceCarpeta = (id: string) => `https://drive.google.com/drive/folders/${id}`;

// ── Análisis del HTML (lo único que depende del formato de Drive) ──
// Formato conocido (2024-2026), una entrada por archivo o carpeta:
//   <div class="flip-entry" id="entry-<ID>">
//     <a href="https://drive.google.com/file/d/<ID>/view?usp=drive_web">            ← archivo
//     <a href="https://drive.google.com/drive/folders/<ID>">                         ← subcarpeta
//       <img src="…/type/application/pdf"> <div class="flip-entry-title">Nombre.pdf</div>
// Se buscan los enlaces (más estables que las clases); las clases solo ayudan a sacar el nombre.
const RE_ARCHIVO = /\/file\/d\/([\w-]{10,})/;
const RE_CARPETA = /\/folders\/([\w-]{10,})|[?&]id=([\w-]{10,})/;

export function analizarVistaCarpeta(html: string): VistaCarpeta {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // Página de inicio de sesión o de «necesitas permiso»: la carpeta no es pública
  if (doc.querySelector('form[action*="accounts.google.com"], #identifierId, input[name="identifier"]')
    || /ServiceLogin|accounts\.google\.com\/v3\/signin/.test(html)) throw new CarpetaError('privada');
  const titulo = (doc.querySelector('.flip-folder-title, title')?.textContent ?? '').trim();
  const vistas = new Set<string>(), entradas: EntradaDrive[] = [];
  for (const a of doc.querySelectorAll<HTMLAnchorElement>('a[href]')) {
    const href = a.getAttribute('href') ?? '';
    const caja = a.closest('.flip-entry');
    const mA = RE_ARCHIVO.exec(href), mC = mA ? null : RE_CARPETA.exec(href);
    const id = mA?.[1] ?? mC?.[1] ?? mC?.[2];
    // Los enlaces de la carpeta misma (cabecera «Abrir en Drive») no van dentro de una entrada
    if (!id || vistas.has(id) || (mC && !caja)) continue;
    const nombre = (caja?.querySelector('.flip-entry-title')?.textContent ?? a.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!nombre) continue;
    const icono = (caja ?? a).querySelector('img')?.getAttribute('src') ?? '';
    const tipo: EntradaDrive['tipo'] = mC || /google-apps\.folder/.test(icono) ? 'carpeta'
      : /\.pdf$/i.test(nombre) || /application\/pdf/.test(icono) ? 'pdf' : 'otro';
    vistas.add(id);
    entradas.push({ id, nombre, tipo });
  }
  // Sin entradas y sin la lista de la vista: no es la página esperada (cambió el formato o es un error)
  if (!entradas.length && !doc.querySelector('.flip-entries, .flip-view, #folder-view')) {
    if (/404|no existe|not found|does not exist/i.test(doc.title)) throw new CarpetaError('no-existe');
    throw new CarpetaError('formato');
  }
  return { titulo, entradas };
}

// ── Petición ──
const DRIVE_WEB = 'https://drive.google.com';
const rutaVista = (id: string) => `/embeddedfolderview?id=${encodeURIComponent(id)}`;
const sinRed = () => new CarpetaError(navigator.onLine ? 'red' : 'sin-conexion');

async function pedirVista(id: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    let r: Awaited<ReturnType<typeof CapacitorHttp.get>>;
    try {
      r = await CapacitorHttp.get({ url: DRIVE_WEB + rutaVista(id), responseType: 'text', connectTimeout: 15000, readTimeout: 30000 });
    } catch { throw sinRed(); }
    if (r.url && /accounts\.google\.com/.test(r.url)) throw new CarpetaError('privada');
    if (r.status === 404) throw new CarpetaError('no-existe');
    if (r.status === 401 || r.status === 403) throw new CarpetaError('privada');
    if (r.status >= 400 || typeof r.data !== 'string') throw new CarpetaError('red');
    return r.data;
  }
  if (!import.meta.env.DEV) throw new CarpetaError('navegador');
  let res: Response;
  try { res = await fetch('/gdrive-web' + rutaVista(id)); } catch { throw sinRed(); }
  if (res.url && /accounts\.google\.com/.test(res.url)) throw new CarpetaError('privada');
  if (res.status === 404) throw new CarpetaError('no-existe');
  if (res.status === 401 || res.status === 403) throw new CarpetaError('privada');
  if (!res.ok) throw new CarpetaError('red');
  try { return await res.text(); } catch { throw sinRed(); }
}

export const leerVista = async (id: string) => analizarVistaCarpeta(await pedirVista(id));

// ── Carpeta completa, con subcarpetas ──
export const LIMITES = { profundidad: 4, carpetas: 80, pdfs: 600 };
export interface AvanceLectura { carpetas: number; pdfs: number; ruta: string }
export interface Lectura {
  titulo: string; pdfs: PdfEnCarpeta[];
  /** Algo quedó fuera: subcarpetas que no se pudieron leer o límites alcanzados (no se borra lo que falte). */
  incompleta: string | null;
}

/** Todos los PDF de la carpeta y sus subcarpetas (hasta LIMITES). Si la carpeta principal falla,
 *  lanza CarpetaError; si falla una subcarpeta, sigue con las demás y lo dice en `incompleta`. */
export async function leerCarpeta(raiz: string, avance?: (a: AvanceLectura) => void): Promise<Lectura> {
  const vista = await leerVista(raiz);
  const pdfs: PdfEnCarpeta[] = [], vistos = new Set<string>([raiz]), ids = new Set<string>();
  const fallos: string[] = [];
  let carpetas = 1, recortada = false;
  const meter = (v: VistaCarpeta, ruta: string) => {
    for (const e of v.entradas) {
      if (e.tipo !== 'pdf' || ids.has(e.id)) continue;
      if (pdfs.length >= LIMITES.pdfs) { recortada = true; break; }
      ids.add(e.id);
      pdfs.push({ id: e.id, nombre: e.nombre, ruta });
    }
  };
  meter(vista, '');
  avance?.({ carpetas, pdfs: pdfs.length, ruta: '' });
  // A lo ancho, de tres en tres: no satura la red y respeta el orden de las carpetas
  let nivel = vista.entradas.filter((e) => e.tipo === 'carpeta').map((e) => ({ id: e.id, ruta: e.nombre }));
  for (let prof = 1; nivel.length && prof <= LIMITES.profundidad; prof++) {
    const siguiente: typeof nivel = [];
    for (let i = 0; i < nivel.length; i += 3) {
      const tanda = nivel.slice(i, i + 3).filter((c) => !vistos.has(c.id));
      const res = await Promise.all(tanda.map(async (c) => {
        vistos.add(c.id);
        if (carpetas >= LIMITES.carpetas) { recortada = true; return null; }
        carpetas++;
        try { return { c, v: await leerVista(c.id) }; } catch (e) {
          if (e instanceof CarpetaError && e.motivo === 'sin-conexion') throw e; // se fue la red: se aborta todo
          fallos.push(c.ruta); return null;
        }
      }));
      for (const r of res) {
        if (!r) continue;
        meter(r.v, r.c.ruta);
        for (const e of r.v.entradas) if (e.tipo === 'carpeta') siguiente.push({ id: e.id, ruta: `${r.c.ruta}/${e.nombre}` });
        avance?.({ carpetas, pdfs: pdfs.length, ruta: r.c.ruta });
      }
    }
    if (prof === LIMITES.profundidad && siguiente.length) recortada = true;
    nivel = siguiente;
  }
  const avisos = [
    fallos.length ? `No se pudieron leer ${fallos.length === 1 ? 'la subcarpeta' : `${fallos.length} subcarpetas`}: ${fallos.slice(0, 3).join(', ')}${fallos.length > 3 ? '…' : ''}.` : '',
    recortada ? `La carpeta es muy grande: se leyeron hasta ${LIMITES.carpetas} carpetas, ${LIMITES.profundidad} niveles y ${LIMITES.pdfs} PDF.` : '',
  ].filter(Boolean);
  return { titulo: vista.titulo, pdfs, incompleta: avisos.length ? avisos.join(' ') : null };
}
