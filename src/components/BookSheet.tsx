import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import BookCover from './BookCover';
import { useBackHandler } from '../lib/back';
import { portadaPdf, type PdfFuente } from '../lib/pdf';
import { leerLibro } from '../lib/librosRecientes';
import { borrarDescargado, desvincularPdf, pesoDescargado, useVinculados, vincularPdf } from '../lib/pdfStore';
import { verEnDrive, type Libro } from '../data/libros';
import { useLibrosDrive } from '../data/librosDrive';

const mb = (n: number) => `${(n / 1048576).toFixed(n >= 10 * 1048576 ? 0 : 1)} MB`;

// Ficha de un libro de la bibliografía: portada grande, datos, temas que cubre y su PDF
// (leerlo, vincular uno del teléfono o quitarlo; el de Drive dice si ya está guardado y se puede borrar)
// color: el de la materia (la hoja se abre fuera de su página y no lo hereda)
// materiaId: para apuntar el libro en los recientes al leerlo («Seguir leyendo» de Inicio)
export default function BookSheet({ b, caps, pdf, propio, color, materiaId, onClose }: {
  b: Libro; caps?: string[]; pdf: PdfFuente | null; propio: boolean; color: string; materiaId?: string; onClose: () => void;
}) {
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const drive = pdf && 'drive' in pdf ? pdf.drive : null;
  const { version } = useVinculados(); // sube al guardar o borrar una descarga
  const { estado: carpeta } = useLibrosDrive();
  const vinculo = drive ? carpeta.libros[b.id] : undefined;
  const [peso, setPeso] = useState(0); // del PDF de Drive guardado en el teléfono
  useEffect(() => {
    if (!drive) return;
    let dead = false;
    pesoDescargado(drive).then((n) => { if (!dead) setPeso(n); });
    return () => { dead = true; };
  }, [drive, version]);
  useEffect(() => { const raf = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(raf); }, []);
  const close = () => { setShown(false); setTimeout(onClose, 280); };
  useBackHandler(true, close);

  const vincular = async (f: File | undefined) => {
    if (!f) return;
    if (f.type && f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) { setError('Elige un archivo PDF.'); return; }
    setBusy(true); setError('');
    try {
      await vincularPdf(b.id, f);
      await portadaPdf(b.id, { libro: b.id });
    } catch {
      setError('No se pudo guardar el PDF (¿falta espacio?).');
    } finally { setBusy(false); }
  };

  // Quitar el PDF propio o la descarga de Drive (con confirmación); si falla, se avisa
  const quitar = async (pregunta: string, f: () => Promise<unknown>) => {
    if (!confirm(pregunta)) return;
    setBusy(true); setError('');
    try { await f(); } catch { setError('No se pudo borrar. Inténtalo de nuevo.'); } finally { setBusy(false); }
  };

  const leer = () => { if (pdf) { onClose(); leerLibro(pdf, b, materiaId); } };

  return createPortal(
    <div className={`bk-sheet-wrap${shown ? ' in' : ''}`} style={{ '--c': color || undefined } as CSSProperties} onClick={close}>
      <div className="bk-sheet" role="dialog" aria-label={b.titulo} onClick={(e) => e.stopPropagation()}>
        <span className="bk-grab" aria-hidden />
        <div className="bk-sheet-top">
          <BookCover b={b} pdf={pdf} big />
          <div className="bk-sheet-info">
            <b>{b.titulo}</b>
            {b.autor && <span>{b.autor}</span>}
            {b.resto && <small>{b.resto}</small>}
          </div>
        </div>
        {caps && caps.length > 0 && <div className="mb-caps">{caps.map((c) => <i key={c}>{c}</i>)}</div>}
        <div className="bk-sheet-acts">
          {pdf && <button type="button" className="ss-btn ss-primary" onClick={leer}>Leer</button>}
          {!propio && (
            <button type="button" className={`ss-btn${pdf ? '' : ' ss-primary'}`} disabled={busy} onClick={() => input.current?.click()}>
              {busy ? 'Guardando…' : pdf ? 'Usar mi PDF' : 'Vincular PDF'}
            </button>
          )}
          {propio && (
            <button type="button" className="ss-btn" disabled={busy} onClick={() => quitar('¿Quitar el PDF de este libro del teléfono?', () => desvincularPdf(b.id))}>
              Quitar PDF
            </button>
          )}
        </div>
        {propio && <p className="bk-origen">PDF elegido desde este teléfono.</p>}
        {vinculo && (
          <p className="bk-origen">
            De la carpeta de Drive{carpeta.carpeta?.titulo ? ` «${carpeta.carpeta.titulo}»` : ''}
            {vinculo.nombre && <small>{vinculo.nombre}{vinculo.manual ? ' · elegido a mano' : ''}</small>}
          </p>
        )}
        {!pdf && <p className="bk-hint">Elige el PDF de este libro desde tu teléfono: se guarda una copia en la app para leerlo sin conexión.</p>}
        {drive && (
          <div className={`bk-saved${peso ? ' on' : ''}`}>
            <span>{peso ? `Guardado en el teléfono · ${mb(peso)}. Se lee sin conexión.` : 'Se descarga de Google Drive la primera vez que lo abras; después se lee sin conexión.'}</span>
            <a href={verEnDrive(drive)} target="_blank" rel="noopener noreferrer">Abrir en Drive</a>
            {peso > 0 && (
              <button type="button" disabled={busy} onClick={() => quitar('¿Borrar la descarga de este libro? Podrás volver a descargarlo.', () => borrarDescargado(drive))}>
                Borrar
              </button>
            )}
          </div>
        )}
        {error && <p className="av-warn">{error}</p>}
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { vincular(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
