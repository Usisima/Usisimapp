import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AvisoBusqueda, useBusqueda, useFocoAlEntrar } from './hojas';
import { FilaArtista, FilaCancion } from './MusicaGustos';
import { useSheet } from '../lib/sheet';
import { useFavoritos, type FavArtista } from '../data/favoritos';
import { searchArtistasFav, searchCancionesFav, sinGenero, type CancionHit } from '../data/musicaFav';
import { artistasSugeridos, completarHistorial, PESOS, registrarArtista, useGustos, useHistorialMusica } from '../data/gustosMusica';
import { CloseIcon } from './Icons';

type Kind = 'cancion' | 'artista';
type Resultado = CancionHit | FavArtista;
const isCancion = (r: Resultado): r is CancionHit => 'title' in r;
const buscar = (kind: Kind) => (q: string): Promise<Resultado[]> => (kind === 'cancion' ? searchCancionesFav(q) : searchArtistasFav(q));

// Hoja para buscar canciones o artistas y marcarlos. Cada resultado lleva sus dos marcas:
// canciones ♥ me gusta y ★ favorita; artistas «Seguir» y ★ favorito. La hoja sigue abierta para marcar
// varios. Los resultados suben a los artistas de tu historial; con el buscador vacío, en artistas, se
// sugieren parecidos a los tuyos.
export default function FavMusicSheet({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const hoja = useSheet(onClose);
  const [q, setQ] = useState('');
  const busqueda = useBusqueda(q, buscar(kind), [kind]);
  const fav = useFavoritos();
  const gustos = useGustos();
  const hist = useHistorialMusica();
  const inputRef = useRef<HTMLInputElement>(null);
  useFocoAlEntrar(inputRef);
  useEffect(() => { if (kind === 'artista') void completarHistorial(); }, [kind]);
  const sugeridos = useMemo(
    () => (kind === 'artista' ? artistasSugeridos(new Set([...gustos.seguidos, ...fav.artistas].map((a) => a.id)), 8) : []),
    // Solo al abrir y cuando llegan parecidos nuevos: marcar uno no lo hace desaparecer bajo el dedo
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kind, hist],
  );

  const nFav = kind === 'cancion' ? fav.canciones.length : fav.artistas.length;
  const nLigero = kind === 'cancion' ? gustos.likes.length : gustos.seguidos.length;
  const ok = busqueda.status === 'idle' || busqueda.status === 'loading';
  const abrirArtista = (name: string) => { registrarArtista(name, PESOS.busqueda); setQ(name); };

  return createPortal(
    <div ref={hoja.sheetRef} className={hoja.className}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">{kind === 'cancion' ? 'Canciones' : 'Artistas'}</b>
        <span className="fm-count" aria-label={kind === 'cancion' ? `${nLigero} me gusta, ${nFav} favoritas` : `${nLigero} seguidos, ${nFav} favoritos`}>
          {kind === 'cancion' ? `♥ ${nLigero}` : `${nLigero} seg.`} · ★ {nFav}
        </span>
      </div>
      <div className="ss-body">
        <input ref={inputRef} className="ss-q" type="search" autoComplete="off" enterKeyHint="search" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          placeholder={kind === 'cancion' ? 'Busca una canción' : 'Busca un artista'} />
        <div className="ss-results">
          {q.trim().length < 2 && (
            <p className="muted ss-aviso">
              {kind === 'cancion'
                ? '♥ «Me gusta» guarda las que te gustan; ★ «Favorita» las destaca en Inicio y en tu perfil.'
                : '«Seguir» guarda a los que escuchas; ★ «Favorito» los destaca en Inicio y en tu perfil.'}
            </p>
          )}
          {q.trim().length < 2 && sugeridos.length > 0 && (
            <>
              <h3 className="pf-sub">Parecidos a tus artistas</h3>
              {sugeridos.map((a) => <FilaArtista key={a.id} a={a} onAbrir={abrirArtista} />)}
            </>
          )}
          <AvisoBusqueda {...busqueda} servicio="El buscador de música" />
          {ok && busqueda.results.map((r) => (isCancion(r)
            ? <FilaCancion key={r.id} c={sinGenero(r)} sub={[r.artist, r.genre].filter(Boolean).join(' · ')} />
            : <FilaArtista key={r.id} a={r} onAbrir={abrirArtista} />))}
        </div>
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}
