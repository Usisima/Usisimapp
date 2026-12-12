import { materiaById } from '../materias';
import type { Noticia } from './tipos';

// Materia → categorías de arXiv (math.*). Las obligatorias van una por una; las optativas se
// reconocen por su nombre (sus ids son opacos: opt_<bloque>_<i>). Las materias sin una categoría
// clara (física, cómputo, seminarios generales…) no tienen y no salen como chip en Noticias.

/** Nombre de cada categoría de matemáticas de arXiv */
export const NOMBRE_CATEGORIA: Record<string, string> = {
  'math.AC': 'Álgebra conmutativa',
  'math.AG': 'Geometría algebraica',
  'math.AP': 'Ecuaciones en derivadas parciales',
  'math.AT': 'Topología algebraica',
  'math.CA': 'Análisis clásico y EDO',
  'math.CO': 'Combinatoria',
  'math.CT': 'Teoría de categorías',
  'math.CV': 'Variable compleja',
  'math.DG': 'Geometría diferencial',
  'math.DS': 'Sistemas dinámicos',
  'math.FA': 'Análisis funcional',
  'math.GM': 'Matemáticas generales',
  'math.GN': 'Topología general',
  'math.GR': 'Teoría de grupos',
  'math.GT': 'Topología geométrica',
  'math.HO': 'Historia y panorama',
  'math.IT': 'Teoría de la información',
  'math.KT': 'Teoría K y homología',
  'math.LO': 'Lógica',
  'math.MG': 'Geometría métrica',
  'math.MP': 'Física matemática',
  'math.NA': 'Análisis numérico',
  'math.NT': 'Teoría de números',
  'math.OA': 'Álgebras de operadores',
  'math.OC': 'Optimización y control',
  'math.PR': 'Probabilidad',
  'math.QA': 'Álgebra cuántica',
  'math.RA': 'Anillos y álgebras',
  'math.RT': 'Teoría de representaciones',
  'math.SG': 'Geometría simpléctica',
  'math.SP': 'Teoría espectral',
  'math.ST': 'Estadística',
};

/** Si no llevas materias en curso (o ninguna tiene categoría): un panorama general */
export const CATEGORIAS_GENERALES = ['math.NT', 'math.CO', 'math.AG', 'math.PR', 'math.DG', 'math.GT', 'math.AP', 'math.LO', 'math.HO'];

const OBLIGATORIAS: Record<string, string[]> = {
  algebra_superior_1: ['math.CO', 'math.LO'],
  algebra_superior_2: ['math.NT', 'math.RA'],
  calculo_1: ['math.CA'],
  calculo_2: ['math.CA'],
  calculo_3: ['math.CA', 'math.DG'],
  calculo_4: ['math.CA', 'math.DG'],
  geo_analitica_1: ['math.MG'],
  geo_analitica_2: ['math.MG'],
  geo_moderna_1: ['math.MG'],
  algebra_lineal_1: ['math.RA'],
  algebra_lineal_2: ['math.RA', 'math.SP'],
  ecuaciones_diferenciales_1: ['math.CA', 'math.DS'],
  algebra_moderna_1: ['math.GR', 'math.RA', 'math.AC'],
  analisis_matematico_1: ['math.CA', 'math.GN'],
  analisis_matematico_2: ['math.CA', 'math.FA'],
  variable_compleja_1: ['math.CV'],
};

// Optativas por nombre (sin acentos, en minúsculas). Gana la primera regla que coincide.
const REGLAS: [RegExp, string[]][] = [
  [/topologia diferencial/, ['math.GT', 'math.DG']],
  [/topologia/, ['math.GT', 'math.AT', 'math.GN']],
  [/geometria algebraica/, ['math.AG']],
  [/geometria (diferencial|riemanniana)|formas diferenciales|calculo tensorial/, ['math.DG']],
  [/geometria|conjuntos convexos|algebra geometrica/, ['math.MG']],
  [/teoria de (los )?numeros/, ['math.NT']],
  [/algebra moderna|seminario de algebra/, ['math.GR', 'math.RA', 'math.AC']],
  [/tensores y grupos|grupo de lorentz/, ['math.RT', 'math.GR']],
  [/analisis numerico/, ['math.NA']],
  [/variable compleja/, ['math.CV']],
  [/ecuaciones diferenciales parciales/, ['math.AP']],
  [/ecuaciones diferenciales/, ['math.CA', 'math.DS']],
  [/ecuaciones integrales|teoria de la medida/, ['math.FA', 'math.CA']],
  [/fourier|sturm|funciones especiales/, ['math.CA', 'math.FA']],
  [/analisis matematico|seminario de analisis matematico/, ['math.CA', 'math.FA']],
  [/sistemas dinamicos|dinamica no lineal|mecanica celeste/, ['math.DS']],
  [/calculo de las variaciones|programacion (lineal|entera|no lineal|dinamica)|investigacion de operaciones|simulacion y control|teoria de juegos|teoria de decisiones/, ['math.OC']],
  [/probabilidad|procesos estocasticos|teoria de colas/, ['math.PR']],
  [/estadistica|regresion|muestreo|multivariado/, ['math.ST']],
  [/logica|teoria de (los )?conjuntos|funciones recursivas|computabilidad/, ['math.LO']],
  [/graficas|combinatori|matematicas discretas|matematicas finitas/, ['math.CO']],
  [/teoria de codigos/, ['math.IT']],
  [/matematicas avanzadas de la fisica/, ['math.MP']],
  [/historia de las matematicas|filosofia de las matematicas/, ['math.HO']],
];

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** Categorías de arXiv de una materia ([] si no tiene una clara) */
export function categoriasDe(idMateria: string): string[] {
  const fija = OBLIGATORIAS[idMateria];
  if (fija) return fija;
  const m = materiaById(idMateria);
  if (!m) return [];
  const n = norm(m.name);
  return REGLAS.find(([re]) => re.test(n))?.[1] ?? [];
}

