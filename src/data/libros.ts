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

// PDF en Google Drive (carpeta pública de NotePlayer, Desktop/Libros): id del libro → id del archivo.
// El visor lo descarga la primera vez y lo guarda en el teléfono; la portada es la miniatura de Drive.
export const LIBROS_DRIVE: Record<string, string> = {
  'cardenas:algebra-superior': '1nhluQ-eRdAy3wDSh43n9Qby0nfWPNfXL',
  'nachbin:algebra-elemental': '1Rbt8G73oo5H_LMenq-AuEf9STzwtAO-F',
  'arizmendi:calculo': '1fhM5GJ_-cA7uf3ucJmwpiIcqYF3t1hbU',
  'courant:introduccion-al-calculo-y-al-analisis': '1r0HAQMHOapDulDUWtrKCise-5756Jrm5',
  'courant:introduccion-al-calculo-y-al-analisis-matematico-vol-2': '1sgv7EZp_RUztG9nLzQnLWqB2ud5PBcbB',
  'lang:calculo-i': '1hR0ft4ElXoNrmsRoAMO3QQT2v-YGUw3M',
  'spivak:calculo-infinitesimal': '1KGZWC40X271iPZ7C2zTYYVUsYvQ8BbdZ',
  'thomas:calculo-con-geometria-analitica': '1mE9tPskvy15XYgiXkAV9X7qZ9kWECEIo',
  'bracho:geometria-analitica': '1uLN4JZXe5SIXXAlqMdfJE0_edsu0EgEw',
  'efimov:geometria-superior': '11aWgUB2-QI8qk75TnzD5FH6z0hyCEwfC',
  'ramirezgalarza:geometria-analitica-una-introduccion-a-la-geometria': '1C8YVz91ANIBDMiAyM_6se3dZaMwU9Vef',
};

export const fuenteDrive = (id: string): PdfFuente | null => (LIBROS_DRIVE[id] ? { drive: LIBROS_DRIVE[id] } : null);
export const miniaturaDrive = (driveId: string) => `https://drive.google.com/thumbnail?id=${driveId}&sz=w600`;
export const verEnDrive = (driveId: string) => `https://drive.google.com/file/d/${driveId}/view`;
