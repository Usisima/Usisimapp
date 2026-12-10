import { MATES, mateImg } from '../data/mates';
import { BLOQUES, materiaBlur, materiaImg, misMaterias, subscribeMaterias } from '../data/materias';
import { DISC_COLORS, discBlur } from '../data/discos';
import { loadKatex } from './rich';

// Precarga en segundo plano, tras arrancar, para que nada aparezca con retraso:
// 1) las fotos de los matemáticos (≈730 KB), descargadas y decodificadas, así las pills del muro y
//    las caras de las relaciones salen al instante;
// 2) KaTeX, para las pizarras de los teoremas (su código no va en el arranque);
// 3) el visor 3D: el código de three.js, el pack de modelos, las animaciones y el contexto WebGL.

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
  whenIdle(() => fotosMates(0, MATES.length), 1000);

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
// También las fotos de los matemáticos: una imagen ya pedida (p. ej. durante la bienvenida) no se repite.
const covers = new Map<string, HTMLImageElement>();
/** Descarga y decodifica una imagen en segundo plano y conserva la referencia (una sola vez por src). */
export const calentar = (src: string) => warmCover(src);
/** Fotos de los matemáticos de `desde` a `hasta` (índices de MATES), descargadas y decodificadas. */
export function fotosMates(desde: number, hasta: number) {
  for (const m of MATES.slice(desde, hasta)) warmCover(mateImg(m));
}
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

// ---------- Ayudas de tiempo ----------

/** Espera `n` fotogramas. */
export const fotogramas = (n: number) => new Promise<void>((r) => {
  const paso = () => (n-- > 0 ? requestAnimationFrame(paso) : r());
  paso();
});

/** Espera un hueco libre del hilo principal de al menos 10 ms (un fotograma sin trabajo); como mucho `max` ms. */
export const huecoLibre = (max: number) => new Promise<void>((r) => {
  if (!('requestIdleCallback' in window)) { setTimeout(r, 0); return; }
  const fin = performance.now() + max;
  const mira = (d: IdleDeadline) => {
    if (d.timeRemaining() >= 10 || performance.now() >= fin) r();
    else requestIdleCallback(mira, { timeout: Math.max(1, fin - performance.now()) });
  };
  requestIdleCallback(mira, { timeout: max });
});

// ---------- Cola de precarga espaciada (bienvenida) ----------
// Mientras dura la bienvenida de la primera vez, la app se precarga por partes: una tarea pequeña por
// hueco libre del hilo principal, con un respiro entre una y otra. Se detiene mientras la bienvenida
// anima algo (cambio de pantalla, hojas: transitionrun/animationstart dentro de `capa`), mientras se
// toca la pantalla y mientras se desplaza algo, para que nada de esto caiga en un fotograma que se ve.

/** Una tarea de la cola: si devuelve una promesa, la siguiente espera a que termine. */
export type Tarea = () => unknown;
export interface ColaLibre {
  /** Añade tareas al final; empiezan en el siguiente hueco libre. */
  agregar(t: Tarea[]): void;
  /** Ninguna tarea empieza durante los próximos `ms`. */
  pausar(ms: number): void;
  /** Suelta las tareas pendientes y los avisos. */
  detener(): void;
}

const RESPIRO = 120; // ms entre una tarea y la siguiente
const MIN_LIBRE = 8; // ms de hueco que pide una tarea para empezar

export function colaLibre(capa: string): ColaLibre {
  const tareas: Tarea[] = [];
  let pausaHasta = 0, corriendo = false, detenida = false;
  const pausar = (ms: number) => { pausaHasta = Math.max(pausaHasta, performance.now() + ms); };

  const alAnimar = (e: Event) => { if (e.target instanceof Element && e.target.closest(capa)) pausar(450); };
  const alTocar = () => pausar(350);
  const alDesplazar = () => pausar(250);
  const pasivo = { capture: true, passive: true } as const;
  document.addEventListener('transitionrun', alAnimar, true);
  document.addEventListener('animationstart', alAnimar, true);
  document.addEventListener('pointerdown', alTocar, pasivo);
  document.addEventListener('scroll', alDesplazar, pasivo);

  const idle = (f: (d?: IdleDeadline) => void) =>
    'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 250);
  const programar = (ms: number) => {
    if (detenida) return;
    corriendo = true;
    setTimeout(() => idle(mira), ms);
  };
  const mira = (d?: IdleDeadline) => {
    if (detenida) return;
    const falta = pausaHasta - performance.now();
    if (falta > 0) { programar(falta); return; }
    if (d && !d.didTimeout && d.timeRemaining() < MIN_LIBRE) { programar(16); return; }
    const t = tareas.shift();
    if (!t) { corriendo = false; return; }
    let r: unknown;
    try { r = t(); } catch { /* una tarea que falla no detiene las demás */ }
    Promise.resolve(r).catch(() => {}).finally(() => programar(RESPIRO));
  };

  return {
    agregar(t) {
      if (detenida) return;
      tareas.push(...t);
      if (!corriendo) programar(0);
    },
    pausar,
    detener() {
      detenida = true;
      tareas.length = 0;
      document.removeEventListener('transitionrun', alAnimar, true);
      document.removeEventListener('animationstart', alAnimar, true);
      document.removeEventListener('pointerdown', alTocar, pasivo);
      document.removeEventListener('scroll', alDesplazar, pasivo);
    },
  };
}
