import '@google/model-viewer';
import { useEffect, useRef, useState } from 'react';
import { CloseIcon } from './Icons';

const MODELS = {
  Hombre: 'toon-hombre.glb', // scripts/toon-base.py + scripts/toon-export.py
  Mujer: 'toon-mujer.glb',
} as const;
type Model = keyof typeof MODELS;
const modelSrc = (m: Model) => `${import.meta.env.BASE_URL}models/${MODELS[m]}`;

// Nombres de las animaciones; los dos modelos los comparten (ver scripts/toon-export.py)
const ANIMATIONS = ['Reposo', 'Saludar', 'Caminar', 'Bailar'] as const;
type Anim = (typeof ANIMATIONS)[number];

type ModelViewerElement = HTMLElement & {
  animationName?: string;
  play: (opts?: { repetitions?: number }) => void;
};

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & Record<string, unknown>;
    }
  }
}

// Vista a pantalla completa: arrastrar para girar, pellizcar para hacer zoom
export default function ModelViewer({ onClose }: { onClose: () => void }) {
  const viewer = useRef<ModelViewerElement>(null);
  const [anim, setAnim] = useState<Anim>('Reposo');
  const [model, setModel] = useState<Model>('Hombre');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // model-viewer hace un fundido suave al cambiar de animación
  useEffect(() => {
    const el = viewer.current;
    if (!el) return;
    el.animationName = anim;
    el.play();
  }, [anim]);

  // Al cambiar de modelo, seguir con la animación elegida cuando termine de cargar
  useEffect(() => {
    const el = viewer.current;
    if (!el) return;
    const onLoad = () => {
      el.animationName = anim;
      el.play();
    };
    el.addEventListener('load', onLoad);
    return () => el.removeEventListener('load', onLoad);
  }, [anim]);

  return (
    <div className="model-overlay">
      <header className="model-header">
        <button className="icon-btn glass round" onClick={onClose} aria-label="Cerrar">
          <CloseIcon />
        </button>
        <strong>Modelo 3D</strong>
      </header>
      <model-viewer
        ref={viewer}
        src={modelSrc(model)}
        alt={`Modelo ${model} en 3D`}
        camera-controls=""
        touch-action="none"
        autoplay=""
        animation-name="Reposo"
        animation-crossfade-duration="400"
        shadow-intensity="1"
        exposure="1"
        interaction-prompt="auto"
        class="model-canvas"
      />
      <div className="chips model-anims">
        {(Object.keys(MODELS) as Model[]).map((m) => (
          <button key={m} className={m === model ? 'chip active' : 'chip'} onClick={() => setModel(m)}>{m}</button>
        ))}
      </div>
      <div className="chips model-anims">
        {ANIMATIONS.map((a) => (
          <button key={a} className={a === anim ? 'chip active' : 'chip'} onClick={() => setAnim(a)}>{a}</button>
        ))}
      </div>
      <p className="model-hint">Arrastra para girar · pellizca para acercar</p>
    </div>
  );
}
