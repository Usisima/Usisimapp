import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { PencilIcon, PlusIcon, StarIcon } from './Icons';
import { tapProps } from '../lib/tap';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { pushTemaReciente } from '../data/temasRecientes';
import type { Materia } from '../data/plan';
import { editAvance, uid, useAvance, TIPOS_RESULTADO, type Resultado, type TipoResultado } from '../data/avance';

// Texto con LaTeX: $…$ en línea y $$…$$ aparte, con KaTeX (si no compila, se deja el texto)
function tex(src: string, display: boolean) {
  try { return katex.renderToString(src, { displayMode: display, throwOnError: true, strict: 'ignore', output: 'html' }); }
  catch { return null; }
}
function TexText({ text, className }: { text: string; className?: string }) {
  const parts = useMemo(() => text.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g), [text]);
  return (
    <div className={className}>
      {parts.map((p, i) => {
        const block = p.startsWith('$$') && p.endsWith('$$') && p.length > 4;
        const inline = !block && p.startsWith('$') && p.endsWith('$') && p.length > 2;
        if (!block && !inline) return <Fragment key={i}>{p}</Fragment>;
        const html = tex(block ? p.slice(2, -2) : p.slice(1, -1), block);
        return html
          ? <span key={i} className={block ? 'rs-block' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
          : <Fragment key={i}>{p}</Fragment>;
      })}
    </div>
  );
}

const VACIO = { tipo: 'Teorema' as TipoResultado, titulo: '', enunciado: '', demo: '' };

function Editor({ inicial, onSave, onCancel, onDelete }: {
  inicial: typeof VACIO; onSave: (r: typeof VACIO) => void; onCancel: () => void; onDelete?: () => void;
}) {
  const [r, setR] = useState(inicial);
  const [ver, setVer] = useState(false);
  const set = (p: Partial<typeof VACIO>) => setR((x) => ({ ...x, ...p }));
  return (
    <form className="rs-editor" onSubmit={(e) => { e.preventDefault(); if (r.titulo.trim() || r.enunciado.trim()) onSave(r); }}>
      <div className="rs-tipos">
        {TIPOS_RESULTADO.map((t) => (
          <button key={t} type="button" className={r.tipo === t ? 'on' : ''} onClick={() => set({ tipo: t })}>{t}</button>
        ))}
      </div>
      <input placeholder="Nombre (p. ej. Teorema del valor medio)" value={r.titulo} onChange={(e) => set({ titulo: e.target.value })} />
      <textarea rows={4} placeholder="Enunciado. Usa $…$ para LaTeX en línea y $$…$$ para fórmulas aparte."
        value={r.enunciado} onChange={(e) => set({ enunciado: e.target.value })} />
      <textarea rows={3} placeholder="Demostración o idea clave (opcional)" value={r.demo} onChange={(e) => set({ demo: e.target.value })} />
      <label className="rs-ver"><input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} /> Vista previa</label>
      {ver && (
        <div className="rs-card preview">
          <TexText className="rs-enun" text={r.enunciado || '…'} />
          {r.demo && <TexText className="rs-demo" text={r.demo} />}
        </div>
      )}
      <div className="av-row">
        {onDelete && <button type="button" className="av-btn danger" onClick={() => { if (confirm('¿Borrar este resultado?')) onDelete(); }}>Borrar</button>}
        <span style={{ flex: 1 }} />
        <button type="button" className="av-btn" onClick={onCancel}>Cancelar</button>
        <button type="submit" className="av-btn solid">Guardar</button>
      </div>
    </form>
  );
}

