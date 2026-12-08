import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import MovieStars from './MovieStars';
import { useBackHandler } from '../lib/back';
import { toggleFavPelicula, useFavoritos } from '../data/favoritos';
import { StarIcon } from './Icons';
import { isVista, rateMovie, removeMovie, setMovieStatus, useMovies } from '../data/peliculas';

// Película ampliada: póster grande, estrellas para (re)calificar —en una de «Por ver» la pasan a Vistas—
// y «Quitar del muro» (con confirmación)
export default function MovieDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const movie = useMovies().find((m) => m.id === id);
  const [shown, setShown] = useState(false);
  const [asking, setAsking] = useState(false);
  const fav = useFavoritos().peliculas.includes(id);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  const close = () => { setShown(false); setTimeout(onClose, 250); };
  useBackHandler(true, () => (asking ? setAsking(false) : close()));

  if (!movie) return null;
  return createPortal(
    <div className={shown ? 'mv-detail in' : 'mv-detail'} onClick={close}>
      <div className="mv-detail-card" onClick={(e) => e.stopPropagation()}>
        {movie.poster ? <img src={movie.poster.replace('UX300', 'UX600')} alt="" /> : <i />}
        <b>{movie.title}</b>
        <small>{[movie.year, movie.cast].filter(Boolean).join(' · ')}</small>
        {!isVista(movie) && <p className="muted">En Por ver. ¿Ya la viste? Califícala:</p>}
        <MovieStars value={movie.stars} onChange={(n) => rateMovie(movie.id, n)} size="lg" />
        {asking ? (
          <span className="mv-detail-btns">
            <button className="chip" onClick={() => setAsking(false)}>Cancelar</button>
            <button className="chip danger" onClick={() => { removeMovie(movie.id); close(); }}>Quitar</button>
          </span>
        ) : (
          <span className="mv-detail-btns">
            {isVista(movie)
              ? <button className="chip" onClick={() => setMovieStatus(movie.id, 'porver')}>Pasar a Por ver</button>
              : <button className="chip" onClick={() => setMovieStatus(movie.id, 'vista')}>Ya la vi</button>}
            <button className={fav ? 'chip mv-fav on' : 'chip mv-fav'} aria-label="Favorita" aria-pressed={fav} onClick={() => toggleFavPelicula(id)}><StarIcon filled={fav} /></button>
            <button className="chip" onClick={() => setAsking(true)}>Quitar</button>
          </span>
        )}
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}
