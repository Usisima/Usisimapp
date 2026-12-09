import { useState, type CSSProperties, type Ref } from 'react';
import { inkFor } from '../data/songs';
import { PinIcon } from './iconosMusica';

// Lo que dibuja la tarjeta: una canción guardada o la vista previa de AddSongSheet (aún sin id)
export interface CardData {
  id?: string;
  title: string;
  artist: string;
  cover: string;
  color: string;
  lines: string[];
  pinned?: boolean; // fijada arriba del muro: lleva una chincheta en la esquina
}

// Tarjeta de letra: vidrio teñido con el color de la portada y la portada desenfocada detrás.
// Toda la composición se mide en proporción a su ancho (cqi), así el muro y la vista ampliada
// son la misma tarjeta a distinta escala.
export default function LyricCard({ song, className = '', onClick, cardRef, style }: {
  song: CardData;
  className?: string;
  onClick?: (el: HTMLElement) => void;
  cardRef?: Ref<HTMLElement>;
  style?: CSSProperties;
}) {
  const [sinPortada, setSinPortada] = useState(false); // la portada no cargó (sin internet o enlace caído)
  const vars = {
    '--bg': song.color,
    '--ink': inkFor(song.color),
    '--cover': `url("${song.cover}")`,
    ...style,
  } as CSSProperties;
  return (
    <article
      ref={cardRef}
      data-id={song.id}
      className={`lcard${song.pinned ? ' pinned' : ''} ${className}`}
      style={vars}
      onClick={onClick ? (e) => onClick(e.currentTarget) : undefined}
    >
      <div className="lc-body">
        {song.pinned && <i className="lc-pin" aria-label="Fijada"><PinIcon filled /></i>}
        <header>
          {song.cover && !sinPortada
            ? <img src={song.cover} alt="" loading="lazy" decoding="async" crossOrigin="anonymous" onError={() => setSinPortada(true)} />
            : <i className="lc-nocover" />}
          <span><b>{song.title}</b><small>{song.artist}</small></span>
        </header>
        <p>{song.lines.map((l, i) => <span key={i}>{l}<br /></span>)}</p>
      </div>
    </article>
  );
}
