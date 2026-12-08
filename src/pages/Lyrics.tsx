import { useState } from 'react';
import type { Item } from '../data/mock';
import type { FavCancion } from '../data/favoritos';
import { useFavoritos } from '../data/favoritos';
import { useGustos } from '../data/gustosMusica';
import { loadSongs, ordenarMuro, saveSongs, type Song } from '../data/songs';
import { goBack } from '../lib/back';
import { BackIcon, CheckIcon, PencilIcon, PlusIcon } from '../components/Icons';
import Masonry from '../components/Masonry';
import AddSongSheet from '../components/AddSongSheet';
import SongDetail from '../components/SongDetail';
import BuscadorMusica from '../components/BuscadorMusica';
import FavMusicSheet from '../components/FavMusicSheet';
import MuroOrden from '../components/MuroOrden';
import { ListaMusica, type ListaTipo } from '../components/MusicaGustos';

type Pestana = 'letras' | ListaTipo;

// Letras (se abre desde el perfil). Arriba, la barra de búsqueda de música (artistas y canciones).
// Pestañas: el muro de letras estilo Pinterest y las cuatro listas de música —canciones con ♥ «Me gusta»,
// canciones ★ favoritas, artistas que sigues y artistas ★ favoritos—. En el muro, «+» añade una letra
// (busca portada y letra), al tocar una tarjeta se amplía y pasa al reproductor, y el lápiz entra en la
// edición: reordenar arrastrando y fijar letras arriba. El orden se guarda con las letras.
export default function Lyrics({ onSelect }: { onSelect: (i: Item) => void }) {
  const [songs, setSongs] = useState<Song[]>(loadSongs);
  const [adding, setAdding] = useState<{ q?: string } | null>(null);
  const [detail, setDetail] = useState<{ song: Song; el: HTMLElement } | null>(null);
  const [sinEspacio, setSinEspacio] = useState(false);
  const [tab, setTab] = useState<Pestana>('letras');
  const [editando, setEditando] = useState(false);
  const [q, setQ] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [hoja, setHoja] = useState<'cancion' | 'artista' | null>(null);
  const gustos = useGustos();
  const fav = useFavoritos();

  // Si el teléfono no tiene espacio, la lista sigue en pantalla pero se avisa que no quedó guardada
  const update = (list: Song[]) => { const l = ordenarMuro(list); setSinEspacio(!saveSongs(l)); setSongs(l); };
  const open = (song: Song, el: HTMLElement) => {
    if (detail) return;
    setDetail({ song, el });
    onSelect({ id: song.id, title: song.title, subtitle: song.artist, color: song.color });
  };
  const pin = (id: string) => {
    const s = songs.find((x) => x.id === id);
    if (!s) return;
    const nueva = { ...s, pinned: !s.pinned };
    const resto = songs.filter((x) => x.id !== id);
    // Al fijarla va al final de las fijadas; al soltarla, al principio de las demás
    update([...resto.filter((x) => x.pinned), nueva, ...resto.filter((x) => !x.pinned)]);
    setDetail((d) => (d && d.song.id === id ? { ...d, song: nueva } : d));
  };
  const buscarArtista = (name: string) => setQ(name);
  const letraDe = (c: FavCancion) => setAdding({ q: `${c.title} ${c.artist}` });

  const pestanas: { id: Pestana; label: string }[] = [
    { id: 'letras', label: `Letras · ${songs.length}` },
    { id: 'likes', label: `♥ Me gusta · ${gustos.likes.length}` },
    { id: 'favoritas', label: `★ Favoritas · ${fav.canciones.length}` },
    { id: 'seguidos', label: `Siguiendo · ${gustos.seguidos.length}` },
    { id: 'favArtistas', label: `★ Artistas · ${fav.artistas.length}` },
  ];
  const enMuro = tab === 'letras' && !buscando;

  return (
    <div className="page lyrics-page">
      <header className="library-header lyrics-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Letras</h1>
        {(editando || (enMuro && songs.length > 1)) && (
          <button className={editando ? 'icon-btn on' : 'icon-btn'} aria-label={editando ? 'Terminar de ordenar' : 'Ordenar y fijar letras'}
            aria-pressed={editando} onClick={() => setEditando((e) => !e)}>{editando ? <CheckIcon /> : <PencilIcon />}</button>
        )}
        {!editando && <button className="icon-btn" aria-label="Añadir canción" onClick={() => setAdding({})}><PlusIcon /></button>}
      </header>

      {!editando && <BuscadorMusica q={q} onQ={setQ} onActivo={setBuscando} onGuardarLetra={(s) => update([s, ...loadSongs()])} />}

      {sinEspacio && <p className="lyr-warn" role="alert">No hay espacio en el teléfono: el último cambio no se guardó y se perderá al cerrar la app.</p>}

      {!buscando && !editando && (
        <div className="chips lyr-tabs" role="tablist">
          {pestanas.map((p) => (
            <button key={p.id} role="tab" aria-selected={tab === p.id} className={tab === p.id ? 'chip active' : 'chip'} onClick={() => setTab(p.id)}>{p.label}</button>
          ))}
        </div>
      )}

      {buscando ? null : tab !== 'letras' ? (
        <ListaMusica tipo={tab} onBuscar={() => setHoja(tab === 'likes' || tab === 'favoritas' ? 'cancion' : 'artista')}
          onArtista={buscarArtista} onLetra={letraDe} />
      ) : editando ? (
        <MuroOrden songs={songs} onChange={update} />
      ) : songs.length ? <Masonry songs={songs} onCard={open} /> : (
        <div className="songs-empty">
          <b>Todavía no hay canciones</b>
          <span>Pulsa <i>+</i> para añadir la primera: busca una canción y elige sus versos.</span>
        </div>
      )}

      {adding && <AddSongSheet initialQuery={adding.q} onClose={() => setAdding(null)} onSave={(s) => update([s, ...songs])} />}
      {hoja && <FavMusicSheet kind={hoja} onClose={() => setHoja(null)} />}
      {detail && (
        <SongDetail
          song={detail.song}
          src={detail.el}
          onClose={() => setDetail(null)}
          onDelete={(id) => { setDetail(null); update(songs.filter((x) => x.id !== id)); }}
          onPin={pin}
        />
      )}
    </div>
  );
}
