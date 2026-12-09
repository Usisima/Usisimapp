import { useEffect, useMemo, useState } from 'react';
import { useFavoritos, type FavArtista, type FavCancion } from '../data/favoritos';
import {
  alternarFavArtista, alternarFavCancion, alternarLike, alternarSeguir, artistasSugeridos, completarHistorial,
  useGustos, useHistorialMusica,
} from '../data/gustosMusica';
import { Miniatura, PreguntaQuitar } from './hojas';
import { ArtistIcon, HeartIcon } from './iconosMusica';
import { NoteIcon, PlusIcon, StarIcon } from './Icons';

// Marcas de música, cada una con su ícono y su nombre para que no se confundan:
//   canción → ♥ «Me gusta» (ligera) y ★ «Favorita» (destacada, sale en Inicio y en el perfil)
//   artista → «Seguir» (ligera) y ★ «Favorito» (destacado)
// `etiquetas`: con texto (vista ampliada de una letra) o solo íconos (filas de resultados).
// `confirmar`: quitar una marca pide confirmación en la misma fila (en las listas, donde quitarla hace
// desaparecer la fila); marcar nunca la pide.

// Qué marca se está por quitar (si se pidió confirmar) y cómo preguntarlo
function useQuitar(confirmar: boolean) {
  const [ask, setAsk] = useState<{ texto: string; quitar: () => void } | null>(null);
  const alternar = (on: boolean, texto: string, f: () => void) => (on && confirmar ? setAsk({ texto, quitar: f }) : f());
  const pregunta = ask && (
    <PreguntaQuitar texto={ask.texto} onNo={() => setAsk(null)} onSi={() => { setAsk(null); ask.quitar(); }} />
  );
  return { alternar, pregunta };
}

export function BotonesCancion({ c, etiquetas = false, className = 'mu-btn', confirmar = false }: {
  c: FavCancion; etiquetas?: boolean; className?: string; confirmar?: boolean;
}) {
  const like = useGustos().likes.some((x) => x.id === c.id);
  const fav = useFavoritos().canciones.some((x) => x.id === c.id);
  const limpio: FavCancion = { id: c.id, title: c.title, artist: c.artist, cover: c.cover };
  const { alternar, pregunta } = useQuitar(confirmar);
  if (pregunta) return pregunta;
  return (
    <>
      <button type="button" className={`${className} mu-like${like ? ' on' : ''}`} aria-pressed={like}
        aria-label={etiquetas ? undefined : like ? 'Quitar me gusta' : 'Me gusta'}
        onClick={(e) => { e.stopPropagation(); alternar(like, '¿Quitar el me gusta?', () => alternarLike(limpio)); }}>
        <HeartIcon filled={like} />{etiquetas && 'Me gusta'}
      </button>
      <button type="button" className={`${className} mu-fav${fav ? ' on' : ''}`} aria-pressed={fav}
        aria-label={etiquetas ? undefined : fav ? 'Quitar de canciones favoritas' : 'Canción favorita'}
        onClick={(e) => { e.stopPropagation(); alternar(fav, '¿Quitar de favoritas?', () => alternarFavCancion(limpio, fav)); }}>
        <StarIcon filled={fav} />{etiquetas && 'Favorita'}
      </button>
    </>
  );
}

export function BotonesArtista({ a, etiquetas = false, className = 'mu-btn', confirmar = false }: {
  a: FavArtista; etiquetas?: boolean; className?: string; confirmar?: boolean;
}) {
  const sigue = useGustos().seguidos.some((x) => x.id === a.id);
  const fav = useFavoritos().artistas.some((x) => x.id === a.id);
  const { alternar, pregunta } = useQuitar(confirmar);
  if (pregunta) return pregunta;
  return (
    <>
      <button type="button" className={`${className} mu-follow${sigue ? ' on' : ''}`} aria-pressed={sigue}
        aria-label={etiquetas ? undefined : sigue ? `Dejar de seguir a ${a.name}` : `Seguir a ${a.name}`}
        onClick={(e) => { e.stopPropagation(); alternar(sigue, `¿Dejar de seguir a ${a.name}?`, () => alternarSeguir(a)); }}>
        {etiquetas ? <><ArtistIcon filled={sigue} />{sigue ? 'Siguiendo' : 'Seguir'}</> : sigue ? 'Siguiendo' : 'Seguir'}
      </button>
      <button type="button" className={`${className} mu-fav${fav ? ' on' : ''}`} aria-pressed={fav}
        aria-label={etiquetas ? undefined : fav ? 'Quitar de artistas favoritos' : 'Artista favorito'}
        onClick={(e) => { e.stopPropagation(); alternar(fav, '¿Quitar de tus artistas favoritos?', () => alternarFavArtista(a, fav)); }}>
        <StarIcon filled={fav} />{etiquetas && 'Artista fav.'}
      </button>
    </>
  );
}

