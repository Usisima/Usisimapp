import { useEffect, useState } from 'react';
import type { Item } from '../data/mock';
import type { FavCancion } from '../data/favoritos';
import { useFavoritos } from '../data/favoritos';
import { useGustos } from '../data/gustosMusica';
import { loadSongs, ordenarMuro, saveSongs, soltarLetraPendiente, verLetraPendiente, type Song } from '../data/songs';
import { goBack, useBackHandler } from '../lib/back';
import { alTope } from '../lib/arriba';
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
// Con una búsqueda en pantalla, «atrás» la borra; tocar la pestaña en la que ya estás sube al principio.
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
  // Letra elegida en el perfil: al terminar la transición de entrada se busca su tarjeta en el muro, se
  // acerca si no se ve y se amplía desde ella. Si ya no existe, solo queda el muro.
  useEffect(() => {
    const id = verLetraPendiente();
    if (!id) return;
    if (!songs.some((s) => s.id === id)) { soltarLetraPendiente(); return; }
    let raf = 0, fotogramas = 0;
    const t0 = performance.now();
    const intenta = () => {
      const app = document.querySelector('.app');
      const el = document.querySelector<HTMLElement>(`.lyrics-page .lcard[data-id="${CSS.escape(id)}"]`);
      // Espera a que la pantalla deje de cambiar (.switching) y un par de fotogramas más (tope: 3 s)
      if ((app?.classList.contains('switching') || !el || ++fotogramas < 3) && performance.now() - t0 < 3000) {
        if (app?.classList.contains('switching')) fotogramas = 0;
        raf = requestAnimationFrame(intenta);
        return;
      }
      soltarLetraPendiente();
      const song = songs.find((s) => s.id === id);
      if (!el || !song) return;
      const r = el.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 120) el.scrollIntoView({ block: 'center' });
      raf = requestAnimationFrame(() => open(song, el));
    };
    raf = requestAnimationFrame(intenta);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // Con una búsqueda en pantalla, «atrás» (gesto, botón de Android o el del encabezado) la borra y
  // vuelve a la pestaña; las hojas y la letra ampliada se registran después y cierran antes.
  useBackHandler(buscando, () => {
    (document.activeElement as HTMLElement | null)?.blur();
    setQ('');
  });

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
            <button key={p.id} role="tab" aria-selected={tab === p.id} className={tab === p.id ? 'chip active' : 'chip'}
              onClick={() => (tab === p.id ? alTope() : setTab(p.id))}>{p.label}</button>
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
