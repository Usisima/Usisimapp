import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { Teorema } from '../data/mates';
import { rich } from '../lib/rich';

// LaTeX → HTML con KaTeX (sin conexión, también en el APK). Si no compila, null y se usa el texto.
function renderTex(tex: string): string | null {
  try {
    return katex.renderToString(tex, { displayMode: true, throwOnError: true, strict: 'ignore', output: 'html' });
  } catch {
    return null;
  }
}

// Ficha de un teorema o resultado: número de importancia, nombre y año; la fórmula en una pizarra
// (LaTeX); qué dice y por qué importa.
export default function TheoremCard({ t, n }: { t: Teorema; n: number }) {
  const html = useMemo(() => (t.latex ? renderTex(t.latex) : null), [t.latex]);
  return (
    <article className="thm">
      <header className="thm-head">
        <span className="thm-n">{n}</span>
        <div>
          <b className="thm-name">{rich(t.nombre)}</b>
          {t.año && t.año !== '—' && <span className="thm-year">{t.año}</span>}
        </div>
      </header>
      {html
        ? <div className="thm-board tex" dangerouslySetInnerHTML={{ __html: html }} />
        : t.formula && <div className="thm-board"><span>{rich(t.formula)}</span></div>}
      <p className="thm-text">{rich(t.enunciado)}</p>
      {t.importancia && (
        <p className="thm-why"><b>Por qué importa</b>{rich(t.importancia)}</p>
      )}
    </article>
  );
}
