import { useState } from 'react';
import { PlusIcon } from '../../components/Icons';
import BuscadorPeliculas from '../../components/BuscadorPeliculas';
import MovieDetail from '../../components/MovieDetail';
import MoviePoster from '../../components/MoviePoster';
import MovieSearchSheet from '../../components/MovieSearchSheet';
import MovieSuggestions from '../../components/MovieSuggestions';
import { useFavoritos } from '../../data/favoritos';
import { isVista, rateMovie, useMovies, type Movie, type MovieHit } from '../../data/peliculas';
import { Head, MovieRow, existe, useTandas } from './piezas';

// Pestaña Películas: buscador arriba (mientras busca, oculta lo demás), favoritas, Por ver,
// sugerencias para ver después y el muro de Vistas; «+» busca y añade
export default function HomeMovies() {
  const movies = useMovies();
  const favIds = useFavoritos().peliculas;
  const [adding, setAdding] = useState(false);
  const [pick, setPick] = useState<MovieHit | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false); // con búsqueda en pantalla se oculta el resto
  const favs = favIds.map((id) => movies.find((m) => m.id === id)).filter(existe);
  const porver = movies.filter((m) => !isVista(m));
  const vistas = movies.filter(isVista);
  const { n, sentinel } = useTandas(vistas.length, 18);
  const closeSearch = () => { setAdding(false); setPick(null); };

  return (
    <>
      <BuscadorPeliculas onActivo={setBuscando} />
      {!buscando && (
        <>
      {/* Favoritas y Por ver solo cuando ya hay alguna película guardada */}
      {movies.length > 0 && (
        <>
          <section>
            <Head title="Películas y series favoritas" />
            {favs.length ? <MovieRow list={favs} onOpen={setOpen} />
              : <p className="quick-hint">Abre una película y toca ★ para tenerla aquí.</p>}
          </section>
          <section>
            <Head title="Por ver" />
            {porver.length ? <MovieRow list={porver} porver onOpen={setOpen} />
              : <p className="quick-hint">Nada en Por ver. Guarda aquí las que quieras ver.</p>}
          </section>
        </>
      )}
      <MovieSuggestions onPick={setPick} />
      <section>
        <Head title="Vistas">
          <button type="button" className="icon-btn" aria-label="Añadir película o serie" onClick={() => setAdding(true)}><PlusIcon /></button>
        </Head>
        {vistas.length ? (
          <>
            <div className="mv-wall">
              {vistas.slice(0, n).map((m: Movie) => <MoviePoster key={m.id} movie={m} onOpen={() => setOpen(m.id)} onRate={(x) => rateMovie(m.id, x)} />)}
            </div>
            {sentinel}
          </>
        ) : movies.length ? <p className="quick-hint">Aún no marcas ninguna como vista.</p> : (
          <div className="songs-empty">
            <b>Todavía no hay películas ni series</b>
            <span>Pulsa <i>+</i> para añadir la primera: búscala y dale estrellas, o guárdala para ver después.</span>
          </div>
        )}
      </section>
        </>
      )}
      {(adding || pick) && <MovieSearchSheet initial={pick ?? undefined} onClose={closeSearch} />}
      {open && <MovieDetail id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
