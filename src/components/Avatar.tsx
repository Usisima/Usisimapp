import { openMenu, useProfile } from '../data/profile';

// Foto de perfil (o la inicial del nombre); al tocarla abre el menú lateral
export default function Avatar({ size = 32, onClick = openMenu }: { size?: number; onClick?: () => void }) {
  const { name, photo } = useProfile();
  return (
    <button className="avatar" style={{ width: size, height: size, fontSize: size * 0.44 }} onClick={onClick}
      aria-label="Abrir menú">
      {photo ? <img src={photo} alt="" /> : (name.trim()[0] || 'U').toUpperCase()}
    </button>
  );
}
