// Acomodo de los libros y clases que pasa el usuario: a qué materia y a qué tema del temario va cada
// capítulo (o clase suelta). Lo decide el agente «libros» al leer el material; si duda, lo dice en su
// informe en lugar de adivinar. Ids: materias de src/data/materias.ts, libros de src/data/libros.ts
// (libro(r).id), capítulos del LibroContenido del libro y unidades (n) de src/data/temario.ts.
// La app no importa este archivo: el generador de `nucleo` publica sus datos en acomodo.json y la app
// los lee con cargarAcomodo/useAcomodo de ./index.ts (allí están también acomodoDeMateria y materiasDeLibro).

export interface Acomodo {
  libroId: string;
  /** Capítulo del libro (Capitulo.id); sin él, el libro entero. */
  capituloId?: string;
  materiaId: string;
  /** Unidades del temario de la materia que cubre (Unidad.n: «1», «2»…). */
  unidades?: string[];
  /** Temas del capítulo (Tema.id) que van ahí; sin él, el capítulo entero. */
  temas?: string[];
}

const SHIVELY = 'shively:introduccion-a-la-geometria-moderna';

// Una entrada por capítulo, materia y unidad (mismo acomodo que el temarioId de cada tema en
// shively/capNN.ts). Sin asignar: el capítulo 1 (introducción) y los ejercicios de los capítulos
// repartidos entre varias unidades (c2-ej1..3, c3-ej1..2, c4-ej1..2, c12-ej, c12-sup).
export const ACOMODO: Acomodo[] = [
  { libroId: SHIVELY, capituloId: 'c2', materiaId: 'geo_moderna_1', unidades: ['3'], temas: ['c2-s5', 'c2-s6'] },
  { libroId: SHIVELY, capituloId: 'c2', materiaId: 'geo_moderna_1', unidades: ['4'], temas: ['c2-s1', 'c2-s2', 'c2-s3', 'c2-s4', 'c2-s12'] },
  { libroId: SHIVELY, capituloId: 'c2', materiaId: 'opt_BI_6', unidades: ['1'], temas: ['c2-s7', 'c2-s8', 'c2-s9', 'c2-s10', 'c2-s11'] },
  { libroId: SHIVELY, capituloId: 'c3', materiaId: 'geo_moderna_1', unidades: ['5'], temas: ['c3-s1', 'c3-s2', 'c3-s3', 'c3-s4', 'c3-s5', 'c3-s6'] },
  { libroId: SHIVELY, capituloId: 'c3', materiaId: 'opt_BI_7', unidades: ['1'], temas: ['c3-s7', 'c3-s8', 'c3-s9'] },
  { libroId: SHIVELY, capituloId: 'c4', materiaId: 'opt_BI_6', unidades: ['1'], temas: ['c4-s9', 'c4-s10', 'c4-s11', 'c4-s12'] },
  { libroId: SHIVELY, capituloId: 'c4', materiaId: 'opt_BI_6', unidades: ['3'], temas: ['c4-s1', 'c4-s2', 'c4-s3', 'c4-s4', 'c4-s5', 'c4-s6', 'c4-s7', 'c4-s8', 'c4-s13', 'c4-s14', 'c4-s15'] },
  { libroId: SHIVELY, capituloId: 'c5', materiaId: 'geo_moderna_1', unidades: ['5'], temas: ['c5-s1', 'c5-s2', 'c5-ej1', 'c5-s3', 'c5-s4', 'c5-ej2', 'c5-s5', 'c5-s6', 'c5-s7', 'c5-s8', 'c5-s9', 'c5-s10', 'c5-s11', 'c5-ej3', 'c5-s12', 'c5-s13', 'c5-s14', 'c5-s15', 'c5-s16', 'c5-s17', 'c5-s18', 'c5-ej4', 'c5-s19', 'c5-s20', 'c5-s21', 'c5-s22', 'c5-s23', 'c5-s24', 'c5-s25', 'c5-s26', 'c5-s27', 'c5-s28', 'c5-ej5'] },
  { libroId: SHIVELY, capituloId: 'c6', materiaId: 'opt_BI_6', unidades: ['1'], temas: ['c6-s1', 'c6-s2', 'c6-s3', 'c6-s4', 'c6-s5', 'c6-s6', 'c6-ej1', 'c6-s7', 'c6-s8', 'c6-s9', 'c6-s10', 'c6-s11', 'c6-s12', 'c6-ej2'] },
  { libroId: SHIVELY, capituloId: 'c7', materiaId: 'opt_BI_6', unidades: ['2'], temas: ['c7-s1', 'c7-s2', 'c7-s3', 'c7-s4', 'c7-s5', 'c7-ej1', 'c7-s6', 'c7-s7', 'c7-s8', 'c7-s9', 'c7-s10', 'c7-s11', 'c7-s12', 'c7-s13', 'c7-ej2'] },
  { libroId: SHIVELY, capituloId: 'c8', materiaId: 'opt_BI_6', unidades: ['3'], temas: ['c8-s1', 'c8-s2', 'c8-s3', 'c8-s4', 'c8-s5', 'c8-s6', 'c8-s7', 'c8-s8', 'c8-ej'] },
  { libroId: SHIVELY, capituloId: 'c9', materiaId: 'opt_BI_6', unidades: ['4'], temas: ['c9-s1', 'c9-s2', 'c9-s3', 'c9-s4', 'c9-s5', 'c9-s6', 'c9-s7', 'c9-s8', 'c9-s9', 'c9-s10', 'c9-s11', 'c9-ej'] },
  { libroId: SHIVELY, capituloId: 'c10', materiaId: 'opt_BI_6', unidades: ['4'], temas: ['c10-s1', 'c10-s2', 'c10-s3', 'c10-s4', 'c10-ej1', 'c10-s5', 'c10-s6', 'c10-s7', 'c10-s8', 'c10-s9', 'c10-s10', 'c10-ej2'] },
  { libroId: SHIVELY, capituloId: 'c11', materiaId: 'geo_moderna_1', unidades: ['2'], temas: ['c11-s1', 'c11-s2', 'c11-s3', 'c11-s4', 'c11-s5', 'c11-s6', 'c11-s7', 'c11-ej1', 'c11-s10', 'c11-ej2'] },
  { libroId: SHIVELY, capituloId: 'c11', materiaId: 'geo_moderna_1', unidades: ['3'], temas: ['c11-s8', 'c11-s9'] },
  { libroId: SHIVELY, capituloId: 'c12', materiaId: 'geo_moderna_1', unidades: ['2'], temas: ['c12-s1'] },
  { libroId: SHIVELY, capituloId: 'c12', materiaId: 'geo_moderna_1', unidades: ['3'], temas: ['c12-s9'] },
  { libroId: SHIVELY, capituloId: 'c12', materiaId: 'geo_moderna_1', unidades: ['4'], temas: ['c12-s2'] },
  { libroId: SHIVELY, capituloId: 'c12', materiaId: 'geo_moderna_1', unidades: ['5'], temas: ['c12-s4', 'c12-s5', 'c12-s10'] },
  { libroId: SHIVELY, capituloId: 'c12', materiaId: 'opt_BI_6', unidades: ['2'], temas: ['c12-s3', 'c12-s8'] },
  { libroId: SHIVELY, capituloId: 'c12', materiaId: 'opt_BI_6', unidades: ['3'], temas: ['c12-s7'] },
  { libroId: SHIVELY, capituloId: 'c12', materiaId: 'opt_BI_6', unidades: ['4'], temas: ['c12-s6'] },
];

/** Lo acomodado en una materia (para mostrarlo desde su temario). */
export const acomodoDeMateria = (materiaId: string) => ACOMODO.filter((a) => a.materiaId === materiaId);

/** Materias a las que va un libro (o un capítulo suyo). */
export const materiasDeLibro = (libroId: string, capituloId?: string) =>
  [...new Set(ACOMODO.filter((a) => a.libroId === libroId && (!capituloId || !a.capituloId || a.capituloId === capituloId))
    .map((a) => a.materiaId))];
