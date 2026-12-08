import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AvisoBusqueda, Miniatura, useBusqueda, useFocoAlEntrar } from './hojas';
import { useSheet } from '../lib/sheet';
import { toggleFavArtista, toggleFavCancion, useFavoritos, type FavArtista, type FavCancion } from '../data/favoritos';
import { searchArtistasFav, searchCancionesFav } from '../data/musicaFav';
import { CloseIcon, StarIcon } from './Icons';

type Kind = 'cancion' | 'artista';
type Resultado = FavCancion | FavArtista;
const isCancion = (r: Resultado): r is FavCancion => 'title' in r;
const buscar = (kind: Kind) => (q: string): Promise<Resultado[]> => (kind === 'cancion' ? searchCancionesFav(q) : searchArtistasFav(q));

// Hoja para buscar una canción o un artista y marcarlo como favorito (la estrella de cada resultado
// lo pone o lo quita; la hoja sigue abierta para marcar varios)
export default function FavMusicSheet({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const hoja = useSheet(onClose);
  const [q, setQ] = useState('');
  const busqueda = useBusqueda(q, buscar(kind), [kind]);
  const fav = useFavoritos();
  const inputRef = useRef<HTMLInputElement>(null);
  useFocoAlEntrar(inputRef);

  const lista = kind === 'cancion' ? fav.canciones : fav.artistas;
  const on = (r: Resultado) => (isCancion(r) ? fav.canciones : fav.artistas).some((x) => x.id === r.id);
  const toggle = (r: Resultado) => (isCancion(r) ? toggleFavCancion(r) : toggleFavArtista(r));
  const ok = busqueda.status === 'idle' || busqueda.status === 'loading';

  return createPortal(
    <div ref={hoja.sheetRef} className={hoja.className}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">{kind === 'cancion' ? 'Canción favorita' : 'Artista favorito'}</b>
        {lista.length > 0 && <span className="fm-count">★ {lista.length}</span>}
      </div>
      <div className="ss-body">
        <input ref={inputRef} className="ss-q" type="search" autoComplete="off" enterKeyHint="search" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          placeholder={kind === 'cancion' ? 'Busca una canción' : 'Busca un artista'} />
        <div className="ss-results">
          {q.trim().length < 2 && <p className="muted ss-aviso">Toca la estrella de un resultado para marcarlo; puedes marcar varios.</p>}
          <AvisoBusqueda {...busqueda} servicio="El buscador de música" />
          {ok && busqueda.results.map((r) => (
            <button key={r.id} className={isCancion(r) ? 'ss-song fm-hit' : 'ss-song fm-hit fm-artist'} type="button" onClick={() => toggle(r)} aria-pressed={on(r)}>
              <Miniatura src={isCancion(r) ? r.cover : r.image} />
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
