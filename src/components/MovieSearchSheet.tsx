import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import MovieStars from './MovieStars';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import { addMovie, searchMovies, SearchError, useMovies, type MovieHit } from '../data/peliculas';

// Hoja para añadir una película: buscar → calificar con estrellas (Vista) o dejarla en «Por ver».
// Con `initial` (una sugerencia) abre directo en el segundo paso.
export default function MovieSearchSheet({ onClose, initial }: { onClose: () => void; initial?: MovieHit }) {
  const [shown, setShown] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<MovieHit[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'offline' | 'error'>('idle');
  const [movie, setMovie] = useState<MovieHit | null>(initial ?? null);
  const [stars, setStars] = useState(0);
  const saved = new Set(useMovies().map((m) => m.id));
  const seq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const t = setTimeout(() => { if (!initial) inputRef.current?.focus(); }, 320);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);

  const close = () => { setShown(false); setTimeout(onClose, 300); };

  // «Atrás» vuelve a la búsqueda; desde la búsqueda cierra la hoja
  useBackHandler(true, () => { if (movie && !initial) setMovie(null); else close(); });
  // Arrastrar la cabecera hacia abajo cierra la hoja
  useDrag(headRef, {
    axis: 'y',
    onMove: (d) => {
      const el = sheetRef.current!;
      el.style.transition = 'none';
      el.style.transform = `translateY(${Math.max(0, d)}px)`;
    },
    onEnd: (d, v) => {
      const el = sheetRef.current!;
      el.style.transition = el.style.transform = '';
      if (d > 120 || v > 0.6) close();
    },
  });

  // Búsqueda con espera de 350 ms; se ignoran respuestas viejas
  useEffect(() => {
    const qq = q.trim();
    const my = ++seq.current;
    if (qq.length < 2) { setResults([]); setStatus('idle'); return; }
    const t = setTimeout(async () => {
      setStatus('loading');
      try {
        const res = await searchMovies(qq);
        if (my === seq.current) { setResults(res); setStatus('idle'); }
      } catch (e) {
        if (my === seq.current) setStatus(e instanceof SearchError && e.kind === 'offline' ? 'offline' : 'error');
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const save = (status: 'vista' | 'porver') => { if (movie) { addMovie(movie, status, stars); close(); } };

  let body;
  if (!movie) {
    body = (
      <>
        <input ref={inputRef} className="ss-q" type="search" placeholder="Busca una película"
          value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        <div className="ss-results">
          {status === 'loading' && <p className="muted">Buscando…</p>}
          {status === 'offline' && <p className="muted">Sin conexión a internet. Conéctate y vuelve a intentarlo.</p>}
          {status === 'error' && <p className="muted">El buscador de películas no respondió (IMDb ni Wikipedia). Inténtalo en un momento.</p>}
          {status === 'idle' && q.trim().length >= 2 && results.length === 0 && <p className="muted">Sin resultados</p>}
          {(status === 'idle' || status === 'loading') && results.map((r) => (
            <button key={r.id} className="ss-song mv-hit" type="button" onClick={() => { setMovie(r); setStars(0); }}>
              {r.poster ? <img src={r.poster} alt="" /> : <i />}
              <span>
                <b>{r.title}</b>
                <small>{[r.kind, r.year].filter(Boolean).join(' · ')}{saved.has(r.id) ? ' · En tu muro' : ''}</small>
                {r.cast && <small>{r.cast}</small>}
              </span>
            </button>
          ))}
        </div>
      </>
    );
  } else {
    body = (
      <div className="mv-rate">
        {movie.poster ? <img src={movie.poster.replace('UX300', 'UX600')} alt="" /> : <i />}
        <b>{movie.title}</b>
        <small>{[movie.kind, movie.year].filter(Boolean).join(' · ')}</small>
        <p className="muted">¿Ya la viste? ¿Cuántas estrellas le das?</p>
        <MovieStars value={stars} onChange={setStars} size="lg" />
        <span className="mv-rate-btns">
          <button className="ss-btn ss-primary" type="button" onClick={() => save('vista')}>{stars ? 'Guardar en Vistas' : 'Ya la vi'}</button>
          <button className="ss-btn" type="button" onClick={() => save('porver')}>Añadir a Por ver</button>
        </span>
        {!initial && <button className="ss-btn ss-ghost" type="button" onClick={() => setMovie(null)}>‹ Otra película</button>}
      </div>
    );
  }

  return createPortal(
    <div ref={sheetRef} className={shown ? 'songs-sheet in' : 'songs-sheet'}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}>✕</button>
        <b className="ss-title">{movie ? 'Guardar película' : 'Añadir película'}</b>
      </div>
      <div className="ss-body">{body}</div>
    </div>,
    document.querySelector('.app')!,
  );
}
