import { useEffect, useState, type CSSProperties } from 'react';
import { BackIcon, CheckIcon, PencilIcon, PlusIcon } from '../components/Icons';
import {
  DIAS, avanceSemestre, deIso, fechaCorta, fechaLarga, hoyIso, nombreClase, ordenarPendientes, togglePendiente, useCalendario,
  type Clase, type Pendiente, type TipoPendiente,
} from '../data/calendario';
import { materiaById, materiaColor, useMaterias, type Materia } from '../data/materias';
import { goBack } from '../lib/back';
import { ClaseSheet, PendienteSheet, SemestreSheet } from './calendario/Hojas';
import Mes from './calendario/Mes';
import { Disco, cuando } from './calendario/piezas';

// Calendario: avance del semestre (fechas editables), vista de mes con lo que toca cada día, tareas
// y exámenes pendientes (ligados o no a una materia) y el horario semanal. Datos en data/calendario.ts.

type Filtro = 'todos' | 'tarea' | 'examen';
type Editando =
  | { k: 'pendiente'; p?: Pendiente; fecha?: string; tipo?: TipoPendiente }
  | { k: 'clase'; c?: Clase; dia?: number }
  | { k: 'semestre' };

const diaSemana = (fecha: string) => (deIso(fecha).getDay() + 6) % 7; // 0 = lunes

