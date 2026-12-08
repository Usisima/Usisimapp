import { useEffect, useRef } from 'react';
import { iniciarSugerencias, otrasSugerencias, useMovies, useSugEstado, useTandas, type MovieHit } from '../data/peliculas';
import { sinConexion } from '../data/red';
import { PosterImg } from './MoviePoster';

// «Para ver después»: sugerencias según lo que has visto. La tanda mostrada se guarda y solo cambia al
// tocar «Otras» (la siguiente ya está precargada, con sus pósters). Las que ya tienes (en Vistas o Por
// ver) no salen; al guardar una, desaparece de la fila. Al tocar «Otras» (y cuando llega la tanda nueva)
// la fila vuelve a su inicio. Desplazamiento libre, sin imán (snap).
export default function MovieSuggestions({ onPick }: { onPick: (h: MovieHit) => void }) {
  const movies = useMovies();
  const { shown: items, init } = useTandas();
  const { loading, error } = useSugEstado();
  const hasMovies = movies.length > 0;
  const rowRef = useRef<HTMLDivElement>(null);
  // Tanda nueva: la fila empieza desde el principio
  useEffect(() => { rowRef.current?.scrollTo({ left: 0 }); }, [items]);
  const otras = () => {
    rowRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
    otrasSugerencias();
  };

  // Primera vez: tanda inicial; después solo prepara la siguiente en segundo plano
  useEffect(() => { if (hasMovies) iniciarSugerencias(); }, [hasMovies]);

  if (!hasMovies) return null;
  const have = new Set(movies.flatMap((m) => [m.id, m.title.toLowerCase()]));
  const shown = items.filter((h) => !have.has(h.id) && !have.has(h.title.toLowerCase()));
  const aviso = error && (
    <p className="empty mv-sug-err" role="status">
      {sinConexion() ? 'Sin conexión: las sugerencias necesitan internet.' : 'No se pudieron cargar sugerencias.'}{' '}
      <button className="link" onClick={otrasSugerencias}>Reintentar</button>
    </p>
  );

  return (
    <section className="mv-sug">
      <div className="sec-head">
        <h2>Para ver después</h2>
        <button className={loading ? 'chip mv-sug-more spin' : 'chip mv-sug-more'} disabled={loading}
          onClick={otras} aria-label="Otras sugerencias">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4" />
          </svg>
          Otras
        </button>
      </div>
      <p className="muted mv-sug-sub">Según lo que has visto</p>
      {shown.length ? (
        <>
          {aviso}
          <div ref={rowRef} className={loading ? 'mv-row mv-sug-row dim' : 'mv-row mv-sug-row'} aria-busy={loading || undefined}>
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
        </>
      ) : error ? aviso : loading || !init ? (
        <div className="mv-row" aria-busy="true" aria-label="Cargando sugerencias">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="mv-card"><span className="mv-poster mv-ghost" /><i className="mv-ghost-line mv-ghost" /></div>)}
        </div>
      ) : (
        <p className="empty">Sin sugerencias por ahora. Califica más películas o toca «Otras».</p>
      )}
    </section>
  );
}
