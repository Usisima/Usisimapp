import { MATES, mateImg } from '../data/mates';
import { BLOQUES, materiaBlur, materiaImg, misMaterias, subscribeMaterias } from '../data/materias';
import { DISC_COLORS, discBlur } from '../data/discos';
import { loadKatex } from './rich';

// Precarga en segundo plano, tras arrancar, para que nada aparezca con retraso:
// 1) las fotos de los matemáticos (≈730 KB), descargadas y decodificadas, así las pills del muro y
//    las caras de las relaciones salen al instante;
// 2) KaTeX, para las pizarras de los teoremas (su código no va en el arranque);
// 3) el visor 3D: el código de three.js, el pack de modelos, las animaciones y el contexto WebGL.

const keep: HTMLImageElement[] = []; // referencias vivas: el navegador conserva las imágenes decodificadas

const whenIdle = (f: () => void, timeout: number) =>
  'requestIdleCallback' in window ? requestIdleCallback(f, { timeout }) : setTimeout(f, 300);

// Lo de fondo espera a que se vaya la pantalla de carga (index.html), para no trabar su animación
export const trasArranque = (f: () => void) => { (window.splashFin ?? Promise.resolve()).then(f); };

let started = false;
export function preloadMates() {
  if (started) return;
  started = true;
  trasArranque(precargarMates);
}
function precargarMates() {
  whenIdle(() => {
    for (const m of MATES) {
      const img = new Image();
      img.decoding = 'async';
      img.src = mateImg(m);
      img.decode().catch(() => {});
      keep.push(img);
    }
  }, 1000);

  setTimeout(() => whenIdle(() => { loadKatex(); }, 2000), 600);

  // El visor después: leer el pack (6 MB) ocupa el hilo principal un momento, mejor cuando la
  // interfaz ya está quieta
  setTimeout(() => whenIdle(() => {
    import('./hearthling/viewer')
      .then(({ warmViewer }) => warmViewer(MATES[0].state))
      .catch((e) => console.warn('Precarga del visor:', e));
  }, 4000), 1500);
}

// Portadas de «Tus materias». Las de tus materias (obligatorias, optativas añadidas, fotos propias)
// se cargan y decodifican ya, y otra vez cuando cambian; las del catálogo de optativas, en segundo
// plano y en tandas pequeñas, para que al pasar a «Optativas» ya estén listas. Se guardan las
// referencias (como con las fotos): el navegador conserva la imagen y no vuelve a leerla.
const covers = new Map<string, HTMLImageElement>();
function warmCover(src: string) {
  if (covers.has(src)) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  img.decode().catch(() => {});
  covers.set(src, img);
}

let coversStarted = false;
export function preloadMaterias() {
  if (coversStarted) return;
  coversStarted = true;

  // Con su portada, la foto borrosa del fondo de su píldora: si no está, la píldora se pinta primero
  // con la sombra y el tinte y luego cambia cuando llega la foto
  const mine = () => misMaterias().forEach((m) => { warmCover(materiaImg(m)); const b = materiaBlur(m); if (b) warmCover(b); });
  mine();
  // Las fotos borrosas de todos los discos (fondo de las píldoras de matemáticos y materias en Inicio,
  // Buscar, Biblioteca y el reproductor): son diminutas (~200 KB todas) y van antes que lo demás de
  // fondo, pero ya sin la pantalla de carga: pedir ~110 archivos a la vez mientras se monta Inicio
  // le quitaba hilo principal al montaje y al fundido. Las que Inicio enseña ya las pide su CSS.
  // En tandas de 24 por hueco libre: pedirlas todas de una vez era una tarea de ~50 ms (con el
  // procesador de un teléfono medio) justo cuando Inicio queda a la vista
  trasArranque(() => {
    const blurs = [...MATES.map((m) => m.blur), ...DISC_COLORS.map((_, i) => discBlur(i))].filter((b): b is string => !!b);
    const tanda = () => {
      for (let n = 0; n < 24 && blurs.length; n++) warmCover(blurs.shift()!);
      if (blurs.length) whenIdle(tanda, 500);
    };
    tanda();
  });
  subscribeMaterias(mine);

  const queue = [...new Set(BLOQUES.flatMap((b) => b.materias.map((m) => materiaImg(m))))];
  const batch = () => {
    for (let n = 0; n < 6 && queue.length; n++) warmCover(queue.shift()!);
    if (queue.length) whenIdle(batch, 2000);
  };
  trasArranque(() => setTimeout(() => whenIdle(batch, 3000), 800));
}
