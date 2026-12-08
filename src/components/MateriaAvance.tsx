import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, CloseIcon, PencilIcon, PlusIcon } from './Icons';
import { useBackHandler } from '../lib/back';
import { PdfPages } from '../pages/PdfViewer';
import {
  addApunte, calcular, editAvance, leerArchivo, removeApunte, uid, useAvance,
  type Apunte, type AvanceMateria, type Componente,
} from '../data/avance';

const fmt = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '');
const hoy = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// «vence hoy», «en 3 días», «hace 2 días»...
function cuando(fecha: string) {
  const [y, mo, d] = fecha.split('-').map(Number);
  const dias = Math.round((new Date(y, mo - 1, d).getTime() - hoy().getTime()) / 864e5);
  const txt = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : dias === -1 ? 'Ayer'
    : dias > 1 ? (dias < 7 ? `En ${dias} días` : new Date(y, mo - 1, d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }))
    : `Hace ${-dias} días`;
  return { txt, tarde: dias < 0, pronto: dias >= 0 && dias <= 2 };
}

// ── Calificación: esquema de evaluación, notas por componente y final ponderada ──
const PLANTILLA: Omit<Componente, 'id'>[] = [
  { nombre: 'Exámenes', peso: 60 }, { nombre: 'Tareas', peso: 30 }, { nombre: 'Participación', peso: 10 },
];

