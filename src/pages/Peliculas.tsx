import { useState } from 'react';
import { goBack } from '../lib/back';
import { BackIcon, PlusIcon } from '../components/Icons';
import { isVista, rateMovie, useMovies, type MovieHit } from '../data/peliculas';
import MoviePoster from '../components/MoviePoster';
import MovieSearchSheet from '../components/MovieSearchSheet';
import MovieDetail from '../components/MovieDetail';
import MovieSuggestions from '../components/MovieSuggestions';
import BuscadorPeliculas from '../components/BuscadorPeliculas';

// Muro de películas (se abre desde el perfil): arriba la barra de búsqueda (guardar y calificar desde los
// resultados; mientras hay búsqueda se oculta lo demás), pestañas Vistas / Por ver con tus estrellas, sugerencias
// para ver después, la hoja de añadir («+» o tocar una sugerencia) y la película ampliada.
// Las piezas (póster, estrellas, hoja, ficha y sugerencias) son componentes Movie* que también usa Inicio.
export default function Peliculas() {
  const movies = useMovies();
  const [tab, setTab] = useState<'vistas' | 'porver'>('vistas');
  const [adding, setAdding] = useState(false);
  const [pick, setPick] = useState<MovieHit | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const vistas = movies.filter(isVista);
  const porver = movies.filter((m) => !isVista(m));
  const list = tab === 'vistas' ? vistas : porver;

  return (
    <div className="page">
      <header className="library-header lyrics-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Películas</h1>
        <button className="icon-btn" aria-label="Añadir película" onClick={() => setAdding(true)}><PlusIcon /></button>
      </header>

      <BuscadorPeliculas onActivo={setBuscando} />

      {!buscando && <>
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
          <p className="empty">
            {tab === 'vistas' ? 'Aún no marcas ninguna como vista. Califica una de Por ver o ' : 'Nada en Por ver. '}
            <button className="link" onClick={() => setAdding(true)}>{tab === 'vistas' ? 'añade otra' : 'Guarda aquí las que quieras ver'}</button>
          </p>
        ) : (
          <div className="songs-empty">
            <b>Todavía no hay películas</b>
            <span>Pulsa <i>+</i> para añadir la primera: búscala y dale estrellas, o guárdala para ver después.</span>
          </div>
        )}

        <MovieSuggestions onPick={setPick} />
      </>}

      {(adding || pick) && <MovieSearchSheet initial={pick ?? undefined} onClose={() => { setAdding(false); setPick(null); }} />}
      {open && <MovieDetail id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
