// Lector de Markdown mínimo para los textos legales (docs/legal/*.md): títulos, párrafos, listas,
// citas (el «En pocas palabras»), tablas, negritas, enlaces y correos. No genera HTML: devuelve un
// árbol que pinta Legal.tsx con React y, para la versión estática de public/legal/, un script que
// lo convierte en HTML. Los comentarios <!-- … --> (notas de revisión) se descartan.
// Solo tipos borrables (sin enum ni namespace): Node lo puede ejecutar quitando los tipos.

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'b'; c: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'a'; href: string; c: Inline[] };

export type Block =
  | { t: 'h'; n: 1 | 2 | 3; c: Inline[] }
  | { t: 'p'; c: Inline[] }
  | { t: 'ul' | 'ol'; items: Inline[][] }
  | { t: 'quote'; blocks: Block[] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'hr' };

const CORREO = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

// Texto suelto: los correos se vuelven enlaces mailto
function texto(s: string, out: Inline[]) {
  let i = 0;
  for (const m of s.matchAll(CORREO)) {
    if (m.index > i) out.push({ t: 'text', v: s.slice(i, m.index) });
    out.push({ t: 'a', href: `mailto:${m[0]}`, c: [{ t: 'text', v: m[0] }] });
    i = m.index + m[0].length;
  }
  if (i < s.length) out.push({ t: 'text', v: s.slice(i) });
}

export function inline(s: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let i = 0;
  for (const m of s.matchAll(re)) {
    if (m.index > i) texto(s.slice(i, m.index), out);
    if (m[1] != null) out.push({ t: 'b', c: inline(m[1]) });
    else if (m[2] != null) out.push({ t: 'code', v: m[2] });
    else out.push({ t: 'a', href: m[4], c: [{ t: 'text', v: m[3] }] });
    i = m.index + m[0].length;
  }
  if (i < s.length) texto(s.slice(i), out);
  return out;
}

const celdas = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()));
const esLista = (l: string) => /^\s*(?:[-*]|\d+\.)\s+/.test(l);

export function parse(md: string): Block[] {
  const lines = md.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n');
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const h = /^(#{1,3})\s+(.*)$/.exec(l);
    if (h) { out.push({ t: 'h', n: h[1].length as 1 | 2 | 3, c: inline(h[2]) }); i++; continue; }
    if (/^\s*---+\s*$/.test(l)) { out.push({ t: 'hr' }); i++; continue; }
    if (l.startsWith('>')) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^>\s?/, ''));
      out.push({ t: 'quote', blocks: parse(q.join('\n')) });
      continue;
    }
    if (l.trim().startsWith('|')) {
      const filas: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) filas.push(lines[i++]);
      const cuerpo = filas.slice(1).filter((f) => !/^\s*\|[\s:|-]+\|\s*$/.test(f));
      out.push({ t: 'table', head: celdas(filas[0]), rows: cuerpo.map(celdas) });
      continue;
    }
    if (esLista(l)) {
      const tipo = /^\s*\d+\./.test(l) ? 'ol' : 'ul';
      const items: Inline[][] = [];
      while (i < lines.length && esLista(lines[i])) items.push(inline(lines[i++].replace(/^\s*(?:[-*]|\d+\.)\s+/, '')));
      out.push({ t: tipo, items });
      continue;
    }
    const p: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|>|\s*\|)/.test(lines[i]) && !esLista(lines[i])) p.push(lines[i++].trim());
    out.push({ t: 'p', c: inline(p.join(' ')) });
  }
  return out;
}

/** Texto plano de un fragmento (para títulos y búsquedas). */
export const plano = (c: Inline[]): string =>
  c.map((x) => (x.t === 'text' || x.t === 'code' ? x.v : plano(x.c))).join('');
