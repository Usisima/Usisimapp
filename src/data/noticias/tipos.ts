// Tipos de las noticias: artículos de arXiv y notas de divulgación (Quanta, Plus, Gaussianos)

export type FuenteId = 'arxiv' | 'quanta' | 'plus' | 'gaussianos';
export type FuenteDivulgacion = Exclude<FuenteId, 'arxiv'>;

export interface Noticia {
  /** Clave única: «arxiv:<id sin versión>» o «<fuente>:<enlace>» */
  id: string;
  fuente: FuenteId;
  titulo: string;
  /** Texto plano (en arXiv puede traer LaTeX entre $…$) */
  resumen: string;
  /** Página para abrir en el navegador (en arXiv, la página abs) */
  enlace: string;
  /** Fecha de publicación (ms) */
  fecha: number;
  /** Solo divulgación: imagen de portada, si el feed la trae */
  imagen?: string;
  /** Solo arXiv */
  autores?: string[];
  categorias?: string[];
  /** Solo arXiv: id con versión, p. ej. «2412.01234v1» o «math/0601001v2» */
  arxivId?: string;
}

export const NOMBRE_FUENTE: Record<FuenteId, string> = {
  arxiv: 'arXiv',
  quanta: 'Quanta Magazine',
  plus: 'Plus Magazine',
  gaussianos: 'Gaussianos',
};

export const DIVULGACION: FuenteDivulgacion[] = ['quanta', 'plus', 'gaussianos'];

/** ¿El valor guardado (caché o guardados) tiene la forma de una noticia? */
export function esNoticia(x: unknown): x is Noticia {
  if (typeof x !== 'object' || x === null) return false;
  const n = x as Record<string, unknown>;
  return typeof n.id === 'string' && typeof n.titulo === 'string' && typeof n.enlace === 'string'
    && typeof n.fecha === 'number' && typeof n.resumen === 'string' && typeof n.fuente === 'string' && n.fuente in NOMBRE_FUENTE;
}
