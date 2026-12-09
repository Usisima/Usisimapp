import { useEffect, useRef, useState, type RefObject } from 'react';
import { RedError } from '../data/red';
import { useBackHandler } from '../lib/back';

// Piezas comunes de las hojas de búsqueda del perfil (añadir canción, música favorita y añadir
// película): la búsqueda en vivo con sus mensajes y las miniaturas. La hoja en sí (entrada, salida,
// «atrás» y arrastre) es useSheet de lib/sheet.ts.

// Enfoca el buscador cuando la hoja termina de entrar (antes, el teclado empujaría la animación)
export function useFocoAlEntrar(ref: RefObject<HTMLInputElement | null>, activo = true) {
  useEffect(() => {
    if (!activo) return;
    const t = setTimeout(() => ref.current?.focus(), 320);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export type EstadoBusqueda = 'idle' | 'loading' | 'offline' | 'error';

// Búsqueda en vivo: espera 350 ms tras la última tecla, ignora respuestas viejas y distingue
// «sin internet» de «el servicio no respondió». `retry()` repite la última búsqueda.
export function useBusqueda<T>(q: string, buscar: (q: string) => Promise<T[]>, deps: unknown[] = []) {
  const [results, setResults] = useState<T[]>([]);
  const [status, setStatus] = useState<EstadoBusqueda>('idle');
  const [intento, setIntento] = useState(0);
  const seq = useRef(0);
  const prevIntento = useRef(0);
  const fn = useRef(buscar);
  fn.current = buscar;
  const qq = q.trim();

  useEffect(() => {
    const my = ++seq.current;
    const inmediato = intento !== prevIntento.current; // «Reintentar» no espera
    prevIntento.current = intento;
    if (qq.length < 2) { setResults([]); setStatus('idle'); return; }
    const t = setTimeout(async () => {
      setStatus('loading');
      try {
        const res = await fn.current(qq);
        if (my === seq.current) { setResults(res); setStatus('idle'); }
      } catch (e) {
        if (my === seq.current) setStatus(e instanceof RedError && e.kind === 'offline' ? 'offline' : 'error');
      }
    }, inmediato ? 0 : 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qq, intento, ...deps]);

  // Sin resultados: se buscó (2+ letras), terminó bien y no llegó nada
  const vacio = status === 'idle' && qq.length >= 2 && results.length === 0;
  return { results, status, vacio, retry: () => setIntento((n) => n + 1) };
}

// Mensaje bajo el buscador según el estado: buscando, sin internet, servicio caído (con «Reintentar»)
// o sin resultados. `servicio` nombra al buscador en el mensaje de error.
export function AvisoBusqueda({ status, vacio, retry, servicio, sinResultados = 'Sin resultados. Prueba con otras palabras.' }: {
  status: EstadoBusqueda; vacio: boolean; retry: () => void; servicio: string; sinResultados?: string;
}) {
  if (status === 'loading') return <p className="muted ss-aviso"><span className="ss-spin" aria-hidden />Buscando…</p>;
  if (status === 'offline') return (
    <p className="muted ss-aviso">Sin conexión a internet. <button type="button" className="link" onClick={retry}>Reintentar</button></p>
  );
  if (status === 'error') return (
    <p className="muted ss-aviso">{servicio} no respondió. <button type="button" className="link" onClick={retry}>Reintentar</button></p>
  );
  if (vacio) return <p className="muted ss-aviso">{sinResultados}</p>;
  return null;
}

// Portada pequeña de un resultado; si falta o no carga, un cuadro vacío del mismo tamaño
export function Miniatura({ src }: { src: string | null | undefined }) {
  const [roto, setRoto] = useState<string | null>(null); // la URL que falló (si cambia, se vuelve a intentar)
  return src && roto !== src ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setRoto(src)} /> : <i className="ph-cover" />;
}

// Confirmación en línea para quitar algo de una lista (dejar de seguir, quitar de favoritos…): reemplaza
// los botones de la fila. «Atrás» la cancela.
export function PreguntaQuitar({ texto, onSi, onNo }: { texto: string; onSi: () => void; onNo: () => void }) {
  useBackHandler(true, onNo);
  return (
    <span className="mu-ask" role="group" aria-label={texto}>
      <small>{texto}</small>
      <button type="button" className="chip" onClick={(e) => { e.stopPropagation(); onNo(); }}>Cancelar</button>
      <button type="button" className="chip danger" onClick={(e) => { e.stopPropagation(); onSi(); }}>Quitar</button>
    </span>
  );
}
