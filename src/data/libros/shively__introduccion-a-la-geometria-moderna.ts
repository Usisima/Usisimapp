// Shively, L.S. — Introducción a la Geometría Moderna. CECSA, 1968.
// Id del libro: «shively:introduccion-a-la-geometria-moderna» (libro(r).id de src/data/libros.ts).
// Cada capítulo vive en ./shively/capNN.ts; aquí solo se juntan. La app no importa este archivo:
// el generador de `nucleo` lo publica como libros/shively__introduccion-a-la-geometria-moderna.json.
import type { LibroContenido } from './tipos';
import cap01 from './shively/cap01';
import cap02 from './shively/cap02';
import cap03 from './shively/cap03';
import cap04 from './shively/cap04';
import cap05 from './shively/cap05';
import cap06 from './shively/cap06';
import cap07 from './shively/cap07';
import cap08 from './shively/cap08';
import cap09 from './shively/cap09';
import cap10 from './shively/cap10';
import cap11 from './shively/cap11';
import cap12 from './shively/cap12';

const libro: LibroContenido = {
  libroId: 'shively:introduccion-a-la-geometria-moderna',
  materias: ['opt_BI_6', 'geo_moderna_1'],
  nota: 'Explicación hecha leyendo el escaneo de la edición en español (CECSA) página por página. ' +
    'Las páginas indicadas son las del PDF, no las impresas. Donde el original trae una errata o el ' +
    'escaneo no se lee bien, se marca en el propio texto.',
  capitulos: [cap01, cap02, cap03, cap04, cap05, cap06, cap07, cap08, cap09, cap10, cap11, cap12],
};

export default libro;
