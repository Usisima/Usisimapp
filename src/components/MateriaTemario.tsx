import { useEffect, useRef, useState, type CSSProperties } from 'react';
import FavStar from './MateriaFavStar';
import { tapProps } from '../lib/tap';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { pushTemaReciente } from '../data/temasRecientes';
import type { Temario } from '../data/temarioCarga';
import type { Materia } from '../data/plan';

// Estrella para guardar un tema (unidad o subtema) en favoritos; quitarla pide confirmación
function Star({ m, temaId, titulo }: { m: Materia; temaId: string; titulo: string }) {
  const key = `materia:${m.id}:${temaId}`;
  const on = isFavTema(key, useFavoritos());
  return <FavStar on={on} onToggle={() => toggleFavTema({ key, titulo, sub: m.name, materiaId: m.id })} />;
}

// Temario oficial, solo de consulta: unidades que se despliegan (con animación de altura, sin
// saltos) con la lista de sus subtemas. Las demostraciones y ejercicios de clase van aparte, en la
// pestaña Clase (MateriaClase).
// temaId: abre y lleva a ese tema («3», «3.2»).
export default function MateriaTemario({ m, t, temaId }: { m: Materia; t: Temario | null | undefined; temaId?: string }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(temaId ? [temaId.split('.')[0]] : []));
  const [flash, setFlash] = useState(temaId);
  const ref = useRef<HTMLDivElement>(null);

  // Llega a un tema concreto: espera a que termine el cambio de pantalla y lo trae a la vista
  const listo = !!t;
  useEffect(() => {
    if (!temaId || !listo) return;
    setOpen((s) => new Set(s).add(temaId.split('.')[0]));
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
  }, [temaId, listo]);

  if (t === undefined) {
    return (
      <div className="tm-temario" aria-busy="true" aria-label="Cargando temario">
        <div className="tm-skel tm-skel-meta" />
        {[0, 1, 2, 3].map((i) => <div key={i} className="tm-skel" />)}
      </div>
    );
  }
  if (!t) return <p className="empty mp-none">Aún no tenemos el temario oficial de esta materia.</p>;

  const total = t.u.reduce((s, u) => s + u.s.length, 0);
  // Un tema cuenta como leído (para «Seguir leyendo» de Inicio) al desplegar su unidad o al tocar un
  // subtema; desplazarse por la lista no registra nada
  const leido = (temaId: string, titulo: string) => pushTemaReciente({ materiaId: m.id, temaId, titulo, tipo: 'Tema' });
  const toggleUnidad = (n: string, titulo: string) => {
    if (!open.has(n)) leido(n, titulo);
    setOpen((s) => { const x = new Set(s); if (x.has(n)) x.delete(n); else x.add(n); return x; });
  };

  return (
    <div className="tm-temario" ref={ref}>
      <p className="tm-meta">
        <i>{t.u.length} unidades</i>
        <i>{total} temas</i>
        {t.h ? <i>{t.h} h de clase</i> : null}
      </p>

      {t.u.map((u, ui) => {
        const on = open.has(u.n);
        return (
          <section key={u.n} className={`tm-unit${on ? ' open' : ''}${flash === u.n ? ' flash' : ''}`}
            data-tema={u.n} style={{ '--i': ui } as CSSProperties}>
            <div className="tm-unit-head" role="button" aria-expanded={on} {...tapProps(() => toggleUnidad(u.n, u.t))}>
              <span className="tm-num">{u.n}</span>
              <span className="tm-unit-title">
                <b>{u.t}</b>
                <small>{u.s.length} temas{u.h ? ` · ${u.h} h` : ''}</small>
              </span>
              <Star m={m} temaId={u.n} titulo={u.t} />
              <span className="tm-chev" aria-hidden>›</span>
            </div>
            <div className="tm-body" inert={!on}>
              <div>
                <ol className="tm-subs">
                  {u.s.map((s, i) => {
                    const id = `${u.n}.${i + 1}`;
                    return (
                      <li key={id} data-tema={id} className={flash === id ? 'flash' : undefined} {...tapProps(() => leido(id, s))}>
                        <span className="tm-sub">
                          <span className="tm-sub-text"><small>{id}</small>{s}</span>
                        </span>
                        <Star m={m} temaId={id} titulo={s} />
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </section>
        );
      })}

      {t.x?.length ? <p className="tm-next"><b>Después sigue</b>{t.x.join(' · ')}</p> : null}
    </div>
  );
}
