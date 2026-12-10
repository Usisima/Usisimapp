import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { BLOQUES, bloqueDeSemestre, materiaColor, materiaImg, matches, ordinal, useMaterias } from '../../data/materias';
import { CloseIcon } from '../../components/Icons';
import SearchField from '../../components/SearchField';
import { useSheet } from '../../lib/sheet';
import { capaBv, rgb } from './comun';

// Hoja de la bienvenida para elegir la optativa que metiste en un semestre. Se carga aparte (lazy)
// y solo al tocar una casilla o el «+». Muestra primero el bloque que toca a ese semestre; los chips
// dejan ver otro bloque u «Otras». La búsqueda es solo dentro del bloque elegido.

export default function ElegirOptativa({ semestre, cambia, ocupadas, onElegir, onClose }: {
  semestre: number;
  /** Nombre de la optativa que se va a cambiar (si se abrió con «Cambiar por otra»). */
  cambia?: string;
  /** Optativas que ya están en el borrador: id → semestre. */
  ocupadas: Map<string, number>;
  onElegir: (id: string) => void;
  onClose: () => void;
}) {
  const hoja = useSheet(onClose);
  const recomendado = bloqueDeSemestre(semestre);
  const [bloque, setBloque] = useState(recomendado);
  const [q, setQ] = useState('');
  const { covers, custom } = useMaterias();
  const lista = useRef<HTMLDivElement>(null);

  useEffect(() => { lista.current?.scrollTo({ top: 0 }); }, [bloque]);

  const b = BLOQUES.find((x) => x.key === bloque) ?? BLOQUES[0];
  const visibles = b.materias.filter((m) => matches(m, q));
  const elegir = (id: string) => { onElegir(id); hoja.close(); };

  return createPortal(
    <div ref={hoja.sheetRef} className={`${hoja.className} bv-hoja bv-hoja-opt`} role="dialog" aria-label="Elegir optativa">
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">{cambia ? 'Cambiar optativa' : `Optativa de ${ordinal(semestre)} semestre`}</b>
      </div>
      <div ref={lista} className="ss-body bv-hoja-body">
        <p className="muted bv-hoja-msg">
          {cambia ? <>En lugar de <b>{cambia}</b>. </> : null}
          Elige la optativa que metiste. Puedes cambiarla después.
        </p>
        <div className="chips bv-opt-bloques" role="radiogroup" aria-label="Bloque">
          {BLOQUES.map((x) => (
            <button key={x.key} type="button" role="radio" aria-checked={x.key === bloque}
              className={x.key === bloque ? 'chip active' : 'chip'} onClick={() => setBloque(x.key)}>
              {x.label}
            </button>
          ))}
        </div>
        <small className="muted bv-opt-nota">
          {b.key === recomendado ? `El que toca a ${ordinal(semestre)} semestre` : b.semLabel}
        </small>
        <SearchField value={q} onChange={setQ} placeholder={`Busca en ${b.label}`} className="bv-opt-buscar" />
        <div className="ss-results bv-opt-lista">
          {visibles.length === 0 && <p className="muted bv-opt-vacio">Ninguna optativa de {b.label} coincide con “{q.trim()}”</p>}
          {visibles.map((m) => {
            const en = ocupadas.get(m.id);
            const aqui = en === semestre;
            return (
              <button key={m.id} type="button" className={aqui ? 'ss-song bv-opt-item in-sem' : 'ss-song bv-opt-item'}
                disabled={aqui} onClick={() => elegir(m.id)}
                style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
                <span className="disco-tinte bv-opt-disco"><img src={materiaImg(m, covers, custom)} alt="" loading="lazy" decoding="async" /></span>
                <span><b>{m.name}</b><small>{m.creditos} créditos{m.clave ? ` · ${m.clave}` : ''}</small></span>
                <i className={aqui ? 'ao-tag on' : en === undefined ? 'ao-tag' : 'ao-tag move'}>
                  {aqui ? 'Ya está' : en === undefined ? 'Elegir' : `En ${ordinal(en)} · Mover`}
                </i>
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    capaBv(),
  );
}
