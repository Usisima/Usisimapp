import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BackIcon, CloseIcon, SearchIcon } from '../../components/Icons';
import { RelGroups } from '../../components/MateRelaciones';
import SearchField from '../../components/SearchField';
import { MATES, mateImg, type Mate } from '../../data/mates';
import { goBack, useBackHandler } from '../../lib/back';
import { rich } from '../../lib/rich';
import type { EstadoCampus, Motor, Residente } from './motor';
import type { Visor } from './visor';

// Campus 3D de Matemáticas (traído de Ukishima99): la Casa de la Unión con los matemáticos paseando,
// sentándose y conversando. Se ve a pantalla completa (encima del contenido, debajo de la barra de
// pestañas). Lo pesado (three.js, la casa y los personajes) se carga al entrar y se suelta al salir.
// · Vista: tocar a alguien abre su ficha; el ojo entra en primera persona; el corte recorre los pisos.
// · Recorrido: paseo libre con un personaje al azar (joystick, saltar, volar, 1ª/3ª persona).

type Ficha = 'hidden' | 'peek' | 'full';
type Fase = { k: 'cargando' } | { k: 'listo' } | { k: 'error'; texto: string; reintentar: boolean };
const PEEK_H = 92; // alto visible de la ficha plegada (px)
const HACIENDO_MS = 1500; // cada cuánto se actualiza «qué está haciendo» en la ficha
// Muy sensible: basta deslizar ~24 px (o un gesto rápido) para abrir o cerrar
const SNAP_PX = 24, SNAP_V = 0.25;
const fold = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const INICIAL: EstadoCampus = { modo: null, piso: 0, pisos: 0, camara: 'fpv', volando: false };

const Ico = ({ d, children }: { d?: string; children?: ReactNode }) => (
  <svg viewBox="0 0 24 24" aria-hidden focusable={false}>{d ? <path d={d} /> : children}</svg>
);
const EyeIcon = () => <Ico><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Ico>;
const CutIcon = () => <Ico><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M2 14h20" strokeDasharray="2.5 2.5" /></Ico>;
const WalkIcon = () => <Ico><circle cx="13" cy="4.5" r="2" /><path d="M10 21l2-6 3 3v3M8.5 11.5L11 8l3 1.5 2 3.5M11 8l1 5" /></Ico>;
const DiceIcon = () => <Ico><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><circle className="f" cx="8.5" cy="8.5" r="1.4" /><circle className="f" cx="15.5" cy="15.5" r="1.4" /><circle className="f" cx="12" cy="12" r="1.4" /><circle className="f" cx="15.5" cy="8.5" r="1.4" /><circle className="f" cx="8.5" cy="15.5" r="1.4" /></Ico>;
const FlyIcon = () => <Ico><path d="M12 3l3.5 7H8.5z" /><path d="M12 10v11M7 17l5-3 5 3" /></Ico>;
const UpIcon = () => <Ico d="M6 15l6-6 6 6" />;
const DownIcon = () => <Ico d="M6 9l6 6 6-6" />;

