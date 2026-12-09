import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MovieStars from './MovieStars';
import { PosterImg } from './MoviePoster';
import { useBackHandler } from '../lib/back';
import { toggleFavPelicula, useFavoritos } from '../data/favoritos';
import { StarIcon } from './Icons';
import CompartirBoton from './social/CompartirBoton';
import { esSerie, fechaDe, infoSerie, isVista, rateMovie, removeMovie, setMovieStatus, useMovies, type InfoSerie } from '../data/peliculas';

// Película ampliada: póster grande, estrellas para (re)calificar —en una de «Por ver» la pasan a Vistas—,
// favorita, cambio Vistas ↔ Por ver y «Quitar» del muro (con confirmación). Se cierra con «atrás»
// (primero cancela la confirmación) o tocando fuera. En una serie: años de emisión y, si Wikidata los
// tiene, temporadas y episodios.
export default function MovieDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const movie = useMovies().find((m) => m.id === id);
  const [shown, setShown] = useState(false);
  const [asking, setAsking] = useState(false);
  const closing = useRef(false);
  const fav = useFavoritos().peliculas.includes(id);
  const serie = !!movie && esSerie(movie);
  const [info, setInfo] = useState<InfoSerie | null>(null);
  useEffect(() => {
    if (!serie) return;
    let vivo = true;
    void infoSerie(id).then((r) => { if (vivo) setInfo(r); });
    return () => { vivo = false; };
  }, [id, serie]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  // Se desvanece y luego avisa (una sola vez); `after` corre al terminar, p. ej. quitarla del muro
  const close = (after?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    setTimeout(() => { after?.(); onClose(); }, 250);
  };
  useBackHandler(true, () => (asking ? setAsking(false) : close()));
  // Si la quitaron desde otro sitio mientras estaba abierta, se cierra
  useEffect(() => { if (!movie && !closing.current) onClose(); }, [movie, onClose]);

  if (!movie) return null;
  const vista = isVista(movie);
  return createPortal(
    <div className={shown ? 'mv-detail in' : 'mv-detail'} onClick={() => close()}>
      <div className="mv-detail-card" onClick={(e) => e.stopPropagation()}>
        <div className="mv-big"><PosterImg poster={movie.poster} title={movie.title} w={600} /></div>
        <b>{movie.title}</b>
        {serie ? <>
          <small>{['Serie', fechaDe(movie)].filter(Boolean).join(' · ')}</small>
          {info && <small>{[
            info.temporadas && `${info.temporadas} ${info.temporadas === 1 ? 'temporada' : 'temporadas'}`,
            info.episodios && `${info.episodios} episodios`,
          ].filter(Boolean).join(' · ')}</small>}
          {movie.cast && <small>{movie.cast}</small>}
        </> : (movie.year || movie.cast) && <small>{[movie.year, movie.cast].filter(Boolean).join(' · ')}</small>}
        {!vista && <p className="muted">En Por ver. ¿Ya la viste? Califícala:</p>}
        <MovieStars value={movie.stars} onChange={(n) => rateMovie(movie.id, n)} size="lg" />
        {asking ? (
          <span className="mv-detail-btns">
            <span className="mv-ask">¿Quitarla del muro?</span>
            <button className="chip" onClick={() => setAsking(false)}>Cancelar</button>
            <button className="chip danger" onClick={() => close(() => removeMovie(movie.id))}>Quitar</button>
          </span>
        ) : (
          <span className="mv-detail-btns">
            {vista
              ? <button className="chip" onClick={() => setMovieStatus(movie.id, 'porver')}>Pasar a Por ver</button>
              : <button className="chip" onClick={() => setMovieStatus(movie.id, 'vista')}>Ya la vi</button>}
            <button className={fav ? 'chip mv-fav on' : 'chip mv-fav'} aria-label={fav ? 'Quitar de favoritas' : 'Marcar como favorita'}
              aria-pressed={fav} onClick={() => toggleFavPelicula(id)}><StarIcon filled={fav} /></button>
            <CompartirBoton item={{ tipo: 'pelicula', pelicula: movie }} className="chip sc-share" etiqueta="Enviar" />
            <button className="chip" onClick={() => setAsking(true)}>Quitar</button>
          </span>
        )}
        {vista && movie.stars > 0 && <small className="mv-hint">Toca la misma estrella para quitar la calificación.</small>}
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}

