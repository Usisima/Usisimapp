import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import { DISC_COLORS, DISC_ORDER, discImg } from '../data/discos';
import { defaultDisc, discOf, misMaterias, setCover, setCustomCover, useMaterias, type Materia } from '../data/materias';
import { makeCustomCover } from '../lib/customCover';

// Elegir la portada de una materia (como el selector de íconos de Ukishima): las 131 portadas;
// las que ya usa otra de tus materias salen oscurecidas con su nombre. Se puede repetir portada.
export default function CoverPickerSheet({ materia, onClose }: { materia: Materia; onClose: () => void }) {
  const [shown, setShown] = useState(false);
  const { covers, custom } = useMaterias();
  const own = custom[materia.id];
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const cur = own ? -1 : discOf(materia, covers);
  const plan = defaultDisc(materia);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    gridRef.current?.querySelector('.cp-cell.cur')?.scrollIntoView({ block: 'center' });
    return () => cancelAnimationFrame(raf);
  }, []);

  const close = () => { setShown(false); setTimeout(onClose, 300); };
  useBackHandler(true, close);
  useDrag(headRef, {
    axis: 'y',
    onMove: (d) => {
      const el = sheetRef.current!;
      el.style.transition = 'none';
      el.style.transform = `translateY(${Math.max(0, d)}px)`;
    },
    onEnd: (d, v) => {
      const el = sheetRef.current!;
      el.style.transition = el.style.transform = '';
      if (d > 120 || v > 0.6) close();
    },
  });

  const owners = new Map<number, string[]>();
  misMaterias().forEach((m) => {
    if (m.id === materia.id) return;
    const d = discOf(m, covers);
    owners.set(d, [...(owners.get(d) ?? []), m.name]);
  });

  const pick = (d: number) => { setCover(materia.id, d === plan ? null : d); close(); };
  // Foto de la galería → recortada como disco dentro de la caja transparente
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try { setCustomCover(materia.id, await makeCustomCover(f)); close(); }
    catch { alert('No se pudo usar esa imagen.'); }
    finally { setBusy(false); }
  };

  return createPortal(
    <div ref={sheetRef} className={shown ? 'songs-sheet in' : 'songs-sheet'}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}>✕</button>
        <b className="ss-title">Portada · {materia.name}</b>
        {(own || cur !== plan) && <button className="ss-btn" type="button" onClick={() => pick(plan)}>Restablecer</button>}
      </div>
      <div className="ss-body">
        <p className="muted">Toca una portada para asignarla, o usa una foto tuya. Las oscurecidas ya las usa otra de tus materias.</p>
        <input ref={fileRef} type="file" accept="image/*" hidden
          onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <div ref={gridRef} className="cp-grid">
          {own && (
            <button type="button" className="cp-cell cur" style={{ '--c': own.color } as CSSProperties} onClick={close}>
              <img src={own.src} alt="" />
              <span className="cp-id">tu foto</span>
            </button>
          )}
          <button type="button" className="cp-cell cp-photo" disabled={busy} onClick={() => fileRef.current?.click()}>
            <img src={`${import.meta.env.BASE_URL}discos/cd-clear.webp`} alt="" />
            <span className="cp-plus">{busy ? '…' : '+'}</span>
            <span className="cp-id">{own ? 'otra foto' : 'tu foto'}</span>
          </button>
          {/* d0 (la caja vacía) no se elige: es la portada de las materias que no tienen una */}
          {DISC_ORDER.filter((d) => d).map((d) => {
            const own = owners.get(d);
            return (
              <button key={d} type="button" onClick={() => pick(d)}
                className={`cp-cell${d === cur ? ' cur' : ''}${own ? ' occ' : ''}`}
                style={{ '--c': DISC_COLORS[d] } as CSSProperties}>
                <img src={discImg(d)} alt="" loading="lazy" decoding="async" />
                <span className="cp-id">{d}{d === plan ? ' · plan' : ''}</span>
                {own && <span className="cp-owner">{own[0]}{own.length > 1 ? ` +${own.length - 1}` : ''}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}
