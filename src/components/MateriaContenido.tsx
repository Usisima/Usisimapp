import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import FavStar from './MateriaFavStar';
import { tapProps } from '../lib/tap';
import { tex, useKatex } from '../lib/rich';
import { isFavTema, toggleFavTema, useFavoritos } from '../data/favoritos';
import { pushTemaReciente } from '../data/temasRecientes';
import { ETIQUETA, VER, type ItemContenido, type TemaContenido } from '../data/contenido';
import type { Materia } from '../data/plan';

// ── Markdown sencillo con LaTeX (formato descrito en src/data/contenido/tipos.ts) ──
// Las fórmulas aparte ($$…$$) se apartan primero (pueden tener saltos de línea) y quedan como marcas
// \u0000n\u0000 dentro del texto; luego se parte en bloques por líneas en blanco.
const MARCA = /\u0000(\d+)\u0000/;

function Formula({ src, block }: { src: string; block?: boolean }) {
  const html = tex(src, block);
  if (!html) return <span className={block ? 'md-math md-raw' : 'md-raw'}>{block ? src : `$${src}$`}</span>;
  return <span className={block ? 'md-math' : 'md-tex'} dangerouslySetInnerHTML={{ __html: html }} />;
}

function enLinea(text: string, mates: string[], key: string): ReactNode[] {
  return text.split(/(\u0000\d+\u0000|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*|\*[^*\s][^*\n]*?\*)/g).map((p, i) => {
    const k = `${key}.${i}`;
    const m = MARCA.exec(p);
    if (m && p === m[0]) return <Formula key={k} src={mates[Number(m[1])]} block />;
    if (p.length > 2 && p.startsWith('$') && p.endsWith('$')) return <Formula key={k} src={p.slice(1, -1)} />;
    if (p.length > 4 && p.startsWith('**') && p.endsWith('**')) return <strong key={k}>{enLinea(p.slice(2, -2), mates, k)}</strong>;
    if (p.length > 2 && p.startsWith('*') && p.endsWith('*')) return <em key={k}>{enLinea(p.slice(1, -1), mates, k)}</em>;
    return <Fragment key={k}>{p}</Fragment>;
  });
}

// Líneas de un párrafo: un salto simple se respeta (salvo junto a una fórmula aparte, que ya es bloque)
function lineas(ls: string[], mates: string[], key: string) {
  return ls.map((l, i) => (
    <Fragment key={i}>
      {i > 0 && !MARCA.test(l) && !MARCA.test(ls[i - 1]) && <br />}
      {enLinea(l, mates, `${key}.${i}`)}
    </Fragment>
  ));
}

/** Texto con markdown sencillo y fórmulas de KaTeX. */
export function Md({ text, className }: { text: string; className?: string }) {
  useKatex(); // se redibuja cuando llega KaTeX
  const bloques = useMemo(() => {
    const mates: string[] = [];
    const limpio = text.replace(/\r/g, '').replace(/\$\$([\s\S]+?)\$\$/g, (_, f: string) => `\u0000${mates.push(f.trim()) - 1}\u0000`)
      .replace(/^[ \t]*\\qed[ \t]*$/gm, '∎');
    return { mates, partes: limpio.split(/\n[ \t]*\n/).map((b) => b.split('\n').map((l) => l.trimEnd())).filter((ls) => ls.some((l) => l.trim())) };
  }, [text]);
  const { mates, partes } = bloques;
  return (
    <div className={`md${className ? ` ${className}` : ''}`}>
      {partes.map((ls, i) => {
        const k = String(i);
        if (ls.every((l) => /^\s*[-•]\s+/.test(l))) {
          return <ul key={k}>{ls.map((l, j) => <li key={j}>{enLinea(l.replace(/^\s*[-•]\s+/, ''), mates, `${k}.${j}`)}</li>)}</ul>;
        }
        if (ls.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          return <ol key={k}>{ls.map((l, j) => <li key={j}>{enLinea(l.replace(/^\s*\d+[.)]\s+/, ''), mates, `${k}.${j}`)}</li>)}</ol>;
        }
        if (ls.every((l) => /^\s*>/.test(l))) {
          return <blockquote key={k}>{lineas(ls.map((l) => l.replace(/^\s*>\s?/, '')), mates, k)}</blockquote>;
        }
        return <div key={k} className="md-p">{lineas(ls, mates, k)}</div>;
      })}
    </div>
  );
}

