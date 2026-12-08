import { useRef, useState } from 'react';
import { CameraIcon, ChevronIcon, PencilIcon } from '../../components/Icons';
import { useFavoritos } from '../../data/favoritos';
import { SEMESTRES, useMaterias } from '../../data/materias';
import { useMovies } from '../../data/peliculas';
import { photoFromFile, profileStore, useProfile } from '../../data/profile';
import { useBackHandler } from '../../lib/back';

const OBLIGATORIAS = SEMESTRES.reduce((n, s) => n + s.materias.length, 0);
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Nombre que trae el perfil mientras el usuario no ha puesto el suyo. */
export const SIN_NOMBRE = 'Usuario';

// Tarjeta de perfil de Inicio (como la de Letras, más grande): foto, nombre y un resumen; «Perfil
// completo» lleva al perfil. Nombre y foto solo se ponen aquí la primera vez (mientras sigan sin
// definir); después se cambian en Ajustes.
export default function ProfilePill({ onOpen }: { onOpen: () => void }) {
  const { name, photo } = useProfile();
  const { added } = useMaterias();
  const fav = useFavoritos();
  const nPel = useMovies().length;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const sinNombre = name === SIN_NOMBRE;
  // Todo lo que aparece en la pestaña Favoritos
  const nFav = fav.materias.length + fav.temas.length + fav.mates.length
    + fav.canciones.length + fav.artistas.length + fav.peliculas.length;
  const nMat = OBLIGATORIAS + added.length;

  // «Atrás» cierra el teclado sin guardar (el blur que pueda llegar al quitar el campo no guarda)
  const cancelado = useRef(false);
  useBackHandler(editing, () => { cancelado.current = true; setEditing(false); });
  const edit = () => { cancelado.current = false; setDraft(''); setEditing(true); };

  const save = () => {
    if (cancelado.current) return;
    const n = draft.trim();
    if (n) profileStore.set({ name: n });
    setEditing(false);
  };
  const pick = async (f?: File) => {
    if (f) try { profileStore.set({ photo: await photoFromFile(f) }); } catch { /* imagen no válida: se queda la inicial */ }
  };

  return (
    <div className="home-pill glass">
      <button type="button" className="avatar hp-photo" onClick={photo ? onOpen : () => fileRef.current?.click()}
        aria-label={photo ? 'Abrir perfil' : 'Elegir foto de perfil'}>
        {photo ? <img src={photo} alt="" /> : (name.trim()[0] || 'U').toUpperCase()}
        {!photo && <i className="hp-cam"><CameraIcon /></i>}
      </button>
      {!photo && <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />}
      <div className="hp-text">
        {editing ? (
          <form className="hp-edit" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <input autoFocus value={draft} maxLength={30} placeholder="¿Cómo te llamas?" aria-label="Tu nombre"
              autoCapitalize="words" autoComplete="off" enterKeyHint="done"
              onChange={(e) => setDraft(e.target.value)} onBlur={save} />
          </form>
        ) : sinNombre ? (
          <button type="button" className="hp-name" onClick={edit}>
            <span className="hp-ask">Pon tu nombre</span><PencilIcon />
          </button>
        ) : (
          <strong className="hp-name">{name}</strong>
        )}
        <small>
          {plural(nMat, 'materia', 'materias')} · {plural(nFav, 'favorito', 'favoritos')} · {plural(nPel, 'película', 'películas')}
        </small>
        <button type="button" className="chip hp-full" onClick={onOpen}>Perfil completo <ChevronIcon /></button>
      </div>
    </div>
  );
}
