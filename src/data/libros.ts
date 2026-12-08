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

// Los PDF de Drive ya no vienen de serie: cada quien vincula la carpeta que le compartieron
// (librosDrive.ts). La portada de un libro con PDF de Drive es la miniatura que da Drive.
export const miniaturaDrive = (driveId: string) => `https://drive.google.com/thumbnail?id=${driveId}&sz=w600`;
export const verEnDrive = (driveId: string) => `https://drive.google.com/file/d/${driveId}/view`;
