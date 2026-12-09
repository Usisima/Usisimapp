import { useMemo, useRef, useState, type CSSProperties } from 'react';
import Bookshelf from '../components/Bookshelf';
import MateStage from '../components/MateStage';
import { ConnectedRow, RelGroups, relacionados } from '../components/MateRelaciones';
import TheoremCard, { FavToggle } from '../components/TheoremCard';
import { BackIcon } from '../components/Icons';
import { isFavMate, toggleFavMate, useFavoritos } from '../data/favoritos';
import { goBack } from '../lib/back';
import { reaccionMate } from '../lib/hearthling/eventos';
import { rich } from '../lib/rich';
import { stopScroll, tapProps } from '../lib/tap';
import { OBRA_LABEL, mateEdad, type Mate, type TipoObra } from '../data/mates';

type Tab = 'bio' | 'obras' | 'teoremas' | 'rels';
/** Cuántas obras se asoman en la biografía */
const PEEK_OBRAS = 5;

// Página biográfica: modelo 3D animado y tarjeta con sus datos; debajo, pestañas con la biografía
// completa, sus obras en un librero, sus teoremas en pizarra y sus relaciones con otros matemáticos.
// App la monta con el id del matemático como clave: al pasar a otro empieza de cero (en la biografía).
export default function MatePage({ mate, onOpenMate }: { mate: Mate; onOpenMate: (m: Mate) => void }) {
  const tabsMark = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>('bio');
  const [filtro, setFiltro] = useState<TipoObra | 'todas'>('todas');
  const fav = isFavMate(mate.id, useFavoritos());

  const minutos = useMemo(() => Math.max(1, Math.round(mate.bio.join(' ').split(/\s+/).length / 200)), [mate]);
  const tiposObra = useMemo(() => {
    const n = new Map<TipoObra, number>();
    for (const o of mate.obras) n.set(o.tipo, (n.get(o.tipo) ?? 0) + 1);
    return [...n];
  }, [mate]);
  const conectados = useMemo(() => relacionados(mate), [mate]);
  const areas = useMemo(() => [...new Set(mate.area.split(/,\s*/).map((a) => a.trim()).filter(Boolean))], [mate]);
  const obras = filtro === 'todas' ? mate.obras : mate.obras.filter((o) => o.tipo === filtro);
  const teoremas = mate.teoremas ?? [];
  // Edad al morir; sin años que la permitan calcular, mateEdad devuelve las fechas tal cual
  const edad = mateEdad(mate);

  // Al cambiar de pestaña con las pestañas ya pegadas arriba, el contenido empieza desde su inicio
  const go = (t: Tab) => {
    if (t === 'teoremas' && tab !== t && teoremas.length) reaccionMate('teoremas'); // el modelo presume de ellos
    setTab(t);
    const mark = tabsMark.current, box = mark?.closest<HTMLElement>('.content');
    if (!mark || !box) return;
    stopScroll(box);
    const d = mark.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (d < 0) box.scrollTop += d;
  };

  const tabs: [Tab, string, number | null][] = [
    ['bio', 'Biografía', null],
    ['obras', 'Obras', mate.obras.length],
    ['teoremas', 'Teoremas', teoremas.length],
    ['rels', 'Relaciones', mate.relaciones.length],
  ];
  const panel = (t: Tab) => ({ id: `mate-panel-${t}`, role: 'tabpanel', 'aria-labelledby': `mate-tab-${t}` });

  const [lead, ...resto] = mate.bio;

  return (
    <div className="page mate-page" style={{ '--c': mate.color } as CSSProperties}>
      <div className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <FavToggle className="icon-btn mate-fav" on={fav} onToggle={() => { toggleFavMate(mate.id); reaccionMate(fav ? 'favorito-quitado' : 'favorito'); }} />
      </div>

      <MateStage mate={mate} />

      <header className="mate-hero">
        <h1 className="mate-name">{mate.full}</h1>
        {mate.resumen && <p className="mate-tagline">{rich(mate.resumen)}</p>}
        <dl className="mate-facts">
          <div>
            <dt>Vida</dt>
            <dd>{mate.vida}{edad !== mate.vida && <small>{edad}</small>}</dd>
          </div>
          {mate.lugar && <div><dt>Lugar</dt><dd>{mate.lugar}</dd></div>}
        </dl>
        {areas.length > 0 && (
          <div className="mate-areas">
            {areas.map((a) => <span key={a}>{a}</span>)}
          </div>
        )}
      </header>

      <div ref={tabsMark} />
      <nav className="mate-tabs" role="tablist" aria-label="Secciones">
        {tabs.map(([t, label, n]) => (
          <button key={t} id={`mate-tab-${t}`} role="tab" aria-selected={tab === t} aria-controls={`mate-panel-${t}`}
            className={tab === t ? 'on' : ''} {...tapProps(() => go(t))}>
            {label}{n ? <small>{n}</small> : null}
          </button>
        ))}
      </nav>

      {tab === 'bio' && (
        <div className="mate-panel" {...panel('bio')}>
          <article className="bio-card">
            <div className="card-head">
              <h2>Biografía completa</h2>
              <span>{minutos} min de lectura</span>
            </div>
            {lead && <p className="bio-lead">{rich(lead)}</p>}
            {resto.map((p, i) => <p key={i}>{rich(p)}</p>)}
          </article>

          {mate.obras.length > 0 && (
            <section className="peek">
              <div className="peek-head">
                <h2>De su librero</h2>
                {mate.obras.length > PEEK_OBRAS && (
                  <button type="button" onClick={() => go('obras')}>Ver las {mate.obras.length}</button>
                )}
              </div>
              <Bookshelf obras={mate.obras.slice(0, PEEK_OBRAS)} />
            </section>
          )}

          {teoremas.length > 0 && (
            <section className="peek">
              <div className="peek-head">
                <h2>Su resultado más famoso</h2>
                {teoremas.length > 1 && <button type="button" onClick={() => go('teoremas')}>Ver los {teoremas.length}</button>}
              </div>
              <TheoremCard t={teoremas[0]} n={1} mate={mate} />
            </section>
          )}

          {conectados.length > 0 && (
            <section className="peek">
              <div className="peek-head">
                <h2>Conectado con</h2>
                <button type="button" onClick={() => go('rels')}>Ver todas</button>
              </div>
              <ConnectedRow list={conectados} onOpen={onOpenMate} />
            </section>
          )}
        </div>
      )}

      {tab === 'teoremas' && (
        <div className="mate-panel thm-list" {...panel('teoremas')}>
          {teoremas.length
            ? teoremas.map((t, i) => <TheoremCard key={t.nombre} t={t} n={i + 1} mate={mate} />)
            : <p className="empty">Pronto habrá aquí sus resultados más importantes.</p>}
        </div>
      )}

      {tab === 'obras' && (
        <div className="mate-panel" {...panel('obras')}>
          {!mate.obras.length && <p className="empty">Aún no tenemos sus obras.</p>}
          {tiposObra.length > 1 && (
            <div className="obra-filters" role="group" aria-label="Filtrar por tipo">
              <button type="button" aria-pressed={filtro === 'todas'} className={filtro === 'todas' ? 'on' : ''}
                onClick={() => setFiltro('todas')}>Todas <small>{mate.obras.length}</small></button>
              {tiposObra.map(([t, n]) => (
                <button key={t} type="button" aria-pressed={filtro === t} className={filtro === t ? `on ${t}` : t}
                  onClick={() => setFiltro(t)}>{OBRA_LABEL[t]} <small>{n}</small></button>
              ))}
            </div>
          )}
          {mate.obras.length > 0 && (
            <>
              <Bookshelf key={filtro} obras={obras} />
              <p className="shelf-hint">Toca un libro para abrirlo</p>
            </>
          )}
        </div>
      )}

      {tab === 'rels' && (
        <div className="mate-panel" {...panel('rels')}>
          <RelGroups mate={mate} onOpen={onOpenMate} />
        </div>
      )}
    </div>
  );
}
