import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons';
import { SEMESTRES, materiaById, materiaColor, materiaImg, ordinal, semestreDe, useMaterias, useMovidas, type Materia } from '../../data/materias';
import { diasEntre, hoyIso } from '../../data/calendario';
import { useSheet } from '../../lib/sheet';
import { rgb } from '../home/piezas';

// Piezas del calendario: la hoja con su cabecera, el selector de materia y textos de fechas.

/** «hoy», «mañana», «en 3 días», «ayer», «hace 4 días». */
export function cuando(fecha: string, hoy = hoyIso()) {
  const d = diasEntre(hoy, fecha);
  return d === 0 ? 'hoy' : d === 1 ? 'mañana' : d === -1 ? 'ayer' : d > 0 ? `en ${d} días` : `hace ${-d} días`;
}

/** Hoja de edición (.songs-sheet / .ss-*): cabecera arrastrable con cerrar, título y botón de guardar. */
export function Hoja({ titulo, onClose, onSave, puedeGuardar = true, children }: {
  titulo: string; onClose: () => void; onSave?: (close: () => void) => void; puedeGuardar?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const { close, sheetRef, headRef, className } = useSheet(onClose);
  return createPortal(
    <div ref={sheetRef} className={`${className} cal-sheet`}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}><CloseIcon /></button>
        <b className="ss-title">{titulo}</b>
        {onSave && <button className="ss-btn ss-primary" type="button" disabled={!puedeGuardar} onClick={() => onSave(close)}>Guardar</button>}
      </div>
      <div className="ss-body">{children(close)}</div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}

/** Campo con su etiqueta encima. */
export const Campo = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="cal-field"><span>{label}</span>{children}</label>
);

/** Tus materias (obligatorias por semestre y tus optativas) para elegir una; «» = ninguna. */
export function MateriaSelect({ value, onChange, vacio = 'Sin materia' }: { value: string; onChange: (id: string) => void; vacio?: string }) {
  const { added } = useMaterias();
  useMovidas(); // se vuelve a pintar cuando el usuario mueve una obligatoria de semestre
  // Obligatorias en el orden del plan; cada una va en el semestre donde la lleva el usuario
  const obligatorias = SEMESTRES.flatMap((s) => s.materias);
  const oblig = (s: number) => obligatorias.filter((m) => semestreDe(m.id) === s);
  const opt = (s: number) => added.filter((a) => a.semestre === s).map((a) => materiaById(a.id)).filter((m): m is Materia => !!m);
  // Una optativa añadida y luego quitada sigue saliendo si ya estaba elegida
  const huerfana = value && !SEMESTRES.some((s) => s.materias.some((m) => m.id === value)) && !added.some((a) => a.id === value)
    ? materiaById(value) : undefined;
  return (
    <select className="ss-q cal-select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{vacio}</option>
      {huerfana && <option value={huerfana.id}>{huerfana.name}</option>}
      {SEMESTRES.map((s) => (
        <optgroup key={s.semestre} label={`${ordinal(s.semestre)} semestre`}>
          {[...oblig(s.semestre), ...opt(s.semestre)].map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

/** Disco pequeño de la materia (o un punto gris sin materia). */
export function Disco({ id, onOpen }: { id?: string; onOpen?: (m: Materia) => void }) {
  const { covers, custom } = useMaterias();
  const m = id ? materiaById(id) : undefined;
  if (!m) return <i className="cal-disc none" aria-hidden />;
  const img = (
    <span className="disco-tinte cal-disc" style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
      <img src={materiaImg(m, covers, custom)} alt="" decoding="async" />
    </span>
  );
  return onOpen
    ? <button type="button" className="cal-disc-btn" aria-label={`Abrir ${m.name}`} onClick={() => onOpen(m)}>{img}</button>
    : img;
}
