import type { CSSProperties } from 'react';
import { StarIcon } from './Icons';
import { mateImg, type Mate } from '../data/mates';
import { isFavMate, useFavoritos } from '../data/favoritos';

// Tarjeta de un matemático: fondo con su portada de disco desenfocada y su foto recortada encima, que se sale
// por arriba de la tarjeta; el nombre va abajo. Si es favorito, una estrella de su color en la esquina.
export function MateCard({ mate, fav, onClick }: { mate: Mate; fav?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className="mcard" onClick={onClick}
      style={{ '--c': mate.color, '--blur': mate.blur ? `url("${mate.blur}")` : 'none' } as CSSProperties}>
      <span className="mc-body">
        <img className="mc-fig" src={mateImg(mate)} alt="" decoding="async" />
        <span className="mc-name"><b>{mate.name}</b><small>{mate.vida}</small></span>
        {fav && <span className="mc-star" aria-label="Favorito"><StarIcon filled /></span>}
      </span>
    </button>
  );
}

// Muro en dos columnas, todas del mismo tamaño y alineadas por filas
export default function MateWall({ mates, onOpen }: { mates: Mate[]; onOpen: (m: Mate) => void }) {
  const favs = useFavoritos();
  return (
    <div className="mate-wall">
      {mates.map((m) => <MateCard key={m.id} mate={m} fav={isFavMate(m.id, favs)} onClick={() => onOpen(m)} />)}
    </div>
  );
}
