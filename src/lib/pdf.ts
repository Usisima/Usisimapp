import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { leerArchivo } from '../data/avance';
import { guardarDescargado, guardarPortada, leerDescargado, leerPdf, leerPortada } from './pdfStore';

// De dónde sale un PDF: una URL, Google Drive (se descarga una vez y se guarda), vinculado a un
// libro desde el teléfono (IndexedDB) o un apunte PDF de «Avance»
export type PdfFuente = { url: string } | { drive: string } | { libro: string } | { apunte: string };

export const fuenteKey = (f: PdfFuente) =>
  'url' in f ? `u:${f.url}` : 'drive' in f ? `d:${f.drive}` : 'libro' in f ? `l:${f.libro}` : `a:${f.apunte}`;

// pdf.js se carga aparte (≈2 MB) la primera vez que hace falta. Build «legacy»: trae polyfills para
// WebView de Android sin las APIs más nuevas. Worker y decodificadores (JBIG2/JPX de los libros
// escaneados) van empaquetados: funciona sin conexión.
let lib: Promise<typeof import('pdfjs-dist/legacy/build/pdf.mjs')> | null = null;
function pdfjs() {
  return (lib ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).then(([m, w]) => {
    m.GlobalWorkerOptions.workerSrc = w.default;
    return m;
  }));
}
const WASM = `${import.meta.env.BASE_URL}pdfjs/`;

async function datos(f: PdfFuente): Promise<Uint8Array | null> {
  const b = 'libro' in f ? await leerPdf(f.libro) : 'apunte' in f ? await leerArchivo(f.apunte) : null;
  if (!b) throw new Error('No se encontró el PDF en este teléfono.');
  return new Uint8Array(await b.arrayBuffer());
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

async function bajarDrive(id: string, progreso?: (p: number | null) => void): Promise<Blob> {
  let b: Blob;
  progreso?.(null);
  if (Capacitor.isNativePlatform()) {
    // Sin eventos de avance: el indicador queda indeterminado
    const r = await CapacitorHttp.get({ url: DRIVE + rutaDrive(id), responseType: 'blob', connectTimeout: 20000, readTimeout: 120000 });
    if (r.status >= 400) throw new Error(`HTTP ${r.status}`);
    b = await (await fetch(`data:application/pdf;base64,${r.data as string}`)).blob();
  } else {
    const res = await fetch('/gdrive' + rutaDrive(id));
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const total = Number(res.headers.get('Content-Length')) || 0;
    const reader = res.body.getReader(), partes: Uint8Array<ArrayBuffer>[] = [];
    let n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      partes.push(value); n += value.length;
      progreso?.(total ? n / total : null);
    }
    b = new Blob(partes, { type: 'application/pdf' });
  }
  // Si el archivo no es público o Drive cortó la cuota, llega una página HTML en vez del PDF
  if (!(await esPdf(b))) throw new Error('Drive no devolvió el PDF');
  return b;
}

/** El PDF de Drive: el guardado si ya se descargó; si no, lo baja y lo guarda (para leerlo sin conexión).
 *  Si se pide otra vez mientras baja, se reutiliza la descarga y el avance va al último que lo pidió. */
const bajando = new Map<string, Promise<Blob>>();
const avisar = new Map<string, (p: number | null) => void>();
function pdfDrive(id: string, progreso?: (p: number | null) => void) {
  if (progreso) avisar.set(id, progreso);
  let p = bajando.get(id);
  if (!p) {
    p = (async () => {
      const ya = await leerDescargado(id).catch(() => undefined);
      if (ya) return ya;
      const b = await bajarDrive(id, (x) => avisar.get(id)?.(x));
      await guardarDescargado(id, b).catch(() => {}); // sin espacio: se lee igual, sin guardar
      return b;
    })().finally(() => { bajando.delete(id); avisar.delete(id); });
    bajando.set(id, p);
  }
  return p;
}

/** Abre el documento; los de URL se piden por partes (solo las páginas que se ven).
 *  progreso: avance de la descarga de Drive (0–1, o null si no se sabe). */
export async function abrirPdf(f: PdfFuente, progreso?: (p: number | null) => void): Promise<PDFDocumentProxy> {
  const blob = 'drive' in f ? pdfDrive(f.drive, progreso) : null; // la descarga empieza ya, junto con pdf.js
  blob?.catch(() => {});
  const m = await pdfjs();
  const base = { wasmUrl: WASM, isEvalSupported: false };
  if ('url' in f) {
    try {
      return await m.getDocument({ ...base, url: f.url, disableAutoFetch: true, rangeChunkSize: 1 << 17 }).promise;
    } catch {
      return await m.getDocument({ ...base, url: f.url, disableRange: true, disableStream: true }).promise;
    }
  }
  const data = blob ? new Uint8Array(await (await blob).arrayBuffer()) : (await datos(f))!;
  return m.getDocument({ ...base, data }).promise;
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
