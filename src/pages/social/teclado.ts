import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

// Alto del teclado en pantalla, para que la caja de texto del chat suba con él. La app usa
// adjustNothing (el teclado se dibuja encima sin encoger la pantalla), así que hay que medirlo:
// 1. VirtualKeyboard API (Chrome y WebView recientes): con overlaysContent avisa su rectángulo.
// 2. visualViewport (navegadores que encogen la vista visible al abrir el teclado).
// 3. Respaldo en el APK si ninguna informa: se estima el 40 % de la pantalla mientras haya un campo
//    enfocado (lo mismo que dejan de holgura las hojas de búsqueda).

interface VirtualKeyboard extends EventTarget { overlaysContent: boolean; boundingRect: DOMRect }
const isField = (el: EventTarget | null) => el instanceof HTMLElement && el.matches('input, textarea');

export function useTeclado(activo = true): number {
  const [alto, setAlto] = useState(0);
  useEffect(() => {
    if (!activo) return;
    const vk = (navigator as Navigator & { virtualKeyboard?: VirtualKeyboard }).virtualKeyboard;
    const vv = window.visualViewport;
    let antes: boolean | null = null;
    let medido = false; // alguna medida real llegó: el respaldo no hace falta
    let timer: ReturnType<typeof setTimeout> | undefined;
    const leer = () => {
      let h = vk ? vk.boundingRect.height : 0;
      if (!h && vv) h = Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop));
      if (h > 0) medido = true;
      setAlto(h < 60 ? 0 : Math.round(h)); // menos de 60 px: barras del sistema, no el teclado
    };
    if (vk) {
      antes = vk.overlaysContent;
      try { vk.overlaysContent = true; } catch { /* no se deja: queda visualViewport */ }
      vk.addEventListener('geometrychange', leer);
    }
    vv?.addEventListener('resize', leer);
    const foco = (e: FocusEvent) => {
      if (!isField(e.target)) return;
      clearTimeout(timer);
      timer = setTimeout(() => { if (!medido && Capacitor.isNativePlatform()) setAlto(Math.round(innerHeight * 0.4)); }, 450);
    };
    const sinFoco = (e: FocusEvent) => {
      if (!isField(e.target)) return;
      clearTimeout(timer);
      if (medido) leer(); else setAlto(0);
    };
    addEventListener('focusin', foco);
    addEventListener('focusout', sinFoco);
    return () => {
      clearTimeout(timer);
      vk?.removeEventListener('geometrychange', leer);
      vv?.removeEventListener('resize', leer);
      removeEventListener('focusin', foco);
      removeEventListener('focusout', sinFoco);
      if (vk && antes !== null) try { vk.overlaysContent = antes; } catch { /* nada */ }
      setAlto(0);
    };
  }, [activo]);
  return alto;
}
