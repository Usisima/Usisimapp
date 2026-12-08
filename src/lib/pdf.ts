import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { leerArchivo } from '../data/avance';
import { guardarPortada, leerPdf, leerPortada } from './pdfStore';

// De dónde sale un PDF: incluido en la app (public/libros/…), vinculado a un libro desde el
// teléfono (IndexedDB) o un apunte PDF de «Avance»
export type PdfFuente = { url: string } | { libro: string } | { apunte: string };

export const fuenteKey = (f: PdfFuente) => ('url' in f ? `u:${f.url}` : 'libro' in f ? `l:${f.libro}` : `a:${f.apunte}`);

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

/** Abre el documento; los incluidos se piden por partes (solo las páginas que se ven). */
export async function abrirPdf(f: PdfFuente): Promise<PDFDocumentProxy> {
  const m = await pdfjs();
  const base = { wasmUrl: WASM, isEvalSupported: false };
  if ('url' in f) {
    try {
      return await m.getDocument({ ...base, url: f.url, disableAutoFetch: true, rangeChunkSize: 1 << 17 }).promise;
    } catch {
      return await m.getDocument({ ...base, url: f.url, disableRange: true, disableStream: true }).promise;
    }
  }
  return m.getDocument({ ...base, data: (await datos(f))! }).promise;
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
