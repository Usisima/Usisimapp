import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { leerArchivo } from '../data/avance';
import { borrarDescargado, guardarDescargado, guardarPortada, leerDescargado, leerPdf, leerPortada } from './pdfStore';

// De dónde sale un PDF: una URL, Google Drive (se descarga una vez y se guarda), vinculado a un
// libro desde el teléfono (IndexedDB) o un apunte PDF de «Avance»
export type PdfFuente = { url: string } | { drive: string } | { libro: string } | { apunte: string };

export const fuenteKey = (f: PdfFuente) =>
  'url' in f ? `u:${f.url}` : 'drive' in f ? `d:${f.drive}` : 'libro' in f ? `l:${f.libro}` : `a:${f.apunte}`;

/** Avance de una descarga: de 0 a 1, o null si no se sabe cuánto falta. */
export type Progreso = (p: number | null) => void;

// ── Fallos: un motivo para que el visor diga qué pasó y si vale la pena reintentar ──
export type MotivoFallo = 'sin-conexion' | 'red' | 'drive' | 'telefono' | 'danado' | 'protegido';
const MENSAJES: Record<MotivoFallo, string> = {
  'sin-conexion': 'Sin conexión. Conéctate a internet para descargarlo la primera vez; después se lee sin conexión.',
  red: 'Se cortó la descarga. Revisa tu conexión e inténtalo de nuevo.',
  drive: 'Google Drive no entregó el PDF (a veces limita las descargas). Inténtalo más tarde o ábrelo en Drive.',
  telefono: 'No se encontró el PDF en este teléfono.',
  danado: 'Este PDF está dañado o no se puede abrir.',
  protegido: 'Este PDF tiene contraseña y no se puede abrir aquí.',
};
export class PdfError extends Error {
  constructor(readonly motivo: MotivoFallo) { super(MENSAJES[motivo]); this.name = 'PdfError'; }
  /** Vale la pena reintentar: la red o Drive pueden responder bien la próxima vez. */
  get reintentable() { return this.motivo === 'sin-conexion' || this.motivo === 'red' || this.motivo === 'drive'; }
}
const sinRed = () => (navigator.onLine ? new PdfError('red') : new PdfError('sin-conexion'));

// pdf.js se carga aparte (≈2 MB) la primera vez que hace falta. Build «legacy»: trae polyfills para
// WebView de Android sin las APIs más nuevas. Worker y decodificadores (JBIG2/JPX de los libros
// escaneados) van empaquetados: funciona sin conexión.
type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
let lib: Promise<PdfJs> | null = null;
function pdfjs() {
  return (lib ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).then(([m, w]) => {
    m.GlobalWorkerOptions.workerSrc = w.default;
    return m;
  }).catch((e: unknown) => { lib = null; throw e; })); // si no cargó, se reintenta la próxima vez
}
const BASE = { wasmUrl: `${import.meta.env.BASE_URL}pdfjs/`, isEvalSupported: false };

/** Abre un PDF ya en memoria; los errores de pdf.js se vuelven «dañado» o «con contraseña». */
async function abrirDatos(m: PdfJs, b: Blob): Promise<PDFDocumentProxy> {
  try {
    return await m.getDocument({ ...BASE, data: new Uint8Array(await b.arrayBuffer()) }).promise;
  } catch (e) {
    throw new PdfError(e instanceof Error && e.name === 'PasswordException' ? 'protegido' : 'danado');
  }
}

