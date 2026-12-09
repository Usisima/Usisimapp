import { StrictMode, startTransition, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import App from './App';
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
import './styles/tipografia.css';
import './lib/safeArea';

if (Capacitor.isNativePlatform()) {
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#000000' }).catch(() => {});
}


// Pantalla de carga (index.html): se quita cuando terminan el dibujo del logo y el primer pintado de
// la app (dos fotogramas tras montar), así no asoma una página a medio dibujar.
// La pantalla de carga tiene su propio slime (igual al de Background) y el de la app espera debajo,
// en pausa. Antes de fundir, cada animación del fondo de la app se pone en el mismo instante que su
// pareja de la pantalla de carga: al desvanecerse esta, el fondo no cambia ni un píxel y solo
// aparecen los elementos de Inicio.
declare global { interface Window { splashAnim?: Promise<void>; splashHueco?: Promise<void>; splashFin?: Promise<void>; hideSplash?: () => void } }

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
const pintada = (window.splashHueco ?? Promise.resolve()).then(() => new Promise<void>((listo) => {
  const raiz = createRoot(document.getElementById('root')!);
  startTransition(() => {
    raiz.render(
      <StrictMode>
        <App />
        <Montada listo={listo} />
      </StrictMode>,
    );
  });
})).then(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
// Antes del fundido, un momento libre del hilo principal (efectos de Inicio, imágenes que llegan): así
// la salida empieza sin trabajo pendiente. Como mucho 200 ms, solo si la app aún estaba ocupada.
const libre = () => new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 200 }) : setTimeout(r, 0)));
Promise.all([window.splashAnim ?? Promise.resolve(), pintada]).then(libre).then(() => {
  try { alinearFondo(); } catch { /* sin Web Animations: el fundido sigue, con el fondo un poco distinto */ }
  window.hideSplash?.();
});
