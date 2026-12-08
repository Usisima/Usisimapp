import { Fragment, useSyncExternalStore, type ReactNode } from 'react';
// La hoja de estilos de KaTeX va con el resto (mismo orden en la cascada que antes); el código
// (≈235 KB) se carga aparte, en segundo plano tras arrancar o la primera vez que hace falta: solo lo
// usan las pizarras de los teoremas y los resultados de las materias.
import 'katex/dist/katex.min.css';

type Katex = typeof import('katex').default;
let katex: Katex | null = null;
let loading: Promise<unknown> | null = null;
const listeners = new Set<() => void>();
/** Carga KaTeX (una sola vez); al llegar, se vuelven a dibujar los que lo esperaban (useKatex). */
export function loadKatex() {
  return loading ??= import('katex')
    .then((m) => { katex = m.default; listeners.forEach((f) => f()); })
    .catch((e) => { console.warn('KaTeX:', e); loading = null; });
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const ready = () => katex !== null;
/** true cuando KaTeX ya está cargado (si no, lo pide); el componente se vuelve a dibujar al llegar. */
export function useKatex(): boolean {
  if (!katex) loadKatex();
  return useSyncExternalStore(subscribe, ready, ready);
}

// LaTeX → HTML con KaTeX (sin conexión, también en el APK). Si no compila, null; mientras KaTeX
// aún no se carga, también null (y se pide): quien lo use con useKatex se redibuja al llegar.
// Se recuerdan las últimas fórmulas: los textos fijos no se recompilan en cada render, y las que se
// van escribiendo (vista previa al editar) no llenan la memoria.
const cache = new Map<string, string | null>();
const CACHE_MAX = 400;
export function tex(src: string, display = false): string | null {
  const k = (display ? 'D' : 'I') + src;
  const hit = cache.get(k);
  if (hit !== undefined) return hit;
  if (!katex) { loadKatex(); return null; }
  let html: string | null;
  try {
    html = katex.renderToString(src, { displayMode: display, throwOnError: true, strict: 'ignore', output: 'html' });
  } catch {
    html = null;
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(k, html);
  return html;
}

// Lee x^{...} / a_{...} con llaves anidadas (2^{2^{j}}): superíndice y subíndice
function scripts(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0, plain = '';
  const flush = () => { if (plain) { out.push(<Fragment key={`${key}.${out.length}`}>{plain}</Fragment>); plain = ''; } };
  while (i < text.length) {
    const c = text[i];
    if ((c === '^' || c === '_') && text[i + 1] === '{') {
      let depth = 0, j = i + 1;
      for (; j < text.length; j++) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}' && --depth === 0) break;
      }
      if (j < text.length) {
        flush();
        const inner = scripts(text.slice(i + 2, j), `${key}.${out.length}`);
        const k = `${key}.${out.length}`;
        out.push(c === '^' ? <sup key={k}>{inner}</sup> : <sub key={k}>{inner}</sub>);
        i = j + 1;
        continue;
      }
    }
    plain += c;
    i++;
  }
  flush();
  return out;
}

// Fórmulas en los textos: $...$ con LaTeX (KaTeX en línea) y las sencillas x^{2}, a_{n}
function partes(text: string): ReactNode {
  const parts = text.split(/(\$[^$]+\$)/);
  return parts.map((p, i) => {
    if (p.length > 2 && p.startsWith('$') && p.endsWith('$')) {
      const html = tex(p.slice(1, -1));
      if (html) return <span key={i} className="tex-inline" dangerouslySetInnerHTML={{ __html: html }} />;
    }
    return <Fragment key={i}>{scripts(p, String(i))}</Fragment>;
  });
}
// Con LaTeX, se redibuja cuando llega KaTeX
function ConTex({ text }: { text: string }) {
  useKatex();
  return partes(text);
}
export function rich(text: string): ReactNode {
  return text.includes('$') ? <ConTex text={text} /> : partes(text);
}
