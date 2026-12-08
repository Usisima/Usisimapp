import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSheet } from '../lib/sheet';
import {
  BLOQUES, SEMESTRES, addOptativa, bloqueDeSemestre, materiaImg, matches, ordinal, removeOptativa, useMaterias,
} from '../data/materias';
import { CloseIcon } from './Icons';

let lastSem = 2; // el semestre elegido la última vez

// Hoja para meter una optativa en uno de tus semestres. Primero va el bloque que toca a ese
// semestre. Tocar una ya añadida a ese semestre la quita; si está en otro, la mueve.
// semestre: abre con ese semestre elegido (p. ej. desde el hueco de un semestre vacío).
export default function AddOptativaSheet({ semestre, onClose }: { semestre?: number; onClose: () => void }) {
  const { close, sheetRef, headRef, className } = useSheet(onClose);
  const [sem, setSem] = useState(semestre ?? lastSem);
  const [q, setQ] = useState('');
  const { added, covers, custom } = useMaterias();
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => { lastSem = sem; bodyRef.current?.scrollTo({ top: 0 }); }, [sem]);

  const where = new Map(added.map((a) => [a.id, a.semestre]));
  const enSem = (n: number) => added.reduce((k, a) => k + (a.semestre === n ? 1 : 0), 0);
  const first = bloqueDeSemestre(sem);
  const bloques = [...BLOQUES].sort((a, b) => Number(b.key === first) - Number(a.key === first));
  const pick = (id: string) => {
    if (where.get(id) === sem) { removeOptativa(id); return; }
    addOptativa(id, sem);
    close();
  };

  const groups = bloques.map((b) => ({ b, list: b.materias.filter((m) => matches(m, q)) }));
  const total = groups.reduce((n, g) => n + g.list.length, 0);

  return createPortal(
    <div ref={sheetRef} className={className}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}><CloseIcon /></button>
        <b className="ss-title">Añadir optativa</b>
      </div>
      <div ref={bodyRef} className="ss-body">
        <p className="muted">¿A qué semestre?</p>
        <div className="ao-sems" role="radiogroup" aria-label="Semestre">
          {SEMESTRES.map(({ semestre: n }) => {
            const k = enSem(n);
            return (
              <button key={n} type="button" role="radio" aria-checked={n === sem}
                aria-label={`${ordinal(n)} semestre${k ? `, ${k} optativa${k === 1 ? '' : 's'}` : ''}`}
                className={n === sem ? 'chip active' : 'chip'} onClick={() => setSem(n)}>
                {ordinal(n)}
                {k > 0 && <i className="ao-count" aria-hidden>{k}</i>}
              </button>
            );
          })}
        </div>
        <input className="ss-q" type="search" placeholder="Busca una optativa o su clave" value={q}
          onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" />
        <div className="ss-results">
          {total === 0 && <p className="muted ao-empty">Ninguna optativa coincide con “{q.trim()}”</p>}
          {groups.map(({ b, list }) => list.length > 0 && (
            <section key={b.key} className="ao-bloque">
              <h3>{b.label} <small>{b.key === first ? `· recomendado para ${ordinal(sem)}` : `· ${b.semLabel}`}</small></h3>
              {list.map((m) => {
                const s = where.get(m.id);
                return (
                  <button key={m.id} className={s === sem ? 'ss-song in-sem' : 'ss-song'} type="button" onClick={() => pick(m.id)}>
                    <img src={materiaImg(m, covers, custom)} alt="" loading="lazy" decoding="async" />
                    <span><b>{m.name}</b><small>{m.creditos} créditos{m.clave ? ` · ${m.clave}` : ''}</small></span>
                    <i className={s === sem ? 'ao-tag on' : s === undefined ? 'ao-tag' : 'ao-tag move'}>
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
