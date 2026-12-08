import { useEffect, useMemo, useRef, useState } from 'react';
import { AvisoBusqueda, Miniatura, useBusqueda } from './hojas';
import { BotonesCancion, FilaArtista } from './MusicaGustos';
import AddSongSheet from './AddSongSheet';
import { NoteIcon, CloseIcon, SearchIcon } from './Icons';
import { cancionId, type FavArtista } from '../data/favoritos';
import { searchArtistasFav } from '../data/musicaFav';
import { artistasTop, PESOS, registrarArtista, registrarConsulta, useHistorialMusica } from '../data/gustosMusica';
import { loadSongs, saveSongs, searchSongs, songKey, type SearchHit, type Song } from '../data/songs';
import { RedError } from '../data/red';

type Resultado = { tipo: 'artista'; a: FavArtista } | { tipo: 'cancion'; s: SearchHit };

// Artistas y canciones a la vez; si falla uno, se muestran los del otro
async function buscarTodo(q: string): Promise<Resultado[]> {
  const [ar, so] = await Promise.allSettled([searchArtistasFav(q), searchSongs(q)]);
  if (ar.status === 'rejected' && so.status === 'rejected') throw so.reason instanceof RedError ? so.reason : ar.reason;
  const artistas = ar.status === 'fulfilled' ? ar.value.slice(0, 4) : [];
  const canciones = so.status === 'fulfilled' ? so.value : [];
  registrarConsulta(q, [...artistas.map((a) => a.name), ...canciones.map((s) => s.artist)]);
  return [...artistas.map((a): Resultado => ({ tipo: 'artista', a })), ...canciones.map((s): Resultado => ({ tipo: 'cancion', s }))];
}

// Barra de búsqueda de música (arriba de Letras y de la pestaña Canciones de Inicio): busca artistas y
// canciones a la vez. En cada canción: añadir su letra, ♥ me gusta y ★ favorita; en cada artista:
// seguir y ★ favorito (tocar su nombre busca sus canciones). Vacía y con el foco, sugiere tus artistas.
// `q`/`onQ` opcionales: la pantalla puede controlar el texto (p. ej. para buscar un artista desde una
// lista). `onActivo` avisa cuando hay búsqueda en pantalla, para ocultar el resto. `onGuardarLetra`:
// qué hacer con la letra nueva (si no se pasa, se guarda directo en el muro).
export default function BuscadorMusica({ q: qProp, onQ, onActivo, onGuardarLetra }: {
  q?: string;
  onQ?: (q: string) => void;
  onActivo?: (activo: boolean) => void;
  onGuardarLetra?: (s: Song) => void;
}) {
  const [qLocal, setQLocal] = useState('');
  const q = qProp ?? qLocal;
  const activo = q.trim().length > 0;
  const avisa = useRef(onActivo);
  avisa.current = onActivo;
  useEffect(() => { avisa.current?.(activo); }, [activo]);
  const setQ = (v: string) => { setQLocal(v); onQ?.(v); };
  const [foco, setFoco] = useState(false);
  const [letra, setLetra] = useState<SearchHit | null>(null);
  const busqueda = useBusqueda(q, buscarTodo);
  const hist = useHistorialMusica();
  const tuyos = useMemo(() => artistasTop(8).map((e) => e.name), [hist]);
  // Se recalcula al guardar una letra (cambia `letra`)
  const guardadas = useMemo(() => new Set(loadSongs().map(songKey)), [letra]);
  const inputRef = useRef<HTMLInputElement>(null);

  const buscarArtista = (name: string) => { registrarArtista(name, PESOS.busqueda); setQ(name); inputRef.current?.blur(); };
  const guardar = (s: Song) => { if (onGuardarLetra) onGuardarLetra(s); else saveSongs([s, ...loadSongs()]); };
  const ok = busqueda.status === 'idle' || busqueda.status === 'loading';

  return (
    <div className="mu-buscador">
      <label className="mu-bar">
        <SearchIcon />
        <input ref={inputRef} type="search" value={q} placeholder="Busca artistas y canciones" autoComplete="off" enterKeyHint="search"
          onChange={(e) => setQ(e.target.value)} onFocus={() => setFoco(true)} onBlur={() => setFoco(false)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} aria-label="Buscar música" />
        {activo && <button type="button" className="mu-bar-x" aria-label="Borrar búsqueda" onClick={() => setQ('')}><CloseIcon /></button>}
      </label>

      {!activo && foco && tuyos.length > 0 && (
        <div className="chips mu-tuyos" aria-label="Tus artistas">
          {tuyos.map((n) => (
            <button key={n} type="button" className="chip" onMouseDown={(e) => e.preventDefault()} onClick={() => buscarArtista(n)}>{n}</button>
          ))}
        </div>
      )}

      {activo && (
        <div className="mu-res">
          {q.trim().length < 2 && <p className="muted ss-aviso">Escribe al menos dos letras.</p>}
          <AvisoBusqueda {...busqueda} servicio="El buscador de música" />
          {ok && busqueda.results.some((r) => r.tipo === 'artista') && <h3 className="pf-sub">Artistas</h3>}
          <div className="ss-results mu-results">
            {ok && busqueda.results.map((r) => r.tipo === 'artista' && <FilaArtista key={`a${r.a.id}`} a={r.a} onAbrir={buscarArtista} />)}
          </div>
          {ok && busqueda.results.some((r) => r.tipo === 'cancion') && <h3 className="pf-sub">Canciones</h3>}
          <div className="ss-results mu-results">
            {ok && busqueda.results.map((r, i) => {
              if (r.tipo !== 'cancion') return null;
              const s = r.s;
              const c = { id: cancionId(s.title, s.artist), title: s.title, artist: s.artist, cover: s.cover };
              return (
                <div key={`c${i}`} className="ss-song mu-row">
                  <Miniatura src={s.thumb} />
                  <span>
                    <b>{s.title}</b>
                    <button type="button" className="mu-artist-link" onClick={() => buscarArtista(s.artist)}>{[s.artist, s.album].filter(Boolean).join(' · ')}</button>
                    {guardadas.has(songKey(s)) && <small className="ss-ya">Ya está en tus letras</small>}
                  </span>
                  <button type="button" className="mu-btn" aria-label={`Añadir letra de ${s.title}`} onClick={() => setLetra(s)}><NoteIcon /></button>
                  <BotonesCancion c={c} />
                </div>
              );
            })}
          </div>
          {ok && busqueda.results.length > 0 && <p className="muted mu-leyenda"><NoteIcon /> añadir letra · ♥ me gusta · ★ favorita</p>}
        </div>
      )}

      {letra && <AddSongSheet initial={letra} onClose={() => setLetra(null)} onSave={guardar} />}
    </div>
  );
}