export default function Campus({ active, onOpenMate }: { active: boolean; onOpenMate?: (m: Mate) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const joyRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLSpanElement>(null);
  const motorRef = useRef<Motor | null>(null);
  const [motor, setMotor] = useState<Motor | null>(null);
  const [fase, setFase] = useState<Fase>({ k: 'cargando' });
  const [progreso, setProgreso] = useState(0);
  const [intento, setIntento] = useState(0);
  const [estado, setEstado] = useState<EstadoCampus>(INICIAL);
  const [sel, setSel] = useState<Residente | null>(null);
  const [ficha, setFicha] = useState<Ficha>('hidden');
  const [buscando, setBuscando] = useState(false);
  const [q, setQ] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const fichaRef = useRef(ficha);
  fichaRef.current = ficha;
  const activeRef = useRef(active);
  activeRef.current = active;

  // Avisos breves (piso elegido, ayuda del recorrido)
  const avisoT = useRef(0);
  const avisar = (t: string, ms = 2200) => {
    setAviso(t);
    clearTimeout(avisoT.current);
    avisoT.current = window.setTimeout(() => setAviso(null), ms);
  };
  useEffect(() => () => clearTimeout(avisoT.current), []);

  // ── Montaje del motor (diferido: three.js y los datos del campus llegan al entrar) ──
  useEffect(() => {
    const ctl = new AbortController();
    let m: Motor | null = null;
    setFase({ k: 'cargando' });
    setProgreso(0.05);
    import('./motor')
      .then(({ crearCampus }) => crearCampus(stageRef.current!, MATES, {
        onEstado: (e) => setEstado({ ...e }),
        onToque: (r) => {
          if (r) { motorRef.current?.seleccionar(r); setSel(r); setFicha((f) => (f === 'full' ? 'full' : 'peek')); }
          else if (fichaRef.current === 'peek') setFicha('hidden');
        },
        onAviso: (t) => avisar(t, t.length > 40 ? 5000 : 2200),
        onPerdido: () => setFase({ k: 'error', texto: 'Se interrumpió la vista 3D.', reintentar: true }),
      }, { joy: joyRef.current!, knob: knobRef.current! }, ctl.signal, setProgreso))
      .then((mm) => {
        if (ctl.signal.aborted) { mm.dispose(); return; }
        m = mm;
        motorRef.current = mm;
        setMotor(mm);
        setFase({ k: 'listo' });
        if (activeRef.current) mm.resume();
      })
      .catch((e: unknown) => {
        if (ctl.signal.aborted || (e instanceof DOMException && e.name === 'AbortError')) return;
        console.error('Campus:', e);
        const kind = (e as { kind?: string })?.kind;
        setFase({
          k: 'error',
          texto: kind === 'webgl' ? 'Este dispositivo no puede mostrar el campus en 3D.'
            : !navigator.onLine ? 'Sin conexión: no se pudo cargar el campus.'
            : e instanceof Error && kind ? e.message : 'No se pudo cargar el campus.',
          reintentar: kind !== 'webgl',
        });
      });
    return () => {
      ctl.abort();
      m?.dispose();
      motorRef.current = null;
      setMotor(null);
      setSel(null); setFicha('hidden'); setBuscando(false); setEstado(INICIAL);
    };
  }, [intento]);

  // Pausa mientras la página sale (o no se ve)
  useEffect(() => {
    if (!motor) return;
    if (active) motor.resume(); else motor.pause();
  }, [active, motor]);

  // La selección del motor sigue a la ficha: cerrada, sin anillo (la ficha queda montada para salir
  // deslizándose y conservar su visor)
  useEffect(() => { if (ficha === 'hidden') motor?.seleccionar(null); }, [ficha, motor]);
  const elegido = ficha !== 'hidden' ? sel : null;

  // ── «Atrás»: buscador → ficha (desplegada → plegada → cerrada) → primera persona / recorrido ──
  const modo = estado.modo;
  useBackHandler(active && (buscando || ficha !== 'hidden' || modo !== null), () => {
    if (buscando) setBuscando(false);
    else if (ficha === 'full') setFicha('peek');
    else if (ficha === 'peek') setFicha('hidden');
    else if (modo === 'recorrido') motor?.recorrido(false);
    else if (modo) motor?.seguir(null);
  });

  // ── Herramientas ──
  const elegir = (r: Residente, enfocar = false) => {
    if (!motor) return;
    if (enfocar) motor.enfocar(r); else motor.seleccionar(r);
    setSel(r);
    setFicha((f) => (f === 'full' ? 'full' : 'peek'));
  };
  const ojo = () => {
    if (!motor) return;
    if (modo) { motor.seguir(null); return; }
    const r = elegido ?? motor.residentes[Math.floor(Math.random() * motor.residentes.length)];
    setFicha('hidden');
    motor.seguir(r);
  };
  const piso = () => { if (motor) avisar(motor.siguientePiso(), 1400); };
  const recorrido = () => { setFicha('hidden'); setBuscando(false); motor?.recorrido(true); };

  const gente = useMemo(() => (motor?.residentes ?? [])
    .map((r) => ({ r, key: fold(`${r.mate.full} ${r.mate.name} ${r.mate.area}`) }))
    .sort((a, b) => a.r.mate.full.localeCompare(b.r.mate.full, 'es')), [motor]);
  const hits = useMemo(() => { const f = fold(q.trim()); return gente.filter((p) => !f || p.key.includes(f)); }, [gente, q]);
  const abrirBuscador = (on: boolean) => { setBuscando(on); if (on) setQ(''); };

  const enRecorrido = modo === 'recorrido';
  const listo = fase.k === 'listo';

  return createPortal(
    <div className={`campus${active ? '' : ' out'}${enRecorrido ? ' recorrido' : ''}`}>
      <div ref={stageRef} className="campus-stage" />

      {fase.k === 'cargando' && (
        <div className="campus-msg" role="status">
          <span>Cargando campus…</span>
          <span className="campus-bar"><i style={{ transform: `scaleX(${progreso})` }} /></span>
        </div>
      )}
      {fase.k === 'error' && (
        <div className="campus-msg err" role="alert">
          <span>{fase.texto}</span>
          {fase.reintentar && <button type="button" className="ss-btn ss-primary" onClick={() => setIntento((n) => n + 1)}>Reintentar</button>}
        </div>
      )}

      <div className="campus-top">
        <button type="button" className="ct-btn ct-circle" aria-label={modo ? 'Salir' : 'Volver'} onClick={goBack}><BackIcon /></button>
        {listo && !enRecorrido && (
          <>
            <button type="button" className={`ct-btn ct-circle${modo ? ' on' : ''}`} onClick={ojo}
              aria-label={modo ? 'Salir de la vista del residente' : 'Primera persona'}><EyeIcon /></button>
            <button type="button" className={`ct-btn ct-search${buscando ? ' on' : ''}`} onClick={() => abrirBuscador(!buscando)}>
              <SearchIcon /><span>Buscar</span>
            </button>
            <button type="button" className={`ct-btn ct-circle${estado.piso ? ' on' : ''}`} onClick={piso} hidden={modo === 'fpv'}
              aria-label={estado.piso ? `Viendo ${motor?.nombrePiso(estado.piso)}; tocar para el siguiente piso` : 'Ver por pisos'}>
              <CutIcon />{estado.piso > 0 && <b className="ct-badge">{estado.piso}</b>}
            </button>
            {!modo && <button type="button" className="ct-btn ct-circle" onClick={recorrido} aria-label="Recorrido libre"><WalkIcon /></button>}
          </>
        )}
        {listo && enRecorrido && (
          <>
            <span className="ct-title">Recorrido</span>
            <button type="button" className="ct-btn ct-circle" onClick={() => motor?.dado()} aria-label="Otro personaje al azar"><DiceIcon /></button>
            <button type="button" className="ct-btn ct-circle" onClick={() => motor?.cambiarCamara()}
              aria-label={estado.camara === 'fpv' ? 'Cambiar a tercera persona' : 'Cambiar a primera persona'}>
              <EyeIcon /><b className="ct-badge">{estado.camara === 'fpv' ? '1ª' : '3ª'}</b>
            </button>
            <button type="button" className={`ct-btn ct-circle${estado.volando ? ' on' : ''}`} onClick={() => motor?.volar()} aria-label="Volar"><FlyIcon /></button>
          </>
        )}
      </div>

      {buscando && (
        <div
          className="ct-find"
          // Intro elige al primero de la lista (en captura: antes de que la barra baje el teclado)
          onKeyDownCapture={(e) => { if (e.key === 'Enter' && hits[0]) { setBuscando(false); elegir(hits[0].r, true); } }}
        >
          {/* Busca solo entre los matemáticos del campus */}
          <SearchField value={q} onChange={setQ} autoFocus placeholder="Buscar matemático…" className="ct-q" />
          <div className="ct-list">
            {hits.length ? hits.map(({ r }) => (
              <button type="button" key={r.mate.id} className="ct-item" onClick={() => { setBuscando(false); elegir(r, true); }}>
                <span className="face" style={{ '--c': r.mate.color } as CSSProperties}><img src={mateImg(r.mate)} alt="" decoding="async" loading="lazy" /></span>
                <span className="ct-item-txt"><b>{r.mate.full}</b><small>{r.mate.area}</small></span>
              </button>
            )) : <div className="ct-empty">Nadie con ese nombre</div>}
          </div>
        </div>
      )}

      {aviso && <div className="campus-aviso" role="status">{aviso}</div>}

      {/* Recorrido: joystick donde se apoya el pulgar izquierdo; saltar (o subir) y bajar */}
      <div ref={joyRef} className="campus-joy" hidden={!enRecorrido}><span ref={knobRef} className="knob" /></div>
      {enRecorrido && (
        <div className="campus-acts">
          {estado.volando && <HoldBtn label="Bajar" onHold={(on) => motor?.boton('down', on)}><DownIcon /></HoldBtn>}
          <HoldBtn label={estado.volando ? 'Subir' : 'Saltar'} onHold={(on) => motor?.boton('jump', on)}><UpIcon /></HoldBtn>
        </div>
      )}

      {motor && sel && (
        <FichaResidente motor={motor} r={sel} estado={ficha} setEstado={setFicha} active={active}
          onAviso={(t) => avisar(t, 2600)} onOpenMate={onOpenMate} onPick={(m) => { const o = motor.residentes.find((x) => x.mate.id === m.id); if (o) elegir(o); }} />
      )}
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}

// Botón que se mantiene apretado (saltar / subir, bajar)
function HoldBtn({ label, onHold, children }: { label: string; onHold: (on: boolean) => void; children: ReactNode }) {
  const [down, setDown] = useState(false);
  const set = (on: boolean) => { setDown(on); onHold(on); };
  useEffect(() => () => onHold(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" className={`ct-btn ct-circle big${down ? ' down' : ''}`} aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); set(true); }}
      onPointerUp={() => set(false)} onPointerCancel={() => set(false)} onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}>
      {children}
    </button>
  );
}

// ── Ficha de un residente: plegada sobre la barra, se despliega hacia arriba arrastrando ──
// Desplegada: el modelo en grande (saluda y luego anima tranquilo) con la casa de fondo, sus datos,
// la biografía y sus relaciones (tocar una lleva a esa persona en el campus).
function FichaResidente({ motor, r, estado, setEstado, active, onAviso, onOpenMate, onPick }: {
  motor: Motor; r: Residente; estado: Ficha; setEstado: (f: Ficha) => void; active: boolean;
  onAviso: (t: string) => void; onOpenMate?: (m: Mate) => void; onPick: (m: Mate) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const visor = useRef<Visor | null>(null);
  const fotos = useRef(new Map<Residente, string>());
  const drag = useRef<{ start: number; base: number; last: number; t: number; v: number; moved: boolean } | null>(null);
  const [lugar, setLugar] = useState('');
  const [haciendo, setHaciendo] = useState('');
  const [dragging, setDragging] = useState(false);
  const m = r.mate;

  const fullH = () => el.current?.getBoundingClientRect().height ?? 0;
  const offsetFor = (s: Ficha) => (s === 'full' ? 0 : s === 'peek' ? fullH() - PEEK_H : fullH() + 40);
  const aplicar = (s: Ficha, animate = true) => {
    const e = el.current, b = body.current;
    if (!e || !b) return;
    e.style.transition = animate ? '' : 'none';
    e.style.transform = `translateY(${offsetFor(s)}px)`;
    b.style.opacity = '';
  };
  // Primera vez: entra desde abajo
  useLayoutEffect(() => { aplicar('hidden', false); el.current?.getBoundingClientRect(); aplicar(estado); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { aplicar(estado); }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps
  // Al girar la pantalla cambia su alto: se recoloca sin animación
  useEffect(() => {
    const f = () => { if (!drag.current) aplicar(estado, false); };
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps

  // Otro residente: datos al día y la biografía desde arriba
  useEffect(() => { setLugar(motor.lugar(r)); if (body.current) body.current.scrollTop = 0; }, [motor, r]);
  // Qué está haciendo («Dando clase a…», «Discutiendo con…»): se mira cada poco mientras la ficha se ve
  const abierta = active && estado !== 'hidden';
  useEffect(() => {
    if (!abierta) return;
    const f = () => setHaciendo(motor.actividad(r));
    f();
    const id = window.setInterval(f, HACIENDO_MS);
    return () => clearInterval(id);
  }, [abierta, motor, r]);
  const reunir = (tipo: 'tertulia' | 'clase') => {
    const t = motor.reunir(r, tipo);
    if (t) onAviso(t);
    setEstado('peek'); // plegada, para ver cómo llegan
  };
  const ensena = useMemo(() => motor.ensena(r), [motor, r]);

  // Visor 3D: se monta al desplegar (o al empezar a arrastrar) y solo dibuja mientras se ve
  const mostrarVisor = () => {
    const s = stage.current;
    if (!s) return;
    if (!fotos.current.has(r)) fotos.current.set(r, motor.foto(r));
    s.style.backgroundImage = `url(${fotos.current.get(r)})`;
    import('./visor').then(({ createVisor }) => {
      if (!stage.current) return;
      visor.current ??= createVisor();
      visor.current.show(stage.current, r, m.state);
      visor.current.setRunning(true);
    }).catch((e) => console.warn('Visor de la ficha:', e));
  };
  const viendo = active && (estado === 'full' || dragging);
  useEffect(() => {
    if (viendo) mostrarVisor(); else visor.current?.setRunning(false);
  }, [viendo, r]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { visor.current?.dispose(); visor.current = null; }, []);

  const onDown = (e: RPointerEvent) => {
    if ((e.target as HTMLElement).closest('.cficha-close')) return;
    drag.current = { start: e.clientY, base: offsetFor(estado), last: e.clientY, t: performance.now(), v: 0, moved: false };
    if (el.current) el.current.style.transition = 'none';
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || !el.current || !body.current) return;
    const now = performance.now(), dy = e.clientY - d.start;
    d.v = (e.clientY - d.last) / Math.max(1, now - d.t); d.last = e.clientY; d.t = now;
    if (!d.moved && Math.abs(dy) > 3) { d.moved = true; setDragging(true); } // contenido listo al empezar a deslizar
    const off = Math.max(-20, d.base + dy);
    el.current.style.transform = `translateY(${off < 0 ? off * 0.3 : off}px)`; // resistencia por encima del tope
    body.current.style.transition = 'none';
    body.current.style.opacity = String(Math.max(0, Math.min(1, 1 - off / offsetFor('peek'))));
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    if (body.current) body.current.style.transition = '';
    if (!d.moved) { setEstado(estado === 'full' ? 'peek' : 'full'); return; } // tocar la cabecera alterna
    const dy = e.clientY - d.start, up = dy < -SNAP_PX || d.v < -SNAP_V, down = dy > SNAP_PX || d.v > SNAP_V;
    const next: Ficha = estado === 'full' ? (down ? (dy > offsetFor('peek') + 40 ? 'hidden' : 'peek') : 'full') : up ? 'full' : down ? 'hidden' : 'peek';
    if (next === estado) aplicar(next); else setEstado(next);
  };

  const datos: [string, string][] = ([['Ahora en', lugar], ['Vida', m.vida], ['Lugares', m.lugar], ['Áreas', m.area]] as [string, string][]).filter(([, v]) => v);

  return (
    <div ref={el} className={`cficha${estado === 'full' ? ' is-full' : ''}`} style={{ '--c': m.color } as CSSProperties}
      role="dialog" aria-label={`Ficha de ${m.full}`}>
      <div className="cficha-grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <span className="cficha-handle" />
        <div className="cficha-peek">
          <span className="face cficha-avatar"><img src={mateImg(m)} alt="" decoding="async" /></span>
          <div className="cficha-info">
            <b className="cficha-name">{m.full}</b>
            <span className="cficha-sub">{[m.vida, m.lugar].filter(Boolean).join(' · ')}</span>
            {haciendo ? <span className="cficha-doing">{haciendo}</span> : <span className="cficha-area">{m.area}</span>}
          </div>
          <button type="button" className="cficha-close ss-btn ss-close" aria-label="Cerrar" onClick={() => setEstado('hidden')}><CloseIcon /></button>
        </div>
      </div>
      <div ref={body} className="cficha-body">
        <div ref={stage} className="cficha-stage" />
        <dl className="cficha-data">
          {datos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <div className="cficha-acts">
          <button type="button" className="ss-btn" onClick={() => reunir('tertulia')}>Reunir a sus amigos</button>
          {ensena && <button type="button" className="ss-btn" onClick={() => reunir('clase')}>Dar una clase</button>}
        </div>
        {m.resumen && <p className="cficha-resumen">{rich(m.resumen)}</p>}
        <div className="cficha-bio">{m.bio.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
        {onOpenMate && <button type="button" className="ss-btn cficha-page" onClick={() => onOpenMate(m)}>Ver su página completa</button>}
        <h3 className="cficha-rel-title">Relaciones</h3>
        <RelGroups mate={m} onOpen={onPick} />
      </div>
    </div>
  );
}
