import { useState } from 'react';
import {
  DIAS, avanceSemestre, borrarClase, borrarPendiente, diasEntre, guardarClase, guardarPendiente, setSemestre, uid,
  type Clase, type Pendiente, type SemestreFechas, type TipoPendiente,
} from '../../data/calendario';
import { Campo, Hoja, MateriaSelect } from './piezas';

// Hojas para editar el calendario: una tarea o examen, una clase del horario y las fechas del semestre.

/** Nueva (sin «inicial») o editar una tarea / examen. Al crear, «fecha», «tipo» y «materiaId» la
 *  rellenan de antemano. Se puede montar desde cualquier página (Inicio, materia): va en un portal. */
export function PendienteSheet({ inicial, fecha, tipo = 'tarea', materiaId, onClose }: {
  inicial?: Pendiente; fecha?: string;
  tipo?: TipoPendiente;      // tipo inicial al crear
  materiaId?: string;        // materia preelegida al crear
  onClose: () => void;
}) {
  const [p, setP] = useState<Pendiente>(inicial ?? {
    id: uid(), tipo, titulo: '', hecha: false, ...(fecha ? { fecha } : {}), ...(materiaId ? { materiaId } : {}),
  });
  const [borrar, setBorrar] = useState(false);
  const set = (x: Partial<Pendiente>) => setP((v) => ({ ...v, ...x }));
  const ok = !!p.titulo.trim();
  return (
    <Hoja titulo={inicial ? (p.tipo === 'examen' ? 'Editar examen' : 'Editar tarea') : p.tipo === 'examen' ? 'Nuevo examen' : 'Nueva tarea'}
      onClose={onClose} puedeGuardar={ok} onSave={(close) => { if (ok) { guardarPendiente(p); close(); } }}>
      {(close) => (
        <>
          <div className="chips cal-tipos" role="radiogroup" aria-label="Tipo">
            {(['tarea', 'examen'] as TipoPendiente[]).map((t) => (
              <button key={t} type="button" role="radio" aria-checked={p.tipo === t} className={p.tipo === t ? 'chip active' : 'chip'}
                onClick={() => set({ tipo: t })}>{t === 'tarea' ? 'Tarea' : 'Examen'}</button>
            ))}
          </div>
          <Campo label="Nombre">
            <input className="ss-q" value={p.titulo} maxLength={120} autoComplete="off" enterKeyHint="done"
              placeholder={p.tipo === 'examen' ? 'p. ej. Primer parcial' : 'p. ej. Lista de ejercicios 3'}
              onChange={(e) => set({ titulo: e.target.value })} />
          </Campo>
          <Campo label="Materia (opcional)">
            <MateriaSelect value={p.materiaId ?? ''} onChange={(id) => set({ materiaId: id || undefined })} />
          </Campo>
          <div className="cal-row2">
            <Campo label="Fecha">
              <input className="ss-q" type="date" value={p.fecha ?? ''} onChange={(e) => set({ fecha: e.target.value || undefined })} />
            </Campo>
            <Campo label="Hora">
              <input className="ss-q" type="time" value={p.hora ?? ''} onChange={(e) => set({ hora: e.target.value || undefined })} />
            </Campo>
          </div>
          <Campo label="Lugar (opcional)">
            <input className="ss-q" value={p.lugar ?? ''} maxLength={60} autoComplete="off" enterKeyHint="done"
              placeholder={p.tipo === 'examen' ? 'p. ej. Aula 204' : 'p. ej. Entregar en clase, Classroom…'}
              onChange={(e) => set({ lugar: e.target.value || undefined })} />
          </Campo>
          <Campo label="Notas">
            <textarea className="ss-q" rows={3} value={p.nota ?? ''} maxLength={600} placeholder={p.tipo === 'examen' ? 'Temas que entran, qué llevar…' : 'Ejercicios, material, cómo entregarla…'}
              onChange={(e) => set({ nota: e.target.value || undefined })} />
          </Campo>
          {inicial && (
            <div className="cal-actions">
              <button type="button" className="ss-btn" onClick={() => { guardarPendiente({ ...p, hecha: !p.hecha }); close(); }}>
                {p.hecha ? 'Marcar pendiente' : 'Marcar hecha'}
              </button>
              {borrar ? (
                <span className="cal-confirm">
                  <button type="button" className="ss-btn" onClick={() => setBorrar(false)}>Cancelar</button>
                  <button type="button" className="ss-btn cal-danger" onClick={() => { borrarPendiente(p.id); close(); }}>Borrar</button>
                </span>
              ) : <button type="button" className="ss-btn cal-danger-ghost" onClick={() => setBorrar(true)}>Borrar</button>}
            </div>
          )}
        </>
      )}
    </Hoja>
  );
}

