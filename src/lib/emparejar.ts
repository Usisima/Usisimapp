import { fold, prepare, score } from './fuzzy';
import type { Libro } from '../data/libros';

// Empareja los PDF de una carpeta con los libros de la bibliografía por el nombre del archivo
// («Spivak - Cálculo infinitesimal 3ed.pdf») frente al título y los apellidos del autor. Solo se
// vincula solo lo que casa claramente; lo dudoso queda como sugerencia para elegir a mano.

export interface Archivo { id: string; nombre: string }
export interface Candidato { libro: string; puntos: number }

const ROM: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6' };
// Palabras que no dicen qué libro es: conectores, «pdf», «edición», idiomas, escaneos…
const RUIDO = new Set([
  'de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'a', 'en', 'un', 'una', 'al', 'o', 'u', 'con', 'para', 'por', 'su', 'sus',
  'the', 'of', 'and', 'to', 'an', 'for', 'in', 'on', 'by', 'with',
  'pdf', 'ed', 'edicion', 'edition', 'ebook', 'libro', 'book', 'scan', 'escaneado', 'completo', 'www', 'com',
  'spanish', 'espanol', 'english', 'version', 'copia', 'copy', 'final', 'ocr',
]);
const esNumeroSuelto = (w: string) => /^\d+(a|o|ra|da|ta|va|na|era|th|nd|rd|st)?$/.test(w); // años, ediciones

/** Palabras con significado y volúmenes («vol2») de un nombre de archivo o un título. */
function palabras(s: string) {
  const t = fold(s.replace(/\.pdf$/i, '').replace(/[_+]+/g, ' '))
    .replace(/\b(?:vol|volumen|volume|tomo)\s*([ivx]+|\d+)\b/g, (_, n: string) => ` vol${ROM[n] ?? n} `);
  const todas = t.split(' ').filter(Boolean);
  const sig = todas.filter((w) => !RUIDO.has(w) && !w.startsWith('vol') && !esNumeroSuelto(w) && w.length >= 3);
  return { sig, vols: todas.filter((w) => /^vol\d+$/.test(w)), inicios: new Set(sig.map((w) => w.slice(0, 3))) };
}

/** Distancia de edición (Levenshtein) con tope: basta saber si es ≤ max. */
function cerca(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let fila = i;
    for (let j = 1; j <= b.length; j++) {
      c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (c[j] < fila) fila = c[j];
    }
    if (fila > max) return false;
    p = c;
  }
  return p[b.length] <= max;
}
/** Una palabra del libro aparece en el archivo: igual, abreviada (≥ 5 letras) o con una errata. */
function aparece(w: string, en: string[]) {
  return en.findIndex((x) => x === w
    || (Math.min(w.length, x.length) >= 5 && (x.startsWith(w) || w.startsWith(x)))
    || (w.length >= 5 && w[0] === x[0] && cerca(w, x, w.length >= 9 ? 2 : 1))); // erratas, no en la primera letra
}

interface LibroPrep { id: string; titulo: string[]; vols: string[]; autores: string[] }
const prepararLibro = (b: Libro): LibroPrep => {
  const t = palabras(b.titulo);
  const autores = b.autor.split(';').flatMap((x) => fold(x.split(',')[0]).split(' ')).filter((w) => w.length >= 3 && !RUIDO.has(w));
  return { id: b.id, titulo: t.sig, vols: t.vols, autores };
};