// ── Descarga de Drive ──
// En el APK va por HTTP nativo (CapacitorHttp: sin CORS). En el navegador Drive no manda cabeceras
// CORS: solo en desarrollo pasa por el proxy /gdrive de vite.config.ts. confirm=t salta el aviso de
// «no se pudo analizar en busca de virus» de los archivos grandes.
const DRIVE = 'https://drive.usercontent.google.com';
const rutaDrive = (id: string) => `/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;

async function esPdf(b: Blob) {
  return new TextDecoder().decode(await b.slice(0, 1024).arrayBuffer()).includes('%PDF');
}

async function bajarNativo(id: string): Promise<Blob> {
  // Sin eventos de avance: el indicador queda indeterminado
  let r: Awaited<ReturnType<typeof CapacitorHttp.get>>;
  try {
    r = await CapacitorHttp.get({ url: DRIVE + rutaDrive(id), responseType: 'blob', connectTimeout: 20000, readTimeout: 120000 });
  } catch { throw sinRed(); }
  if (r.status === 403 || r.status === 404 || r.status === 429) throw new PdfError('drive');
  if (r.status >= 400 || typeof r.data !== 'string') throw new PdfError('red');
  try {
    return await (await fetch(`data:application/pdf;base64,${r.data}`)).blob();
  } catch { throw new PdfError('red'); }
}

async function bajarWeb(id: string, progreso: Progreso): Promise<Blob> {
  let res: Response;
  try { res = await fetch('/gdrive' + rutaDrive(id)); } catch { throw sinRed(); }
  if (res.status === 403 || res.status === 404 || res.status === 429) throw new PdfError('drive');
  if (!res.ok || !res.body) throw new PdfError('red');
  const total = Number(res.headers.get('Content-Length')) || 0;
  const reader = res.body.getReader(), partes: Uint8Array<ArrayBuffer>[] = [];
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      partes.push(value); n += value.length;
      progreso(total ? Math.min(1, n / total) : null);
    }
  } catch { throw sinRed(); } // se cortó a media descarga
  // Llegó menos de lo anunciado: descarga a medias (no se guarda)
  if (total && n < total && !res.headers.get('Content-Encoding')) throw new PdfError('red');
  return new Blob(partes, { type: 'application/pdf' });
}

async function bajarDrive(id: string, progreso: Progreso): Promise<Blob> {
  progreso(null);
  const b = Capacitor.isNativePlatform() ? await bajarNativo(id) : await bajarWeb(id, progreso);
  // Si el archivo no es público o Drive cortó la cuota, llega una página HTML en vez del PDF
  if (!(await esPdf(b))) throw new PdfError('drive');
  return b;
}

/** El PDF de Drive: el guardado si ya se descargó; si no, lo baja y lo guarda (para leerlo sin conexión).
 *  Si se pide otra vez mientras baja, se reutiliza la descarga y el avance va al último que lo pidió.
 *  guardado: salió de la copia del teléfono (no de la red). */
const bajando = new Map<string, Promise<{ blob: Blob; guardado: boolean }>>();
const avisar = new Map<string, Progreso>();
function pdfDrive(id: string, progreso?: Progreso) {
  if (progreso) avisar.set(id, progreso);
  let p = bajando.get(id);
  if (!p) {
    p = (async () => {
      const ya = await leerDescargado(id).catch(() => undefined);
      if (ya && ya.size > 0) return { blob: ya, guardado: true };
      const blob = await bajarDrive(id, (x) => avisar.get(id)?.(x));
      await guardarDescargado(id, blob).catch(() => {}); // sin espacio: se lee igual, sin guardar
      return { blob, guardado: false };
    })().finally(() => { bajando.delete(id); avisar.delete(id); });
    bajando.set(id, p);
  }
  return p;
}

async function datos(f: { libro: string } | { apunte: string }): Promise<Blob> {
  const b = await ('libro' in f ? leerPdf(f.libro) : leerArchivo(f.apunte)).catch(() => undefined);
  if (!b) throw new PdfError('telefono');
  return b;
}

/** Abre el documento; los de URL se piden por partes (solo las páginas que se ven).
 *  progreso: avance de la descarga de Drive. Los fallos llegan como PdfError (salvo los de URL). */
export async function abrirPdf(f: PdfFuente, progreso?: Progreso): Promise<PDFDocumentProxy> {
  const drive = 'drive' in f ? pdfDrive(f.drive, progreso) : null; // la descarga empieza ya, junto con pdf.js
  drive?.catch(() => {});
  const m = await pdfjs();
  if ('url' in f) {
    try {
      return await m.getDocument({ ...BASE, url: f.url, disableAutoFetch: true, rangeChunkSize: 1 << 17 }).promise;
    } catch {
      return await m.getDocument({ ...BASE, url: f.url, disableRange: true, disableStream: true }).promise;
    }
  }
  if (!('drive' in f)) return abrirDatos(m, await datos(f));
  const { blob, guardado } = await drive!;
  try {
    return await abrirDatos(m, blob);
  } catch (e) {
    if (!guardado || (e as PdfError).motivo !== 'danado') throw e;
    // La copia guardada está dañada (una versión vieja de la app, poco espacio…): se borra y se baja de nuevo
    await borrarDescargado(f.drive).catch(() => {});
    return abrirDatos(m, (await pdfDrive(f.drive, progreso)).blob);
  }
}

// ── Página en la que se quedó cada PDF (para volver a abrirlo ahí) ──
const PAG_KEY = 'usisima:pdf-pagina';
const MAX_PAGS = 60; // solo los más recientes
function leerPaginas(): Record<string, number> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(PAG_KEY) ?? '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, number>) : {};
  } catch { return {}; }
}
export function paginaGuardada(key: string) {
  const n = leerPaginas()[key];
  return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : 1;
}
export function guardarPagina(key: string, n: number) {
  const p = leerPaginas();
  if ((p[key] ?? 1) === n) return;
  delete p[key]; // al final: el más reciente
  if (n > 1) p[key] = n;
  const keys = Object.keys(p);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PAGS))) delete p[k];
  try { localStorage.setItem(PAG_KEY, JSON.stringify(p)); } catch { /* sin espacio: no se recuerda */ }
}

// ── Portada: la primera página en pequeño (como las miniaturas de NotePlayer), guardada ──
const enCurso = new Map<string, Promise<Blob | null>>();
export function portadaPdf(id: string, f: PdfFuente): Promise<Blob | null> {
  let p = enCurso.get(id);
  if (!p) {
    p = (async () => {
      const ya = await leerPortada(id).catch(() => undefined);
      if (ya) return ya;
      const doc = await abrirPdf(f);
      try {
        const page = await doc.getPage(1);
        const v0 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: 320 / v0.width });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        await page.render({ canvas: c, viewport: vp }).promise;
        const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
        c.width = c.height = 0;
        if (b) await guardarPortada(id, b);
        return b;
      } finally { doc.loadingTask.destroy(); }
    })().catch(() => null).finally(() => enCurso.delete(id));
    enCurso.set(id, p);
  }
  return p;
}

// ── Abrir el visor: App registra cómo navegar a la pestaña «pdf» ──
let opener: ((f: PdfFuente) => void) | null = null;
export const setPdfOpener = (f: (f: PdfFuente) => void) => { opener = f; };
export const openPdf = (f: PdfFuente) => opener?.(f);