/** Nueva (sin «inicial») o editar una clase del horario. */
export function ClaseSheet({ inicial, dia, onClose }: { inicial?: Clase; dia?: number; onClose: () => void }) {
  const [c, setC] = useState<Clase>(inicial ?? { id: uid(), dia: dia ?? 0, inicio: '09:00', fin: '11:00' });
  const set = (x: Partial<Clase>) => setC((v) => ({ ...v, ...x }));
  const ok = (!!c.materiaId || !!c.nombre?.trim()) && !!c.inicio && !!c.fin && c.fin > c.inicio;
  return (
    <Hoja titulo={inicial ? 'Editar clase' : 'Nueva clase'} onClose={onClose} puedeGuardar={ok}
      onSave={(close) => { if (ok) { guardarClase(c); close(); } }}>
      {(close) => (
        <>
          <Campo label="Materia">
            <MateriaSelect value={c.materiaId ?? ''} vacio="Otra (escribe el nombre)" onChange={(id) => set({ materiaId: id || undefined })} />
          </Campo>
          {!c.materiaId && (
            <Campo label="Nombre">
              <input className="ss-q" value={c.nombre ?? ''} maxLength={80} placeholder="p. ej. Inglés, laboratorio…"
                onChange={(e) => set({ nombre: e.target.value })} />
            </Campo>
          )}
          <Campo label="Día">
            <div className="cal-dias" role="radiogroup" aria-label="Día">
              {DIAS.map((d, i) => (
                <button key={d} type="button" role="radio" aria-checked={c.dia === i} aria-label={d}
                  className={c.dia === i ? 'chip active' : 'chip'} onClick={() => set({ dia: i })}>{d.slice(0, 2)}</button>
              ))}
            </div>
          </Campo>
          <div className="cal-row2">
            <Campo label="Empieza">
              <input className="ss-q" type="time" value={c.inicio} onChange={(e) => set({ inicio: e.target.value })} />
            </Campo>
            <Campo label="Termina">
              <input className="ss-q" type="time" value={c.fin} onChange={(e) => set({ fin: e.target.value })} />
            </Campo>
          </div>
          {c.fin <= c.inicio && <p className="cal-warn">La clase debe terminar después de empezar.</p>}
          <Campo label="Salón (opcional)">
            <input className="ss-q" value={c.lugar ?? ''} maxLength={60} placeholder="p. ej. Aula 204"
              onChange={(e) => set({ lugar: e.target.value })} />
          </Campo>
          {inicial && (
            <div className="cal-actions">
              <button type="button" className="ss-btn cal-danger-ghost" onClick={() => { borrarClase(c.id); close(); }}>Quitar del horario</button>
            </div>
          )}
        </>
      )}
    </Hoja>
  );
}

/** Fechas de inicio y fin del semestre. */
export function SemestreSheet({ inicial, onClose }: { inicial: SemestreFechas; onClose: () => void }) {
  const [s, setS] = useState(inicial);
  const ok = !!s.inicio && !!s.fin && diasEntre(s.inicio, s.fin) >= 1;
  const a = ok ? avanceSemestre(s) : null;
  return (
    <Hoja titulo="Fechas del semestre" onClose={onClose} puedeGuardar={ok}
      onSave={(close) => { if (setSemestre(s)) close(); }}>
      {() => (
        <>
          <div className="cal-row2">
            <Campo label="Inicio">
              <input className="ss-q" type="date" value={s.inicio} onChange={(e) => setS((v) => ({ ...v, inicio: e.target.value }))} />
            </Campo>
            <Campo label="Fin">
              <input className="ss-q" type="date" value={s.fin} onChange={(e) => setS((v) => ({ ...v, fin: e.target.value }))} />
            </Campo>
          </div>
          {ok && a ? (
            <p className="muted">{a.total} días de semestre ({Math.round(a.total / 7)} semanas).</p>
          ) : <p className="cal-warn">El fin debe ser después del inicio.</p>}
        </>
      )}
    </Hoja>
  );
}
