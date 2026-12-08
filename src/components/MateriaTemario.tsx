import { useEffect, useRef, useState } from 'react';
import { CheckIcon, StarIcon } from './Icons';
import { tapProps } from '../lib/tap';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { toggleVisto, useAvance } from '../data/avance';
import type { Temario } from '../data/temarioCarga';
import type { Materia } from '../data/plan';

// Estrella para guardar un tema (unidad o subtema) en favoritos
function Star({ m, temaId, titulo }: { m: Materia; temaId: string; titulo: string }) {
  const favs = useFavoritos();
  const key = `materia:${m.id}:${temaId}`;
  const on = isFavTema(key, favs);
  return (
    <button type="button" className={`tm-star${on ? ' on' : ''}`} aria-label={on ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      aria-pressed={on} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); toggleFavTema({ key, titulo, sub: m.name, materiaId: m.id }); }}>
      <StarIcon filled={on} />
    </button>
  );
}

// Temario por unidades: cada una se despliega con sus subtemas, que se marcan como leídos (no cuentan
// para «Seguir leyendo» de Inicio). temaId: abre y lleva a ese tema.
export default function MateriaTemario({ m, t, temaId }: { m: Materia; t: Temario | null | undefined; temaId?: string }) {
  const { vistos } = useAvance(m.id);
  const [open, setOpen] = useState<Set<string>>(() => new Set(temaId ? [temaId.split('.')[0]] : []));
  const [flash, setFlash] = useState(temaId);
  const ref = useRef<HTMLDivElement>(null);

  // Llega a un tema concreto: espera a que termine el cambio de pantalla y lo trae a la vista
  useEffect(() => {
    if (!temaId || !t) return;
    setOpen((s) => new Set(s).add(temaId.split('.')[0]));
    setFlash(temaId);
    let raf = 0;
    const go = () => {
      if (document.querySelector('.app.switching')) { raf = requestAnimationFrame(go); return; }
      ref.current?.querySelector(`[data-tema="${CSS.escape(temaId)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    raf = requestAnimationFrame(go);
    const off = setTimeout(() => setFlash(undefined), 2600);
    return () => { cancelAnimationFrame(raf); clearTimeout(off); };
  }, [temaId, t]);

  if (t === undefined) {
    return (
      <div className="tm-temario" aria-busy="true" aria-label="Cargando temario">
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

  const toggleUnidad = (n: string) => {
    const abrir = !open.has(n);
    setOpen((s) => { const c = new Set(s); if (abrir) c.add(n); else c.delete(n); return c; });
  };
  const leer = (id: string) => toggleVisto(m.id, id);

  return (
    <div className="tm-temario" ref={ref}>
      <div className="tm-prog">
        <div><b>{leidos}</b> de {total} temas leídos{t.h ? ` · ${t.h} h de clase` : ''}</div>
        <span><i style={{ width: `${total ? (leidos / total) * 100 : 0}%` }} /></span>
      </div>
      {t.u.map((u) => {
        const on = open.has(u.n);
        const hechos = u.s.filter((_, i) => vistos.includes(`${u.n}.${i + 1}`)).length;
        return (
          <section key={u.n} className={`tm-unit${on ? ' open' : ''}${flash === u.n ? ' flash' : ''}`} data-tema={u.n}>
            <div className="tm-unit-head" role="button" aria-expanded={on} {...tapProps(() => toggleUnidad(u.n))}>
              <span className={`tm-num${hechos === u.s.length && u.s.length ? ' done' : ''}`}>{u.n}</span>
              <span className="tm-unit-title">
                <b>{u.t}</b>
                <small>{u.s.length} temas{u.h ? ` · ${u.h} h` : ''}{hechos ? ` · ${hechos} leídos` : ''}</small>
              </span>
              <Star m={m} temaId={u.n} titulo={u.t} />
              <span className="tm-chev" aria-hidden>›</span>
            </div>
            {on && (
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
            )}
          </section>
        );
      })}
      {t.x?.length ? <p className="tm-next"><b>Después sigue</b>{t.x.join(' · ')}</p> : null}
    </div>
  );
}
