import { useState } from 'react';
import { esSerie, type Movie } from '../data/peliculas';
import MovieStars from './MovieStars';

// Imagen del póster; sin póster, o si no carga (sin internet, enlace caído), el título sobre el
// cristal. `w` pide la versión grande de los pósters de IMDb (las URL admiten el ancho «UX300»).
export function PosterImg({ poster, title, w }: { poster: string | null; title: string; w?: number }) {
  const [roto, setRoto] = useState<string | null>(null); // la URL que falló
  const src = poster && w ? poster.replace('UX300', `UX${w}`) : poster;
  return src && roto !== src
    ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => setRoto(src)} />
    : <span className="mv-noposter">{title}</span>;
}

// Póster del muro: imagen 2:3 y debajo el título y las estrellas (las estrellas se tocan para calificar).
// Las series llevan una marca «Serie» en la esquina del póster.
export default function MoviePoster({ movie, onOpen, onRate }: { movie: Movie; onOpen?: () => void; onRate?: (n: number) => void }) {
  return (
    <div className="mv-card">
      <button className="mv-poster" type="button" onClick={onOpen} aria-label={movie.title}>
        <PosterImg poster={movie.poster} title={movie.title} />
        {esSerie(movie) && <i className="mv-badge">Serie</i>}
      </button>
      <b>{movie.title}</b>
      <MovieStars value={movie.stars} onChange={onRate} />
    </div>
  );
}
