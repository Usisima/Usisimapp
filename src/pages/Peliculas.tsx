import { useState } from 'react';
import { goBack, useBackHandler } from '../lib/back';
import { alTope } from '../lib/arriba';
import { BackIcon, PlusIcon } from '../components/Icons';
import { esSerie, isVista, rateMovie, useMovies, type MovieHit } from '../data/peliculas';
import MoviePoster from '../components/MoviePoster';
import MovieSearchSheet from '../components/MovieSearchSheet';
import MovieDetail from '../components/MovieDetail';
import MovieSuggestions from '../components/MovieSuggestions';
import BuscadorPeliculas from '../components/BuscadorPeliculas';

type Pestana = 'vistas' | 'porver';
type Filtro = 'todo' | 'peliculas' | 'series';

// Muro de películas y series (se abre desde el perfil): arriba la barra de búsqueda (guardar y calificar desde
// los resultados; mientras hay búsqueda se oculta lo demás y «atrás» la borra), el selector Todo / Películas /
// Series y las pestañas Vistas / Por ver con tus estrellas,
// sugerencias para ver después, la hoja de añadir («+» o tocar una sugerencia) y la película ampliada.
// Tocar el chip (selector o pestaña) en el que ya estás sube al principio.
// Las piezas (póster, estrellas, hoja, ficha y sugerencias) son componentes Movie* que también usa Inicio.
export default function Peliculas() {
  const movies = useMovies();
  const [tab, setTab] = useState<Pestana>('vistas');
  const [filtro, setFiltro] = useState<Filtro>('todo');
  const [adding, setAdding] = useState(false);
  const [pick, setPick] = useState<MovieHit | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [buscando, setBuscando] = useState(false);
  const delFiltro = filtro === 'todo' ? movies : movies.filter((m) => esSerie(m) === (filtro === 'series'));
  const vistas = delFiltro.filter(isVista);
  const porver = delFiltro.filter((m) => !isVista(m));
  const list = tab === 'vistas' ? vistas : porver;

  // Con una búsqueda en pantalla, «atrás» (gesto, botón de Android o el del encabezado) la borra y
  // vuelve a la sección; las hojas y fichas abiertas encima se registran después y cierran antes.
  useBackHandler(buscando, () => {
    (document.activeElement as HTMLElement | null)?.blur();
    setQ('');
  });

  const pestanas: { id: Pestana; label: string }[] = [
    { id: 'vistas', label: `Vistas · ${vistas.length}` },
    { id: 'porver', label: `Por ver · ${porver.length}` },
  ];
  const filtros: { id: Filtro; label: string }[] = [
    { id: 'todo', label: 'Todo' },
    { id: 'peliculas', label: 'Películas' },
    { id: 'series', label: 'Series' },
  ];
  const nada = filtro === 'series' ? 'ninguna serie' : 'ninguna'; // «Aún no marcas ninguna…»

  return (
    <div className="page peliculas-page">
      <header className="library-header lyrics-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Películas y series</h1>
        <button className="icon-btn" aria-label="Añadir película o serie" onClick={() => setAdding(true)}><PlusIcon /></button>
      </header>

      <BuscadorPeliculas q={q} onQ={setQ} onActivo={setBuscando} />

      {!buscando && <>
        <div className="chips mv-tipos" role="group" aria-label="Mostrar">
          {filtros.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtro === f.id} className={filtro === f.id ? 'chip active' : 'chip'}
              onClick={() => (filtro === f.id ? alTope() : setFiltro(f.id))}>{f.label}</button>
          ))}
        </div>
        <div className="chips mv-tabs" role="tablist">
          {pestanas.map((p) => (
            <button key={p.id} role="tab" aria-selected={tab === p.id} className={tab === p.id ? 'chip active' : 'chip'}
              onClick={() => (tab === p.id ? alTope() : setTab(p.id))}>{p.label}</button>
          ))}
        </div>

        {list.length ? (
          <div className={tab === 'porver' ? 'mv-wall mv-porver' : 'mv-wall'}>
            {list.map((m) => <MoviePoster key={m.id} movie={m} onOpen={() => setOpen(m.id)} onRate={(n) => rateMovie(m.id, n)} />)}
          </div>
        ) : movies.length ? (
          <p className="empty">
            {tab === 'vistas' ? `Aún no marcas ${nada} como vista. Califica una de Por ver o ` : `Nada en Por ver${filtro === 'series' ? ' entre las series' : filtro === 'peliculas' ? ' entre las películas' : ''}. `}
            <button className="link" onClick={() => setAdding(true)}>{tab === 'vistas' ? 'añade otra' : 'Guarda aquí las que quieras ver'}</button>
          </p>
        ) : (
          <div className="songs-empty">
            <b>Todavía no hay películas ni series</b>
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
