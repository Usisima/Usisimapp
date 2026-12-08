import type { Movie } from '../data/peliculas';
import MovieStars from './MovieStars';

// Póster del muro: imagen 2:3 y debajo las estrellas (las estrellas se tocan para calificar)
export default function MoviePoster({ movie, onOpen, onRate }: { movie: Movie; onOpen?: () => void; onRate?: (n: number) => void }) {
  return (
    <div className="mv-card">
      <button className="mv-poster" type="button" onClick={onOpen} aria-label={movie.title}>
        {movie.poster ? <img src={movie.poster} alt="" loading="lazy" /> : <span>{movie.title}</span>}
      </button>
      <b>{movie.title}</b>
      <MovieStars value={movie.stars} onChange={onRate} />
    </div>
  );
}
