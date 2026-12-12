import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { abrirPdf, fuenteKey, guardarPagina, paginaGuardada, PdfError, verEnArxiv, type MotivoFallo, type PdfFuente } from '../lib/pdf';
import { verEnDrive } from '../data/libros';
import { paginaReciente } from '../lib/librosRecientes';

// Píxeles máximos por página dibujada: con zoom alto se baja la resolución antes que la memoria
const MAX_PX = 6e6;
const MAX_ZOOM = 5;

interface Hoja { task?: RenderTask; canvas?: HTMLCanvasElement; w: number }
interface Fallo { texto: string; reintentar: boolean; motivo?: MotivoFallo }

const fallo = (e: unknown, f: PdfFuente): Fallo =>
  e instanceof PdfError ? { texto: e.message, reintentar: e.reintentable, motivo: e.motivo }
    : {
      texto: 'drive' in f ? 'No se pudo cargar el PDF. Intenta abrirlo en Drive.'
        : 'arxiv' in f ? 'No se pudo cargar el PDF. Intenta abrirlo en arXiv.' : 'No se pudo abrir este PDF.',
      reintentar: true,
    };

/** Dónde ver el original en el navegador del sistema si aquí no se pudo abrir. */
const original = (f: PdfFuente) =>
  'drive' in f ? { href: verEnDrive(f.drive), texto: 'Abrir en Drive' }
    : 'arxiv' in f ? { href: verEnArxiv(f.arxiv), texto: 'Abrir en arXiv' } : null;

/** Las páginas del PDF en columna (ancho completo), con zoom por pellizco o doble toque. Solo se
 *  dibujan las páginas cerca de lo que se ve; las lejanas sueltan su canvas (libros de 1000+ págs).
 *  Se abre en la página donde se quedó la última vez; al desplazarse, una píldora dice en cuál va. */
