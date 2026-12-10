import { useMemo } from 'react';
import { useProfile } from '../data/profile';
import { loadSongs, pedirAbrirLetra } from '../data/songs';
import { isVista, useMovies } from '../data/peliculas';
import type { Tab } from '../components/BottomNav';
import Masonry from '../components/Masonry';
import CompartirPerfilBoton from '../components/social/CompartirPerfilBoton';
import MoviePoster from '../components/MoviePoster';
import { BackIcon, GearIcon } from '../components/Icons';
import { goBack } from '../lib/back';

// «En UsisiMath desde marzo de 2026»; sin fecha válida (datos viejos o dañados) no se muestra
function desde(since: number) {
  const d = new Date(since);
  return Number.isNaN(d.getTime()) ? '' : `En UsisiMath desde ${d.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}`;
}

// Perfil: foto y nombre (se editan en Ajustes), un resumen y tus muros de letras y películas.
// Las cifras del resumen se tocan para ir a su muro.
export default function Profile({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const { name, photo, since } = useProfile();
  const songs = useMemo(loadSongs, []);
  const movies = useMovies();
  const artists = new Set(songs.map((s) => s.artist.toLowerCase())).size;
  const vistas = movies.filter(isVista);
  const porver = movies.filter((m) => !isVista(m));
  const rated = vistas.filter((m) => m.stars);
  const avg = rated.length ? rated.reduce((n, m) => n + m.stars, 0) / rated.length : 0;
  const toLyrics = () => onNavigate('lyrics');
  const toMovies = () => onNavigate('peliculas');

  return (
    <div className="page profile">
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Perfil</h1>
        {/* Nombre y foto se editan en Ajustes */}
        <button className="icon-btn pf-gear" aria-label="Ajustes" onClick={() => onNavigate('settings')}><GearIcon /></button>
      </header>

      <div className="pf-hero">
        <button className="pf-photo" type="button" aria-label="Cambiar foto y nombre en Ajustes" onClick={() => onNavigate('settings')}>
          {photo ? <img src={photo} alt="" /> : <span>{(name.trim()[0] || 'U').toUpperCase()}</span>}
        </button>
        <h2 className="pf-name">{name}</h2>
        {desde(since) && <small className="pf-since">{desde(since)}</small>}
        <CompartirPerfilBoton onAbrirSocial={() => onNavigate('social')} />
      </div>

      <div className="pf-stats pf-stats-3">
        <button type="button" className="glass" onClick={toLyrics}><strong>{songs.length}</strong><span>{songs.length === 1 ? 'letra' : 'letras'}</span></button>
        <button type="button" className="glass" onClick={toLyrics}><strong>{artists}</strong><span>{artists === 1 ? 'artista' : 'artistas'}</span></button>
        <button type="button" className="glass" onClick={toMovies}><strong>{vistas.length}</strong><span>{vistas.length === 1 ? 'película vista' : 'películas vistas'}</span></button>
      </div>

      <button className="pf-sec-head" onClick={toLyrics}>
        <h2>Tus letras</h2><span>Ver todo ›</span>
      </button>
      {songs.length ? (
        <Masonry songs={songs.slice(0, 4)} onCard={(s) => { pedirAbrirLetra(s.id); toLyrics(); }} />
      ) : (
        <p className="empty">Aún no guardas letras. <button className="link" onClick={toLyrics}>Añade la primera</button></p>
      )}

      <button className="pf-sec-head" onClick={toMovies}>
        <h2>Tus películas</h2><span>{avg ? `★ ${avg.toFixed(1)} · ` : ''}Ver todo ›</span>
      </button>
      {movies.length ? (
        <>
          {vistas.length > 0 && (
            <div className="mv-row">
              {vistas.slice(0, 8).map((m) => <MoviePoster key={m.id} movie={m} onOpen={toMovies} />)}
            </div>
          )}
          {porver.length > 0 && (
            <>
              <h3 className="pf-sub">Por ver · {porver.length}</h3>
              <div className="mv-row mv-porver">
                {porver.slice(0, 8).map((m) => <MoviePoster key={m.id} movie={m} onOpen={toMovies} />)}
              </div>
            </>
          )}
        </>
      ) : (
        <p className="empty">Aún no guardas películas. <button className="link" onClick={toMovies}>Añade la primera</button></p>
      )}
    </div>
  );
}
