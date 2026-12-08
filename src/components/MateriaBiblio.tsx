import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Temario } from '../data/temarioCarga';
import { libro, type Libro } from '../data/libros';
import { fuenteDrive, useLibrosDrive } from '../data/librosDrive';
import type { PdfFuente } from '../lib/pdf';
import { useVinculados } from '../lib/pdfStore';
import { leerLibro, useLibrosRecientes } from '../lib/librosRecientes';
import BookCover from './BookCover';
import BookSheet from './BookSheet';
import LibrosDriveSheet from './LibrosDriveSheet';

interface Item { b: Libro; caps?: string[] }

// PDF del libro: el vinculado desde el teléfono tiene prioridad sobre el de la carpeta de Drive
const fuente = (id: string, propios: string[]): PdfFuente | null =>
  propios.includes(id) ? { libro: id } : fuenteDrive(id);

function Card({ it, pdf, pagina, onInfo, onLeer }: {
  it: Item; pdf: PdfFuente | null; pagina?: { n: number; total?: number }; onInfo: () => void; onLeer: () => void;
}) {
  // Mantener presionado medio segundo abre la ficha (y el click de después se ignora)
  const press = useRef<{ t: number; x: number; y: number; largo: boolean } | null>(null);
  const soltar = () => { if (press.current) clearTimeout(press.current.t); };
  useEffect(() => soltar, []);
  return (
    // Con PDF: tocar lo abre; sin PDF (o manteniendo presionado): la ficha del libro
    <button type="button" className={`bk-card${pdf ? ' con-pdf' : ''}`}
      onPointerDown={(e) => {
        soltar();
        const p = { x: e.clientX, y: e.clientY, largo: false, t: 0 };
        p.t = window.setTimeout(() => { p.largo = true; onInfo(); }, 500);
        press.current = p;
      }}
      onPointerMove={(e) => { const p = press.current; if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) soltar(); }}
      onPointerUp={soltar} onPointerCancel={soltar}
      onClick={() => { if (press.current?.largo) return; if (pdf) onLeer(); else onInfo(); }}
      onContextMenu={(e) => e.preventDefault()}>
      <span className="bk-cover-box">
        <BookCover b={it.b} pdf={pdf} />
        {/* Leído antes: en qué página se quedó, como una barrita bajo la portada */}
        {pdf && pagina && pagina.n > 1 && (
          <span className="bk-leido" style={{ '--p': pagina.total ? Math.min(1, pagina.n / pagina.total) : 0 } as CSSProperties}>
            <i />
          </span>
        )}
      </span>
      <b className="bk-name">{it.b.titulo}</b>
      {pdf && pagina && pagina.n > 1
        ? <span className="bk-auth bk-pag">Pág. {pagina.n}{pagina.total ? ` de ${pagina.total}` : ''}</span>
        : it.b.autor && <span className="bk-auth">{it.b.autor}</span>}
    </button>
  );
}

// Bibliografía oficial como estante de portadas: básica (con los temas que cubre cada libro,
// en su ficha) y complementaria. materiaId: para apuntar los libros que se abren en los recientes.
export default function MateriaBiblio({ t, materiaId }: { t: Temario | null | undefined; materiaId?: string }) {
  const { vinculados } = useVinculados();
  const { estado: drive } = useLibrosDrive(); // al vincular o sincronizar la carpeta, se vuelve a pintar
  const recientes = useLibrosRecientes();
  const [abierto, setAbierto] = useState<Item | null>(null);
  const [hojaDrive, setHojaDrive] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  // Mientras carga el temario: estante en gris con el tamaño de las portadas
  if (t === undefined) {
    return (
      <div className="mb-biblio" aria-busy="true" aria-label="Cargando bibliografía">
        <span className="bk-skel-drive" />
        <h3 className="mp-h3 bk-skel-h">&nbsp;</h3>
        <div className="bk-grid">{Array.from({ length: 6 }, (_, i) => <span key={i} className="bk-skel" />)}</div>
      </div>
    );
  }
  if (!t?.b?.length && !t?.c?.length) return <p className="empty mp-none">Aún no tenemos la bibliografía de esta materia.</p>;
  const basica: Item[] = (t.b ?? []).map((x) => ({ b: libro(x.r), caps: x.c }));
  const compl: Item[] = (t.c ?? []).map((r) => ({ b: libro(r) }));
  const todos = [...basica, ...compl];
  const conDrive = todos.filter((it) => drive.libros[it.b.id]).length;
  const conPdf = todos.filter((it) => fuente(it.b.id, vinculados)).length;
  const paginaDe = (id: string) => {
    const r = recientes.find((x) => x.libroId === id);
    return r ? { n: r.pagina, total: r.total } : undefined;
  };
  const grid = (xs: Item[]) => (
    <div className="bk-grid">
      {xs.map((it) => {
        const pdf = fuente(it.b.id, vinculados);
        return <Card key={it.b.r} it={it} pdf={pdf} pagina={paginaDe(it.b.id)} onInfo={() => setAbierto(it)}
          onLeer={() => { if (pdf) leerLibro(pdf, it.b, materiaId); }} />;
      })}
    </div>
  );
  return (
    <div className="mb-biblio" ref={root}>
      {drive.carpeta ? (
        <button type="button" className="bk-drive" onClick={() => setHojaDrive(true)}>
          <span className="bk-drive-ico" aria-hidden>{conDrive}<small>/{todos.length}</small></span>
          <span><b>Libros de Drive</b><small>{conDrive ? `${conDrive === 1 ? 'Un libro' : `${conDrive} libros`} de esta materia con PDF en tu carpeta` : 'Ningún libro de esta materia está en la carpeta'}</small></span>
          <i>Gestionar</i>
        </button>
      ) : (
        <button type="button" className="bk-drive aviso" onClick={() => setHojaDrive(true)}>
          <span className="bk-drive-ico" aria-hidden>PDF</span>
          <span><b>¿Te compartieron la carpeta de libros?</b><small>Vincula la carpeta de Google Drive y sus PDF se emparejan solos con esta bibliografía.</small></span>
          <i>Vincular</i>
        </button>
      )}
      {basica.length > 0 && (
        <section className="bk-shelf">
          <h3 className="mp-h3">Básica <small>{basica.length}</small></h3>
          {grid(basica)}
        </section>
      )}
      {compl.length > 0 && (
        <section className="bk-shelf">
          <h3 className="mp-h3">Complementaria <small>{compl.length}</small></h3>
          {grid(compl)}
        </section>
      )}
      <p className="bk-hint">
        {conPdf ? 'Toca un libro con la marca PDF para leerlo; mantenlo presionado para ver su ficha. ' : ''}
        Toca los demás para ver su ficha y vincular tu PDF.
      </p>
      {hojaDrive && <LibrosDriveSheet onClose={() => setHojaDrive(false)} />}
      {abierto && (
        <BookSheet b={abierto.b} caps={abierto.caps} pdf={fuente(abierto.b.id, vinculados)} materiaId={materiaId}
          propio={vinculados.includes(abierto.b.id)} onClose={() => setAbierto(null)}
          color={root.current ? getComputedStyle(root.current).getPropertyValue('--c') : ''} />
      )}
    </div>
  );
}
