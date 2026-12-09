import { useEffect, useRef, useState } from 'react';
import { AvisoBusqueda, useBusqueda } from './hojas';
import MovieStars from './MovieStars';
import { PosterImg } from './MoviePoster';
import MovieSearchSheet from './MovieSearchSheet';
import MovieDetail from './MovieDetail';
import { CloseIcon, SearchIcon, StarIcon } from './Icons';
import { addMovie, fechaDe, isVista, rateMovie, searchMovies, setMovieStatus, useMovies, type MovieHit } from '../data/peliculas';
import { toggleFavPelicula, useFavoritos } from '../data/favoritos';


// Barra de búsqueda de películas y series (arriba de Películas y de la pestaña Películas de Inicio). Cada resultado
// se guarda ahí mismo: estrellas (la marcan como vista con esa calificación), «Vista», «Por ver» y, si ya
// está en tu muro, ★ favorita. Tocar el póster abre la ficha (o la hoja de guardar si aún no la tienes).
// `q`/`onQ` opcionales: la pantalla puede controlar el texto (p. ej. borrarlo con «atrás»).
// `onActivo` avisa cuando hay búsqueda en pantalla, para ocultar el resto.
export default function BuscadorPeliculas({ q: qProp, onQ, onActivo }: {
  q?: string;
  onQ?: (q: string) => void;
  onActivo?: (activo: boolean) => void;
}) {
  const [qLocal, setQLocal] = useState('');
  const q = qProp ?? qLocal;
  const setQ = (v: string) => { setQLocal(v); onQ?.(v); };
  const activo = q.trim().length > 0;
  const avisa = useRef(onActivo);
  avisa.current = onActivo;
  useEffect(() => { avisa.current?.(activo); }, [activo]);
  const busqueda = useBusqueda(q, searchMovies);
  const movies = useMovies();
  const favs = useFavoritos().peliculas;
  const [hoja, setHoja] = useState<MovieHit | null>(null);
  const [ficha, setFicha] = useState<string | null>(null);
  const ok = busqueda.status === 'idle' || busqueda.status === 'loading';

  return (
    <div className="mu-buscador">
      <label className="mu-bar">
        <SearchIcon />
        <input type="search" value={q} placeholder="Busca una película o serie" autoComplete="off" enterKeyHint="search"
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          aria-label="Buscar películas y series" />
        {activo && <button type="button" className="mu-bar-x" aria-label="Borrar búsqueda" onClick={() => setQ('')}><CloseIcon /></button>}
      </label>

      {activo && (
        <div className="mu-res">
          {q.trim().length < 2 && <p className="muted ss-aviso">Escribe al menos dos letras (en inglés o en español).</p>}
          <AvisoBusqueda {...busqueda} servicio="El buscador de películas y series (IMDb y Wikipedia)" />
          <div className="ss-results mu-results">
            {ok && busqueda.results.map((h) => {
              const ya = movies.find((m) => m.id === h.id);
              const vista = !!ya && isVista(ya);
              const fav = favs.includes(h.id);
              return (
                <div key={h.id} className="ss-song mv-hit bp-hit">
                  <button type="button" className="mv-hit-img" aria-label={`Abrir ${h.title}`} onClick={() => (ya ? setFicha(h.id) : setHoja(h))}>
                    <PosterImg poster={h.poster} title="" />
                  </button>
                  <span>
                    <b>{h.title}</b>
                    <small>{[h.kind, fechaDe(h)].filter(Boolean).join(' · ')}</small>
                    {h.cast && <small>{h.cast}</small>}
                    <MovieStars value={ya?.stars ?? 0} onChange={(n) => (ya ? rateMovie(h.id, n) : addMovie(h, 'vista', n))} />
                    <span className="bp-btns">
                      <button type="button" className={vista ? 'chip on' : 'chip'} aria-pressed={vista}
                        onClick={() => (ya ? setMovieStatus(h.id, 'vista') : addMovie(h, 'vista'))}>Vista</button>
                      <button type="button" className={ya && !vista ? 'chip on' : 'chip'} aria-pressed={!!ya && !vista}
                        onClick={() => (ya ? setMovieStatus(h.id, 'porver') : addMovie(h, 'porver'))}>Por ver</button>
                      {ya && (
                        <button type="button" className={fav ? 'chip mv-fav on' : 'chip mv-fav'} aria-pressed={fav}
                          aria-label={fav ? 'Quitar de favoritas' : 'Marcar como favorita'} onClick={() => toggleFavPelicula(h.id)}><StarIcon filled={fav} /></button>
                      )}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {hoja && <MovieSearchSheet initial={hoja} onClose={() => setHoja(null)} />}
      {ficha && <MovieDetail id={ficha} onClose={() => setFicha(null)} />}
    </div>
  );
}
