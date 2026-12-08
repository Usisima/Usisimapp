import { useProfile } from '../data/profile';
import { loadSongs } from '../data/songs';
import { isVista, useMovies } from '../data/peliculas';
import type { Tab } from '../components/BottomNav';
import Masonry from '../components/Masonry';
import MoviePoster from '../components/MoviePoster';
import { BackIcon, GearIcon } from '../components/Icons';
import { goBack } from '../lib/back';

// Perfil: foto y nombre (se editan en Ajustes), un resumen y tus muros de letras y películas
export default function Profile({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const { name, photo, since } = useProfile();
  const songs = loadSongs();
  const movies = useMovies();
  const artists = new Set(songs.map((s) => s.artist)).size;
  const vistas = movies.filter(isVista);
  const porver = movies.filter((m) => !isVista(m));
  const rated = vistas.filter((m) => m.stars);
  const avg = rated.length ? rated.reduce((n, m) => n + m.stars, 0) / rated.length : 0;

  return (
    <div className="page profile">
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Perfil</h1>
        {/* Nombre y foto se editan en Ajustes */}
        <button className="icon-btn pf-gear" aria-label="Ajustes" onClick={() => onNavigate('settings')}><GearIcon /></button>
      </header>

      <div className="pf-hero">
        <div className="pf-photo">
          {photo ? <img src={photo} alt="" /> : <span>{(name.trim()[0] || 'U').toUpperCase()}</span>}
        </div>
        <h2 className="pf-name">{name}</h2>
        <small className="pf-since">En Usisima desde {new Date(since).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</small>
      </div>

      <div className="pf-stats pf-stats-3">
        <div className="glass"><strong>{songs.length}</strong><span>{songs.length === 1 ? 'letra' : 'letras'}</span></div>
        <div className="glass"><strong>{artists}</strong><span>{artists === 1 ? 'artista' : 'artistas'}</span></div>
        <div className="glass"><strong>{vistas.length}</strong><span>{vistas.length === 1 ? 'película vista' : 'películas vistas'}</span></div>
      </div>

      <button className="pf-sec-head" onClick={() => onNavigate('lyrics')}>
        <h2>Tus letras</h2><span>Ver todo ›</span>
      </button>
      {songs.length ? (
        <Masonry songs={songs.slice(0, 4)} onCard={() => onNavigate('lyrics')} />
      ) : (
        <p className="empty">Aún no guardas letras. <button className="link" onClick={() => onNavigate('lyrics')}>Añade la primera</button></p>
      )}

      <button className="pf-sec-head" onClick={() => onNavigate('peliculas')}>
        <h2>Tus películas</h2><span>{avg ? `★ ${avg.toFixed(1)} · ` : ''}Ver todo ›</span>
      </button>
      {movies.length ? (
        <>
          {vistas.length > 0 && (
            <div className="mv-row">
              {vistas.slice(0, 8).map((m) => <MoviePoster key={m.id} movie={m} onOpen={() => onNavigate('peliculas')} />)}
            </div>
          )}
          {porver.length > 0 && (
            <>
              <h3 className="pf-sub">Por ver · {porver.length}</h3>
              <div className="mv-row mv-porver">
                {porver.slice(0, 8).map((m) => <MoviePoster key={m.id} movie={m} onOpen={() => onNavigate('peliculas')} />)}
              </div>
            </>
          )}
        </>
      ) : (
        <p className="empty">Aún no calificas películas. <button className="link" onClick={() => onNavigate('peliculas')}>Añade la primera</button></p>
      )}
    </div>
  );
}
