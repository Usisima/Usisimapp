import { Fragment, type ReactNode } from 'react';

// Fórmulas sencillas en los textos: x^{2} y a_{n} → superíndice y subíndice
export function rich(text: string): ReactNode {
  const parts = text.split(/([\^_]\{[^}]*\})/);
  return parts.map((p, i) => {
    const m = p.match(/^([\^_])\{([^}]*)\}$/);
    if (!m) return <Fragment key={i}>{p}</Fragment>;
    return m[1] === '^' ? <sup key={i}>{m[2]}</sup> : <sub key={i}>{m[2]}</sub>;
  });
}