// Fila de una canción: portada, título y artista, «Letra» (añadir sus versos) y sus marcas
export function FilaCancion({ c, sub, onLetra, onArtista, confirmar }: {
  c: FavCancion; sub?: string; onLetra?: () => void; onArtista?: (name: string) => void; confirmar?: boolean;
}) {
  return (
    <div className="ss-song mu-row">
      <Miniatura src={c.cover} />
      <span>
        <b>{c.title}</b>
        {onArtista && c.artist
          ? <button type="button" className="mu-artist-link" onClick={() => onArtista(c.artist)}>{sub ?? c.artist}</button>
          : <small>{sub ?? c.artist}</small>}
      </span>
      {onLetra && <button type="button" className="mu-btn" aria-label={`Añadir letra de ${c.title}`} onClick={onLetra}><NoteIcon /></button>}
      <BotonesCancion c={c} confirmar={confirmar} />
    </div>
  );
}

// Fila de un artista (foto redonda); tocar el nombre busca sus canciones
export function FilaArtista({ a, onAbrir, confirmar }: { a: FavArtista; onAbrir?: (name: string) => void; confirmar?: boolean }) {
  return (
    <div className="ss-song mu-row mu-row-artist">
      <Miniatura src={a.image} />
      <span>
        {onAbrir ? <button type="button" className="mu-artist-name" onClick={() => onAbrir(a.name)}>{a.name}</button> : <b>{a.name}</b>}
      </span>
      <BotonesArtista a={a} confirmar={confirmar} />
    </div>
  );
}

export type ListaTipo = 'likes' | 'favoritas' | 'seguidos' | 'favArtistas';
const TEXTOS: Record<ListaTipo, { vacio: string; buscar: string }> = {
  likes: { vacio: 'Aún no le das ♥ a ninguna canción. Busca arriba o toca + y dale ♥ a las que te gusten.', buscar: 'Buscar canciones' },
  favoritas: { vacio: 'Tus canciones favoritas (★) salen en Inicio y en tu perfil. Busca una y toca ★.', buscar: 'Buscar canciones' },
  seguidos: { vacio: 'Sigue a los artistas que escuchas para que la app te sugiera su música.', buscar: 'Buscar artistas' },
  favArtistas: { vacio: 'Tus artistas favoritos (★) salen en Inicio y en tu perfil.', buscar: 'Buscar artistas' },
};

// Una de las cuatro listas (pestañas de Letras). Las de artistas sugieren parecidos a los tuyos.
export function ListaMusica({ tipo, onBuscar, onArtista, onLetra }: {
  tipo: ListaTipo;
  onBuscar: () => void;
  onArtista: (name: string) => void;
  onLetra: (c: FavCancion) => void;
}) {
  const gustos = useGustos();
  const fav = useFavoritos();
  const hist = useHistorialMusica();
  const esArtista = tipo === 'seguidos' || tipo === 'favArtistas';
  useEffect(() => { if (esArtista) void completarHistorial(); }, [esArtista]);
  // Los que ya tenías al abrir la pestaña: seguir a un sugerido no lo hace desaparecer bajo el dedo
  const yaTenias = useMemo(
    () => new Set([...gustos.seguidos, ...fav.artistas].map((a) => a.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tipo],
  );
  const sugeridos = useMemo(() => (esArtista ? artistasSugeridos(yaTenias, 8) : []), [esArtista, yaTenias, hist]);

  const canciones = tipo === 'likes' ? gustos.likes : tipo === 'favoritas' ? fav.canciones : [];
  const artistas = tipo === 'seguidos' ? gustos.seguidos : tipo === 'favArtistas' ? fav.artistas : [];
  const n = esArtista ? artistas.length : canciones.length;

  return (
    <div className="mu-lista">
      <button type="button" className="ss-btn mu-buscar" onClick={onBuscar}><PlusIcon />{TEXTOS[tipo].buscar}</button>
      {!n && <p className="muted mu-vacio">{TEXTOS[tipo].vacio}</p>}
      <div className="ss-results mu-results">
        {canciones.map((c) => <FilaCancion key={c.id} c={c} onLetra={() => onLetra(c)} onArtista={onArtista} confirmar />)}
        {artistas.map((a) => <FilaArtista key={a.id} a={a} onAbrir={onArtista} confirmar />)}
      </div>
      {sugeridos.length > 0 && (
        <>
          <h3 className="pf-sub">Parecidos a tus artistas</h3>
          <div className="ss-results mu-results">
            {sugeridos.map((a) => <FilaArtista key={a.id} a={a} onAbrir={onArtista} />)}
          </div>
        </>
      )}
    </div>
  );
}