export default function Calendario({ active, onOpenMateria }: { active: boolean; onOpenMateria: (m: Materia) => void }) {
  const { semestre, pendientes, clases } = useCalendario();
  const [hoy, setHoy] = useState(hoyIso);
  const [sel, setSel] = useState(hoy);
  const [mes, setMes] = useState(() => new Date());
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [verHechas, setVerHechas] = useState(false);
  const [edit, setEdit] = useState<Editando | null>(null);

  // Al volver a la página (o pasada la medianoche con ella abierta) «hoy» se pone al día
  useEffect(() => {
    if (!active) return;
    const tick = () => setHoy((h) => { const n = hoyIso(); if (n !== h) setSel((s) => (s === h ? n : s)); return n; });
    tick();
    const t = setInterval(tick, 60000);
    return () => clearInterval(t);
  }, [active]);

  const a = avanceSemestre(semestre, hoy);
  const filtrados = pendientes.filter((p) => filtro === 'todos' || p.tipo === filtro);
  const abiertos = ordenarPendientes(filtrados.filter((p) => !p.hecha));
  const hechas = ordenarPendientes(filtrados.filter((p) => p.hecha)).reverse();
  const delDia = ordenarPendientes(pendientes.filter((p) => p.fecha === sel));
  const clasesDia = (d: number) => clases.filter((c) => c.dia === d).sort((x, y) => x.inicio.localeCompare(y.inicio));
  const diasConClase = DIAS.map((_, i) => i).filter((d) => clasesDia(d).length > 0);
  const hoyDia = diaSemana(hoy);

  return (
    <div className="page calendario">
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Calendario</h1>
      </header>

      {/* Avance del semestre */}
      <section className="cal-sem glass" style={{ '--pct': `${a.pct}%` } as CSSProperties}>
        <div className="cal-sem-top">
          <span>
            <small>Hoy</small>
            <b>{fechaLarga(hoy, true)}</b>
          </span>
          <button type="button" className="icon-btn" aria-label="Editar fechas del semestre" onClick={() => setEdit({ k: 'semestre' })}><PencilIcon /></button>
        </div>
        <div className="cal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.pct} aria-label="Avance del semestre"><i /></div>
        <div className="cal-sem-info">
          <b>{a.pct} %</b>
          <span>
            {a.antes ? `Empieza ${a.falta === 1 ? 'mañana' : `en ${a.falta} días`}`
              : a.termino ? 'El semestre terminó'
              : a.restantes === 0 ? 'Último día' : `Faltan ${a.restantes} día${a.restantes === 1 ? '' : 's'}`}
          </span>
        </div>
        <button type="button" className="cal-sem-fechas" onClick={() => setEdit({ k: 'semestre' })}>
          {fechaCorta(semestre.inicio)} – {fechaCorta(semestre.fin)} · {Math.round(a.total / 7)} semanas
        </button>
      </section>

      <Mes mes={mes} hoy={hoy} sel={sel} semestre={semestre} pendientes={pendientes} onMes={setMes} onSel={setSel} />

      {/* Lo del día elegido: sus clases (por día de la semana) y lo que vence ese día */}
      <section className="cal-dia">
        <div className="sec-head home-wall-head">
          <h2>{sel === hoy ? 'Hoy' : fechaLarga(sel, true).replace(/^./, (c) => c.toUpperCase())}</h2>
          <button type="button" className="icon-btn" aria-label="Añadir tarea o examen este día" onClick={() => setEdit({ k: 'pendiente', fecha: sel })}><PlusIcon /></button>
        </div>
        {clasesDia(diaSemana(sel)).length + delDia.length === 0 ? (
          <p className="quick-hint">Nada este día.</p>
        ) : (
          <div className="cal-list">
            {clasesDia(diaSemana(sel)).map((c) => <ClaseFila key={c.id} c={c} onEdit={() => setEdit({ k: 'clase', c })} onOpen={onOpenMateria} />)}
            {delDia.map((p) => <PendienteFila key={p.id} p={p} hoy={hoy} onEdit={() => setEdit({ k: 'pendiente', p })} onOpen={onOpenMateria} />)}
          </div>
        )}
      </section>

      {/* Tareas y exámenes */}
      <section>
        <div className="sec-head home-wall-head">
          <h2>Pendientes</h2>
          <button type="button" className="icon-btn" aria-label={filtro === 'examen' ? 'Añadir examen' : 'Añadir tarea o examen'}
            onClick={() => setEdit({ k: 'pendiente', tipo: filtro === 'examen' ? 'examen' : 'tarea' })}><PlusIcon /></button>
        </div>
        <div className="chips cal-filtros" role="tablist">
          {(['todos', 'tarea', 'examen'] as Filtro[]).map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filtro === f} className={filtro === f ? 'chip active' : 'chip'}
              onClick={() => setFiltro(f)}>{f === 'todos' ? 'Todos' : f === 'tarea' ? 'Tareas' : 'Exámenes'}</button>
          ))}
        </div>
        {abiertos.length ? (
          <div className="cal-list">
            {abiertos.map((p) => <PendienteFila key={p.id} p={p} hoy={hoy} onEdit={() => setEdit({ k: 'pendiente', p })} onOpen={onOpenMateria} />)}
          </div>
        ) : (
          <p className="quick-hint">{pendientes.length ? '¡Todo al día!' : 'Toca + para apuntar una tarea o un examen: materia, fecha, hora y lugar.'}</p>
        )}
        {hechas.length > 0 && (
          <>
            <button type="button" className="see-all cal-hechas-btn" aria-expanded={verHechas} onClick={() => setVerHechas((v) => !v)}>
              {verHechas ? 'Ocultar hechas' : `Ver hechas (${hechas.length})`}
            </button>
            {verHechas && (
              <div className="cal-list">
                {hechas.map((p) => <PendienteFila key={p.id} p={p} hoy={hoy} onEdit={() => setEdit({ k: 'pendiente', p })} onOpen={onOpenMateria} />)}
              </div>
            )}
          </>
        )}
      </section>

      {/* Horario semanal */}
      <section>
        <div className="sec-head home-wall-head">
          <h2>Horario</h2>
          <button type="button" className="icon-btn" aria-label="Añadir clase" onClick={() => setEdit({ k: 'clase', dia: hoyDia })}><PlusIcon /></button>
        </div>
        {diasConClase.length ? (
          <div className="cal-semana">
            {diasConClase.map((d) => (
              <div key={d} className={d === hoyDia ? 'cal-semdia hoy' : 'cal-semdia'}>
                <h3>{DIAS[d]}{d === hoyDia && <small> · hoy</small>}</h3>
                <div className="cal-list">
                  {clasesDia(d).map((c) => <ClaseFila key={c.id} c={c} onEdit={() => setEdit({ k: 'clase', c })} onOpen={onOpenMateria} />)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="quick-hint">Toca + para armar tu horario: materia, día, hora y salón.</p>
        )}
      </section>

      {edit?.k === 'pendiente' && <PendienteSheet inicial={edit.p} fecha={edit.fecha} tipo={edit.tipo} onClose={() => setEdit(null)} />}
      {edit?.k === 'clase' && <ClaseSheet inicial={edit.c} dia={edit.dia} onClose={() => setEdit(null)} />}
      {edit?.k === 'semestre' && <SemestreSheet inicial={semestre} onClose={() => setEdit(null)} />}
    </div>
  );
}

// Tarea o examen: círculo para marcarla hecha, texto (tocar edita) y el disco de su materia (tocar la abre)
function PendienteFila({ p, hoy, onEdit, onOpen }: { p: Pendiente; hoy: string; onEdit: () => void; onOpen: (m: Materia) => void }) {
  const { covers, custom } = useMaterias();
  const m = p.materiaId ? materiaById(p.materiaId) : undefined;
  const vencida = !p.hecha && !!p.fecha && p.fecha < hoy;
  const meta = [p.tipo === 'examen' ? 'Examen' : 'Tarea', m?.name, p.fecha && `${cuando(p.fecha, hoy)}${p.hora ? ` · ${p.hora}` : ''}`, p.lugar].filter(Boolean).join(' · ');
  return (
    <div className={`cal-item glass${p.hecha ? ' hecha' : ''}${p.tipo === 'examen' ? ' examen' : ''}`}
      style={m ? { '--c': materiaColor(m, covers, custom) } as CSSProperties : undefined}>
      <button type="button" className="cal-check" role="checkbox" aria-checked={p.hecha} aria-label={p.hecha ? 'Marcar pendiente' : 'Marcar hecha'}
        onClick={() => togglePendiente(p.id)}>{p.hecha && <CheckIcon />}</button>
      <button type="button" className="cal-item-main" onClick={onEdit}>
        <b>{p.titulo}</b>
        <small className={vencida ? 'vencida' : undefined}>{meta}</small>
      </button>
      {m && <Disco id={m.id} onOpen={onOpen} />}
    </div>
  );
}

// Clase del horario: hora, nombre y salón (tocar edita); el disco abre la materia
function ClaseFila({ c, onEdit, onOpen }: { c: Clase; onEdit: () => void; onOpen: (m: Materia) => void }) {
  const { covers, custom } = useMaterias();
  const m = c.materiaId ? materiaById(c.materiaId) : undefined;
  return (
    <div className="cal-item cal-clase glass" style={{ '--c': m ? materiaColor(m, covers, custom) : '#8a8a8a' } as CSSProperties}>
      <span className="cal-hora"><b>{c.inicio}</b><small>{c.fin}</small></span>
      <button type="button" className="cal-item-main" onClick={onEdit}>
        <b>{nombreClase(c)}</b>
        <small>{c.lugar || 'Clase'}</small>
      </button>
      {m && <Disco id={m.id} onOpen={onOpen} />}
    </div>
  );
}
