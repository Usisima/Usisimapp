import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import BookCover from './BookCover';
import { useBackHandler } from '../lib/back';
import { openPdf, portadaPdf, type PdfFuente } from '../lib/pdf';
import { desvincularPdf, vincularPdf } from '../lib/pdfStore';
import type { Libro } from '../data/libros';

// Ficha de un libro de la bibliografía: portada grande, datos, temas que cubre y su PDF
// (leerlo, vincular uno del teléfono o quitarlo)
// color: el de la materia (la hoja se abre fuera de su página y no lo hereda)
export default function BookSheet({ b, caps, pdf, propio, color, onClose }: {
  b: Libro; caps?: string[]; pdf: PdfFuente | null; propio: boolean; color: string; onClose: () => void;
}) {
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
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

  const leer = () => { if (pdf) { onClose(); openPdf(pdf); } };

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
            <button type="button" className="ss-btn" disabled={busy} onClick={() => { if (confirm('¿Quitar el PDF de este libro del teléfono?')) desvincularPdf(b.id); }}>
              Quitar PDF
            </button>
          )}
        </div>
        {!pdf && <p className="bk-hint">Elige el PDF de este libro desde tu teléfono: se guarda una copia en la app para leerlo sin conexión.</p>}
        {error && <p className="av-warn">{error}</p>}
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { vincular(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
