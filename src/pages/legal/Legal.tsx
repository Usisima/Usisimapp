import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackIcon, ChevronIcon } from '../../components/Icons';
import { goBack, useBackHandler } from '../../lib/back';
import { cargarDoc, docDeEnlace, DOCUMENTOS, type DocLegal } from './documentos';
import { parse, type Block, type Inline } from './markdown';

export type { DocLegal } from './documentos';

// Textos legales dentro de la app: la lista de documentos y el lector de cada uno. Los textos se
// escriben en docs/legal/*.md y se pintan aquí sin HTML crudo. Un enlace a otro documento
// («terminos.md») lo abre aquí mismo; los de fuera se abren en el navegador.

function Trozos({ c, abrir }: { c: Inline[]; abrir: (d: DocLegal) => void }): ReactNode {
  return c.map((x, i) => {
    if (x.t === 'text') return <Fragment key={i}>{x.v}</Fragment>;
    if (x.t === 'code') return <code key={i}>{x.v}</code>;
    if (x.t === 'b') return <strong key={i}><Trozos c={x.c} abrir={abrir} /></strong>;
    const doc = docDeEnlace(x.href);
    if (doc) {
      return <button key={i} type="button" className="legal-link" onClick={() => abrir(doc)}><Trozos c={x.c} abrir={abrir} /></button>;
    }
    const fuera = /^https?:/.test(x.href);
    return (
      <a key={i} className="legal-link" href={x.href} {...(fuera && { target: '_blank', rel: 'noopener noreferrer' })}>
        <Trozos c={x.c} abrir={abrir} />
      </a>
    );
  });
}

function Bloques({ bloques, abrir }: { bloques: Block[]; abrir: (d: DocLegal) => void }): ReactNode {
  return bloques.map((b, i) => {
    switch (b.t) {
      // El título del documento ya va en la cabecera
      case 'h': return b.n === 1 ? null : b.n === 2
        ? <h2 key={i} className="legal-h2"><Trozos c={b.c} abrir={abrir} /></h2>
        : <h3 key={i} className="legal-h3"><Trozos c={b.c} abrir={abrir} /></h3>;
      case 'p': return <p key={i}><Trozos c={b.c} abrir={abrir} /></p>;
      case 'ul': case 'ol': {
        const L = b.t;
        return <L key={i}>{b.items.map((it, j) => <li key={j}><Trozos c={it} abrir={abrir} /></li>)}</L>;
      }
      case 'quote': return <aside key={i} className="legal-resumen glass"><Bloques bloques={b.blocks} abrir={abrir} /></aside>;
      case 'hr': return <hr key={i} />;
      case 'table': return (
        <div key={i} className="legal-tabla" role="region" aria-label="Tabla" tabIndex={0}>
          <table>
            <thead><tr>{b.head.map((c, j) => <th key={j} scope="col"><Trozos c={c} abrir={abrir} /></th>)}</tr></thead>
            <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}><Trozos c={c} abrir={abrir} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      );
    }
  });
}

/**
 * El contenido de un documento legal, sin cabecera. Sirve dentro de la página Legal y también
 * dentro de una hoja (por ejemplo, al crear una cuenta, para leer los términos sin salir).
 * `onAbrirDoc`: qué hacer con un enlace a otro documento; si no se da, se abre ahí mismo.
 */
export function DocumentoLegal({ id, onAbrirDoc }: { id: DocLegal; onAbrirDoc?: (d: DocLegal) => void }) {
  const [actual, setActual] = useState(id);
  useEffect(() => setActual(id), [id]);
  const [estado, setEstado] = useState<{ id: DocLegal; bloques: Block[] } | 'cargando' | 'error'>('cargando');
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    let vivo = true;
    setEstado('cargando');
    cargarDoc(actual).then(
      (md) => { if (vivo) setEstado({ id: actual, bloques: parse(md) }); },
      () => { if (vivo) setEstado('error'); },
    );
    return () => { vivo = false; };
  }, [actual, intento]);
  const abrir = onAbrirDoc ?? setActual;

  if (estado === 'error') return (
    <div className="legal-doc legal-fallo">
      <p>No se pudo abrir este documento.</p>
      <button type="button" className="chip" onClick={() => setIntento((n) => n + 1)}>Reintentar</button>
    </div>
  );
  if (estado === 'cargando') return <div className="legal-doc legal-cargando" aria-busy="true">Cargando…</div>;
  return <article className="legal-doc"><Bloques bloques={estado.bloques} abrir={abrir} /></article>;
}

/**
 * Página «Legal»: lista de documentos y lector. Con `inicial` abre directamente ese documento
 * y «atrás» sale de la página; sin él, «atrás» desde un documento vuelve a la lista.
 */
export default function Legal({ inicial }: { inicial?: DocLegal }) {
  const [doc, setDoc] = useState<DocLegal | null>(inicial ?? null);
  const [desdeLista, setDesdeLista] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const volverALista = desdeLista && doc !== null;
  useBackHandler(volverALista, () => setDoc(null));
  // Al cambiar de documento (o volver a la lista) se empieza arriba
  useEffect(() => { raiz.current?.scrollIntoView({ block: 'start' }); }, [doc]);

  const abrir = (d: DocLegal) => { setDesdeLista(true); setDoc(d); };
  const titulo = doc ? DOCUMENTOS.find((d) => d.id === doc)!.titulo : 'Legal';

  return (
    <div className="page legal-page" ref={raiz}>
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={volverALista ? () => setDoc(null) : goBack}><BackIcon /></button>
        <h1 className="page-title legal-title">{titulo}</h1>
      </header>

      {doc ? <DocumentoLegal id={doc} onAbrirDoc={abrir} /> : (
        <>
          <p className="legal-intro">
            Qué hace UsisiMath con tus datos, las reglas para usarla y cómo eliminar tu cuenta.
            Si tienes dudas, escribe a <a className="legal-link" href="mailto:gmz_crz@outlook.com">gmz_crz@outlook.com</a>.
          </p>
          <div className="legal-lista glass">
            {DOCUMENTOS.map((d) => (
              <button key={d.id} type="button" className="legal-fila" onClick={() => abrir(d.id)}>
                <span><strong>{d.titulo}</strong><small>{d.detalle}</small></span>
                <ChevronIcon />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