// ── Una pieza: etiqueta, título, enunciado y la solución plegada ──
/** Id con el que se llega a una pieza desde Inicio o favoritos (temaId de MateriaPage). */
export const idItem = (itemId: string) => `c:${itemId}`;

function Pieza({ m, it, foco }: { m: Materia; it: ItemContenido; foco: boolean }) {
  const [montada, setMontada] = useState(foco); // la solución se dibuja la primera vez que se abre
  const [open, setOpen] = useState(foco);
  const favs = useFavoritos();
  const key = `materia:${m.id}:${idItem(it.id)}`;
  const fav = isFavTema(key, favs);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => { if (foco) { setMontada(true); setOpen(true); } }, [foco]);
  const leida = () => pushTemaReciente({ materiaId: m.id, temaId: idItem(it.id), titulo: it.titulo, tipo: ETIQUETA[it.tipo] });
  const toggle = () => {
    if (!it.solucion) return;
    if (!open) leida();
    if (!montada) { setMontada(true); raf.current = requestAnimationFrame(() => { raf.current = requestAnimationFrame(() => setOpen(true)); }); return; }
    setOpen(!open);
  };
  return (
    // Sin solución que abrir, la pieza se cuenta como leída al tocarla (no al solo desplazar)
    <article className={`ct-item t-${it.tipo}${open ? ' open' : ''}${foco ? ' flash' : ''}`} data-tema={idItem(it.id)}
      {...(it.solucion ? null : tapProps(leida))}>
      <header>
        <span className="ct-tag">{ETIQUETA[it.tipo]}</span>
        <b className="ct-title">{it.titulo}</b>
        <FavStar on={fav} onToggle={() => toggleFavTema({ key, titulo: it.titulo, sub: m.name, materiaId: m.id })} />
      </header>
      <Md className="ct-enun" text={it.enunciado} />
      {it.nota && <Md className="ct-nota" text={it.nota} />}
      {it.solucion && (
        <>
          <button type="button" className="ct-ver" aria-expanded={open} {...tapProps(toggle)}>
            {open ? 'Ocultar' : VER[it.tipo]}<i aria-hidden>›</i>
          </button>
          <div className="ct-sol" inert={!open}>
            <div>{montada && <Md className="ct-sol-in" text={it.solucion} />}</div>
          </div>
        </>
      )}
      {it.fuente && <small className="ct-fuente">{it.fuente}</small>}
    </article>
  );
}

/** Piezas de un tema de contenido (dentro de una unidad del temario o en «Más material»). */
export function TemaPiezas({ m, tema, foco, conTitulo }: { m: Materia; tema: TemaContenido; foco?: string; conTitulo?: boolean }) {
  const demos = tema.items.filter((x) => x.tipo === 'demostracion' || x.tipo === 'teorema').length;
  const ejs = tema.items.filter((x) => x.tipo === 'ejercicio').length;
  return (
    <div className="ct-tema">
      {conTitulo && (
        <h4 className="ct-tema-h">
          {tema.titulo}
          <small>{[demos && `${demos} dem.`, ejs && `${ejs} ej.`].filter(Boolean).join(' · ')}</small>
        </h4>
      )}
      {tema.intro && <Md className="ct-intro" text={tema.intro} />}
      {tema.items.map((it) => <Pieza key={it.id} m={m} it={it} foco={foco === idItem(it.id)} />)}
    </div>
  );
}

/** «3 demostraciones · 2 ejercicios» de varios temas. */
export function resumenPiezas(temas: TemaContenido[]) {
  const items = temas.flatMap((t) => t.items);
  const d = items.filter((x) => x.tipo === 'demostracion' || x.tipo === 'teorema').length;
  const e = items.filter((x) => x.tipo === 'ejercicio').length;
  const o = items.length - d - e;
  return [
    d && `${d} ${d === 1 ? 'demostración' : 'demostraciones'}`,
    e && `${e} ${e === 1 ? 'ejercicio' : 'ejercicios'}`,
    o && `${o} más`,
  ].filter(Boolean).join(' · ');
}
