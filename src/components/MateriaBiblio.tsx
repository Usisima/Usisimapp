import { useRef, useState } from 'react';
import type { Temario } from '../data/temarioCarga';
import { fuenteIncluida, libro, type Libro } from '../data/libros';
import { openPdf, type PdfFuente } from '../lib/pdf';
import { useVinculados } from '../lib/pdfStore';
import BookCover from './BookCover';
import BookSheet from './BookSheet';

interface Item { b: Libro; caps?: string[] }

// PDF del libro: el vinculado desde el teléfono tiene prioridad sobre el incluido en la app
const fuente = (id: string, propios: string[]): PdfFuente | null =>
  propios.includes(id) ? { libro: id } : fuenteIncluida(id);

function Card({ it, pdf, onInfo }: { it: Item; pdf: PdfFuente | null; onInfo: () => void }) {
  // Mantener presionado medio segundo abre la ficha (y el click de después se ignora)
  const press = useRef<{ t: number; x: number; y: number; largo: boolean } | null>(null);
  const soltar = () => { if (press.current) clearTimeout(press.current.t); };
  return (
    // Con PDF: tocar lo abre; sin PDF (o manteniendo presionado): la ficha del libro
    <button type="button" className="bk-card"
      onPointerDown={(e) => {
        soltar();
        const p = { x: e.clientX, y: e.clientY, largo: false, t: 0 };
        p.t = window.setTimeout(() => { p.largo = true; onInfo(); }, 500);
        press.current = p;
      }}
      onPointerMove={(e) => { const p = press.current; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) soltar(); }}
      onPointerUp={soltar} onPointerCancel={soltar}
      onClick={() => { if (press.current?.largo) return; if (pdf) openPdf(pdf); else onInfo(); }}
      onContextMenu={(e) => e.preventDefault()}>
      <BookCover b={it.b} pdf={pdf} />
      <b className="bk-name">{it.b.titulo}</b>
      {it.b.autor && <span className="bk-auth">{it.b.autor}</span>}
    </button>
  );
}

// Bibliografía oficial como estante de portadas: básica (con los temas que cubre cada libro,
// en su ficha) y complementaria
export default function MateriaBiblio({ t }: { t: Temario | null | undefined }) {
  const { vinculados } = useVinculados();
  const [abierto, setAbierto] = useState<Item | null>(null);
  const root = useRef<HTMLDivElement>(null);
  if (t === undefined) return <p className="empty">Cargando…</p>;
  if (!t?.b?.length && !t?.c?.length) return <p className="empty mp-none">Aún no tenemos la bibliografía de esta materia.</p>;
  const basica: Item[] = (t.b ?? []).map((x) => ({ b: libro(x.r), caps: x.c }));
  const compl: Item[] = (t.c ?? []).map((r) => ({ b: libro(r) }));
  const grid = (xs: Item[]) => (
    <div className="bk-grid">
      {xs.map((it) => <Card key={it.b.r} it={it} pdf={fuente(it.b.id, vinculados)} onInfo={() => setAbierto(it)} />)}
    </div>
  );
  return (
    <div className="mb-biblio" ref={root}>
      {basica.length > 0 && (
        <section>
          <h3 className="mp-h3">Básica <small>{basica.length}</small></h3>
          {grid(basica)}
        </section>
      )}
      {compl.length > 0 && (
        <section>
          <h3 className="mp-h3">Complementaria <small>{compl.length}</small></h3>
          {grid(compl)}
        </section>
      )}
      <p className="bk-hint">Toca un libro para ver su ficha y vincular su PDF; los que ya tienen PDF se abren al tocarlos (mantenlos presionados para ver su ficha).</p>
      {abierto && (
        <BookSheet b={abierto.b} caps={abierto.caps} pdf={fuente(abierto.b.id, vinculados)}
          propio={vinculados.includes(abierto.b.id)} onClose={() => setAbierto(null)}
          color={root.current ? getComputedStyle(root.current).getPropertyValue('--c') : ''} />
      )}
    </div>
  );
}
