import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';

// Fondo "slime": manchas blancas que se deforman sin parar y, gracias al
// filtro SVG "goo", se estiran y se funden entre sí como lava pegajosa
// cuando se acercan.
const blobs = ['s1', 's2', 's3', 's4', 's5', 's6'];

// Al volver a la app el slime no arranca de golpe: su velocidad sube de 0 a la normal.
const RAMP_VOLVER = 1300;  // ms, al volver a la app (o al reactivar el fondo animado)
const RAMP_PAGINA = 600;   // ms, tras deslizar una página (App pausa el slime con .switching)

// Curva suave en los dos extremos (arranca y llega sin tirón)
const suave = (t: number) => t * t * (3 - 2 * t);

export default function Background() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = ref.current;
    if (!layer || typeof layer.getAnimations !== 'function') return;

    // Se controla solo playbackRate de las animaciones CSS: con 0 se quedan exactamente donde
    // estaban (el tiempo actual se conserva al cambiar la velocidad) y no se toca su
    // animation-play-state, que siguen manejando .still-bg y .switching desde el CSS.
    let rate = 1;
    let raf = 0;
    const app = layer.closest('.app');
    const estado = () => ({
      sw: !!app?.classList.contains('switching'),
      still: !!app?.classList.contains('still-bg'),
    });
    const setRate = (r: number, anims = layer.getAnimations({ subtree: true })) => {
      rate = r;
      for (const a of anims) a.playbackRate = r;
    };
    const detener = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (rate !== 0) setRate(0);
    };
    const acelerar = (ms: number) => {
      if (document.hidden) return;
      const e = estado();
      if (e.sw || e.still) return; // sigue en 0: acelera cuando App quite la pausa
      cancelAnimationFrame(raf);
      raf = 0;
      if (rate >= 1) return;
      const desde = rate;
      const anims = layer.getAnimations({ subtree: true });
      const inicio = performance.now();
      const paso = (now: number) => {
        const t = Math.min(1, (now - inicio) / ms);
        setRate(desde + (1 - desde) * suave(t), anims);
        raf = t < 1 ? requestAnimationFrame(paso) : 0;
      };
      raf = requestAnimationFrame(paso);
    };

    // App visible / oculta (navegador y WebView)
    const onVis = () => (document.hidden ? detener() : acelerar(RAMP_VOLVER));
    document.addEventListener('visibilitychange', onVis);

    // En Android, appStateChange llega también cuando la WebView no avisa del cambio de visibilidad
    let quitarCap: (() => void) | undefined;
    let vivo = true;
    if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('App')) {
      CapApp.addListener('appStateChange', ({ isActive }) => (isActive ? acelerar(RAMP_VOLVER) : detener()))
        .then((h) => { if (vivo) quitarCap = () => { h.remove(); }; else h.remove(); })
        .catch(() => {});
    }

    // Pausas que pone App en .app: al terminar, el slime también vuelve acelerando poco a poco
    let antes = estado();
    const mo = app && new MutationObserver(() => {
      const ahora = estado();
      if (ahora.sw !== antes.sw || ahora.still !== antes.still) {
        if (ahora.sw || ahora.still) { cancelAnimationFrame(raf); raf = 0; setRate(0); }
        else acelerar(antes.still ? RAMP_VOLVER : RAMP_PAGINA);
      }
      antes = ahora;
    });
    mo?.observe(app!, { attributes: true, attributeFilter: ['class'] });

    if (document.hidden || antes.still) detener();

    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      quitarCap?.();
      mo?.disconnect();
      setRate(1);
    };
  }, []);

  return (
    <div className="bg" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="18" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -11"
            />
          </filter>
        </defs>
      </svg>
      <div className="goo-layer" ref={ref}>
        {blobs.map((b) => <div key={b} className={`slime ${b}`} />)}
      </div>
    </div>
  );
}
