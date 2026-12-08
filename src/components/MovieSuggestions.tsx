import { useEffect, useRef, useState } from 'react';
import { suggestMovies, useMovies, type MovieHit } from '../data/peliculas';
import { sinConexion } from '../data/red';
import { PosterImg } from './MoviePoster';

// «Para ver después»: sugerencias según lo que has visto. «Otras» pide otra tanda solo de esta sección.
// Las que ya tienes (en Vistas o Por ver) no salen; al guardar una, desaparece de la fila.
export default function MovieSuggestions({ onPick }: { onPick: (h: MovieHit) => void }) {
  const movies = useMovies();
  const [round, setRound] = useState(0);
  const [items, setItems] = useState<MovieHit[]>([]);
  const [status, setStatus] = useState<'loading' | 'idle' | 'error'>('loading');
  const seq = useRef(0);
  // Se recalcula al cambiar la ronda o el conjunto de semillas (no al recalificar)
  const seedKey = movies.map((m) => m.id).sort().join(',');
  const listRef = useRef(movies);
  listRef.current = movies;

  useEffect(() => {
    if (!seedKey) return;
    const my = ++seq.current;
    setStatus('loading');
    suggestMovies(listRef.current, round)
      .then((r) => { if (my === seq.current) { setItems(r); setStatus('idle'); } })
      .catch(() => { if (my === seq.current) setStatus('error'); });
  }, [round, seedKey]);

  if (!movies.length) return null;
  const have = new Set(movies.map((m) => m.id));
  const shown = items.filter((h) => !have.has(h.id));

  return (
    <section className="mv-sug">
      <div className="sec-head">
        <h2>Para ver después</h2>
        <button className={status === 'loading' ? 'chip mv-sug-more spin' : 'chip mv-sug-more'} disabled={status === 'loading'}
          onClick={() => setRound((r) => r + 1)} aria-label="Otras sugerencias">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4" />
          </svg>
          Otras
        </button>
      </div>
      <p className="muted mv-sug-sub">Según lo que has visto</p>
      {status === 'error' ? (
        <p className="empty">
          {sinConexion() ? 'Sin conexión: las sugerencias necesitan internet.' : 'No se pudieron cargar sugerencias.'}{' '}
          <button className="link" onClick={() => setRound((r) => r + 1)}>Reintentar</button>
        </p>
      ) : status === 'loading' && !shown.length ? (
        <div className="mv-row" aria-busy="true" aria-label="Cargando sugerencias">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="mv-card"><span className="mv-poster mv-ghost" /><i className="mv-ghost-line mv-ghost" /></div>)}
        </div>
      ) : shown.length ? (
        <div className={status === 'loading' ? 'mv-row dim' : 'mv-row'}>
          {shown.map((h) => (
            <div key={h.id} className="mv-card">
              <button className="mv-poster" type="button" onClick={() => onPick(h)} aria-label={h.title}>
                <PosterImg poster={h.poster} title={h.title} />
              </button>
              <b>{h.title}</b>
              <small>{h.year ?? ''}</small>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">Sin sugerencias por ahora. Califica más películas o toca «Otras».</p>
      )}
    </section>
  );
}
