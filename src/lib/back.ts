import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

// «Atrás» (botón o gesto de Android, y Escape en el navegador): cierra la capa abierta más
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

export function goBack() {
  const top = layers[layers.length - 1];
  if (top) { top.current(); return; }
  if (fallback()) return;
  if (Capacitor.isNativePlatform()) CapApp.minimizeApp();
}

if (Capacitor.isNativePlatform()) {
  CapApp.addListener('backButton', goBack);
} else {
  addEventListener('keydown', (e) => { if (e.key === 'Escape') goBack(); });
}
