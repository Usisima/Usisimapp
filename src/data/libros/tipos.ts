// Formato de la explicación de un libro de la bibliografía, ordenada como el libro:
// capítulos → temas → subtemas. Cada explicación es markdown sencillo con fórmulas (el mismo de
// src/data/contenido/: String.raw`…`, $…$ en línea y $$…$$ aparte, **negritas**, listas con «- »).
// pagina: página del PDF donde empieza (la del archivo, no la impresa), si se sabe.
// Cada capítulo, tema o subtema puede traer figuras (Figura). Solo explicación del tema, en texto:
// nada de clase simulada (sin profesor, alumnos ni diálogos).

/** Figura de la explicación: un redibujo en SVG pensado para fondo oscuro (tipo «dibujo»).
 *  src es la ruta en el servidor de contenido (p. ej. «libros/shively/c1-f1.svg»). En el texto, una línea sola
 *  «[[figura:<id>]]» la coloca ahí; las que no se citan van al final de su texto. */
export interface Figura { id: string; src: string; tipo: 'escaneo' | 'dibujo'; alt: string; pie?: string; pagina?: number }

export interface Subtema {
  id: string;
  titulo: string;
  explicacion: string;
  pagina?: number;
  figuras?: Figura[];
}

export interface Tema {
  id: string;
  titulo: string;
  explicacion?: string;
  pagina?: number;
  /** Tema del temario oficial que cubre: «<idMateria>:<n de la unidad>» (p. ej. «calculo_1:4»). */
  temarioId?: string;
  subtemas?: Subtema[];
  figuras?: Figura[];
}

export interface Capitulo {
  id: string;
  /** Número o rótulo del capítulo tal como sale en el libro («1», «II», «Apéndice A»). */
  num?: string;
  titulo: string;
  explicacion?: string;
  pagina?: number;
  temas: Tema[];
  figuras?: Figura[];
}

export interface LibroContenido {
  /** Id de src/data/libros.ts (libro(r).id): «apellido:titulo-sin-acentos». */
  libroId: string;
  /** Materias (id de src/data/materias.ts) para las que se explicó. */
  materias: string[];
  /** De dónde salió la explicación (edición, PDF usado) y lo que no se pudo leer. */
  nota?: string;
  capitulos: Capitulo[];
}
