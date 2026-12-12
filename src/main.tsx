import { StrictMode, startTransition, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import App from './App';
import { bienvenidaPendiente } from './data/bienvenida';
import { cargarBienvenida } from './lib/bienvenidaCarga';
import { refrescarIndice } from './lib/remoto';
// Estilos: base primero (compartidos) y luego uno por página, cada uno con su agente dueño
import './styles/base.css';
import './styles/inicio.css';
import './styles/calendario.css';
import './styles/buscar.css';
import './styles/biblioteca.css';
import './styles/materia.css';
import './styles/mate.css';
import './styles/perfil.css';
import './styles/social.css';
import './styles/legal.css';
import './styles/campus.css';
import './styles/noticias.css';
import './styles/libro.css';
// bienvenida.css (después de campus.css) no va aquí: llega con el trozo de la bienvenida, solo la
// primera vez (ver lib/bienvenidaCarga.ts)
import './styles/tipografia.css';
import './lib/safeArea';

if (Capacitor.isNativePlatform()) {
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#000000' }).catch(() => {});
}

// Fuentes de la interfaz pedidas ya, al evaluar el código y ANTES de que empiece el dibujo del logo
// (index.html lo arranca cuando llegan, como mucho 350 ms después; ver splashJs abajo): decodificar
// una fuente ocupa el hilo principal y, si caía a mitad del trazo, lo trababa. Sin pedirlas aquí se
// pedirían al montar la app y, al llegar, el navegador volvería a maquetar Inicio entero
// (font-display: swap) justo antes de la salida. load() con el texto por defecto solo baja el
// archivo latino de cada familia.
const fuentes: Promise<unknown> = 'fonts' in document
  ? Promise.all(['1em "DM Sans"', '1em "Playfair Display"', '1em "DM Mono"'].map((f) => document.fonts.load(f).catch(() => {})))
  : Promise.resolve();

// Pantalla de carga (index.html): se quita cuando terminan el dibujo del logo y el primer pintado de
// la app (dos fotogramas tras montar), así no asoma una página a medio dibujar.
// La pantalla de carga tiene su propio slime (igual al de Background) y el de la app espera debajo,
// en pausa. Antes de fundir, cada animación del fondo de la app se pone en el mismo instante que su
// pareja de la pantalla de carga: al desvanecerse esta, el fondo no cambia ni un píxel y solo
// aparecen los elementos de Inicio.
declare global { interface Window { splashAnim?: Promise<void>; splashHueco?: Promise<void>; splashFin?: Promise<void>; hideSplash?: () => void; splashJs?: (fuentes?: Promise<unknown>) => void; prepSplash?: () => void } }

// El código de la app ya se evaluó (este módulo es el último del arranque): la pantalla de carga
// empieza a dibujar el logo cuando lleguen las fuentes y el hilo principal quede libre
window.splashJs?.(fuentes);

function alinearFondo() {
  const nombre = (a: Animation) => (a as CSSAnimation).animationName;
  const propias = document.querySelectorAll<HTMLElement>('#splash .slime');
  document.querySelectorAll<HTMLElement>('.app .bg .slime').forEach((el, i) => {
    const par = propias[i];
    if (!par || typeof el.getAnimations !== 'function') return;
    const fuente = par.getAnimations();
    for (const a of el.getAnimations()) {
      const b = fuente.find((x) => nombre(x) === nombre(a));
      // Solo se cambia currentTime: playbackRate (Background) y animation-play-state (CSS) siguen igual
      if (b && b.currentTime != null) a.currentTime = b.currentTime;
    }
  });
}

// La app se monta en el hueco de la animación (trazos ya dibujados) y no antes, para que montar React
// no trabe el dibujo del logo; la pantalla se quita al terminar la animación (o, si montar tardara
// más, en cuanto la app se pinte), sin alargarla esperando a nada más.
// El montaje va en una transición: React lo reparte en trozos de pocos milisegundos y deja pasar los
// fotogramas del fondo entre trozo y trozo, en vez de ocupar el hilo principal de una vez. `Montada`
// avisa cuando el árbol ya está en el DOM.
function Montada({ listo }: { listo: () => void }) {
  useLayoutEffect(listo, [listo]);
  return null;
}
// Imágenes de la primera pantalla de Inicio (las <img> y los fondos url(...) que llegan por estilo en
// línea, como --blur) decodificadas antes del fundido: si no, aparecen de golpe a media salida o se
// decodifican en su primer fotograma. Como mucho `max` ms: una que tarda no retiene la pantalla.
function primeraPantalla(max: number): Promise<unknown> {
  const root = document.getElementById('root');
  if (!root) return Promise.resolve();
  const vh = window.innerHeight, tareas: Promise<unknown>[] = [], vistas = new Set<string>();
  const visible = (el: Element) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < vh && r.height > 0; };
  const decodificar = (src: string) => {
    if (!src || vistas.has(src) || tareas.length >= 32) return;
    vistas.add(src);
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    tareas.push(img.decode().catch(() => {}));
  };
  for (const img of root.querySelectorAll('img')) {
    if (img.getAttribute('src') && visible(img)) decodificar(img.currentSrc || img.src);
  }
  for (const el of root.querySelectorAll<HTMLElement>('[style*="url("]')) {
    if (!visible(el)) continue;
    for (const m of (el.getAttribute('style') ?? '').matchAll(/url\(["']?([^"')]+)["']?\)/g)) decodificar(m[1]);
  }
  if (!tareas.length) return Promise.resolve();
  return Promise.race([Promise.all(tareas), new Promise((r) => setTimeout(r, max))]);
}
const fotogramas = (n: number) => new Promise<void>((r) => {
  const paso = () => (n-- > 0 ? requestAnimationFrame(paso) : r());
  paso();
});

