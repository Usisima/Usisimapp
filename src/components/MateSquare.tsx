import type { CSSProperties } from 'react';
import { mateEdad, mateImg, type Mate } from '../data/mates';
import { useFavoritos } from '../data/favoritos';
import { StarIcon } from './Icons';

// Portada circular de un matemático: círculo con su portada de disco desenfocada entera y la figura recortada por él en la mitad
// inferior; por encima del centro solo se recorta a los lados, así la cabeza sale del círculo.
// Si es favorito, una estrella de su color en la esquina.
export default function MateSquare({ mate, onClick }: { mate: Mate; onClick: () => void }) {
  const fav = useFavoritos().mates.includes(mate.id);
  return (
    <button type="button" className="card mate-sq" onClick={onClick}
      style={{ '--c': mate.color, '--blur': mate.blur ? `url("${mate.blur}")` : 'none' } as CSSProperties}>
      <span className="mate-sq-cover">
        <span className="mate-sq-fig"><img src={mateImg(mate)} alt="" decoding="async" /></span>
        {fav && <i className="home-star"><StarIcon filled /></i>}
      </span>
      <strong>{mate.name}</strong>
      <span>{mateEdad(mate)}</span>
    </button>
  );
}
