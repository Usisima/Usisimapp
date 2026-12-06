import { useState } from 'react';
import type { Item } from '../data/mock';
import { loadSongs, saveSongs, type Song } from '../data/songs';
import Avatar from '../components/Avatar';
import { PlusIcon } from '../components/Icons';
import Masonry from '../components/Masonry';
import AddSongSheet from '../components/AddSongSheet';
import SongDetail from '../components/SongDetail';

// Tu biblioteca: muro de letras estilo Pinterest. «+» añade una canción (busca portada y letra);
// al tocar una tarjeta se amplía y pasa al reproductor.
export default function Library({ onSelect }: { onSelect: (i: Item) => void }) {
  const [songs, setSongs] = useState<Song[]>(loadSongs);
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState<{ song: Song; el: HTMLElement } | null>(null);

  const update = (list: Song[]) => { saveSongs(list); setSongs(list); };
  const open = (song: Song, el: HTMLElement) => {
    if (detail) return;
    setDetail({ song, el });
    onSelect({ id: song.id, title: song.title, subtitle: song.artist, color: song.color });
  };

  return (
    <div className="page">
      <header className="library-header">
        <Avatar />
        <h1 className="page-title">Tu biblioteca</h1>
        <button className="icon-btn" aria-label="Añadir canción" onClick={() => setAdding(true)}><PlusIcon /></button>
      </header>

      {songs.length ? <Masonry songs={songs} onCard={open} /> : (
        <div className="songs-empty">
          <b>Todavía no hay canciones</b>
          <span>Pulsa <i>+</i> para añadir la primera: busca una canción y elige sus versos.</span>
        </div>
      )}

      {adding && <AddSongSheet onClose={() => setAdding(false)} onSave={(s) => update([s, ...songs])} />}
      {detail && (
        <SongDetail
          song={detail.song}
          src={detail.el}
          onClose={() => setDetail(null)}
          onDelete={(id) => { setDetail(null); update(songs.filter((x) => x.id !== id)); }}
        />
      )}
    </div>
  );
}
