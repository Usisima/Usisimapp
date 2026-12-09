import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MovieStars from './MovieStars';
import { PosterImg } from './MoviePoster';
import { AvisoBusqueda, useBusqueda, useFocoAlEntrar } from './hojas';
import { useSheet } from '../lib/sheet';
import { useBackHandler } from '../lib/back';
import { addMovie, esSerie, fechaDe, isVista, searchMovies, useMovies, type MovieHit } from '../data/peliculas';
import { CloseIcon } from './Icons';

// Hoja para añadir una película o serie: buscar → calificar con estrellas (Vista) o dejarla en «Por ver».
// Con `initial` (una sugerencia) abre directo en el segundo paso. Si la película ya está en tu muro
// se avisa y se parte de sus estrellas, para no perder la calificación al guardarla otra vez.
export default function MovieSearchSheet({ onClose, initial }: { onClose: () => void; initial?: MovieHit }) {
  const hoja = useSheet(onClose);
  const movies = useMovies();
  const [q, setQ] = useState('');
  const busqueda = useBusqueda(q, searchMovies);
  const [movie, setMovie] = useState<MovieHit | null>(initial ?? null);
  const [stars, setStars] = useState(() => movies.find((m) => m.id === initial?.id)?.stars ?? 0);
  const inputRef = useRef<HTMLInputElement>(null);
  useFocoAlEntrar(inputRef, !initial);
  const saved = (id: string) => movies.find((m) => m.id === id);

  // «Atrás» vuelve a la búsqueda; desde la búsqueda cierra la hoja (registrado después de useSheet:
  // queda encima de su «atrás», que solo cerraría)
  useBackHandler(true, () => { if (movie && !initial) setMovie(null); else hoja.close(); });

  const pick = (h: MovieHit) => { setMovie(h); setStars(saved(h.id)?.stars ?? 0); };
  const save = (status: 'vista' | 'porver') => { if (movie) { addMovie(movie, status, stars); hoja.close(); } };

  let body;
  if (!movie) {
    body = (
      <>
        <input ref={inputRef} className="ss-q" type="search" placeholder="Busca una película o serie" enterKeyHint="search"
          value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        <div className="ss-results">
          {q.trim().length < 2 && <p className="muted ss-aviso">Escribe el título (en inglés o en español). Los resultados vienen de IMDb.</p>}
          <AvisoBusqueda {...busqueda} servicio="El buscador de películas y series (IMDb y Wikipedia)" />
          {(busqueda.status === 'idle' || busqueda.status === 'loading') && busqueda.results.map((r) => {
            const ya = saved(r.id);
            return (
              <button key={r.id} className="ss-song mv-hit" type="button" onClick={() => pick(r)}>
                <span className="mv-hit-img"><PosterImg poster={r.poster} title="" /></span>
                <span>
                  <b>{r.title}</b>
                  <small>{[r.kind, fechaDe(r)].filter(Boolean).join(' · ')}</small>
                  {r.cast && <small>{r.cast}</small>}
                  {ya && <small className="ss-ya">{isVista(ya) ? 'Ya en Vistas' : 'Ya en Por ver'}</small>}
                </span>
              </button>
            );
          })}
        </div>
      </>
    );
  } else {
    const ya = saved(movie.id);
    body = (
      <div className="mv-rate">
        <div className="mv-big"><PosterImg poster={movie.poster} title={movie.title} w={600} /></div>
        <b>{movie.title}</b>
        <small>{[movie.kind, fechaDe(movie)].filter(Boolean).join(' · ')}</small>
        {movie.cast && <small>{movie.cast}</small>}
        {ya && <p className="ss-ya">Ya está en tu muro ({isVista(ya) ? 'Vistas' : 'Por ver'}). Guardarla de nuevo la actualiza.</p>}
        <p className="muted">¿Ya la {esSerie(movie) ? 'viste (o la estás viendo)' : 'viste'}? ¿Cuántas estrellas le das?</p>
        <MovieStars value={stars} onChange={setStars} size="lg" />
        <span className="mv-rate-btns">
          <button className="ss-btn ss-primary" type="button" onClick={() => save('vista')}>{stars ? 'Guardar en Vistas' : 'Ya la vi'}</button>
          <button className="ss-btn" type="button" onClick={() => save('porver')}>{ya && !isVista(ya) ? 'Dejar en Por ver' : 'Añadir a Por ver'}</button>
        </span>
        {!initial && <button className="ss-btn ss-ghost" type="button" onClick={() => setMovie(null)}>‹ Buscar otra</button>}
      </div>
    );
  }

  return createPortal(
    <div ref={hoja.sheetRef} className={hoja.className}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">{movie ? (esSerie(movie) ? 'Guardar serie' : 'Guardar película') : 'Añadir película o serie'}</b>
      </div>
      <div className="ss-body">{body}</div>
    </div>,
    document.querySelector('.app')!,
  );
}
