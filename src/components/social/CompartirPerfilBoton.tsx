import { useEffect, useRef, useState } from 'react';
import { ShareIcon } from './iconos';
import { compartirCodigo, esperarSesion } from '../../data/social';

// «Compartir perfil» para colocar en el Perfil: comparte tu código (hoja nativa o portapapeles).
// Sin cuenta (o sin configurar), lleva a Amigos con `onAbrirSocial`. La primera vez carga lo social.
//
//   <CompartirPerfilBoton onAbrirSocial={() => onNavigate('social')} />
export default function CompartirPerfilBoton({ onAbrirSocial, className = 'chip sc-share', etiqueta = 'Compartir perfil' }: {
  onAbrirSocial: () => void;
  className?: string;
  etiqueta?: string;
}) {
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const avisar = (t: string) => { setAviso(t); clearTimeout(timer.current); timer.current = setTimeout(() => setAviso(null), 2500); };

  const compartir = async () => {
    if (ocupado) return;
    setOcupado(true);
    try {
      const s = await esperarSesion();
      if (s.fase !== 'dentro' || !s.yo) { onAbrirSocial(); return; }
      const r = await compartirCodigo(s.yo.codigo);
      if (r === 'copiado') avisar('Invitación copiada');
      else if (r === 'error') avisar(`Tu código: ${s.yo.codigo}`);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <span className="sc-share-wrap">
      <button type="button" className={className} onClick={compartir} aria-busy={ocupado}>
        <ShareIcon /><span>{etiqueta}</span>
      </button>
      {aviso && <small className="sc-share-aviso" role="status">{aviso}</small>}
    </span>
  );
}