// Tarjeta de un resultado: tocarla la abre (muestra la demostración) y la manda a «Seguir leyendo»
function Tarjeta({ m, r, n, foco, onEdit }: { m: Materia; r: Resultado; n: number; foco: boolean; onEdit: () => void }) {
  const [open, setOpen] = useState(foco);
  const favs = useFavoritos();
  const key = `materia:${m.id}:${r.id}`;
  const fav = isFavTema(key, favs);
  const titulo = r.titulo || r.tipo;
  const toggle = () => {
    if (!open) pushTemaReciente({ materiaId: m.id, temaId: r.id, titulo });
    setOpen(!open);
  };
  const stop = { onPointerDown: (e: { stopPropagation(): void }) => e.stopPropagation(), onPointerUp: (e: { stopPropagation(): void }) => e.stopPropagation() };
  return (
    <article className={`rs-card${open ? ' open' : ''}${foco ? ' flash' : ''}`} data-res={r.id} {...tapProps(toggle)}>
      <header>
        <span className="thm-n">{n}</span>
        <div>
          <small>{r.tipo}</small>
          <b>{r.titulo || 'Sin nombre'}</b>
        </div>
        <button type="button" className={`tm-star${fav ? ' on' : ''}`} aria-pressed={fav} aria-label={fav ? 'Quitar de favoritos' : 'Añadir a favoritos'} {...stop}
          onClick={(e) => { e.stopPropagation(); toggleFavTema({ key, titulo, sub: m.name, materiaId: m.id }); }}>
          <StarIcon filled={fav} />
        </button>
        <button type="button" className="icon-btn rs-pen" aria-label="Editar" {...stop} onClick={(e) => { e.stopPropagation(); onEdit(); }}><PencilIcon /></button>
      </header>
      {r.enunciado && <TexText className="rs-enun" text={r.enunciado} />}
      {r.demo && (open
        ? <TexText className="rs-demo" text={r.demo} />
        : <span className="rs-demo-btn">Ver demostración</span>)}
    </article>
  );
}

// Teoremario propio: los resultados importantes de la materia, con enunciado en LaTeX y demostración.
// temaId: id de un resultado al que se llega desde Inicio (se abre y se trae a la vista)
export default function MateriaResultados({ m, temaId }: { m: Materia; temaId?: string }) {
  const materiaId = m.id;
  const { resultados } = useAvance(materiaId);
  const [editando, setEditando] = useState<string | null>(null); // id, 'nuevo' o null
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!temaId) return;
    let raf = 0;
    const go = () => {
      if (document.querySelector('.app.switching')) { raf = requestAnimationFrame(go); return; }
      ref.current?.querySelector(`[data-res="${CSS.escape(temaId)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [temaId]);

  const save = (id: string | null) => (r: typeof VACIO) => {
    const limpio = { tipo: r.tipo, titulo: r.titulo.trim(), enunciado: r.enunciado.trim(), demo: r.demo.trim() || undefined };
    editAvance(materiaId, (a) => ({
      resultados: id ? a.resultados.map((x) => (x.id === id ? { ...x, ...limpio } : x)) : [...a.resultados, { id: uid(), ...limpio }],
    }));
    setEditando(null);
  };

  return (
    <div className="rs" ref={ref}>
      {resultados.length === 0 && editando !== 'nuevo' && (
        <p className="empty mp-none">Arma tu teoremario: los teoremas, lemas y definiciones clave de la materia, con sus fórmulas en LaTeX.</p>
      )}
      {resultados.map((r, i) => editando === r.id
        ? <Editor key={r.id} inicial={{ ...VACIO, ...r, demo: r.demo ?? '' }} onSave={save(r.id)} onCancel={() => setEditando(null)}
            onDelete={() => { editAvance(materiaId, (a) => ({ resultados: a.resultados.filter((x) => x.id !== r.id) })); setEditando(null); }} />
        : <Tarjeta key={r.id} m={m} r={r} n={i + 1} foco={temaId === r.id} onEdit={() => setEditando(r.id)} />)}
      {editando === 'nuevo'
        ? <Editor inicial={VACIO} onSave={save(null)} onCancel={() => setEditando(null)} />
        : <button type="button" className="av-btn ghost" onClick={() => setEditando('nuevo')}><PlusIcon /> Añadir resultado</button>}
    </div>
  );
}
