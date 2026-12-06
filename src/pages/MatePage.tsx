import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BackIcon } from '../components/Icons';
import { goBack } from '../lib/back';
import { TIPO_LABEL, mateById, mateImg, type Mate, type Relacion } from '../data/mates';

// Fórmulas sencillas de las biografías: x^{2} y a_{n} → superíndice y subíndice
function rich(text: string): ReactNode {
  const parts = text.split(/([\^_]\{[^}]*\})/);
  return parts.map((p, i) => {
    const m = p.match(/^([\^_])\{([^}]*)\}$/);
    if (!m) return <Fragment key={i}>{p}</Fragment>;
    return m[1] === '^' ? <sup key={i}>{m[2]}</sup> : <sub key={i}>{m[2]}</sub>;
  });
}

// Una relación: foto (o inicial) del otro, su nombre, el tipo de relación y una nota. Si el otro
// está en la lista, la fila abre su página.
function RelRow({ rel, onOpen }: { rel: Relacion; onOpen: (m: Mate) => void }) {
  const other = rel.id ? mateById(rel.id) : undefined;
  const name = other ? other.full : rel.nombre ?? '';
  const body = (
    <>
      <span className={`rel-av${other ? '' : ' plain'}`} style={other ? { '--c': other.color } as CSSProperties : undefined}>
        {other ? <img src={mateImg(other)} alt="" decoding="async" /> : name.charAt(0)}
      </span>
      <span className="rel-text">
        <span className="rel-head">
          <b>{name}</b>
          {rel.tipos.map((t) => <span key={t} className={`rel-tag ${t}`}>{TIPO_LABEL[t]}</span>)}
        </span>
        {rel.nota && <span className="rel-nota">{rich(rel.nota)}</span>}
      </span>
    </>
  );
  return other
    ? <button type="button" className="rel-row link" onClick={() => onOpen(other)}>{body}<span className="rel-go" aria-hidden>›</span></button>
    : <div className="rel-row">{body}</div>;
}

// Página biográfica: el modelo 3D animado (three.js se carga solo al abrirla), datos y biografía
export default function MatePage({ mate, onOpenMate }: { mate: Mate; onOpenMate: (m: Mate) => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let dispose: (() => void) | null = null, dead = false;
    setStatus('loading');
    import('../lib/hearthling/viewer')
      .then(({ createViewer }) => createViewer(stageRef.current!, mate.state))
      .then((d) => { if (dead) d(); else { dispose = d; setStatus('ready'); } })
      .catch((e) => { console.error('Visor 3D:', e); if (!dead) setStatus('error'); });
    return () => { dead = true; dispose?.(); };
  }, [mate]);

  return (
    <div className="page mate-page" style={{ '--c': mate.color } as CSSProperties}>
      <div className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
      </div>

      {/* Hasta que el modelo carga no se muestra nada; luego aparece con un fundido */}
      <div ref={stageRef} className={`mate-stage ${status}`} />

      <h1 className="mate-name">{mate.full}</h1>
      <p className="mate-sub">{[mate.vida, mate.lugar].filter(Boolean).join(' · ')}</p>
      {mate.area && (
        <div className="mate-areas">
          {mate.area.split(/,\s*/).map((a) => <span key={a} className="chip">{a}</span>)}
        </div>
      )}
      {mate.resumen && <p className="mate-resumen">{rich(mate.resumen)}</p>}
      <div className="mate-bio">
        {mate.bio.map((p, i) => <p key={i}>{rich(p)}</p>)}
      </div>
      {mate.relaciones.length > 0 && (
        <section className="mate-rels">
          <h2>Relaciones</h2>
          {mate.relaciones.map((r) => <RelRow key={r.id ?? r.nombre} rel={r} onOpen={onOpenMate} />)}
        </section>
      )}
    </div>
  );
}
