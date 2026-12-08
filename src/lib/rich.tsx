import { Fragment, type ReactNode } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

// LaTeX → HTML con KaTeX (sin conexión, también en el APK). Si no compila, null.
const cache = new Map<string, string | null>();
export function tex(src: string, display = false): string | null {
  const k = (display ? 'D' : 'I') + src;
  if (!cache.has(k)) {
    try {
      cache.set(k, katex.renderToString(src, { displayMode: display, throwOnError: true, strict: 'ignore', output: 'html' }));
    } catch {
      cache.set(k, null);
    }
  }
  return cache.get(k)!;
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
export function rich(text: string): ReactNode {
  const parts = text.split(/(\$[^$]+\$)/);
  return parts.map((p, i) => {
    if (p.length > 2 && p.startsWith('$') && p.endsWith('$')) {
      const html = tex(p.slice(1, -1));
      if (html) return <span key={i} className="tex-inline" dangerouslySetInnerHTML={{ __html: html }} />;
    }
    return <Fragment key={i}>{scripts(p, String(i))}</Fragment>;
  });
}
