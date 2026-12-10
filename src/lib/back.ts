import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

// «Atrás» (botón o gesto de Android, botón atrás del navegador y Escape): cierra la capa abierta más
// reciente (tarjeta ampliada, hoja, menú lateral...). Si no hay ninguna, vuelve a la pantalla
// anterior; y si tampoco hay, la app pasa a segundo plano.

const layers: { current: () => void }[] = [];
let fallback: () => boolean = () => false;

/** Mientras `active`, «atrás» llama a `onBack` (las capas abiertas después tienen prioridad). */
export function useBackHandler(active: boolean, onBack: () => void) {
  const ref = useRef(onBack);
  ref.current = onBack;
  useEffect(() => {
    if (!active) return;
    layers.push(ref);
    return () => {
      const i = layers.lastIndexOf(ref);
      if (i >= 0) layers.splice(i, 1);
    };
  }, [active]);
}

/** Lo que hace «atrás» cuando no hay capas: devuelve false si no hay a dónde volver. */
export function setBackFallback(f: () => boolean) {
  fallback = f;
}

/** Ejecuta «atrás»; devuelve false si no había nada que cerrar ni a dónde volver. */
function runBack() {
  const top = layers[layers.length - 1];
  if (top) { top.current(); return true; }
  return fallback();
}

// Plugin nativo disponible (en un APK anterior a @capacitor/app no lo está: se usa el historial)
const native = Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('App');

export function goBack() {
  if (!runBack() && native) CapApp.minimizeApp().catch(() => {});
}

if (native) {
  CapApp.addListener('backButton', goBack).catch(() => {});
} else {
  // Sin puente nativo (navegador, o «UsisiMath Dev», que abre la página del servidor del PC):
  // el gesto/botón atrás de Android navega el historial. Se deja siempre una entrada de reserva;
  // al consumirla se hace «atrás» dentro de la app y se repone. Si no había nada que hacer,
  // se deja salir (en UsisiMath Dev, a la pantalla de conexión).
  const KEY = { usisimaBack: true };
  history.pushState(KEY, '');
  addEventListener('popstate', () => {
    if (runBack()) history.pushState(KEY, '');
    else history.back();
  });
  // Escape (teclado de PC) hace lo mismo. En el APK no: Android ya convierte Escape en «atrás» y se
  // haría dos veces. Si ya lo atendió otro elemento, o se mantiene pulsada, no se repite.
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && !e.repeat) goBack();
  });
}
