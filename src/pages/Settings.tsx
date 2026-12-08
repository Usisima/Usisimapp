import { useRef, useState } from 'react';
import { photoFromFile, profileStore, settingsStore, useProfile, useSettings } from '../data/profile';
import { loadSongs, saveSongs } from '../data/songs';
import { moviesStore, useMovies } from '../data/peliculas';
import { borrarHistorialMusica, useHistorialMusica } from '../data/gustosMusica';
import { BackIcon, CameraIcon } from '../components/Icons';
import { goBack } from '../lib/back';
import { LibrosDriveRow } from '../components/LibrosDriveSheet';

// Interruptor de un ajuste: se toca toda la fila
function Toggle({ label, desc, on, onChange }: { label: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="set-row" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span><strong>{label}</strong><small>{desc}</small></span>
      <i className={on ? 'switch on' : 'switch'} />
    </button>
  );
}

// Perfil: la foto y el nombre solo se cambian aquí (el perfil solo los muestra)
function ProfileEditor() {
  const { name, photo } = useProfile();
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const pick = async (f?: File) => {
    if (!f) return;
    try {
      setError('');
      profileStore.set({ photo: await photoFromFile(f) });
    } catch {
      setError('No se pudo abrir esa imagen.');
    }
  };
  const saveName = () => { const n = draft.trim() || 'Usuario'; setDraft(n); profileStore.set({ name: n }); };

  return (
    <div className="set-group glass">
      <div className="set-row set-pf">
        <button className="set-pf-photo" onClick={() => fileRef.current?.click()} aria-label="Cambiar foto de perfil">
          {photo ? <img src={photo} alt="" /> : <span>{(name.trim()[0] || 'U').toUpperCase()}</span>}
          <i><CameraIcon /></i>
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
        <span className="set-pf-btns">
          <button className="chip" onClick={() => fileRef.current?.click()}>{photo ? 'Cambiar foto' : 'Elegir foto'}</button>
          {photo && <button className="chip" onClick={() => profileStore.set({ photo: null })}>Quitar</button>}
          {error && <small className="pf-error">{error}</small>}
        </span>
      </div>
      <form className="set-row" onSubmit={(e) => { e.preventDefault(); saveName(); (document.activeElement as HTMLElement)?.blur(); }}>
        <span><strong>Nombre</strong><small>Se ve en tu perfil y en Inicio</small></span>
        <input className="set-pf-name" value={draft} maxLength={30} enterKeyHint="done" autoComplete="nickname"
          aria-label="Nombre" onChange={(e) => setDraft(e.target.value)} onBlur={saveName} />
      </form>
    </div>
  );
}

// Fila de «Datos» que borra algo: pide confirmar en la misma fila antes de hacerlo
function BorrarRow({ label, count, uno, varios, onBorrar, vacio, detalle }: {
  label: string; count: number; uno: string; varios: string; onBorrar: () => void;
  vacio?: string;   // texto sin nada que borrar (por defecto «No hay … guardadas»)
  detalle?: string; // texto con algo que borrar (por defecto «… en este teléfono»)
}) {
  const [asking, setAsking] = useState(false);
  const cosas = count === 1 ? `1 ${uno}` : `${count} ${varios}`;
  if (asking && count) return (
    <div className="set-row">
      <span><strong>¿Borrar {cosas}?</strong><small>No se puede deshacer</small></span>
      <span className="set-btns">
        <button className="chip" onClick={() => setAsking(false)}>Cancelar</button>
        <button className="chip danger" onClick={() => { onBorrar(); setAsking(false); }}>Borrar</button>
      </span>
    </div>
  );
  return (
    <button className="set-row" disabled={!count} onClick={() => setAsking(true)}>
      <span><strong>{label}</strong><small>{count ? detalle ?? `${cosas} en este teléfono` : vacio ?? `No hay ${varios} guardadas`}</small></span>
    </button>
  );
}

export default function Settings({ onOpenLegal }: { onOpenLegal?: () => void }) {
  const { animatedBg, tabAnim } = useSettings();
  const [songCount, setSongCount] = useState(() => loadSongs().length);
  const movieCount = useMovies().length;
  const histCount = Object.keys(useHistorialMusica().artistas).length;

  return (
    <div className="page settings">
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Configuración</h1>
      </header>

      <h2>Perfil</h2>
      <ProfileEditor />

      <h2>Apariencia</h2>
      <div className="set-group glass">
        <Toggle label="Fondo animado" desc="El slime del fondo se mueve sin parar" on={animatedBg}
          onChange={(v) => settingsStore.set({ animatedBg: v })} />
        <Toggle label="Animación entre pestañas" desc="Desliza la página al cambiar de pestaña" on={tabAnim}
          onChange={(v) => settingsStore.set({ tabAnim: v })} />
      </div>

      <h2>Libros</h2>
      <div className="set-group glass">
        <LibrosDriveRow />
      </div>

      <h2>Datos</h2>
      <div className="set-group glass">
        <BorrarRow label="Borrar todas las letras" count={songCount} uno="letra" varios="letras"
          onBorrar={() => { saveSongs([]); setSongCount(0); }} />
        <BorrarRow label="Borrar todas las películas" count={movieCount} uno="película" varios="películas"
          onBorrar={() => moviesStore.set({ list: [] })} />
        <BorrarRow label="Borrar historial de música" count={histCount} uno="artista" varios="artistas"
          detalle={`${histCount === 1 ? '1 artista' : `${histCount} artistas`} con los que la app ordena búsquedas y sugerencias`}
          vacio="Aún no hay historial de artistas" onBorrar={borrarHistorialMusica} />
      </div>

      <h2>Legal</h2>
      <div className="set-group glass">
        <button className="set-row" type="button" onClick={onOpenLegal}>
          <span><strong>Privacidad y términos</strong><small>Aviso de privacidad, términos, normas y cómo eliminar tu cuenta</small></span>
        </button>
      </div>
    </div>
  );
}
