import type { CSSProperties } from 'react';
import { mateImg, type Mate } from '../data/mates';

// Tarjeta de un matemático: fondo con el color de su ropa y su foto recortada encima, que se sale
// por arriba de la tarjeta; el nombre va abajo.
export function MateCard({ mate, onClick }: { mate: Mate; onClick?: () => void }) {
  return (
    <button type="button" className="mcard" onClick={onClick}
      style={{ '--c': mate.color } as CSSProperties}>
      <span className="mc-body">
        <img className="mc-fig" src={mateImg(mate)} alt="" decoding="async" />
        <span className="mc-name"><b>{mate.name}</b><small>{mate.vida}</small></span>
      </span>
    </button>
  );
}

// Muro en dos columnas, todas del mismo tamaño y alineadas por filas
export default function MateWall({ mates, onOpen }: { mates: Mate[]; onOpen: (m: Mate) => void }) {
  return (
    <div className="mate-wall">
      {mates.map((m) => <MateCard key={m.id} mate={m} onClick={() => onOpen(m)} />)}
    </div>
  );
}