function Calificacion({ id, a }: { id: string; a: AvanceMateria }) {
  const [editando, setEditando] = useState(false);
  const [nueva, setNueva] = useState<string | null>(null); // componente al que se le añade nota
  const [nNombre, setNNombre] = useState('');
  const [nNota, setNNota] = useState('');
  const [notaMal, setNotaMal] = useState(false); // la nota escrita no va de 0 a 10
  const { comps, total, final, cubierto } = calcular(a);
  const edit = (f: (a: AvanceMateria) => Partial<AvanceMateria>) => editAvance(id, f);

  const setComp = (cid: string, p: Partial<Componente>) =>
    edit((x) => ({ esquema: x.esquema.map((c) => (c.id === cid ? { ...c, ...p } : c)) }));
  const addNota = (compId: string) => {
    const nota = Number(nNota.replace(',', '.'));
    if (!nNota.trim() || !Number.isFinite(nota) || nota < 0 || nota > 10) { setNotaMal(true); return; }
    const n = a.califs.filter((k) => k.compId === compId).length + 1;
    edit((x) => ({ califs: [...x.califs, { id: uid(), compId, nombre: nNombre.trim() || `#${n}`, nota }] }));
    setNNombre(''); setNNota(''); setNueva(null); setNotaMal(false);
  };

  if (!a.esquema.length && !editando) {
    return (
      <div className="av-card av-empty">
        <p>Anota cómo te evalúan (exámenes, tareas…) y tu calificación final se calcula sola.</p>
        <div className="av-row">
          <button type="button" className="av-btn solid" onClick={() => edit(() => ({ esquema: PLANTILLA.map((c) => ({ ...c, id: uid() })) }))}>
            Exámenes 60 · Tareas 30 · Part. 10
          </button>
          <button type="button" className="av-btn" onClick={() => { edit(() => ({ esquema: [{ id: uid(), nombre: 'Exámenes', peso: 100 }] })); setEditando(true); }}>
            Personalizar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="av-card">
      <div className="av-final">
        <div className="av-ring" style={{ '--p': final == null ? 0 : final * 10 } as CSSProperties}>
          <b>{final == null ? '—' : fmt(final)}</b>
        </div>
        <div className="av-final-text">
          <b>Calificación {cubierto >= total && total > 0 ? 'final' : 'actual'}</b>
          <span>{final == null ? 'Aún no hay notas' : cubierto < total ? `Con ${fmt(cubierto)} % del curso evaluado` : 'Con todo el curso evaluado'}</span>
          {total !== 100 && <span className="av-warn">Los pesos suman {fmt(total)} %, no 100 %</span>}
        </div>
        <button type="button" className={`icon-btn av-edit${editando ? ' on' : ''}`} aria-label={editando ? 'Listo' : 'Editar esquema'} onClick={() => setEditando(!editando)}>
          {editando ? <CheckIcon /> : <PencilIcon />}
        </button>
      </div>

      {comps.map((c) => (
        <div key={c.id} className="av-comp">
          {editando ? (
            <div className="av-comp-edit">
              <input value={c.nombre} onChange={(e) => setComp(c.id, { nombre: e.target.value })} aria-label="Componente" />
              <input className="av-peso" type="number" inputMode="decimal" min={0} max={100} value={c.peso}
                onChange={(e) => setComp(c.id, { peso: Math.max(0, Number(e.target.value) || 0) })} aria-label="Peso" />
              <span>%</span>
              <button type="button" className="av-x" aria-label="Quitar componente"
                onClick={() => edit((x) => ({ esquema: x.esquema.filter((k) => k.id !== c.id), califs: x.califs.filter((k) => k.compId !== c.id) }))}>
                <CloseIcon />
              </button>
            </div>
          ) : (
            <>
              <div className="av-comp-head">
                <b>{c.nombre}</b>
                <span>{fmt(c.peso)} %</span>
                <span className="av-prom">{c.prom == null ? '—' : fmt(c.prom)}</span>
              </div>
              <div className="av-bar"><i style={{ width: `${c.prom == null ? 0 : c.prom * 10}%` }} /></div>
              <div className="av-notas">
                {a.califs.filter((k) => k.compId === c.id).map((k) => (
                  <span key={k.id} className="av-nota">
                    {k.nombre} <b>{fmt(k.nota)}</b>
                    <button type="button" aria-label={`Borrar ${k.nombre}`} onClick={() => edit((x) => ({ califs: x.califs.filter((q) => q.id !== k.id) }))}>×</button>
                  </span>
                ))}
                {nueva === c.id ? (
                  <form className="av-nota-form" onSubmit={(e) => { e.preventDefault(); addNota(c.id); }}>
                    <input placeholder="Nombre (opcional)" value={nNombre} onChange={(e) => setNNombre(e.target.value)} />
                    <input className="av-peso" type="number" inputMode="decimal" step="0.1" min={0} max={10} placeholder="0–10"
                      value={nNota} onChange={(e) => { setNNota(e.target.value); setNotaMal(false); }} autoFocus
                      aria-invalid={notaMal} aria-label="Nota" />
                    <button type="submit" className="av-btn solid sm">Guardar</button>
                  </form>
                ) : (
                  <button type="button" className="av-add-nota" onClick={() => { setNueva(c.id); setNNombre(''); setNNota(''); setNotaMal(false); }}>+ Nota</button>
                )}
                {nueva === c.id && notaMal && <p className="av-warn">La nota va de 0 a 10.</p>}
              </div>
            </>
          )}
        </div>
      ))}
      {editando && (
        <button type="button" className="av-btn ghost" onClick={() => edit((x) => ({ esquema: [...x.esquema, { id: uid(), nombre: 'Nuevo', peso: 0 }] }))}>
          <PlusIcon /> Añadir componente
        </button>
      )}
    </div>
  );
}

// ── Pendientes: tareas con fecha de entrega ──
function Tareas({ id, a }: { id: string; a: AvanceMateria }) {
  const [texto, setTexto] = useState('');
  const [fecha, setFecha] = useState('');
  const lista = [...a.tareas].sort((x, y) => Number(x.hecha) - Number(y.hecha) || (x.fecha ?? '9').localeCompare(y.fecha ?? '9'));
  const add = () => {
    if (!texto.trim()) return;
    editAvance(id, (x) => ({ tareas: [...x.tareas, { id: uid(), texto: texto.trim(), fecha: fecha || undefined, hecha: false }] }));
    setTexto(''); setFecha('');
  };
  return (
    <div className="av-card">
      <form className="av-task-form" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input placeholder="Nueva tarea o recordatorio" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-label="Fecha de entrega" />
        <button type="submit" className="av-btn solid icon" aria-label="Añadir tarea" disabled={!texto.trim()}><PlusIcon /></button>
      </form>
      {lista.length === 0 && <p className="av-hint">Sin pendientes. Anota tareas, entregas o exámenes.</p>}
      <ul className="av-tasks">
        {lista.map((t) => {
          const w = t.fecha ? cuando(t.fecha) : null;
          return (
            <li key={t.id} className={t.hecha ? 'done' : ''}>
              <button type="button" className="av-tick" aria-pressed={t.hecha} aria-label={t.hecha ? 'Marcar pendiente' : 'Marcar hecha'}
                onClick={() => editAvance(id, (x) => ({ tareas: x.tareas.map((k) => (k.id === t.id ? { ...k, hecha: !k.hecha } : k)) }))}>
                {t.hecha && <CheckIcon />}
              </button>
              <span className="av-task-text">
                {t.texto}
                {w && <small className={!t.hecha && w.tarde ? 'late' : !t.hecha && w.pronto ? 'soon' : ''}>{w.txt}</small>}
              </span>
              <button type="button" className="av-x" aria-label="Borrar tarea"
                onClick={() => editAvance(id, (x) => ({ tareas: x.tareas.filter((k) => k.id !== t.id) }))}>
                <CloseIcon />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ── Apuntes: fotos (reducidas) y PDF guardados en el teléfono ──
// URL del archivo: undefined mientras se lee, null si ya no está en el teléfono (se borraron los datos)
function useArchivo(ap: Apunte) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let u: string | null = null, dead = false;
    setUrl(undefined);
    leerArchivo(ap.id).then((b) => {
      if (dead) return;
      if (b) { u = URL.createObjectURL(b); setUrl(u); } else setUrl(null);
    }).catch(() => { if (!dead) setUrl(null); });
    return () => { dead = true; if (u) URL.revokeObjectURL(u); };
  }, [ap.id]);
  return url;
}

function Thumb({ ap, onOpen, onFalta }: { ap: Apunte; onOpen: (ap: Apunte, url: string) => void; onFalta: () => void }) {
  const url = useArchivo(ap);
  const falta = url === null;
  return (
    <button type="button" className={`av-ap ${ap.tipo}${falta ? ' falta' : ''}`}
      onClick={() => { if (url) onOpen(ap, url); else if (falta && confirm('Este apunte ya no está en el teléfono. ¿Quitarlo de la lista?')) onFalta(); }}>
      {ap.tipo === 'img' && url ? <img src={url} alt="" decoding="async" />
        : <span className="av-pdf">{falta ? 'No está' : ap.tipo === 'pdf' ? 'PDF' : ''}</span>}
      <small>{ap.nombre}</small>
    </button>
  );
}

function Visor({ ap, url, onClose, onDelete }: { ap: Apunte; url: string; onClose: () => void; onDelete: () => void }) {
  useBackHandler(true, onClose);
  return createPortal(
    <div className="av-visor" role="dialog" aria-label={ap.nombre}>
      <div className="av-visor-bar">
        <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}><CloseIcon /></button>
        <b>{ap.nombre}</b>
        {ap.tipo === 'pdf' && <a className="av-btn sm" href={url} download={`${ap.nombre}.pdf`}>Descargar</a>}
        <button type="button" className="av-btn sm" onClick={() => { if (confirm('¿Borrar este apunte?')) onDelete(); }}>Borrar</button>
      </div>
      {ap.tipo === 'img'
        ? <img src={url} alt={ap.nombre} />
        : <PdfPages fuente={{ apunte: ap.id }} />}
    </div>,
    document.body,
  );
}

function Apuntes({ id, a }: { id: string; a: AvanceMateria }) {
  const input = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');
  const [visto, setVisto] = useState<{ ap: Apunte; url: string } | null>(null);

  const subir = async (files: FileList | null) => {
    if (!files?.length) return;
    setSubiendo(true); setError('');
    for (const f of Array.from(files)) {
      try { await addApunte(id, f); } catch (e) { setError(e instanceof Error && e.message !== 'imagen' ? e.message : `No se pudo guardar «${f.name}»`); }
    }
    setSubiendo(false);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="av-card">
      <div className="av-aps">
        <button type="button" className="av-ap add" onClick={() => input.current?.click()} disabled={subiendo}>
          <span><PlusIcon /></span>
          <small>{subiendo ? 'Guardando…' : 'Foto o PDF'}</small>
        </button>
        {a.apuntes.map((ap) => <Thumb key={ap.id} ap={ap} onOpen={(ap, url) => setVisto({ ap, url })} onFalta={() => removeApunte(id, ap.id)} />)}
      </div>
      <input ref={input} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => subir(e.target.files)} />
      {error && <p className="av-warn">{error}</p>}
      {!a.apuntes.length && <p className="av-hint">Sube fotos del pizarrón o tus apuntes en PDF. Se guardan solo en este teléfono.</p>}
      {visto && <Visor ap={visto.ap} url={visto.url} onClose={() => setVisto(null)}
        onDelete={() => { removeApunte(id, visto.ap.id); setVisto(null); }} />}
    </div>
  );
}

// Avance del estudiante en la materia: calificación, pendientes y apuntes
export default function MateriaAvance({ materiaId }: { materiaId: string }) {
  const a = useAvance(materiaId);
  const pendientes = a.tareas.filter((t) => !t.hecha).length;
  return (
    <div className="av">
      <h3 className="mp-h3">Calificación</h3>
      <Calificacion id={materiaId} a={a} />
      <h3 className="mp-h3">Pendientes {pendientes > 0 && <small>{pendientes}</small>}</h3>
      <Tareas id={materiaId} a={a} />
      <h3 className="mp-h3">Apuntes {a.apuntes.length > 0 && <small>{a.apuntes.length}</small>}</h3>
      <Apuntes id={materiaId} a={a} />
    </div>
  );
}