/** De 0 a ~1: qué tanto el nombre del archivo corresponde a este libro. */
function puntuar(f: ReturnType<typeof palabras>, b: LibroPrep): number {
  if (!b.titulo.length || !f.sig.length) return 0;
  // Atajo (cientos de archivos × cientos de libros): sin ninguna palabra que empiece igual, no es este libro
  if (!b.titulo.some((w) => f.inicios.has(w.slice(0, 3))) && !b.autores.some((w) => f.inicios.has(w.slice(0, 3)))) return 0;
  // Volúmenes distintos («Vol. 1» frente a «Vol. 2»): no es este libro
  if (b.vols.length && f.vols.length && !b.vols.some((v) => f.vols.includes(v))) return 0;
  const usadas = new Set<number>();
  let enTitulo = 0;
  for (const w of b.titulo) { const i = aparece(w, f.sig); if (i >= 0) { enTitulo++; usadas.add(i); } }
  let autor = false;
  for (const w of b.autores) { const i = aparece(w, f.sig); if (i >= 0) { autor = true; usadas.add(i); } }
  const cobertura = enTitulo / b.titulo.length;
  const sobran = (f.sig.length - usadas.size) / f.sig.length; // palabras del archivo que no son de este libro
  const vol = b.vols.length !== f.vols.length && !(b.vols.length && f.vols.length) ? 0.1 : 0;
  return 0.65 * cobertura + (autor ? 0.35 : 0) - 0.25 * sobran - vol;
}

export const SEGURO = 0.72;     // a partir de aquí (y con ventaja clara) se vincula solo
const SUGERENCIA = 0.4;         // a partir de aquí se sugiere
const VENTAJA = 0.1;            // sobre el segundo mejor libro

export interface Resultado {
  /** libro → el mejor PDF claro para él */
  auto: Map<string, { archivo: Archivo; puntos: number }>;
  /** PDF dudoso o segundo candidato de un libro → libro sugerido */
  sugeridos: Map<string, string>;
}

export function emparejar(archivos: Archivo[], catalogo: Libro[]): Resultado {
  const libros = catalogo.map(prepararLibro);
  const tituloLargo = new Map(libros.map((b) => [b.id, b.titulo.length]));
  const auto: Resultado['auto'] = new Map(), sugeridos: Resultado['sugeridos'] = new Map();
  for (const a of archivos) {
    const f = palabras(a.nombre);
    let p1 = 0, p2 = 0, mejor: string | null = null, autorOk = false;
    for (const b of libros) {
      const p = puntuar(f, b);
      if (p > p1) { p2 = p1; p1 = p; mejor = b.id; autorOk = b.autores.some((w) => aparece(w, f.sig) >= 0); }
      else if (p > p2) p2 = p;
    }
    if (!mejor || p1 < SUGERENCIA) continue;
    // Claro: buena puntuación, ventaja sobre el siguiente y con autor (o un título de 3+ palabras)
    const claro = p1 >= SEGURO && p1 - p2 >= VENTAJA && (autorOk || (tituloLargo.get(mejor) ?? 0) >= 3);
    if (!claro) { sugeridos.set(a.id, mejor); continue; }
    const ya = auto.get(mejor);
    // Dos PDF para el mismo libro: se queda el mejor (o el de nombre más corto); el otro, como alternativa
    if (!ya || p1 > ya.puntos || (p1 === ya.puntos && a.nombre.length < ya.archivo.nombre.length)) {
      if (ya) sugeridos.set(ya.archivo.id, mejor);
      auto.set(mejor, { archivo: a, puntos: p1 });
    } else sugeridos.set(a.id, mejor);
  }
  return { auto, sugeridos };
}

/** Libros para elegir a mano: con texto, los que coinciden con lo escrito (búsqueda difusa);
 *  sin texto, los más parecidos al nombre del archivo. */
export function buscarLibros(catalogo: Libro[], q: string, archivo: string, n = 8): Libro[] {
  if (q.trim()) {
    return catalogo
      .map((b) => ({ b, s: Math.min(score(q, prepare(b.titulo)), score(q, prepare(`${b.autor} ${b.titulo}`)) + 0.05) }))
      .filter((x) => x.s < Infinity).sort((x, y) => x.s - y.s).slice(0, n).map((x) => x.b);
  }
  const f = palabras(archivo);
  return catalogo.map((b) => ({ b, p: puntuar(f, prepararLibro(b)) }))
    .filter((x) => x.p > 0).sort((x, y) => y.p - x.p).slice(0, n).map((x) => x.b);
}
