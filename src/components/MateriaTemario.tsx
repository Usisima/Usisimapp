import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CheckIcon } from './Icons';
import FavStar from './MateriaFavStar';
import { TemaPiezas, idItem, resumenPiezas } from './MateriaContenido';
import { tapProps } from '../lib/tap';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { toggleVisto, useAvance } from '../data/avance';
import { useContenido, type TemaContenido } from '../data/contenido';
import type { Temario } from '../data/temarioCarga';
import type { Materia } from '../data/plan';

// Estrella para guardar un tema (unidad o subtema) en favoritos; quitarla pide confirmación
function Star({ m, temaId, titulo }: { m: Materia; temaId: string; titulo: string }) {
  const key = `materia:${m.id}:${temaId}`;
  const on = isFavTema(key, useFavoritos());
  return <FavStar on={on} onToggle={() => toggleFavTema({ key, titulo, sub: m.name, materiaId: m.id })} />;
}

const MAS = '__mas'; // «Más material»: temas de contenido sin unidad del temario

// Temario por unidades: cada una se despliega (con animación de altura, sin saltos) con sus subtemas,
// que se marcan como leídos (no cuentan para «Seguir leyendo» de Inicio), y con las demostraciones y
// ejercicios de esa unidad si la materia tiene contenido fijo (src/data/contenido).
// temaId: abre y lleva a ese tema («3», «3.2») o a una pieza de contenido («c:<id>»).
export default function MateriaTemario({ m, t, temaId }: { m: Materia; t: Temario | null | undefined; temaId?: string }) {
  const { vistos } = useAvance(m.id);
  const c = useContenido(m.id);
  // Unidad que contiene el tema pedido: la de su número, o la del tema de contenido de la pieza
  const unidadDe = (id: string) => {
    if (!id.startsWith('c:')) return id.split('.')[0];
    const tema = c?.temas.find((x) => x.items.some((it) => idItem(it.id) === id));
    return tema && t?.u.some((u) => u.n === tema.unidad) ? tema.unidad! : MAS;
  };
  const [open, setOpen] = useState<Set<string>>(() => new Set(temaId && !temaId.startsWith('c:') ? [temaId.split('.')[0]] : []));
  const [flash, setFlash] = useState(temaId);
  const ref = useRef<HTMLDivElement>(null);

  // Llega a un tema concreto: espera a que termine el cambio de pantalla y lo trae a la vista
  const listo = !!t && c !== undefined;
  useEffect(() => {
    if (!temaId || !listo) return;
    setOpen((s) => new Set(s).add(unidadDe(temaId)));
    setFlash(temaId);
    let raf = 0, espera = 0;
    const go = () => {
      if (document.querySelector('.app.switching')) { raf = requestAnimationFrame(go); return; }
      // tras abrir la unidad (su altura se anima .32 s), para que el centro sea el bueno
      espera = window.setTimeout(() => {
        ref.current?.querySelector(`[data-tema="${CSS.escape(temaId)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 340);
    };
    raf = requestAnimationFrame(go);
    const off = setTimeout(() => setFlash(undefined), 2600);
    return () => { cancelAnimationFrame(raf); clearTimeout(espera); clearTimeout(off); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temaId, listo]);

  if (t === undefined) {
    return (
      <div className="tm-temario" aria-busy="true" aria-label="Cargando temario">
        <div className="tm-skel tm-skel-sum" />
        {[0, 1, 2, 3].map((i) => <div key={i} className="tm-skel" />)}
      </div>
    );
  }
  if (!t) return <p className="empty mp-none">Aún no tenemos el temario oficial de esta materia.</p>;

  const total = t.u.reduce((s, u) => s + u.s.length, 0);
  // Solo cuentan los subtemas que existen en este temario (lo guardado puede venir de uno anterior)
  const leidos = vistos.filter((v) => {
    const [u, i] = v.split('.'), k = Number(i);
    return Number.isInteger(k) && k >= 1 && t.u.some((x) => x.n === u && k <= x.s.length);
  }).length;
  const pct = total ? Math.round((leidos / total) * 100) : 0;
  const unidadesHechas = t.u.filter((u) => u.s.length && u.s.every((_, i) => vistos.includes(`${u.n}.${i + 1}`))).length;

  // Contenido fijo repartido por unidad; lo que no tiene unidad (o una que no existe) va al final
  const porUnidad = new Map<string, TemaContenido[]>();
  for (const tema of c?.temas ?? []) {
    const k = tema.unidad && t.u.some((u) => u.n === tema.unidad) ? tema.unidad : MAS;
    porUnidad.set(k, [...(porUnidad.get(k) ?? []), tema]);
  }
  const mas = porUnidad.get(MAS) ?? [];

  const toggleUnidad = (n: string) => setOpen((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  const leer = (id: string) => toggleVisto(m.id, id);

  return (
    <div className="tm-temario" ref={ref}>
      <div className="tm-sum">
        <div className="tm-ring" style={{ '--p': pct } as CSSProperties} role="img" aria-label={`${pct} % leído`}>
          <b>{pct}<small>%</small></b>
        </div>
        <div className="tm-sum-text">
          <b>{leidos === total && total ? 'Temario completo' : leidos ? 'Vas avanzando' : 'Empieza a leer'}</b>
          <span>{leidos} de {total} temas leídos</span>
          <span className="tm-sum-meta">
            <i>{t.u.length} unidades</i>
            {unidadesHechas > 0 && <i>{unidadesHechas} completas</i>}
            {t.h ? <i>{t.h} h de clase</i> : null}
          </span>
        </div>
      </div>

      {t.u.map((u, ui) => {
        const on = open.has(u.n);
        const hechos = u.s.filter((_, i) => vistos.includes(`${u.n}.${i + 1}`)).length;
        const completa = hechos === u.s.length && u.s.length > 0;
        const piezas = porUnidad.get(u.n) ?? [];
        return (
          <section key={u.n} className={`tm-unit${on ? ' open' : ''}${completa ? ' done' : ''}${flash === u.n ? ' flash' : ''}`}
            data-tema={u.n} style={{ '--i': ui, '--up': u.s.length ? hechos / u.s.length : 0 } as CSSProperties}>
            <div className="tm-unit-head" role="button" aria-expanded={on} {...tapProps(() => toggleUnidad(u.n))}>
              <span className="tm-num">{completa ? <CheckIcon /> : u.n}</span>
              <span className="tm-unit-title">
                <b>{u.t}</b>
                <small>
                  {hechos ? `${hechos}/${u.s.length}` : u.s.length} temas{u.h ? ` · ${u.h} h` : ''}
                  {piezas.length > 0 && <em> · {resumenPiezas(piezas)}</em>}
                </small>
              </span>
              <Star m={m} temaId={u.n} titulo={u.t} />
              <span className="tm-chev" aria-hidden>›</span>
            </div>
            <span className="tm-unit-bar" aria-hidden />
            <div className="tm-body" inert={!on}>
              <div>
                <ol className="tm-subs">
                  {u.s.map((s, i) => {
                    const id = `${u.n}.${i + 1}`, leido = vistos.includes(id);
                    return (
                      <li key={id} data-tema={id} className={`${leido ? 'read' : ''}${flash === id ? ' flash' : ''}`}>
                        <button type="button" className="tm-sub" aria-pressed={leido} {...tapProps(() => leer(id))}>
                          <span className="tm-check">{leido && <CheckIcon />}</span>
                          <span className="tm-sub-text"><small>{id}</small>{s}</span>
                        </button>
                        <Star m={m} temaId={id} titulo={s} />
                      </li>
                    );
                  })}
                </ol>
                {piezas.length > 0 && (
                  <div className="tm-piezas">
                    {piezas.map((tema) => <TemaPiezas key={tema.id} m={m} tema={tema} foco={flash} conTitulo={piezas.length > 1 || tema.titulo !== u.t} />)}
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      })}

      {mas.length > 0 && (
        <section className={`tm-unit tm-mas${open.has(MAS) ? ' open' : ''}`} data-tema={MAS} style={{ '--i': t.u.length } as CSSProperties}>
          <div className="tm-unit-head" role="button" aria-expanded={open.has(MAS)} {...tapProps(() => toggleUnidad(MAS))}>
            <span className="tm-num">+</span>
            <span className="tm-unit-title"><b>Más material</b><small>{resumenPiezas(mas)}</small></span>
            <span className="tm-chev" aria-hidden>›</span>
          </div>
          <div className="tm-body" inert={!open.has(MAS)}>
            <div><div className="tm-piezas">{mas.map((tema) => <TemaPiezas key={tema.id} m={m} tema={tema} foco={flash} conTitulo />)}</div></div>
          </div>
        </section>
      )}
      {c?.fuente && <p className="tm-fuente">Material: {c.fuente}</p>}
      {t.x?.length ? <p className="tm-next"><b>Después sigue</b>{t.x.join(' · ')}</p> : null}
    </div>
  );
}
