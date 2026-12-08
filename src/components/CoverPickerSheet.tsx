import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useSheet } from '../lib/sheet';
import { DISC_COLORS, DISC_ORDER, discImg } from '../data/discos';
import { defaultDisc, discOf, misMaterias, setCover, setCustomCover, useMaterias, type Materia } from '../data/materias';
import { makeCustomCover } from '../lib/customCover';
import { CloseIcon } from './Icons';

// Elegir la portada de una materia (como el selector de íconos de Ukishima): las 131 portadas;
// las que ya usa otra de tus materias salen oscurecidas con su nombre. Se puede repetir portada.
export default function CoverPickerSheet({ materia, onClose }: { materia: Materia; onClose: () => void }) {
  const { close, sheetRef, headRef, className } = useSheet(onClose);
  const { covers, custom } = useMaterias();
  const own = custom[materia.id];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const cur = own ? -1 : discOf(materia, covers);
  const plan = defaultDisc(materia);

  // La portada actual, centrada al abrir. Se desplaza solo la hoja: scrollIntoView también movería
  // los contenedores de la app que hay detrás.
  useLayoutEffect(() => {
    const body = bodyRef.current, cell = body?.querySelector<HTMLElement>('.cp-cell.cur');
    if (!body || !cell) return;
    const b = body.getBoundingClientRect(), c = cell.getBoundingClientRect();
    if (c.bottom > b.bottom) body.scrollTop += c.top - b.top - (b.height - c.height) / 2;
  }, []);

  // Discos que ya usan tus otras materias (las que tienen foto propia no ocupan ningún disco)
  const owners = new Map<number, string[]>();
  misMaterias().forEach((m) => {
    if (m.id === materia.id || custom[m.id]) return;
    const d = discOf(m, covers);
    owners.set(d, [...(owners.get(d) ?? []), m.name]);
  });

  const pick = (d: number) => {
    if (d !== cur) setCover(materia.id, d === plan ? null : d);
    close();
  };
  // Foto de la galería → recortada como disco dentro de la caja transparente
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setError(false);
    try { setCustomCover(materia.id, await makeCustomCover(f)); close(); }
    catch { setError(true); }
    finally { setBusy(false); }
  };

  return createPortal(
    <div ref={sheetRef} className={className}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}><CloseIcon /></button>
        <b className="ss-title">Portada · {materia.name}</b>
        {(own || cur !== plan) && <button className="ss-btn" type="button" onClick={() => pick(plan)}>Restablecer</button>}
      </div>
      <div ref={bodyRef} className="ss-body">
        <p className="muted">Toca una portada para asignarla, o usa una foto tuya. Las oscurecidas ya las usa otra de tus materias.</p>
        {error && <p className="cp-error" role="alert">No se pudo usar esa imagen. Prueba con otra foto.</p>}
        <input ref={fileRef} type="file" accept="image/*" hidden
          onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="cp-grid">
          {own && (
            <button type="button" className="cp-cell cur" style={{ '--c': own.color } as CSSProperties}
              aria-label="Tu foto (actual)" onClick={close}>
              <img src={own.src} alt="" />
              <span className="cp-id">tu foto</span>
            </button>
          )}
          <button type="button" className={busy ? 'cp-cell cp-photo busy' : 'cp-cell cp-photo'} disabled={busy}
            aria-label={own ? 'Usar otra foto' : 'Usar una foto tuya'} onClick={() => fileRef.current?.click()}>
            <img src={`${import.meta.env.BASE_URL}discos/cd-clear.webp`} alt="" />
            <span className="cp-plus">{busy ? '…' : '+'}</span>
            <span className="cp-id">{own ? 'otra foto' : 'tu foto'}</span>
          </button>
          {/* d0 (la caja vacía) no se elige: es la portada de las materias que no tienen una */}
          {DISC_ORDER.filter((d) => d).map((d) => {
            const users = owners.get(d);
            return (
              <button key={d} type="button" onClick={() => pick(d)}
                className={`cp-cell${d === cur ? ' cur' : ''}${users ? ' occ' : ''}`}
                aria-label={`Disco ${d}${d === plan ? ', el del plan' : ''}${users ? `, lo usa ${users.join(', ')}` : ''}`}
                aria-current={d === cur || undefined}
                style={{ '--c': DISC_COLORS[d] } as CSSProperties}>
                <img src={discImg(d)} alt="" loading="lazy" decoding="async" />
                <span className="cp-id">{d}{d === plan ? ' · plan' : ''}</span>
                {users && <span className="cp-owner">{users[0]}{users.length > 1 ? ` +${users.length - 1}` : ''}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}
