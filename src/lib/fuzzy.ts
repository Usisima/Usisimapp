// Búsqueda tolerante: sin acentos ni mayúsculas, con palabras a medio escribir (predictiva) y con
// errores de escritura (letras de más, de menos, cambiadas o dos letras al revés).

export const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  .replace(/[\^_]\{([^}]*)\}/g, '$1') // x^{2} → x2
  .replace(/[^a-z0-9ñ]+/g, ' ').trim();

// Lo buscado se compara contra cientos de nombres seguidos: se pasa por fold una sola vez (y sus
// palabras sin «de», «la»…), no una vez por nombre
let lastQ: string | null = null, lastFold = '', lastTerms: string[] = [];
function query(q: string) {
  if (q !== lastQ) { lastQ = q; lastFold = fold(q); lastTerms = terms(lastFold); }
  return { q: lastFold, qs: lastTerms };
}

const STOP = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'a', 'en', 'un', 'una', 'al', 'o']);

/** Distancia de edición con trasposición (Damerau, alineación óptima): «gaus» → «gauss» = 1, «eluer» → «euler» = 1. */
function dist(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let pp = new Array<number>(n + 1), p = new Array<number>(n + 1), c = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) p[j] = j;
  for (let i = 1; i <= m; i++) {
    c[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
      c[j] = v;
    }
    [pp, p, c] = [p, c, pp];
  }
  return p[n];
}

/** Errores que se perdonan según lo largo de la palabra escrita. */
const allowed = (len: number) => (len <= 3 ? 0 : len <= 5 ? 1 : 2);

/** Qué tan bien una palabra escrita encaja con una palabra del nombre (menor es mejor; Infinity = no). */
function wordScore(q: string, w: string): number {
  if (w.startsWith(q)) return 0;          // a medio escribir o completa
  if (w.includes(q)) return 0.5;
  const max = allowed(q.length);
  if (!max) return Infinity;
  // contra la palabra entera y contra su principio (por si aún no se termina de escribir)
  let d = dist(q, w);
  for (const k of [q.length - 1, q.length, q.length + 1]) if (k > 0 && k < w.length) d = Math.min(d, dist(q, w.slice(0, k)));
  return d <= max ? 1 + d : Infinity;
}

export interface Prepared { text: string; words: string[] }
export const prepare = (s: string): Prepared => {
  const text = fold(s);
  return { text, words: text.split(' ').filter(Boolean) };
};

/** Las palabras buscadas sin «de», «la»…; si solo había de esas, se quedan todas. */
function terms(q: string): string[] {
  const all = q.split(' ').filter(Boolean);
  const qs = all.filter((t) => !STOP.has(t));
  return qs.length ? qs : all;
}

/** Puntuación de lo buscado contra un nombre preparado: menor es mejor; Infinity si no coincide.
 *  Tal cual al principio = 0, al principio de una palabra = 0.1, en medio = 0.25; si no, cada
 *  palabra buscada (sin «de», «la»…) tiene que encajar con alguna palabra del nombre (desde 0.5;
 *  con errores de escritura, 1.5 o más). */
export function score(text: string, p: Prepared): number {
  const { q, qs } = query(text);
  if (!q) return 0;
  if (p.text.startsWith(q)) return 0;
  if (p.text.includes(` ${q}`)) return 0.1;
  if (p.text.includes(q)) return 0.25;
  let total = 0;
  for (const t of qs) {
    let best = Infinity;
    for (const w of p.words) { const s = wordScore(t, w); if (s < best) best = s; if (!best) break; }
    if (best === Infinity) return Infinity;
    total += best;
  }
  return 0.5 + total;
}

/** Si cada palabra buscada (sin «de», «la»…) aparece tal cual en un texto ya pasado por fold, sin
 *  perdonar errores: para textos largos (enunciados, áreas), donde lo difuso encontraría siempre
 *  alguna palabra parecida. */
export function containsAll(text: string, folded: string): boolean {
  const { q, qs } = query(text);
  return !!q && qs.every((t) => folded.includes(t));
}
