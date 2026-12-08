import type { CSSProperties } from 'react';
import { StarIcon } from './Icons';
import { mateImg, type Mate } from '../data/mates';
import { isFavMate, useFavoritos } from '../data/favoritos';

// Tarjeta de un matemático: píldora con su portada de disco desenfocada de fondo, el nombre y sus años a la
// izquierda y su foto recortada a la derecha, que se sale por arriba. Si es favorito, una estrella de su
// color en la esquina.
export function MateCard({ mate, fav, onClick }: { mate: Mate; fav?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className="mcard" onClick={onClick}
      style={{ '--c': mate.color, '--blur': mate.blur ? `url("${mate.blur}")` : 'none' } as CSSProperties}>
      <span className="mc-body">
        {/* lazy: sin texto, el muro tiene a todos los matemáticos y la mayoría queda fuera de la pantalla */}
        <img className="mc-fig" src={mateImg(mate)} alt="" loading="lazy" decoding="async" />
        <span className="mc-name"><b>{mate.name}</b><small>{mate.vida}</small></span>
        {fav && <span className="mc-star" role="img" aria-label="Favorito"><StarIcon filled /></span>}
      </span>
    </button>
  );
}

// Muro en dos columnas, todas del mismo tamaño y alineadas por filas. El orden lo decide quien lo usa
export default function MateWall({ mates, onOpen }: { mates: Mate[]; onOpen: (m: Mate) => void }) {
  const favs = useFavoritos();
  return (
    <div className="mate-wall">
      {mates.map((m) => <MateCard key={m.id} mate={m} fav={isFavMate(m.id, favs)} onClick={() => onOpen(m)} />)}
    </div>
  );
}
