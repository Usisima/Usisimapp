import { MATES, mateImg } from '../data/mates';

// Precarga en segundo plano, tras arrancar, para que nada aparezca con retraso:
// 1) las fotos de los matemáticos (≈730 KB), descargadas y decodificadas, así las pills del muro y
//    las caras de las relaciones salen al instante;
// 2) el visor 3D: el código de three.js, el pack de modelos, las animaciones y el contexto WebGL.

const keep: HTMLImageElement[] = []; // referencias vivas: el navegador conserva las imágenes decodificadas

const whenIdle = (f: () => void, timeout: number) =>
  'requestIdleCallback' in window ? requestIdleCallback(f, { timeout }) : setTimeout(f, 300);

let started = false;
export function preloadMates() {
  if (started) return;
  started = true;

  whenIdle(() => {
    for (const m of MATES) {
      const img = new Image();
      img.decoding = 'async';
      img.src = mateImg(m);
      img.decode().catch(() => {});
      keep.push(img);
    }
  }, 1000);

  // El visor después: leer el pack (6 MB) ocupa el hilo principal un momento, mejor cuando la
  // interfaz ya está quieta
  setTimeout(() => whenIdle(() => {
    import('./hearthling/viewer')
      .then(({ warmViewer }) => warmViewer(MATES[0].state))
      .catch((e) => console.warn('Precarga del visor:', e));
  }, 4000), 1500);
}
