import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import { toggleFavArtista, toggleFavCancion, useFavoritos, type FavArtista, type FavCancion } from '../data/favoritos';
import { MusicError, searchArtistasFav, searchCancionesFav } from '../data/musicaFav';
import { StarIcon } from './Icons';

type Kind = 'cancion' | 'artista';

// Hoja para buscar una canción o un artista y marcarlo como favorito (la estrella de cada resultado
// lo pone o lo quita; la hoja sigue abierta para marcar varios)
export default function FavMusicSheet({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const [shown, setShown] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<(FavCancion | FavArtista)[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'offline' | 'error'>('idle');
  const fav = useFavoritos();
  const seq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const t = setTimeout(() => inputRef.current?.focus(), 320);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);
  const close = () => { setShown(false); setTimeout(onClose, 300); };
  useBackHandler(true, close);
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
        const res = kind === 'cancion' ? await searchCancionesFav(qq) : await searchArtistasFav(qq);
        if (my === seq.current) { setResults(res); setStatus('idle'); }
      } catch (e) {
        if (my === seq.current) setStatus(e instanceof MusicError && e.kind === 'offline' ? 'offline' : 'error');
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q, kind]);

  const isCancion = (r: FavCancion | FavArtista): r is FavCancion => 'title' in r;
  const on = (r: FavCancion | FavArtista) => (isCancion(r) ? fav.canciones : fav.artistas).some((x) => x.id === r.id);
  const toggle = (r: FavCancion | FavArtista) => (isCancion(r) ? toggleFavCancion(r) : toggleFavArtista(r));

  return createPortal(
    <div ref={sheetRef} className={shown ? 'songs-sheet in' : 'songs-sheet'}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}>✕</button>
        <b className="ss-title">{kind === 'cancion' ? 'Canción favorita' : 'Artista favorito'}</b>
      </div>
      <div className="ss-body">
        <input ref={inputRef} className="ss-q" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={kind === 'cancion' ? 'Busca una canción' : 'Busca un artista'} />
        <div className="ss-results">
          {status === 'loading' && <p className="muted">Buscando…</p>}
          {status === 'offline' && <p className="muted">Sin conexión a internet. Conéctate y vuelve a intentarlo.</p>}
          {status === 'error' && <p className="muted">El buscador de música no respondió. Inténtalo en un momento.</p>}
          {status === 'idle' && q.trim().length >= 2 && results.length === 0 && <p className="muted">Sin resultados</p>}
          {(status === 'idle' || status === 'loading') && results.map((r) => (
            <button key={r.id} className={isCancion(r) ? 'ss-song fm-hit' : 'ss-song fm-hit fm-artist'} type="button" onClick={() => toggle(r)} aria-pressed={on(r)}>
              {(isCancion(r) ? r.cover : r.image) ? <img src={isCancion(r) ? r.cover : r.image} alt="" /> : <i />}
              <span>
                <b>{isCancion(r) ? r.title : r.name}</b>
                {isCancion(r) && <small>{r.artist}</small>}
              </span>
              <em className={on(r) ? 'fm-star on' : 'fm-star'}><StarIcon filled={on(r)} /></em>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}
