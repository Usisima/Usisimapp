import { useState, type CSSProperties } from 'react';
import { CalendarIcon, ChevronIcon, NewsIcon, PlusIcon } from '../../components/Icons';
import { avanceSemestre, fechaLarga, hoyIso, ordenarPendientes, useCalendario, type TipoPendiente } from '../../data/calendario';
import { useTitularReciente } from '../../data/noticias';
import { PendienteSheet } from '../calendario/Hojas';
import { cuando } from '../calendario/piezas';

// Pills de Inicio que llevan a otras páginas: el calendario (avance del semestre, hoy y lo próximo
// que vence), el campus (foto de portada a lo ancho) y las noticias de matemáticas (arXiv y
// divulgación, con el titular más reciente de la caché; es la única entrada a Noticias).

export function CalendarioPill({ onOpen }: { onOpen: () => void }) {
  const { semestre, pendientes } = useCalendario();
  const hoy = hoyIso();
  const a = avanceSemestre(semestre, hoy);
  const prox = ordenarPendientes(pendientes.filter((p) => !p.hecha && p.fecha && p.fecha >= hoy))[0];
  const estado = a.antes ? `Empieza ${a.falta === 1 ? 'mañana' : `en ${a.falta} días`}`
    : a.termino ? 'Semestre terminado'
    : a.restantes === 0 ? 'Último día' : `Faltan ${a.restantes} día${a.restantes === 1 ? '' : 's'}`;
  return (
    <button type="button" className="home-cal glass" onClick={onOpen} style={{ '--pct': `${a.pct}%` } as CSSProperties}
      aria-label={`Calendario. Hoy ${fechaLarga(hoy, true)}. ${a.pct} % del semestre. ${estado}`}>
      <span className="home-cal-ico"><CalendarIcon /></span>
      <span className="home-cal-text">
        <span className="home-cal-top">
          <b>{fechaLarga(hoy, true).replace(/^./, (c) => c.toUpperCase())}</b>
          <small>{a.pct} %</small>
        </span>
        <span className="home-cal-bar"><i /></span>
        <small className="home-cal-sub">
          {estado}
          {prox && prox.fecha && <> · {prox.tipo === 'examen' ? 'Examen' : 'Tarea'} {cuando(prox.fecha, hoy)}</>}
        </small>
      </span>
      <ChevronIcon />
    </button>
  );
}

/** Botones rápidos bajo la pill del calendario: «+ Tarea» y «+ Examen» abren la hoja para apuntarlo. */
export function PendienteBotones() {
  const [tipo, setTipo] = useState<TipoPendiente | null>(null);
  return (
    <div className="home-cal-add">
      {(['tarea', 'examen'] as TipoPendiente[]).map((t) => (
        <button key={t} type="button" className={`home-cal-add-btn glass ${t}`} onClick={() => setTipo(t)}
          aria-label={t === 'tarea' ? 'Añadir tarea' : 'Añadir examen'}>
          <PlusIcon /><span>{t === 'tarea' ? 'Tarea' : 'Examen'}</span>
        </button>
      ))}
      {tipo && <PendienteSheet tipo={tipo} onClose={() => setTipo(null)} />}
    </div>
  );
}

// Foto del campus en public/campus/portada.webp; si aún no está (o no carga), un degradado
const PORTADA = `${import.meta.env.BASE_URL}campus/portada.webp`;

export function CampusPill({ onOpen }: { onOpen: () => void }) {
  const [sinFoto, setSinFoto] = useState(false);
  return (
    <button type="button" className={sinFoto ? 'home-campus sin-foto' : 'home-campus'} onClick={onOpen} aria-label="Campus">
      {!sinFoto && <img src={PORTADA} alt="" loading="lazy" decoding="async" onError={() => setSinFoto(true)} />}
      <span className="home-campus-label">Campus <span aria-hidden>→</span></span>
    </button>
  );
}

/** Pill de Noticias: lleva a la página de noticias y muestra el titular más reciente si ya hay caché. */
export function NoticiasPill({ onOpen }: { onOpen: () => void }) {
  const t = useTitularReciente();
  return (
    <button type="button" className="home-news glass" onClick={onOpen} aria-label="Noticias de matemáticas">
      <span className="home-news-ico"><NewsIcon /></span>
      <span className="home-news-text">
        <b>Noticias</b>
        <small className="home-news-sub">{t ? `${t.fuente} · ${t.titulo}` : 'Lo nuevo en arXiv y divulgación'}</small>
      </span>
      <ChevronIcon />
    </button>
  );
}
