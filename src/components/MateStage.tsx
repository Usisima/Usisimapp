import { useEffect, useRef, useState } from 'react';
import type { Mate } from '../data/mates';
import type { ViewerFailure } from '../lib/hearthling/viewer';
import { MiniCover } from './MateRelaciones';

type Status = 'loading' | 'ready' | 'error';

// Escenario del modelo 3D de un matemático. El visor (three.js) se carga aparte la primera vez y
// aparece con un fundido; mientras tanto late el resplandor de su color con tres puntos. Si no se
// puede mostrar (sin WebGL o sin el pack de modelos) queda su portada con el aviso y, si tiene
// sentido, un botón para reintentar. Si la página se va mientras carga, no se llega a montar nada.
export default function MateStage({ mate }: { mate: Mate }) {
  const glRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [fail, setFail] = useState<ViewerFailure>('pack');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const host = glRef.current;
    if (!host) return;
    const ctl = new AbortController();
    let dispose: (() => void) | undefined;
    setStatus('loading');
    import('../lib/hearthling/viewer')
      .then(({ createViewer }) => createViewer(host, mate.state, ctl.signal))
      .then((d) => { if (ctl.signal.aborted) d(); else { dispose = d; setStatus('ready'); } })
      .catch((e: unknown) => {
        if (ctl.signal.aborted) return;
        console.error('Visor 3D:', e);
        // Sin WebGL no hay nada que reintentar; cualquier otro fallo (red, pack, código) sí
        setFail((e as { kind?: unknown } | null)?.kind === 'webgl' ? 'webgl' : 'pack');
        setStatus('error');
      });
    return () => { ctl.abort(); dispose?.(); };
  }, [mate, attempt]);

  return (
    <div className={`mate-stage ${status}`}>
      {/* El visor pone aquí su lienzo (fuera de React) */}
      <div ref={glRef} className="mate-gl" />
      {status === 'loading' && (
        <span className="stage-load" role="status" aria-label="Cargando modelo 3D"><i /><i /><i /></span>
      )}
      {status === 'error' && (
        <div className="stage-fail" role="status">
          <MiniCover mate={mate} className="stage-sq" />
          <p>{fail === 'webgl' ? 'Este dispositivo no puede mostrar el modelo 3D' : 'No se pudo cargar el modelo 3D'}</p>
          {fail === 'pack' && <button type="button" onClick={() => setAttempt((a) => a + 1)}>Reintentar</button>}
        </div>
      )}
    </div>
  );
}
