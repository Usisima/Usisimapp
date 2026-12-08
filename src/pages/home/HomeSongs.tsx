import { useState } from 'react';
import { PlusIcon } from '../../components/Icons';
import Masonry from '../../components/Masonry';
import AddSongSheet from '../../components/AddSongSheet';
import SongDetail from '../../components/SongDetail';
import FavMusicSheet from '../../components/FavMusicSheet';
import { artistaId, useFavoritos, type FavArtista, type FavCancion } from '../../data/favoritos';
import type { Item } from '../../data/mock';
import { loadSongs, saveSongs, type Song } from '../../data/songs';
import { ArtistRow, FavMusicDetail, FavSongRow, Head, useTandas } from './piezas';

// Canciones guardadas con su vista ampliada (abrir la pasa al reproductor; desde ahí se borra).
// Cada cambio parte de lo guardado, por si otra pantalla (Letras) cambió la lista mientras tanto.
function useSongs(onSelect?: (i: Item) => void) {
  const [songs, setSongs] = useState<Song[]>(loadSongs);
  const [detail, setDetail] = useState<{ song: Song; el: HTMLElement } | null>(null);
  const change = (f: (list: Song[]) => Song[]) => { const list = f(loadSongs()); saveSongs(list); setSongs(list); };
  const add = (s: Song) => change((l) => [s, ...l]);
  const open = (song: Song, el: HTMLElement) => {
    if (detail) return;
    setDetail({ song, el });
    onSelect?.({ id: song.id, title: song.title, subtitle: song.artist, color: song.color });
  };
  const sheet = detail && (
    <SongDetail song={detail.song} src={detail.el} onClose={() => setDetail(null)}
      onDelete={(id) => { setDetail(null); change((l) => l.filter((x) => x.id !== id)); }} />
  );
  return { songs, add, open, sheet };
}

type Buscar = 'cancion' | 'artista';

// Pestaña Canciones: artistas y canciones favoritos (cada uno con «+» para buscar y marcar otros)
// y el muro entero de letras con «+»; «Ver sus letras» en un artista filtra el muro
export default function HomeSongs({ onSelect }: { onSelect?: (i: Item) => void }) {
  const { songs, add, open, sheet } = useSongs(onSelect);
  const fav = useFavoritos();
  const [adding, setAdding] = useState(false);
  const [buscar, setBuscar] = useState<Buscar | null>(null);
  const [ver, setVer] = useState<FavCancion | FavArtista | null>(null);
  const [artista, setArtista] = useState<FavArtista | null>(null);
  const deArtista = (a: FavArtista) => (s: Song) => artistaId(s.artist) === a.id;
  const wall = artista ? songs.filter(deArtista(artista)) : songs;
  const { n, sentinel } = useTandas(wall.length, 12);
  const tieneLetras = (a: FavArtista) => songs.some(deArtista(a));
  const addBtn = (k: Buscar, label: string) =>
    <button type="button" className="icon-btn" aria-label={label} onClick={() => setBuscar(k)}><PlusIcon /></button>;

  return (
    <>
      <section>
        <Head title="Artistas favoritos">{addBtn('artista', 'Añadir artista favorito')}</Head>
        {fav.artistas.length ? <ArtistRow list={fav.artistas} on={artista?.id} onOpen={setVer} />
          : <p className="quick-hint">Toca + para buscar a tus artistas favoritos.</p>}
      </section>
      <section>
        <Head title="Canciones favoritas">{addBtn('cancion', 'Añadir canción favorita')}</Head>
        {fav.canciones.length ? <FavSongRow list={fav.canciones} onOpen={setVer} />
          : <p className="quick-hint">Toca + para buscar tus canciones favoritas.</p>}
      </section>
      <section>
        <Head title={artista ? `Letras de ${artista.name}` : 'Tus letras'}>
          {artista
            ? <button type="button" className="see-all" onClick={() => setArtista(null)}>Ver todas</button>
            : <button type="button" className="icon-btn" aria-label="Añadir canción" onClick={() => setAdding(true)}><PlusIcon /></button>}
        </Head>
        {wall.length ? <><Masonry songs={wall.slice(0, n)} onCard={open} />{sentinel}</> : artista ? (
          // Se borró la última letra del artista que filtraba el muro
          <p className="quick-hint">Ya no hay letras de {artista.name}.</p>
        ) : (
          <div className="songs-empty">
            <b>Todavía no hay letras</b>
            <span>Pulsa <i>+</i> para añadir la primera: busca una canción y elige sus versos.</span>
          </div>
        )}
      </section>
      {adding && <AddSongSheet onClose={() => setAdding(false)} onSave={add} />}
      {buscar && <FavMusicSheet kind={buscar} onClose={() => setBuscar(null)} />}
      {ver && <FavMusicDetail item={ver} onClose={() => setVer(null)}
        onLetras={!('title' in ver) && tieneLetras(ver) ? () => setArtista(ver) : undefined} />}
      {sheet}
    </>
  );
}
