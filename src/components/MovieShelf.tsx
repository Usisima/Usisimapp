import { useState } from 'react';
import { isVista, rateMovie, useMovies, type MovieHit } from '../data/peliculas';
import MoviePoster from './MoviePoster';
import MovieSearchSheet from './MovieSearchSheet';
import MovieDetail from './MovieDetail';
import MovieSuggestions from './MovieSuggestions';

// El muro de películas completo (página Películas y pestaña de Inicio): Vistas / Por ver, pósters,
// sugerencias y las hojas de añadir y de vista ampliada. `adding` lo abre el «+» de quien lo usa.
export default function MovieShelf({ adding, setAdding }: { adding: boolean; setAdding: (v: boolean) => void }) {
  const movies = useMovies();
  const [tab, setTab] = useState<'vistas' | 'porver'>('vistas');
  const [open, setOpen] = useState<string | null>(null);
  const [pick, setPick] = useState<MovieHit | null>(null);
  const vistas = movies.filter(isVista);
  const porver = movies.filter((m) => !isVista(m));
  const list = tab === 'vistas' ? vistas : porver;

  return (
    <>
      {movies.length > 0 && (
        <div className="chips mv-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'vistas'} className={tab === 'vistas' ? 'chip active' : 'chip'} onClick={() => setTab('vistas')}>Vistas · {vistas.length}</button>
          <button role="tab" aria-selected={tab === 'porver'} className={tab === 'porver' ? 'chip active' : 'chip'} onClick={() => setTab('porver')}>Por ver · {porver.length}</button>
        </div>
      )}

      {list.length ? (
        <div className={tab === 'porver' ? 'mv-wall mv-porver' : 'mv-wall'}>
          {list.map((m) => <MoviePoster key={m.id} movie={m} onOpen={() => setOpen(m.id)} onRate={(n) => rateMovie(m.id, n)} />)}
        </div>
      ) : movies.length ? (
        <p className="empty">{tab === 'vistas' ? 'Aún no marcas ninguna como vista.' : 'Nada en Por ver. Guarda aquí las que quieras ver.'}</p>
      ) : (
        <div className="songs-empty">
          <b>Todavía no hay películas</b>
          <span>Pulsa <i>+</i> para añadir la primera: búscala y dale estrellas, o guárdala para ver después.</span>
        </div>
      )}

      <MovieSuggestions onPick={setPick} />

      {(adding || pick) && <MovieSearchSheet initial={pick ?? undefined} onClose={() => { setAdding(false); setPick(null); }} />}
      {open && <MovieDetail id={open} onClose={() => setOpen(null)} />}
    </>
  );
}
