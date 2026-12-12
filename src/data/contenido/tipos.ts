// Contenido fijo de las materias: demostraciones y ejercicios resueltos, escritos a mano o transcritos
// de apuntes. Cada materia con contenido tiene un archivo en src/data/contenido/materias/ cuyo nombre
// es el id de la materia (el de plan.ts, p. ej. «calculo_1.ts») y que exporta por defecto un
// ContenidoMateria. Esos .ts son la fuente (tsc los revisa), pero la app no los importa: se publican
// como JSON en Firebase Hosting (materias/<id>.json) y se bajan al abrir la materia (ver index.ts).
//
// Textos (enunciado, solucion, nota): markdown sencillo con LaTeX, que dibuja MateriaContenido.tsx:
//   · párrafos separados por una línea en blanco; un salto de línea simple se respeta
//   · **negritas**, *cursivas*
//   · listas con «- » o «1. » al principio de la línea
//   · $…$ fórmula en línea y $$…$$ fórmula aparte (puede ocupar varias líneas), con KaTeX
//   · «> » al principio de la línea: nota o cita resaltada
//   · ∎ (o \qed en una línea sola) al final de una demostración
// En las cadenas de TypeScript usa String.raw`…` (o escapa cada barra: "\\frac") para el LaTeX.

/** Qué es cada pieza: cambia la etiqueta y lo que dice el botón para abrir la solución. */
export type TipoItem = 'demostracion' | 'ejercicio' | 'definicion' | 'teorema' | 'ejemplo';

export interface ItemContenido {
  /** Único dentro de la materia y estable (no lo cambies al corregir el texto): lo usan los
   *  favoritos y «Seguir leyendo» (con el prefijo «c:», así que no choca con los subtemas «4.2» del
   *  temario). Sugerido: «<id del tema>.<n>», p. ej. «lim-suc.1». */
  id: string;
  tipo: TipoItem;
  /** Nombre corto: «Unicidad del límite», «Ejercicio 3». */
  titulo: string;
  /** Lo que se afirma o se pide (markdown + LaTeX). */
  enunciado: string;
  /** Demostración o solución completa (markdown + LaTeX). Se muestra al tocar «Ver …». */
  solucion?: string;
  /** Pista, observación o referencia breve (markdown + LaTeX), bajo el enunciado. */
  nota?: string;
  /** De dónde sale (libro, notas del curso, número de ejercicio): «Spivak, cap. 5, ej. 3». */
  fuente?: string;
}

export interface TemaContenido {
  /** Único dentro de la materia y sin puntos: «lim-suc», «u4»… */
  id: string;
  titulo: string;
  /** Número de la unidad del temario oficial a la que pertenece («4»): en la pestaña Clase sus piezas
   *  se agrupan bajo el nombre de esa unidad (el temario es aparte, solo de consulta). Sin unidad (o
   *  una que no existe), van en «Más material», al final de Clase. */
  unidad?: string;
  /** Texto breve antes de las piezas (markdown + LaTeX). */
  intro?: string;
  items: ItemContenido[];
}

export interface ContenidoMateria {
  /** De dónde viene todo el contenido (se muestra pequeño al final): «Notas de demostraciones de
   *  Cálculo I (LaTeX), Facultad de Ciencias». */
  fuente?: string;
  temas: TemaContenido[];
}

export const ETIQUETA: Record<TipoItem, string> = {
  demostracion: 'Demostración', ejercicio: 'Ejercicio', definicion: 'Definición', teorema: 'Teorema', ejemplo: 'Ejemplo',
};
/** Texto del botón que abre la solución, según el tipo. */
export const VER: Record<TipoItem, string> = {
  demostracion: 'Ver demostración', ejercicio: 'Ver solución', definicion: 'Ver más', teorema: 'Ver demostración', ejemplo: 'Ver desarrollo',
};
