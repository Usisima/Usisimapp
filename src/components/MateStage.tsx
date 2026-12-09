import { useEffect, useRef, useState } from 'react';
import type { Mate } from '../data/mates';
import { caracterDe } from '../data/caracter';
import { isFavMate } from '../data/favoritos';
import { recentStore, settingsStore } from '../data/profile';
import { escucharMate, relacionDeLlegada } from '../lib/hearthling/eventos';
import type { Saludo, ViewerFailure, Visor } from '../lib/hearthling/viewer';
import { MiniCover } from './MateRelaciones';

type Status = 'loading' | 'ready' | 'error';

/** Relaciones con las que el recién abierto recibe con cariño a quien viene del otro */
const CALIDAS = new Set(['maestro', 'alumno', 'colega', 'familia']);

/** Cómo saluda al abrir: por la relación con el matemático de cuya página se viene, si es favorito
 *  o si ya se había visitado (los recientes se apuntan al terminar de abrir la página, después). */
function saludoDe(id: string): Saludo {
  const rel = relacionDeLlegada(id);
  if (rel?.includes('rival')) return 'rival';
  if (rel?.some((t) => CALIDAS.has(t))) return 'amigo';
  if (isFavMate(id)) return 'favorito';
  if (recentStore.get().ids.includes(id)) return 'revisita';
  return 'normal';
}
const quieto = () => !settingsStore.get().tabAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;

// Escenario del modelo 3D de un matemático. El visor (three.js) se carga aparte la primera vez y
// aparece con un fundido; mientras tanto late el resplandor de su color con tres puntos. Si no se
// puede mostrar (sin WebGL o sin el pack de modelos) queda su portada con el aviso y, si tiene
// sentido, un botón para reintentar. Si la página se va mientras carga, no se llega a montar nada.
// El modelo se comporta según su carácter (src/data/caracter.ts) y reacciona a los eventos de la
// página que llegan por src/lib/hearthling/eventos.ts (reaccionMate).
export default function MateStage({ mate }: { mate: Mate }) {
  const glRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [fail, setFail] = useState<ViewerFailure>('pack');
  const [attempt, setAttempt] = useState(0);
  // Se decide al montar (antes de que la página se apunte en recientes) y vale para los reintentos
  const [saludo] = useState(() => saludoDe(mate.id));

  useEffect(() => {
    const host = glRef.current;
    if (!host) return;
    const ctl = new AbortController();
    let visor: Visor | undefined;
    let dejar: (() => void) | undefined;
    setStatus('loading');
    import('../lib/hearthling/viewer')
      .then(({ createViewer }) => createViewer(host, mate.state, ctl.signal, { caracter: caracterDe(mate.id), saludo, quieto: quieto() }))
      .then((v) => {
        if (ctl.signal.aborted) { v(); return; }
        visor = v;
        dejar = escucharMate((e) => visor?.reaccionar(e));
        setStatus('ready');
      })
      .catch((e: unknown) => {
        if (ctl.signal.aborted) return;
        console.error('Visor 3D:', e);
        // Sin WebGL no hay nada que reintentar; cualquier otro fallo (red, pack, código) sí
        setFail((e as { kind?: unknown } | null)?.kind === 'webgl' ? 'webgl' : 'pack');
        setStatus('error');
      });
    return () => { ctl.abort(); dejar?.(); visor?.(); };
  }, [mate, attempt, saludo]);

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