export function PdfPages({ fuente }: { fuente: PdfFuente }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const pagRef = useRef<HTMLSpanElement>(null);
  const [estado, setEstado] = useState<string | null>('Cargando…');
  const [avance, setAvance] = useState<number | null>(null); // descarga de Drive o arXiv (null: no se sabe)
  const [error, setError] = useState<Fallo | null>(null);
  const [intento, setIntento] = useState(0); // «Reintentar» lo sube y se vuelve a abrir
  const key = fuenteKey(fuente);
  const ext = original(fuente);

  // Sin conexión: al volver la red se reintenta solo
  useEffect(() => {
    if (error?.motivo !== 'sin-conexion') return;
    const f = () => setIntento((n) => n + 1);
    window.addEventListener('online', f);
    return () => window.removeEventListener('online', f);
  }, [error]);

  useEffect(() => {
    const box = scrollRef.current!, col = colRef.current!, pag = pagRef.current!;
    let dead = false, doc: PDFDocumentProxy | null = null, io: IntersectionObserver | null = null;
    let zoom = 1, busy = false;
    const holders: HTMLDivElement[] = [];
    const hojas = new Map<number, Hoja>();
    const cerca = new Set<number>();
    setEstado('Cargando…'); setAvance(null); setError(null);
    col.replaceChildren();
    col.style.width = '';
    box.scrollTop = box.scrollLeft = 0;
    pag.textContent = ''; pag.classList.remove('on');

    const soltar = (n: number) => {
      const h = hojas.get(n);
      if (!h) return;
      h.task?.cancel();
      if (h.canvas) { h.canvas.width = h.canvas.height = 0; h.canvas.remove(); }
      hojas.delete(n);
    };

    // La siguiente por dibujar: la más cercana al centro de la pantalla
    const siguiente = () => {
      const mid = box.scrollTop + box.clientHeight / 2;
      let best: number | null = null, bd = Infinity;
      for (const n of cerca) {
        const el = holders[n - 1];
        if ((hojas.get(n)?.w ?? 0) === el.clientWidth) continue;
        const d = Math.abs(el.offsetTop + el.offsetHeight / 2 - mid);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    };

    const dibujar = async (n: number) => {
      const el = holders[n - 1];
      const page = await doc!.getPage(n);
      if (dead || !cerca.has(n)) return;
      const base = page.getViewport({ scale: 1 });
      el.style.aspectRatio = `${base.width} / ${base.height}`; // por si no mide como la primera
      const w = el.clientWidth;
      let s = (w * Math.min(window.devicePixelRatio || 1, 3)) / base.width;
      const px = base.width * base.height * s * s;
      if (px > MAX_PX) s *= Math.sqrt(MAX_PX / px);
      const vp = page.getViewport({ scale: s });
      const c = document.createElement('canvas');
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      const h: Hoja = hojas.get(n) ?? { w: 0 };
      hojas.set(n, h);
      h.task = page.render({ canvas: c, viewport: vp });
      try { await h.task.promise; } catch { c.width = c.height = 0; return; } finally { h.task = undefined; }
      if (dead || !cerca.has(n) || hojas.get(n) !== h) { c.width = c.height = 0; return; }
      if (h.canvas) h.canvas.width = h.canvas.height = 0;
      el.replaceChildren(c);
      h.canvas = c; h.w = w;
    };

    const pump = async () => {
      if (busy || dead || !doc) return;
      const n = siguiente();
      if (n == null) return;
      busy = true;
      try { await dibujar(n); } catch { /* página dañada: se queda en blanco */ }
      busy = false;
      pump();
    };

    // ── Página actual: la que cruza el centro de la pantalla (búsqueda binaria: libros de 1000+ págs) ──
    let actual = 0, rafPag = 0, ocultar = 0;
    const paginaEn = (y: number) => {
      let lo = 0, hi = holders.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (holders[m].offsetTop <= y) lo = m; else hi = m - 1; }
      return lo + 1;
    };
    const marcar = () => {
      rafPag = 0;
      if (dead || !holders.length) return;
      const n = paginaEn(box.scrollTop + box.clientHeight / 2);
      if (n !== actual) { actual = n; pag.textContent = `${n} / ${holders.length}`; }
      pag.classList.add('on');
      clearTimeout(ocultar);
      ocultar = window.setTimeout(() => { pag.classList.remove('on'); guardarPagina(key, actual); paginaReciente(key, actual, holders.length); }, 1200);
    };
    const onScroll = () => { pump(); if (!rafPag) rafPag = requestAnimationFrame(marcar); };

    let ultimo = 0;
    const progreso = (p: number | null) => {
      if (dead) return;
      const ahora = performance.now();
      if (p != null && p < 1 && ahora - ultimo < 120) return; // sin re-render por cada trozo
      ultimo = ahora;
      setEstado('Descargando…'); setAvance(p);
    };
    abrirPdf(fuente, progreso).then(async (d) => {
      if (dead) { d.loadingTask.destroy(); return; }
      doc = d;
      const v = (await d.getPage(1)).getViewport({ scale: 1 });
      if (dead) return;
      const frag = document.createDocumentFragment();
      for (let i = 1; i <= d.numPages; i++) {
        const el = document.createElement('div');
        el.className = 'pdfv-page';
        el.dataset.n = String(i);
        el.style.aspectRatio = `${v.width} / ${v.height}`;
        holders.push(el);
        frag.appendChild(el);
      }
      col.appendChild(frag);
      setEstado(null);
      // Donde se quedó la última vez (la columna ya tiene su alto: las páginas guardan su proporción)
      const n0 = Math.min(paginaGuardada(key), d.numPages);
      paginaReciente(key, n0, d.numPages); // si es un libro reciente: ya se sabe cuántas páginas tiene
      if (n0 > 1) {
        box.scrollTop += holders[n0 - 1].getBoundingClientRect().top - box.getBoundingClientRect().top
          - parseFloat(getComputedStyle(box).paddingTop);
      }
      io = new IntersectionObserver((es) => {
        for (const e of es) {
          const n = Number((e.target as HTMLElement).dataset.n);
          if (e.isIntersecting) cerca.add(n);
          else { cerca.delete(n); soltar(n); }
        }
        pump();
      }, { root: box, rootMargin: '120% 0px' });
      holders.forEach((el) => io!.observe(el));
      if (n0 > 1) marcar();
    }).catch((e: unknown) => {
      if (dead) return;
      setEstado(null); setError(fallo(e, fuente));
    });

    // ── Zoom: la columna se ensancha y la página bajo los dedos se queda donde estaba ──
    const fijar = (z: number, fx: number, fy: number, cx: number, cy: number) => {
      z = Math.min(MAX_ZOOM, Math.max(1, z));
      if (z < 1.03) z = 1;
      const k = z / zoom;
      zoom = z;
      col.style.transform = col.style.transition = '';
      col.style.width = z === 1 ? '' : `${z * 100}%`;
      const r = col.getBoundingClientRect();
      box.scrollLeft += r.left + fx * k - cx;
      box.scrollTop += r.top + fy * k - cy;
      pump();
    };
    let pinch: { d0: number; fx: number; fy: number; cx: number; cy: number; s: number } | null = null;
    let tap: { x: number; y: number; t: number; moved: boolean } | null = null;
    let lastTap: { x: number; y: number; t: number } | null = null;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const r = col.getBoundingClientRect();
        pinch = { d0: dist(e.touches), fx: cx - r.left, fy: cy - r.top, cx, cy, s: 1 };
        col.style.transformOrigin = `${pinch.fx}px ${pinch.fy}px`;
        tap = null;
      } else if (e.touches.length === 1) {
        tap = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp, moved: false };
      }
    };
    const onMove = (e: TouchEvent) => {
      if (pinch && e.touches.length === 2) {
        e.preventDefault();
        pinch.s = Math.min(MAX_ZOOM, Math.max(0.7, zoom * dist(e.touches) / pinch.d0)) / zoom;
        col.style.transform = `scale(${pinch.s})`;
      } else if (tap && Math.hypot(e.touches[0].clientX - tap.x, e.touches[0].clientY - tap.y) > 10) tap.moved = true;
    };
    const onEnd = (e: TouchEvent) => {
      if (pinch && e.touches.length < 2) {
        const p = pinch; pinch = null;
        fijar(zoom * p.s, p.fx, p.fy, p.cx, p.cy);
        return;
      }
      if (!tap || tap.moved || e.timeStamp - tap.t > 300 || e.touches.length) { tap = null; return; }
      const t = { x: tap.x, y: tap.y, t: e.timeStamp };
      tap = null;
      // Doble toque: acerca ×2.5 donde tocaste, o regresa al ancho de la pantalla
      if (lastTap && t.t - lastTap.t < 320 && Math.hypot(t.x - lastTap.x, t.y - lastTap.y) < 30) {
        lastTap = null;
        e.preventDefault();
        const r = col.getBoundingClientRect();
        const fx = t.x - r.left, fy = t.y - r.top, z = zoom > 1.05 ? 1 : 2.5;
        col.style.transformOrigin = `${fx}px ${fy}px`;
        col.style.transition = 'transform .22s ease';
        col.style.transform = `scale(${z / zoom})`;
        setTimeout(() => { if (!dead) fijar(z, fx, fy, t.x, t.y); }, 220);
      } else lastTap = t;
    };
    box.addEventListener('touchstart', onStart, { passive: true });
    box.addEventListener('touchmove', onMove, { passive: false });
    box.addEventListener('touchend', onEnd);
    box.addEventListener('touchcancel', onEnd);
    box.addEventListener('scroll', onScroll, { passive: true });
    const onResize = () => pump();
    window.addEventListener('resize', onResize);

    return () => {
      dead = true;
      cancelAnimationFrame(rafPag); clearTimeout(ocultar);
      if (actual) { guardarPagina(key, actual); paginaReciente(key, actual, holders.length); }
      io?.disconnect();
      for (const n of [...hojas.keys()]) soltar(n);
      col.replaceChildren();
      doc?.loadingTask.destroy();
      box.removeEventListener('touchstart', onStart);
      box.removeEventListener('touchmove', onMove);
      box.removeEventListener('touchend', onEnd);
      box.removeEventListener('touchcancel', onEnd);
      box.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, intento]);

  return (
    <div className="pdfv-wrap">
      <div ref={scrollRef} className="pdfv-scroll">
        <div ref={colRef} className="pdfv-col" />
      </div>
      <span ref={pagRef} className="pdfv-pag" aria-hidden />
      {estado && (
        <div className="pdfv-msg" role="status">
          <p>{estado}</p>
          <span className={`pdfv-bar${avance == null ? ' indet' : ''}`}><i style={{ width: `${(avance ?? 0) * 100}%` }} /></span>
          {avance != null && <small>{Math.round(avance * 100)} %</small>}
        </div>
      )}
      {error && (
        <div className="pdfv-msg err" role="alert">
          <span className="pdfv-err-ico" aria-hidden>!</span>
          <p>{error.texto}</p>
          <div className="pdfv-acts">
            {error.reintentar && <button type="button" className="ss-btn ss-primary" onClick={() => setIntento((n) => n + 1)}>Reintentar</button>}
            {ext && <a className="ss-btn" href={ext.href} target="_blank" rel="noopener noreferrer">{ext.texto}</a>}
          </div>
        </div>
      )}
    </div>
  );
}

// Visor a pantalla completa: solo las páginas y, abajo, la barra de pestañas de la app
export default function PdfViewer({ fuente, active }: { fuente: PdfFuente | null; active: boolean }) {
  if (!fuente) return null;
  return createPortal(
    <div className={`pdfv${active ? '' : ' out'}`}>
      <PdfPages fuente={fuente} />
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
