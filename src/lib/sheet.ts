import { useEffect, useRef, useState } from 'react';
import { useBackHandler } from './back';
import { useDrag } from './drag';

// Hoja que cubre la app (clases .songs-sheet / .ss-* de base.css): entra deslizando desde abajo,
// se cierra con «atrás», con el botón o arrastrando la cabecera hacia abajo, y avisa a onClose
// cuando ya terminó de salir. La usan las hojas de la Biblioteca (añadir optativa, portada).
export function useSheet(onClose: () => void) {
  const [shown, setShown] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => { cancelAnimationFrame(raf); clearTimeout(timer.current); };
  }, []);

  // Solo una vez: «atrás» y soltar el arrastre a la vez no deben llamar dos veces a onClose
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    timer.current = setTimeout(onClose, 300);
  };
  useBackHandler(true, close);
  useDrag(headRef, {
    axis: 'y',
    onMove: (d) => {
      const el = sheetRef.current;
      if (!el) return;
      el.style.transition = 'none';
      el.style.transform = `translateY(${Math.max(0, d)}px)`;
    },
    onEnd: (d, v) => {
      const el = sheetRef.current;
      if (!el) return;
      el.style.transition = el.style.transform = '';
      if (d > 120 || v > 0.6) close();
    },
  });

  return { shown, close, sheetRef, headRef, className: shown ? 'songs-sheet in' : 'songs-sheet' };
}