// ── Palabras clave para filtrar la divulgación por materia ──────────────────
// Se buscan al principio de palabra en el título y el resumen (inglés y español, sin acentos).
const CLAVES: Record<string, string[]> = {
  'math.NT': ['prime', 'primo', 'number theor', 'teoria de numeros', 'riemann', 'diophant', 'diofant', 'fermat', 'goldbach', 'integer', 'entero', 'modular'],
  'math.CO': ['combinator', 'combinatori', 'graph', 'grafo', 'grafica', 'ramsey', 'permutation', 'permutacion', 'partition', 'particion', 'coloring', 'coloreo', 'tiling', 'teselacion', 'domino'],
  'math.RA': ['algebra', 'matrix', 'matrices', 'matriz', 'ring', 'anillo', 'polynomial', 'polinomi'],
  'math.GR': ['group', 'grupo', 'symmetr', 'simetri'],
  'math.AC': ['algebra', 'ring', 'anillo', 'ideal'],
  'math.CA': ['calculus', 'calculo', 'analysis', 'analisis', 'series', 'integral', 'derivative', 'derivada', 'fourier'],
  'math.FA': ['functional', 'funcional', 'operator', 'operador', 'hilbert', 'banach', 'analysis', 'analisis'],
  'math.CV': ['complex', 'complej', 'riemann'],
  'math.GT': ['topolog', 'knot', 'nudo', 'manifold', 'variedad', 'surface', 'superficie'],
  'math.AT': ['topolog', 'homotop', 'homolog'],
  'math.GN': ['topolog', 'continu'],
  'math.DG': ['geometr', 'curvature', 'curvatura', 'manifold', 'variedad', 'surface', 'superficie'],
  'math.MG': ['geometr', 'polyhedr', 'poliedr', 'polygon', 'poligon', 'sphere', 'esfera', 'packing', 'empaquetamiento', 'triang', 'shape'],
  'math.AG': ['algebraic geometry', 'geometria algebraica', 'curve', 'curva', 'elliptic', 'eliptic'],
  'math.PR': ['probabilit', 'random', 'aleatori', 'azar', 'markov', 'chance'],
  'math.ST': ['statistic', 'estadistic', 'data', 'datos', 'sampl', 'muestr'],
  'math.AP': ['differential equation', 'ecuacion diferencial', 'ecuaciones diferenciales', 'navier', 'fluid', 'fluido', 'wave', 'onda'],
  'math.DS': ['dynamic', 'dinamic', 'chaos', 'caos', 'chaotic', 'caotic', 'orbit', 'orbita', 'differential equation', 'ecuacion diferencial'],
  'math.NA': ['numerical', 'numeric', 'algorithm', 'algoritmo', 'comput'],
  'math.LO': ['logic', 'logica', 'godel', 'set theor', 'teoria de conjuntos', 'infinit', 'axiom', 'undecidab', 'indecidib'],
  'math.OC': ['optimi', 'game theor', 'teoria de juegos', 'control'],
  'math.HO': ['history', 'historia', 'mathematician', 'matematico'],
  'math.IT': ['information', 'informacion', 'code', 'codigo', 'entrop'],
  'math.MP': ['physic', 'fisica', 'quantum', 'cuantic'],
  'math.RT': ['representation', 'representacion', 'symmetr', 'simetri'],
  'math.SP': ['spectr', 'espectr', 'eigen', 'autovalor', 'valores propios'],
};

/** Filtro de divulgación para unas categorías: ¿la nota habla de alguno de sus temas? */
export function filtroDivulgacion(cats: string[]): (n: Noticia) => boolean {
  const claves = [...new Set(cats.flatMap((c) => CLAVES[c] ?? []))];
  if (!claves.length) return () => false;
  const re = new RegExp(`\\b(${claves.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`);
  return (n) => re.test(norm(`${n.titulo} ${n.resumen}`));
}
