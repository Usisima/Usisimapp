import { useSyncExternalStore } from 'react';
import { fuenteKey, openPdf, paginaGuardada, type PdfFuente } from './pdf';
import { vinculadosAhora } from './pdfStore';
import { fuenteDrive } from '../data/librosDrive';

// Libros de la bibliografía abiertos hace poco en el visor, con la página donde se quedó (para
// «Seguir leyendo» de Inicio). Se registran al abrirlos con abrirLibro() y el visor actualiza la
// página (paginaReciente) mientras se lee. En localStorage, del más reciente al más antiguo.

export interface LibroReciente {
  libroId: string;
  materiaId: string;
  titulo: string;
  /** Página donde se quedó (1 = la primera). */
  pagina: number;
  /** Páginas del PDF (se sabe al abrirlo por primera vez). */
  total?: number;
  /** Última vez que se abrió o se leyó (ms). */
  en: number;
}
interface Guardado extends LibroReciente { key: string; fuente: PdfFuente }

const KEY = 'usisima:libros-recientes';
const MAX = 10;

// ── Lectura validada: entradas viejas o dañadas se descartan una a una ──
const esTxt = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const esNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
function esFuente(x: unknown): x is PdfFuente {
  if (!x || typeof x !== 'object') return false;
  const f = x as Record<string, unknown>;
  return esTxt(f.url) || esTxt(f.drive) || esTxt(f.arxiv) || esTxt(f.libro) || esTxt(f.apunte);
}
function leer(): Guardado[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(v)) return [];
    return v.flatMap((x): Guardado[] => {
      const g = (x ?? {}) as Record<string, unknown>;
      if (!esTxt(g.libroId) || !esTxt(g.materiaId) || typeof g.titulo !== 'string' || !esFuente(g.fuente)) return [];
      const fuente = g.fuente;
      return [{
        libroId: g.libroId, materiaId: g.materiaId, titulo: g.titulo, fuente, key: fuenteKey(fuente),
        pagina: esNum(g.pagina) && g.pagina >= 1 ? Math.floor(g.pagina) : 1,
        ...(esNum(g.total) && g.total >= 1 ? { total: Math.floor(g.total) } : {}),
        en: esNum(g.en) ? g.en : 0,
      }];
    }).slice(0, MAX);
  } catch { return []; }
}

let lista = leer();
let vista: LibroReciente[] = [];
const subs = new Set<() => void>();
function publicar() {
  vista = lista.map(({ key: _k, fuente: _f, ...r }) => r);
}
publicar();
function set(l: Guardado[]) {
  lista = l.slice(0, MAX);
  publicar();
  try { localStorage.setItem(KEY, JSON.stringify(lista.map(({ key: _k, ...r }) => r))); } catch { /* sin espacio: queda en memoria */ }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** Libros abiertos hace poco, del más reciente al más antiguo (máx. 10). */
export const librosRecientes = (): LibroReciente[] => vista;
/** librosRecientes() para React: se vuelve a dibujar al abrir un libro o cambiar de página. */
export const useLibrosRecientes = () => useSyncExternalStore(subscribe, librosRecientes);

/** Abre un libro de la bibliografía en el visor y lo apunta en los recientes. */
export function abrirLibro(f: PdfFuente, libro: { libroId: string; materiaId: string; titulo: string }) {
  const key = fuenteKey(f);
  const ant = lista.find((x) => x.libroId === libro.libroId);
  // Misma fuente: se conserva lo que ya se sabía; otra (p. ej. ahora vinculado en vez de Drive): su página
  const pagina = ant && ant.key === key ? ant.pagina : paginaGuardada(key);
  const total = ant && ant.key === key ? ant.total : undefined;
  set([{ ...libro, fuente: f, key, pagina, ...(total ? { total } : {}), en: Date.now() }, ...lista.filter((x) => x.libroId !== libro.libroId)]);
  openPdf(f);
}

/** Abre el PDF de un libro de la bibliografía; con materia, queda en los recientes. */
export function leerLibro(f: PdfFuente, b: { id: string; titulo: string }, materiaId?: string) {
  if (materiaId) abrirLibro(f, { libroId: b.id, materiaId, titulo: b.titulo });
  else openPdf(f);
}

/** Vuelve a abrir un libro reciente donde se quedó. Usa su PDF actual (el vinculado en el teléfono
 *  tiene prioridad sobre el de Drive) y, si ya no tiene, el último con el que se abrió.
 *  Devuelve false si ese libro no está entre los recientes. */
export function abrirLibroReciente(libroId: string): boolean {
  const r = lista.find((x) => x.libroId === libroId);
  if (!r) return false;
  const f: PdfFuente = vinculadosAhora().includes(libroId) ? { libro: libroId } : fuenteDrive(libroId) ?? r.fuente;
  abrirLibro(f, { libroId: r.libroId, materiaId: r.materiaId, titulo: r.titulo });
  return true;
}

/** El visor avisa en qué página va (y cuántas tiene) el PDF de la fuente `key`. */
export function paginaReciente(key: string, pagina: number, total?: number) {
  const i = lista.findIndex((x) => x.key === key);
  if (i < 0) return;
  const r = lista[i];
  if (r.pagina === pagina && (total == null || r.total === total)) return;
  const l = [...lista];
  l[i] = { ...r, pagina, ...(total ? { total } : {}), en: Date.now() };
  set(l);
}
