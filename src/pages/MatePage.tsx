import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import Bookshelf from '../components/Bookshelf';
import TheoremCard from '../components/TheoremCard';
import { BackIcon, StarIcon } from '../components/Icons';
import { isFavMate, toggleFavMate, useFavoritos } from '../data/favoritos';
import { goBack } from '../lib/back';
import { rich } from '../lib/rich';
import { stopScroll, tapProps } from '../lib/tap';
import {
  OBRA_LABEL, TIPO_LABEL, TIPO_GRUPO, mateById, mateImg,
  type Mate, type Relacion, type TipoObra, type TipoRelacion,
} from '../data/mates';

// Cara de un matemático (la foto 3:4 ampliada sobre los ojos) o la inicial si no está en la lista
function Face({ mate, name }: { mate?: Mate; name: string }) {
  return mate
    ? <span className="face" style={{ '--c': mate.color } as CSSProperties}><img src={mateImg(mate)} alt="" decoding="async" /></span>
    : <span className="face plain">{name.charAt(0)}</span>;
}

// Portada circular de Inicio (disco desenfocado y figura que sale por arriba) en pequeño
function MiniCover({ mate }: { mate: Mate }) {
  return (
    <span className="mate-sq rel-sq" style={{ '--c': mate.color, '--blur': mate.blur ? `url("${mate.blur}")` : 'none' } as CSSProperties}>
      <span className="mate-sq-cover">
        <span className="mate-sq-fig"><img src={mateImg(mate)} alt="" decoding="async" /></span>
      </span>
    </span>
  );
}

// Una relación: portada (o inicial), nombre, tipos y nota. Si el otro está en la lista, abre su página.
function RelRow({ rel, onOpen }: { rel: Relacion; onOpen: (m: Mate) => void }) {
  const other = rel.id ? mateById(rel.id) : undefined;
  const name = other ? other.full : rel.nombre ?? '';
  const body = (
    <>
      {other ? <MiniCover mate={other} /> : <Face name={name} />}
      <span className="rel-text">
        <b>{name}</b>
        <span className="rel-tags">
          {rel.tipos.map((t) => <span key={t} className={`tag ${t}`}>{TIPO_LABEL[t]}</span>)}
        </span>
        {rel.nota && <span className="rel-nota">{rich(rel.nota)}</span>}
      </span>
    </>
  );
  return other
    ? <button type="button" className="rel-row link" onClick={() => onOpen(other)}>{body}<span className="chev" aria-hidden>›</span></button>
    : <div className="rel-row">{body}</div>;
}

type Tab = 'bio' | 'obras' | 'teoremas' | 'rels';
const GRUPOS: TipoRelacion[] = ['familia', 'maestro', 'alumno', 'colega', 'rival', 'influencia', 'legado'];

