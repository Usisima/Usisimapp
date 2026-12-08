import type { CSSProperties } from 'react';

// Foto de otra persona (o de ti, tal como te ven) con la inicial si no tiene. Mismo círculo que
// Avatar (.avatar de base.css), pero con los datos que llegan del servidor.
export default function FotoPersona({ nombre, foto, size = 44 }: { nombre: string; foto: string | null; size?: number }) {
  const style: CSSProperties = { width: size, height: size, fontSize: size * 0.44 };
  return (
    <span className="avatar sc-foto" style={style} aria-hidden="true">
      {foto ? <img src={foto} alt="" /> : (nombre.trim()[0] || '?').toUpperCase()}
    </span>
  );
}
