import type { CSSProperties, Ref } from 'react';
import { inkFor } from '../data/songs';

export interface CardData {
  id?: string;
  title: string;
  artist: string;
  cover: string;
  color: string;
  lines: string[];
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
  const vars = {
    '--bg': song.color,
    '--ink': inkFor(song.color),
    '--cover': `url("${song.cover}")`,
    ...style,
  } as CSSProperties;
  return (
    <article
      ref={cardRef}
      className={`lcard ${className}`}
      style={vars}
      onClick={onClick ? (e) => onClick(e.currentTarget) : undefined}
    >
      <div className="lc-body">
        <header>
          <img src={song.cover} alt="" loading="lazy" decoding="async" crossOrigin="anonymous" />
          <span><b>{song.title}</b><small>{song.artist}</small></span>
        </header>
        <p>{song.lines.map((l, i) => <span key={i}>{l}<br /></span>)}</p>
      </div>
    </article>
  );
}
