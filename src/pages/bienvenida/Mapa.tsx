import { lazy, memo, Suspense, useCallback, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { SEMESTRES, type Materia } from '../../data/plan';
import {
  aplicarPlan, materiaById, materiaColor, materiaImg, optativa, ordinal, ranurasOptativas, useEstadosMaterias,
  useMaterias, useMovidas, type EstadoMateria,
} from '../../data/materias';
import { CheckIcon, CloseIcon } from '../../components/Icons';
import { useSheet } from '../../lib/sheet';
import { capaBv, rgb } from './comun';

// Pantalla 2 de la bienvenida: el mapa curricular, un bloque grande por semestre.
//  - Tocar una materia pasa por sin marcar → «Ya la llevé» → «La estoy llevando» → sin marcar.
//  - Cada semestre trae casillas de optativa (ranurasOptativas); al tocar una se elige la optativa
//    (hoja ElegirOptativa, cargada solo al abrirla). Llenas las casillas, un «+» deja meter otra.
//  - «⋯» (o mantener presionada la tarjeta) abre las opciones: estado, «Mover a…» otro semestre,
//    volver a su semestre del plan y, en optativas, cambiarla o quitarla.
// Todo queda en un borrador y solo se guarda al tocar «Terminar» (aplicarPlan, un solo guardado);
// «Omitir» no guarda nada. El borrador empieza con lo que ya estaba guardado.

const ElegirOptativa = lazy(() => import('./ElegirOptativa'));

interface Borrador {
  estados: Record<string, EstadoMateria>;
  optativas: { id: string; semestre: number }[];
  movidas: Record<string, number>; // solo obligatorias fuera de su semestre del plan
}

/** Semestre del plan de cada obligatoria. */
const PLAN_SEM: Record<string, number> = {};
SEMESTRES.forEach((s) => s.materias.forEach((m) => { PLAN_SEM[m.id] = s.semestre; }));

const SIGUIENTE: Record<'no' | EstadoMateria, EstadoMateria | null> = { no: 'cursada', cursada: 'cursando', cursando: null };
const ETIQUETA: Record<EstadoMateria, string> = { cursada: 'Ya la llevé', cursando: 'La estoy llevando' };

/** Semestre de una materia en el borrador (null si es una optativa que no está). */
function semDe(b: Borrador, id: string): number | null {
  if (PLAN_SEM[id] !== undefined) return b.movidas[id] ?? PLAN_SEM[id];
  return b.optativas.find((o) => o.id === id)?.semestre ?? null;
}

/** Todas las materias del borrador con su semestre. */
function todas(b: Borrador): { id: string; sem: number }[] {
  return [
    ...Object.keys(PLAN_SEM).map((id) => ({ id, sem: b.movidas[id] ?? PLAN_SEM[id] })),
    ...b.optativas.map((o) => ({ id: o.id, sem: o.semestre })),
  ];
}

/** Una materia: tarjeta grande que alterna su estado, y «⋯» para sus opciones. memo: al tocar una
 *  solo se vuelve a pintar esa. */
const Tarjeta = memo(function Tarjeta({ m, estado, nota, img, color, onToca, onOpciones }: {
  m: Materia; estado: EstadoMateria | undefined; nota: string | null; img: string; color: string;
  onToca: (id: string) => void; onOpciones: (id: string) => void;
}) {
  return (
    <li className="bv-mat-w" data-estado={estado ?? 'no'} style={{ '--c-rgb': rgb(color) } as CSSProperties}>
      <button type="button" className="bv-mat" data-estado={estado ?? 'no'} aria-pressed={!!estado}
        aria-label={`${m.name}: ${estado ? ETIQUETA[estado] : 'sin marcar'}`} onClick={() => onToca(m.id)}
        onContextMenu={(e) => { e.preventDefault(); onOpciones(m.id); }}>
        <span className="disco-tinte bv-mat-disco"><img src={img} alt="" loading="lazy" decoding="async" /></span>
        <span className="bv-mat-txt">
          <span className="bv-mat-nombre">{m.name}</span>
          {nota && <small className="bv-mat-nota">{nota}</small>}
          <small className="bv-mat-estado">{estado ? ETIQUETA[estado] : 'Sin marcar'}</small>
        </span>
        <i className="bv-mat-marca" aria-hidden>{estado === 'cursada' && <CheckIcon />}</i>
      </button>
      <button type="button" className="icon-btn bv-mat-mas" aria-haspopup="dialog" aria-label={`Opciones de ${m.name}`}
        onClick={() => onOpciones(m.id)}>
        <span aria-hidden>⋯</span>
      </button>
    </li>
  );
});

export default function Mapa({ onAtras, onTerminar }: {
  onAtras: () => void;
  /** Al terminar (ya guardó) o al omitir (no guardó nada). */
  onTerminar: () => void;
}) {
  const guardado = useEstadosMaterias();
  const movGuardadas = useMovidas();
  const { added, covers, custom } = useMaterias();
  const [b, setB] = useState<Borrador>(() => ({
    estados: { ...guardado },
    optativas: added.map((a) => ({ id: a.id, semestre: a.semestre })),
    movidas: Object.fromEntries(Object.entries(movGuardadas).filter(([id, n]) => PLAN_SEM[id] !== undefined && PLAN_SEM[id] !== n)),
  }));
  const [opciones, setOpciones] = useState<string | null>(null); // id de la materia con la hoja abierta
  const [elegir, setElegir] = useState<{ semestre: number; cambia?: string } | null>(null);

  const tocar = useCallback((id: string) => setB((x) => {
    const sig = SIGUIENTE[x.estados[id] ?? 'no'];
    const estados = { ...x.estados };
    if (sig) estados[id] = sig; else delete estados[id];
    return { ...x, estados };
  }), []);
  const abrirOpciones = useCallback((id: string) => setOpciones(id), []);

  const ponerEstado = (id: string, e: EstadoMateria | null) => setB((x) => {
    const estados = { ...x.estados };
    if (e) estados[id] = e; else delete estados[id];
    return { ...x, estados };
  });

  // Mover a otro semestre: una obligatoria anota (o borra) su movida; una optativa cambia de semestre
  const mover = (id: string, sem: number) => setB((x) => {
    if (PLAN_SEM[id] !== undefined) {
      const movidas = { ...x.movidas };
      if (sem === PLAN_SEM[id]) delete movidas[id]; else movidas[id] = sem;
      return { ...x, movidas };
    }
    return { ...x, optativas: [...x.optativas.filter((o) => o.id !== id), { id, semestre: sem }] };
  });

  const quitar = (id: string) => setB((x) => {
    const { [id]: _, ...estados } = x.estados;
    return { ...x, estados, optativas: x.optativas.filter((o) => o.id !== id) };
  });

  // Optativa elegida en una casilla o con «+». Si ya estaba en otro semestre, se mueve aquí.
  // Al cambiar una por otra, la nueva ocupa su lugar y se queda con su marca.
  const ponerOptativa = (id: string) => {
    const e = elegir;
    if (!e) return;
    setB((x) => {
      const resto = x.optativas.filter((o) => o.id !== id);
      const estados = { ...x.estados };
      if (e.cambia) {
        const i = resto.findIndex((o) => o.id === e.cambia);
        if (i >= 0) {
          if (estados[e.cambia]) estados[id] = estados[e.cambia];
          delete estados[e.cambia];
          resto.splice(i, 1, { id, semestre: e.semestre });
          return { ...x, estados, optativas: resto };
        }
      }
      return { ...x, optativas: [...resto, { id, semestre: e.semestre }] };
    });
  };

  // «Todo llevado» en un semestre; si ya estaba todo llevado, quita las marcas de ese semestre
  const semestreEntero = (ids: string[]) => setB((x) => {
    const todo = ids.every((id) => x.estados[id] === 'cursada');
    const estados = { ...x.estados };
    for (const id of ids) { if (todo) delete estados[id]; else estados[id] = 'cursada'; }
    return { ...x, estados };
  });

  // «Voy en el semestre N»: lo de semestres anteriores, llevado; lo del N, en curso; lo de después,
  // sin marcar. Cuenta el semestre donde está cada materia ahora (tras moverla), optativas incluidas.
  const voyEn = (num: number) => setB((x) => {
    const estados = { ...x.estados };
    for (const { id, sem } of todas(x)) {
      if (sem < num) estados[id] = 'cursada';
      else if (sem === num) estados[id] = 'cursando';
      else delete estados[id];
    }
    return { ...x, estados };
  });

  const terminar = () => {
    const estados: Record<string, EstadoMateria | null> = {};
    for (const id of Object.keys(guardado)) if (!b.estados[id]) estados[id] = null;
    for (const [id, e] of Object.entries(b.estados)) if (guardado[id] !== e) estados[id] = e;
    const movidas: Record<string, number | null> = {};
    for (const id of Object.keys(movGuardadas)) if (!(id in b.movidas)) movidas[id] = null;
    for (const [id, n] of Object.entries(b.movidas)) if (movGuardadas[id] !== n) movidas[id] = n;
    const mismasOpt = added.length === b.optativas.length
      && added.every((a, i) => a.id === b.optativas[i].id && a.semestre === b.optativas[i].semestre);
    if (Object.keys(estados).length || Object.keys(movidas).length || !mismasOpt) {
      aplicarPlan({ estados, optativas: b.optativas, movidas });
    }
    onTerminar();
  };

  // Materias de cada semestre: primero las del plan, luego las obligatorias movidas aquí, luego las optativas
  const porSem = useMemo(() => {
    const m = new Map<number, { obl: Materia[]; movidas: Materia[]; opt: Materia[] }>();
    for (const s of SEMESTRES) m.set(s.semestre, { obl: [], movidas: [], opt: [] });
    for (const s of SEMESTRES) {
      for (const mat of s.materias) {
        const n = b.movidas[mat.id];
        if (n === undefined) m.get(s.semestre)!.obl.push(mat); else m.get(n)?.movidas.push(mat);
      }
    }
    for (const o of b.optativas) {
      const mat = materiaById(o.id);
      if (mat) m.get(o.semestre)?.opt.push(mat);
    }
    return m;
  }, [b.movidas, b.optativas]);

  const ocupadas = useMemo(() => new Map(b.optativas.map((o) => [o.id, o.semestre])), [b.optativas]);
  const total = Object.keys(b.estados).length;
  const nota = (id: string) => {
    if (PLAN_SEM[id] === undefined) return `Optativa · ${optativa(id)?.bloque.label ?? ''}`;
    return b.movidas[id] !== undefined ? `Del plan: ${ordinal(PLAN_SEM[id])}` : null;
  };
  const tarjeta = (m: Materia) => (
    <Tarjeta key={m.id} m={m} estado={b.estados[m.id]} nota={nota(m.id)} img={materiaImg(m, covers, custom)}
      color={materiaColor(m, covers, custom)} onToca={tocar} onOpciones={abrirOpciones} />
  );

  const mOpciones = opciones ? materiaById(opciones) : undefined;

  return (
    <>
      <div className="bv-scroll">
        <header className="bv-head">
          <button type="button" className="link bv-atras" onClick={onAtras}>‹ Atrás</button>
          <p className="bv-paso">Paso 2 de 2</p>
          <h1 className="bv-titulo">Tu mapa curricular</h1>
          <p className="bv-sub muted">
            Toca cada materia para marcar si ya la llevaste o la estás llevando. En las casillas elige tus optativas.
            Con ⋯ (o manteniendo presionada una materia) puedes moverla de semestre.
          </p>
          <ul className="bv-leyenda" aria-label="Cómo se marca">
            <li data-estado="no">Sin marcar</li>
            <li data-estado="cursada">Ya la llevé</li>
            <li data-estado="cursando">La estoy llevando</li>
          </ul>
        </header>

        <section className="bv-voy glass" aria-label="Atajo por semestre">
          <b className="bv-voy-t">¿En qué semestre vas?</b>
          <div className="chips bv-voy-chips">
            {SEMESTRES.map((s) => (
              <button key={s.semestre} type="button" className="chip" onClick={() => voyEn(s.semestre)}>{ordinal(s.semestre)}</button>
            ))}
          </div>
          <small className="muted bv-voy-nota">Marca los anteriores como llevados y ese como en curso. Luego ajusta lo que haga falta.</small>
        </section>

        <div className="bv-mapa">
          {SEMESTRES.map((s) => {
            const g = porSem.get(s.semestre)!;
            const mats = [...g.obl, ...g.movidas, ...g.opt];
            const ids = mats.map((m) => m.id);
            const n = ids.reduce((k, id) => k + (b.estados[id] ? 1 : 0), 0);
            const todo = ids.length > 0 && ids.every((id) => b.estados[id] === 'cursada');
            const vacias = Math.max(0, ranurasOptativas(s.semestre) - g.opt.length);
            return (
              <section key={s.semestre} className="bv-sem glass" data-sem={s.semestre} aria-labelledby={`bv-sem-${s.semestre}`}>
                <header className="bv-sem-head">
                  <span className="bv-sem-num" aria-hidden>{s.semestre}</span>
                  <span className="bv-sem-info">
                    <h2 id={`bv-sem-${s.semestre}`} className="bv-sem-t">{s.titulo}</h2>
                    <small className="bv-sem-n muted">
                      {ids.length ? `${n} de ${ids.length} marcada${ids.length === 1 ? '' : 's'}` : 'Solo optativas'}
                    </small>
                  </span>
                  {ids.length > 0 && (
                    <button type="button" className={todo ? 'chip active bv-sem-todo' : 'chip bv-sem-todo'} onClick={() => semestreEntero(ids)}>
                      {todo ? 'Quitar marcas' : 'Todo llevado'}
                    </button>
                  )}
                </header>
                <ul className="bv-mats">
                  {mats.map(tarjeta)}
                  {Array.from({ length: vacias }, (_, i) => (
                    <li key={`r${i}`} className="bv-ranura-w">
                      <button type="button" className="bv-ranura" aria-haspopup="dialog"
                        aria-label={`Elegir una optativa de ${ordinal(s.semestre)} semestre`}
                        onClick={() => setElegir({ semestre: s.semestre })}>
                        <span className="bv-ranura-plus" aria-hidden>+</span>
                        <span className="bv-ranura-txt">
                          <b>Optativa</b>
                          <small className="muted">Toca para elegir cuál metiste</small>
                        </span>
                      </button>
                    </li>
                  ))}
                  {vacias === 0 && (
                    <li className="bv-mas-w">
                      <button type="button" className="bv-mas" aria-haspopup="dialog"
                        aria-label={`Agregar otra optativa en ${ordinal(s.semestre)} semestre`}
                        onClick={() => setElegir({ semestre: s.semestre })}>
                        <span className="bv-mas-c" aria-hidden>+</span>
                        <small className="bv-mas-txt muted">Agregar otra</small>
                      </button>
                    </li>
                  )}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      <footer className="bv-pie">
        <button type="button" className="ss-btn ss-primary bv-seguir" onClick={terminar}>
          {total ? `Terminar (${total} marcada${total === 1 ? '' : 's'})` : 'Terminar'}
        </button>
        <button type="button" className="link bv-omitir" onClick={onTerminar}>Omitir</button>
        <p className="bv-nota muted">Puedes cambiarlo después; nada de esto es definitivo.</p>
      </footer>

      {mOpciones && (
        <HojaOpciones key={mOpciones.id} m={mOpciones} estado={b.estados[mOpciones.id]} semestre={semDe(b, mOpciones.id)}
          onEstado={(e) => ponerEstado(mOpciones.id, e)} onMover={(n) => mover(mOpciones.id, n)}
          onQuitar={() => quitar(mOpciones.id)}
          onCambiar={(sem) => setElegir({ semestre: sem, cambia: mOpciones.id })}
          onClose={() => setOpciones(null)} />
      )}
      {elegir && (
        <Suspense fallback={null}>
          <ElegirOptativa semestre={elegir.semestre} cambia={elegir.cambia ? materiaById(elegir.cambia)?.name : undefined}
            ocupadas={ocupadas} onElegir={ponerOptativa} onClose={() => setElegir(null)} />
        </Suspense>
      )}
    </>
  );
}

/** Hoja de opciones de una materia: estado, «Mover a…», volver a su semestre del plan y, si es
 *  optativa, cambiarla por otra o quitarla. Se monta solo al abrirla. */
function HojaOpciones({ m, estado, semestre, onEstado, onMover, onQuitar, onCambiar, onClose }: {
  m: Materia; estado: EstadoMateria | undefined; semestre: number | null;
  onEstado: (e: EstadoMateria | null) => void; onMover: (sem: number) => void;
  onQuitar: () => void; onCambiar: (sem: number) => void; onClose: () => void;
}) {
  const hoja = useSheet(onClose);
  const plan = PLAN_SEM[m.id];
  const esOpt = plan === undefined;
  const ESTADOS: { e: EstadoMateria | null; t: string }[] = [
    { e: null, t: 'Sin marcar' }, { e: 'cursada', t: 'Ya la llevé' }, { e: 'cursando', t: 'La estoy llevando' },
  ];

  return createPortal(
    <div ref={hoja.sheetRef} className={`${hoja.className} bv-hoja bv-hoja-mover`} role="dialog" aria-label={`Opciones de ${m.name}`}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">{m.name}</b>
      </div>
      <div className="ss-body bv-hoja-body">
        <p className="muted bv-hoja-msg">
          {esOpt ? `Optativa · ${optativa(m.id)?.bloque.label ?? ''}` : `Obligatoria de ${ordinal(plan)} semestre`}
          {semestre !== null && (esOpt || semestre !== plan) ? ` · ahora en ${ordinal(semestre)}` : ''}
        </p>

        <h3 className="bv-op-t">Estado</h3>
        <div className="chips bv-op-estados" role="radiogroup" aria-label="Estado">
          {ESTADOS.map(({ e, t }) => {
            const on = (estado ?? null) === e;
            return (
              <button key={t} type="button" role="radio" aria-checked={on} data-estado={e ?? 'no'}
                className={on ? 'chip active' : 'chip'} onClick={() => onEstado(e)}>{t}</button>
            );
          })}
        </div>

        <h3 className="bv-op-t">Mover a…</h3>
        <small className="muted bv-op-nota">Por si la adelantaste o la inscribiste después.</small>
        <div className="chips bv-op-sems" role="radiogroup" aria-label="Semestre">
          {SEMESTRES.map(({ semestre: n }) => (
            <button key={n} type="button" role="radio" aria-checked={n === semestre}
              aria-label={`${ordinal(n)} semestre${n === plan ? ' (su semestre del plan)' : ''}`}
              className={n === semestre ? 'chip active' : n === plan ? 'chip bv-op-plan' : 'chip'}
              onClick={() => { if (n !== semestre) { onMover(n); hoja.close(); } }}>
              {ordinal(n)}
            </button>
          ))}
        </div>
        {!esOpt && semestre !== plan && (
          <button type="button" className="ss-btn bv-op-volver" onClick={() => { onMover(plan); hoja.close(); }}>
            Volver a su semestre del plan ({ordinal(plan)})
          </button>
        )}

        {esOpt && semestre !== null && (
          <div className="bv-op-btns">
            <button type="button" className="ss-btn bv-op-cambiar" onClick={() => { onCambiar(semestre); hoja.close(); }}>Cambiar por otra</button>
            <button type="button" className="ss-btn bv-op-quitar" onClick={() => { onQuitar(); hoja.close(); }}>Quitar</button>
          </div>
        )}
      </div>
    </div>,
    capaBv(),
  );
}
