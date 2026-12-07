import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import {
  BLOQUES, addOptativa, bloqueDeSemestre, materiaImg, matches, ordinal, removeOptativa, useMaterias,
} from '../data/materias';

const SEMS = [1, 2, 3, 4, 5, 6, 7, 8];
let lastSem = 2; // el semestre elegido la última vez

// Hoja para meter una optativa en uno de tus semestres. Primero va el bloque que toca a ese
// semestre. Tocar una ya añadida a ese semestre la quita; si está en otro, la mueve.
export default function AddOptativaSheet({ onClose }: { onClose: () => void }) {
  const [shown, setShown] = useState(false);
  const [sem, setSem] = useState(lastSem);
  const [q, setQ] = useState('');
  const { added, covers, custom } = useMaterias();
  const sheetRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  lastSem = sem;

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [sem]);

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

  const where = new Map(added.map((a) => [a.id, a.semestre]));
  const first = bloqueDeSemestre(sem);
  const bloques = [...BLOQUES].sort((a, b) => Number(b.key === first) - Number(a.key === first));
  const pick = (id: string) => {
    if (where.get(id) === sem) { removeOptativa(id); return; }
    addOptativa(id, sem);
    close();
  };

  let total = 0;
  const groups = bloques.map((b) => {
    const list = b.materias.filter((m) => matches(m, q));
    total += list.length;
    return { b, list };
  });

  return createPortal(
    <div ref={sheetRef} className={shown ? 'songs-sheet in' : 'songs-sheet'}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}>✕</button>
        <b className="ss-title">Añadir optativa</b>
      </div>
      <div ref={bodyRef} className="ss-body">
        <p className="muted">¿A qué semestre?</p>
        <div className="ao-sems">
          {SEMS.map((n) => (
            <button key={n} type="button" className={n === sem ? 'chip active' : 'chip'} onClick={() => setSem(n)}>{ordinal(n)}</button>
          ))}
        </div>
        <input className="ss-q" type="search" placeholder="Busca una optativa o su clave" value={q}
          onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        <div className="ss-results">
          {total === 0 && <p className="muted">Ninguna optativa coincide con “{q}”</p>}
          {groups.map(({ b, list }) => list.length > 0 && (
            <section key={b.key} className="ao-bloque">
              <h3>{b.label} <small>{b.key === first ? `· recomendado para ${ordinal(sem)}` : `· ${b.semLabel}`}</small></h3>
              {list.map((m) => {
                const s = where.get(m.id);
                return (
                  <button key={m.id} className="ss-song" type="button" onClick={() => pick(m.id)}>
                    <img src={materiaImg(m, covers, custom)} alt="" loading="lazy" decoding="async" />
                    <span><b>{m.name}</b><small>{m.creditos} créditos{m.clave ? ` · ${m.clave}` : ''}</small></span>
                    <i className={s === sem ? 'ao-tag on' : 'ao-tag'}>
                      {s === undefined ? 'Añadir' : s === sem ? 'Quitar' : `En ${ordinal(s)} · Mover`}
                    </i>
                  </button>
                );
              })}
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}
