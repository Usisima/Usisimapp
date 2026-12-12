import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { leerArchivo } from '../data/avance';
import {
  borrarArxiv, borrarDescargado, guardarArxiv, guardarDescargado, guardarPortada, leerArxiv, leerDescargado, leerPdf, leerPortada,
} from './pdfStore';

// De dónde sale un PDF: una URL, Google Drive o un artículo de arXiv (se descargan una vez y se
// guardan), vinculado a un libro desde el teléfono (IndexedDB) o un apunte PDF de «Avance».
// arxiv: el id tal cual (2412.01234v1 o math/0601001v2); lo abre Noticias.
export type PdfFuente = { url: string } | { drive: string } | { arxiv: string } | { libro: string } | { apunte: string };

export const fuenteKey = (f: PdfFuente) =>
  'url' in f ? `u:${f.url}` : 'drive' in f ? `d:${f.drive}` : 'arxiv' in f ? `x:${f.arxiv}`
    : 'libro' in f ? `l:${f.libro}` : `a:${f.apunte}`;

/** Avance de una descarga: de 0 a 1, o null si no se sabe cuánto falta. */
export type Progreso = (p: number | null) => void;

// ── Fallos: un motivo para que el visor diga qué pasó y si vale la pena reintentar ──
export type MotivoFallo = 'sin-conexion' | 'red' | 'drive' | 'arxiv' | 'arxiv-no-existe' | 'telefono' | 'danado' | 'protegido';
const MENSAJES: Record<MotivoFallo, string> = {
  'sin-conexion': 'Sin conexión. Conéctate a internet para descargarlo la primera vez; después se lee sin conexión.',
  red: 'Se cortó la descarga. Revisa tu conexión e inténtalo de nuevo.',
  drive: 'Google Drive no entregó el PDF (a veces limita las descargas). Inténtalo más tarde o ábrelo en Drive.',
  arxiv: 'arXiv no respondió o aún no tiene listo el PDF. Inténtalo en un rato o ábrelo en arXiv.',
  'arxiv-no-existe': 'arXiv no tiene el PDF de este artículo (quizá fue retirado). Ábrelo en arXiv para ver sus versiones.',
  telefono: 'No se encontró el PDF en este teléfono.',
  danado: 'Este PDF está dañado o no se puede abrir.',
  protegido: 'Este PDF tiene contraseña y no se puede abrir aquí.',
};
export class PdfError extends Error {
  constructor(readonly motivo: MotivoFallo) { super(MENSAJES[motivo]); this.name = 'PdfError'; }
  /** Vale la pena reintentar: la red, Drive o arXiv pueden responder bien la próxima vez. */
  get reintentable() { return this.motivo === 'sin-conexion' || this.motivo === 'red' || this.motivo === 'drive' || this.motivo === 'arxiv'; }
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

// ── Descargas (Drive y arXiv) ──
// En el APK van por HTTP nativo (CapacitorHttp: sin CORS). En el navegador ni Drive ni arXiv mandan
// cabeceras CORS: solo en desarrollo pasan por los proxies de vite.config.ts (/gdrive y /px/arxiv/).
// confirm=t salta el aviso de Drive de «no se pudo analizar en busca de virus» de los archivos grandes.
const DRIVE = 'https://drive.usercontent.google.com';
const rutaDrive = (id: string) => `/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;

// Ids de arXiv: nuevos (2412.01234v1) o viejos con categoría (math/0601001v2, math.AG/0601001).
// Se validan porque van tal cual en la ruta (la barra de los viejos no se escapa).
const ID_ARXIV = /^(\d{4}\.\d{4,5}|[a-z-]+(\.[a-z-]+)?\/\d{7})(v\d+)?$/i;
export const verEnArxiv = (id: string) => `https://arxiv.org/abs/${id}`;

/** Cómo pedir un PDF y qué motivo dar si el servidor no lo entrega. */
interface Origen { nativa: string; web: string; servidor: MotivoFallo; noHay: MotivoFallo }
const ORIGEN_DRIVE = (id: string): Origen =>
  ({ nativa: DRIVE + rutaDrive(id), web: '/gdrive' + rutaDrive(id), servidor: 'drive', noHay: 'drive' });
const ORIGEN_ARXIV = (id: string): Origen =>
  ({ nativa: `https://arxiv.org/pdf/${id}`, web: `/px/arxiv/pdf/${id}`, servidor: 'arxiv', noHay: 'arxiv-no-existe' });

async function esPdf(b: Blob) {
  return new TextDecoder().decode(await b.slice(0, 1024).arrayBuffer()).includes('%PDF');
}

/** Estado HTTP → fallo: 404 «no existe»; 403/429/5xx el servidor no quiso; el resto, la red. */
function porEstado(s: number, o: Origen) {
  if (s === 404 || s === 410) return new PdfError(o.noHay);
  if (s === 403 || s === 429 || s >= 500) return new PdfError(o.servidor);
  return new PdfError('red');
}

async function bajarNativo(o: Origen): Promise<Blob> {
  // Sin eventos de avance: el indicador queda indeterminado
  let r: Awaited<ReturnType<typeof CapacitorHttp.get>>;
  try {
    r = await CapacitorHttp.get({ url: o.nativa, responseType: 'blob', connectTimeout: 20000, readTimeout: 120000 });
  } catch { throw sinRed(); }
  if (r.status >= 400) throw porEstado(r.status, o);
  if (typeof r.data !== 'string') throw new PdfError('red');
  try {
    return await (await fetch(`data:application/pdf;base64,${r.data}`)).blob();
  } catch { throw new PdfError('red'); }
}

async function bajarWeb(o: Origen, progreso: Progreso): Promise<Blob> {
  let res: Response;
  try { res = await fetch(o.web); } catch { throw sinRed(); }
  if (!res.ok) throw porEstado(res.status, o);
  if (!res.body) throw new PdfError('red');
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

async function bajar(o: Origen, progreso: Progreso): Promise<Blob> {
  progreso(null);
  const b = Capacitor.isNativePlatform() ? await bajarNativo(o) : await bajarWeb(o, progreso);
  // Drive (archivo no público, cuota) o arXiv (PDF aún en preparación, aviso de abuso) a veces
  // contestan con una página HTML en vez del PDF
  if (!(await esPdf(b))) throw new PdfError(o.servidor);
  return b;
}

// PDF que se bajan una vez y se guardan en el teléfono para leerlos sin conexión
type Remota = { drive: string } | { arxiv: string };
const esRemota = (f: PdfFuente): f is Remota => 'drive' in f || 'arxiv' in f;
interface Guardable { leer(): Promise<Blob | undefined>; guardar(b: Blob): Promise<unknown>; borrar(): Promise<unknown>; origen(): Origen }
function guardable(f: Remota): Guardable {
  if ('drive' in f) {
    const id = f.drive;
    return { leer: () => leerDescargado(id), guardar: (b) => guardarDescargado(id, b), borrar: () => borrarDescargado(id), origen: () => ORIGEN_DRIVE(id) };
  }
  const id = f.arxiv;
  return {
    leer: () => leerArxiv(id),
    guardar: (b) => guardarArxiv(id, b),
    borrar: () => borrarArxiv(id),
    origen: () => { if (!ID_ARXIV.test(id)) throw new PdfError('arxiv-no-existe'); return ORIGEN_ARXIV(id); },
  };
}

/** El PDF remoto: el guardado si ya se descargó; si no, lo baja y lo guarda (para leerlo sin conexión).
 *  Si se pide otra vez mientras baja, se reutiliza la descarga y el avance va al último que lo pidió.
 *  guardado: salió de la copia del teléfono (no de la red). */
const bajando = new Map<string, Promise<{ blob: Blob; guardado: boolean }>>();
const avisar = new Map<string, Progreso>();
function pdfRemoto(f: Remota, progreso?: Progreso) {
  const k = fuenteKey(f), g = guardable(f);
  if (progreso) avisar.set(k, progreso);
  let p = bajando.get(k);
  if (!p) {
    p = (async () => {
      const ya = await g.leer().catch(() => undefined);
      if (ya && ya.size > 0) return { blob: ya, guardado: true };
      const blob = await bajar(g.origen(), (x) => avisar.get(k)?.(x));
      await g.guardar(blob).catch(() => {}); // sin espacio: se lee igual, sin guardar
      return { blob, guardado: false };
    })().finally(() => { bajando.delete(k); avisar.delete(k); });
    bajando.set(k, p);
  }
  return p;
}

async function datos(f: { libro: string } | { apunte: string }): Promise<Blob> {
  const b = await ('libro' in f ? leerPdf(f.libro) : leerArchivo(f.apunte)).catch(() => undefined);
  if (!b) throw new PdfError('telefono');
  return b;
}

/** Abre el documento; los de URL se piden por partes (solo las páginas que se ven).
 *  progreso: avance de la descarga de Drive o arXiv. Los fallos llegan como PdfError (salvo los de URL). */
export async function abrirPdf(f: PdfFuente, progreso?: Progreso): Promise<PDFDocumentProxy> {
  const remoto = esRemota(f) ? pdfRemoto(f, progreso) : null; // la descarga empieza ya, junto con pdf.js
  remoto?.catch(() => {});
  const m = await pdfjs();
  if ('url' in f) {
    try {
      return await m.getDocument({ ...BASE, url: f.url, disableAutoFetch: true, rangeChunkSize: 1 << 17 }).promise;
    } catch {
      return await m.getDocument({ ...BASE, url: f.url, disableRange: true, disableStream: true }).promise;
    }
  }
  if (!esRemota(f)) return abrirDatos(m, await datos(f));
  const { blob, guardado } = await remoto!;
  try {
    return await abrirDatos(m, blob);
  } catch (e) {
    if (!guardado || (e as PdfError).motivo !== 'danado') throw e;
    // La copia guardada está dañada (una versión vieja de la app, poco espacio…): se borra y se baja de nuevo
    await guardable(f).borrar().catch(() => {});
    return abrirDatos(m, (await pdfRemoto(f, progreso)).blob);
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
