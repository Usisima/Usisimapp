import type { CSSProperties } from 'react';
import { TIPO_GRUPO, TIPO_LABEL, mateById, mateImg, type Mate, type Relacion, type TipoRelacion } from '../data/mates';
import { rich } from '../lib/rich';
import { llegarPorRelacion } from '../lib/hearthling/eventos';
import { blurVar } from './mateTinte';

// Relaciones de un matemático en su página: la fila «Conectado con» de la biografía y la pestaña
// Relaciones, agrupada por tipo. Las de matemáticos de la lista abren su página.

/** Orden de los grupos en la pestaña Relaciones (cada relación va en el de su primer tipo). */
const GRUPOS: TipoRelacion[] = ['familia', 'maestro', 'alumno', 'colega', 'rival', 'influencia', 'legado'];

// Cara de un matemático (la foto 3:4 ampliada sobre los ojos) o la inicial si no está en la lista
function Face({ mate, name }: { mate?: Mate; name: string }) {
  return mate
    ? <span className="face" style={{ '--c': mate.color } as CSSProperties}><img src={mateImg(mate)} alt="" decoding="async" /></span>
    : <span className="face plain">{name.charAt(0)}</span>;
}

/** Portada circular de Inicio (disco desenfocado y figura que sale por arriba) en pequeño. El tamaño
 *  lo da la clase (--d): rel-sq en las relaciones, stage-sq en el escenario sin modelo. */
export function MiniCover({ mate, className = 'rel-sq' }: { mate: Mate; className?: string }) {
  return (
    <span className={`mate-sq ${className}`} style={{ '--c': mate.color, '--blur': blurVar(mate.blur) } as CSSProperties}>
      <span className="mate-sq-cover">
        <span className="mate-sq-fig"><img src={mateImg(mate)} alt="" decoding="async" /></span>
      </span>
    </span>
  );
}

// Una relación: portada (o inicial), nombre, tipos y nota. Si el otro está en la lista, abre su página.
function RelRow({ rel, onOpen }: { rel: Relacion; onOpen: (m: Mate) => void }) {
  const other = rel.id ? mateById(rel.id) : undefined;
  const name = other?.full ?? rel.nombre ?? rel.id ?? '';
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
    ? <button type="button" className="rel-row link" onClick={() => { llegarPorRelacion(other.id, rel.tipos); onOpen(other); }}>{body}<span className="chev" aria-hidden>›</span></button>
    : <div className="rel-row">{body}</div>;
}

/** Los matemáticos de la lista con los que se relaciona, una vez cada uno, con su primer tipo. */
export function relacionados(mate: Mate): { m: Mate; tipo: TipoRelacion }[] {
  const seen = new Set<string>(), out: { m: Mate; tipo: TipoRelacion }[] = [];
  for (const r of mate.relaciones) {
    const m = r.id ? mateById(r.id) : undefined;
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    out.push({ m, tipo: r.tipos[0] });
  }
  return out;
}

/** «Conectado con»: portadas en fila deslizable. */
export function ConnectedRow({ list, onOpen }: { list: { m: Mate; tipo: TipoRelacion }[]; onOpen: (m: Mate) => void }) {
  return (
    <div className="faces-row">
      {list.map(({ m, tipo }) => (
        <button key={m.id} type="button" className="face-chip" onClick={() => { llegarPorRelacion(m.id, [tipo]); onOpen(m); }}>
          <MiniCover mate={m} />
          <b>{m.name}</b>
          <small>{TIPO_LABEL[tipo]}</small>
        </button>
      ))}
    </div>
  );
}

/** Pestaña Relaciones: un grupo por tipo, con su punto de color y cuántas son. */
export function RelGroups({ mate, onOpen }: { mate: Mate; onOpen: (m: Mate) => void }) {
  if (!mate.relaciones.length) return <p className="empty">Aún no tenemos sus relaciones con otros matemáticos.</p>;
  return (
    <>
      {GRUPOS.map((g) => {
        const list = mate.relaciones.filter((r) => r.tipos[0] === g);
        if (!list.length) return null;
        return (
          <section key={g} className="rel-group">
            <h3><span className={`dot ${g}`} />{TIPO_GRUPO[g]}<small>{list.length}</small></h3>
            <div className="rel-card">
              {list.map((r, i) => <RelRow key={r.id ?? r.nombre ?? i} rel={r} onOpen={onOpen} />)}
            </div>
          </section>
        );
      })}
    </>
  );
}