// Página biográfica: modelo 3D animado y tarjeta con sus datos; debajo, pestañas con la biografía
// completa, la cronología de sus obras y sus relaciones con otros matemáticos.
export default function MatePage({ mate, onOpenMate }: { mate: Mate; onOpenMate: (m: Mate) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const tabsMark = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [tab, setTab] = useState<Tab>('bio');
  const [filtro, setFiltro] = useState<TipoObra | 'todas'>('todas');
  const fav = isFavMate(mate.id, useFavoritos());

  useEffect(() => {
    let dispose: (() => void) | null = null, dead = false;
    setStatus('loading');
    import('../lib/hearthling/viewer')
      .then(({ createViewer }) => createViewer(stageRef.current!, mate.state))
      .then((d) => { if (dead) d(); else { dispose = d; setStatus('ready'); } })
      .catch((e) => { console.error('Visor 3D:', e); if (!dead) setStatus('error'); });
    return () => { dead = true; dispose?.(); };
  }, [mate]);

  // Otro matemático: vuelve a la biografía
  useEffect(() => { setTab('bio'); setFiltro('todas'); }, [mate]);

  const minutos = useMemo(() => Math.max(1, Math.round(mate.bio.join(' ').split(/\s+/).length / 200)), [mate]);
  const tiposObra = useMemo(() => {
    const n = new Map<TipoObra, number>();
    for (const o of mate.obras) n.set(o.tipo, (n.get(o.tipo) ?? 0) + 1);
    return [...n];
  }, [mate]);
  const obras = filtro === 'todas' ? mate.obras : mate.obras.filter((o) => o.tipo === filtro);
  const enLista = mate.relaciones.filter((r) => r.id && mateById(r.id));
  const teoremas = mate.teoremas ?? [];

  // Al cambiar de pestaña con las pestañas ya pegadas arriba, el contenido empieza desde su inicio
  const go = (t: Tab) => {
    setTab(t);
    const mark = tabsMark.current, box = mark?.closest<HTMLElement>('.content');
    if (!mark || !box) return;
    stopScroll(box);
    const d = mark.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (d < 0) box.scrollTop += d;
  };

  const [lead, ...resto] = mate.bio;

  return (
    <div className="page mate-page" style={{ '--c': mate.color } as CSSProperties}>
      <div className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <button className={`icon-btn mate-fav${fav ? ' on' : ''}`} aria-pressed={fav}
          aria-label={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'} onClick={() => toggleFavMate(mate.id)}>
          <StarIcon filled={fav} />
        </button>
      </div>

      {/* Hasta que el modelo carga no se muestra nada; luego aparece con un fundido */}
      <div ref={stageRef} className={`mate-stage ${status}`} />

      <header className="mate-hero">
        <h1 className="mate-name">{mate.full}</h1>
        {mate.resumen && <p className="mate-tagline">{rich(mate.resumen)}</p>}
        <dl className="mate-facts">
          <div><dt>Vida</dt><dd>{mate.vida}</dd></div>
          {mate.lugar && <div><dt>Lugar</dt><dd>{mate.lugar}</dd></div>}
        </dl>
        {mate.area && (
          <div className="mate-areas">
            {mate.area.split(/,\s*/).map((a) => <span key={a}>{a}</span>)}
          </div>
        )}
      </header>

      <div ref={tabsMark} />
      <nav className="mate-tabs" role="tablist">
        {([['bio', 'Biografía', null], ['obras', 'Obras', mate.obras.length], ['teoremas', 'Teoremas', teoremas.length], ['rels', 'Relaciones', mate.relaciones.length]] as const)
          .map(([t, label, n]) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} {...tapProps(() => go(t))}>
              {label}{n != null && <small>{n}</small>}
            </button>
          ))}
      </nav>

      {tab === 'bio' && (
        <div className="mate-panel">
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
                <button onClick={() => go('obras')}>Ver las {mate.obras.length}</button>
              </div>
              <Bookshelf obras={mate.obras.slice(0, 5)} />
            </section>
          )}

          {teoremas.length > 0 && (
            <section className="peek">
              <div className="peek-head">
                <h2>Su resultado más famoso</h2>
                {teoremas.length > 1 && <button onClick={() => go('teoremas')}>Ver los {teoremas.length}</button>}
              </div>
              <TheoremCard t={teoremas[0]} n={1} mate={mate} />
            </section>
          )}

          {enLista.length > 0 && (
            <section className="peek">
              <div className="peek-head">
                <h2>Conectado con</h2>
                <button onClick={() => go('rels')}>Ver todas</button>
              </div>
              <div className="faces-row">
                {enLista.map((r) => {
                  const m = mateById(r.id!)!;
                  return (
                    <button key={m.id} className="face-chip" onClick={() => onOpenMate(m)}>
                      <MiniCover mate={m} />
                      <b>{m.name}</b>
                      <small>{TIPO_LABEL[r.tipos[0]]}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {tab === 'teoremas' && (
        <div className="mate-panel thm-list">
          {teoremas.length
            ? teoremas.map((t, i) => <TheoremCard key={t.nombre} t={t} n={i + 1} mate={mate} />)
            : <p className="empty">Pronto habrá aquí sus resultados más importantes.</p>}
        </div>
      )}

      {tab === 'obras' && (
        <div className="mate-panel">
          {tiposObra.length > 1 && (
            <div className="obra-filters">
              <button className={filtro === 'todas' ? 'on' : ''} onClick={() => setFiltro('todas')}>Todas <small>{mate.obras.length}</small></button>
              {tiposObra.map(([t, n]) => (
                <button key={t} className={filtro === t ? `on ${t}` : t} onClick={() => setFiltro(t)}>{OBRA_LABEL[t]} <small>{n}</small></button>
              ))}
            </div>
          )}
          <Bookshelf key={filtro} obras={obras} />
          <p className="shelf-hint">Toca un libro para abrirlo</p>
        </div>
      )}

      {tab === 'rels' && (
        <div className="mate-panel">
          {GRUPOS.map((g) => {
            const list = mate.relaciones.filter((r) => r.tipos[0] === g);
            if (!list.length) return null;
            return (
              <section key={g} className="rel-group">
                <h3><span className={`dot ${g}`} />{TIPO_GRUPO[g]}<small>{list.length}</small></h3>
                <div className="rel-card">
                  {list.map((r) => <RelRow key={r.id ?? r.nombre} rel={r} onOpen={onOpenMate} />)}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
