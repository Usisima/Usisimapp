import type { PdfFuente } from '../lib/pdf';

// Libros de la bibliografía: «Autor — Título. Editorial, año.» → partes, y un id estable por libro
// (primer apellido + título, sin edición ni acentos) para que el mismo libro en varias materias
// comparta PDF y portada.

export interface Libro { id: string; autor: string; titulo: string; resto: string; r: string }

const sinAcentos = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const ROMANOS: Record<string, string> = { i: '1', ii: '2', iii: '3', iv: '4' };

export function libro(r: string): Libro {
  const i = r.indexOf(' — ');
  const autor = i < 0 ? '' : r.slice(0, i);
  // «Vol. 2», «No. 150», «ed.»: su punto no corta el título
  const obra = (i < 0 ? r : r.slice(i + 3)).replace(/\b(Vol|No|Ed|ed)\. /g, '$1. ');
  const j = obra.indexOf('. ');
  const titulo = (j < 0 ? obra.replace(/\.$/, '') : obra.slice(0, j)).replace(/ /g, ' ');
  const resto = (j < 0 ? '' : obra.slice(j + 2)).replace(/ /g, ' ').replace(/\.$/, '');
  const ap = sinAcentos(autor.split(/[,;]/)[0]).toLowerCase().replace(/[^a-z]+/g, '');
  const t = sinAcentos(titulo).toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/\bvol(?:umen)?\.?\s*([ivx]+|\d+)\b/g, (_, n: string) => `vol ${ROMANOS[n] ?? n}`)
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { id: `${ap}:${t}`, autor, titulo, resto, r };
}

/** Autores para la portada: solo apellidos («Courant y John», «Cárdenas et al.»). */
export function apellidos(autor: string) {
  const a = autor.split(';').map((x) => x.split(',')[0].trim()).filter(Boolean);
  return a.length > 2 ? `${a[0]} et al.` : a.join(' y ');
}

// PDF incluidos en la app, en public/libros/ (id del libro → archivo). Vacío por ahora: los PDF
// pesan mucho para el APK; mientras, cada quien vincula los suyos desde el teléfono.
export const LIBROS_INCLUIDOS: Record<string, string> = {};

export function fuenteIncluida(id: string): PdfFuente | null {
  const f = LIBROS_INCLUIDOS[id];
  return f ? { url: `${import.meta.env.BASE_URL}libros/${f}` } : null;
}
