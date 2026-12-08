import type { CSSProperties } from 'react';
import { openMenu, useProfile } from '../data/profile';

// Foto de perfil (o la inicial del nombre); al tocarla abre el menú lateral.
// Con onClick={null} es solo imagen (un span): para meterla dentro de otro botón.
export default function Avatar({ size = 32, onClick = openMenu, label = 'Abrir menú' }:
  { size?: number; onClick?: (() => void) | null; label?: string }) {
  const { name, photo } = useProfile();
  const style: CSSProperties = { width: size, height: size, fontSize: size * 0.44 };
  const content = photo ? <img src={photo} alt="" /> : (name.trim()[0] || 'U').toUpperCase();
  if (onClick === null) return <span className="avatar" style={style} aria-hidden="true">{content}</span>;
  return (
    <button type="button" className="avatar" style={style} onClick={onClick} aria-label={label}>
      {content}
    </button>
  );
}
