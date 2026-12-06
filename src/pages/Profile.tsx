import { useRef, useState } from 'react';
import { photoFromFile, profileStore, useProfile } from '../data/profile';
import { loadSongs } from '../data/songs';
import type { Tab } from '../components/BottomNav';
import Masonry from '../components/Masonry';
import { BackIcon, CameraIcon } from '../components/Icons';
import { goBack } from '../lib/back';

// Perfil: foto seleccionable, nombre editable y un vistazo a tus letras
export default function Profile({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const { name, photo, since } = useProfile();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const songs = loadSongs();
  const artists = new Set(songs.map((s) => s.artist)).size;

  const pick = async (f?: File) => {
    if (!f) return;
    try {
      setError('');
      profileStore.set({ photo: await photoFromFile(f) });
    } catch {
      setError('No se pudo abrir esa imagen.');
    }
  };
  const saveName = () => {
    profileStore.set({ name: draft.trim() || 'Usuario' });
    setEditing(false);
  };

  return (
    <div className="page profile">
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Perfil</h1>
      </header>

      <div className="pf-hero">
        <button className="pf-photo" onClick={() => fileRef.current?.click()} aria-label="Cambiar foto de perfil">
          {photo ? <img src={photo} alt="" /> : <span>{(name.trim()[0] || 'U').toUpperCase()}</span>}
          <i><CameraIcon /></i>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />

        {editing ? (
          <form className="pf-name-edit" onSubmit={(e) => { e.preventDefault(); saveName(); }}>
            <input autoFocus value={draft} maxLength={30} onChange={(e) => setDraft(e.target.value)} onBlur={saveName} />
          </form>
        ) : (
          <button className="pf-name" onClick={() => { setDraft(name); setEditing(true); }}>{name}</button>
        )}
        <small className="pf-since">En Usisima desde {new Date(since).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</small>
        {error && <small className="pf-error">{error}</small>}
        <div className="pf-actions">
          <button className="chip" onClick={() => fileRef.current?.click()}>{photo ? 'Cambiar foto' : 'Elegir foto'}</button>
          {photo && <button className="chip" onClick={() => profileStore.set({ photo: null })}>Quitar foto</button>}
        </div>
      </div>

      <div className="pf-stats">
        <div className="glass"><strong>{songs.length}</strong><span>letras</span></div>
        <div className="glass"><strong>{artists}</strong><span>artistas</span></div>
      </div>

      <h2>Tus letras</h2>
      {songs.length ? (
        <>
          <Masonry songs={songs.slice(0, 4)} onCard={() => onNavigate('library')} />
          <button className="chip pf-more" onClick={() => onNavigate('library')}>Ver el muro completo</button>
        </>
      ) : (
        <p className="empty">Aún no guardas letras. <button className="link" onClick={() => onNavigate('library')}>Añade la primera</button></p>
      )}
    </div>
  );
}