// Primera vez: en lugar de Inicio se monta solo la bienvenida (App no monta Inicio ni la barra detrás).
// Su trozo se pide en el hueco (los trazos ya dibujados: su evaluación no traba el dibujo) y la app
// se monta cuando llegó; si no llegara, arranca como siempre. Todo lo demás es igual en los dos
// casos: prep, decodificar lo visible, hueco libre y fundido.
let conBienvenida = bienvenidaPendiente();
const hueco = window.splashHueco ?? Promise.resolve();
const pintada = (conBienvenida
  ? hueco.then(() => cargarBienvenida().then(() => {}, () => { conBienvenida = false; }))
  : hueco
).then(() => new Promise<void>((listo) => {
  // La pantalla de carga deja de tapar del todo (a la vista es igual): lo que se monte debajo se
  // rasteriza y decodifica ya, no en el primer fotograma del fundido
  window.prepSplash?.();
  const raiz = createRoot(document.getElementById('root')!);
  startTransition(() => {
    raiz.render(
      <StrictMode>
        <App bienvenida={conBienvenida} />
        <Montada listo={listo} />
      </StrictMode>,
    );
  });
})).then(() => fotogramas(2))
  // Inicio ya maquetado: sus imágenes visibles, decodificadas; luego dos fotogramas más para que la GPU
  // termine de rasterizar la página con ellas (debajo del logo, que sigue encima)
  .then(() => primeraPantalla(350)).then(() => fotogramas(2));
// Antes del fundido, el hilo principal quieto de verdad: los efectos de Inicio, las tandas de sus
// carruseles (IntersectionObserver → otro render) y las imágenes que llegan terminan antes de salir.
// Se espera un hueco libre de al menos 10 ms (un fotograma sin trabajo); como mucho 400 ms en total.
const libre = () => new Promise<void>((r) => {
  if (!('requestIdleCallback' in window)) { setTimeout(r, 0); return; }
  const fin = performance.now() + 400;
  const mira = (d: IdleDeadline) => {
    if (d.timeRemaining() >= 10 || performance.now() >= fin) r();
    else requestIdleCallback(mira, { timeout: Math.max(1, fin - performance.now()) });
  };
  requestIdleCallback(mira, { timeout: 400 });
});
// El fondo de la app se reanuda (y se alinea con el de la pantalla de carga) dos fotogramas antes del
// fundido, aún tapado: quitar html.splash-on recalcula los estilos de toda la app y, hecho en el mismo
// fotograma que empieza la salida, se comía ese primer fotograma
Promise.all([window.splashAnim ?? Promise.resolve(), pintada]).then(libre).then(() => {
  document.documentElement.classList.remove('splash-on');
  try { alinearFondo(); } catch { /* sin Web Animations: el fundido sigue, con el fondo un poco distinto */ }
  return fotogramas(2);
}).then(() => {
  try { alinearFondo(); } catch { /* ídem */ }
  window.hideSplash?.();
});

// Índice del contenido remoto (clases y libros, src/lib/remoto.ts): se pide tras el primer pintado,
// sin retener la pantalla de carga, y otra vez al volver a primer plano (como mucho cada 30 s). Mientras
// llega, las páginas usan el guardado de la sesión anterior.
let ultimoIndice = 0;
const pedirIndice = () => { ultimoIndice = Date.now(); void refrescarIndice(); };
pintada.then(pedirIndice, pedirIndice);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - ultimoIndice > 30_000) pedirIndice();
});
