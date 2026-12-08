import type { CSSProperties } from 'react';
import { mateEdad, mateImg, type Mate } from '../data/mates';
import { useFavoritos } from '../data/favoritos';
import { StarIcon } from './Icons';
import { blurVar } from './mateTinte';

// Portada circular de un matemático: círculo con su portada de disco desenfocada entera y la figura recortada por él en la mitad
// inferior; por encima del centro solo se recorta a los lados, así la cabeza sale del círculo.
// Si es favorito, una estrella de su color en la esquina (star={false} la quita: Inicio pone ahí un
// botón propio para quitarlo de favoritos).
//
// Fondo: solo la foto blur diminuta del disco (nunca la portada completa) y, debajo, su tinte
// precalculado (blurVar, en mateTinte.ts). base.css pinta `var(--blur) center / 100% 100%`; aquí --blur lleva dos
// capas, la foto con su tamaño y el tinte (que recibe el «center / 100% 100%» de base.css), así el
// primer cuadro ya tiene el tono de la foto y no hay salto de claro a oscuro cuando llega.
export default function MateSquare({ mate, onClick, star = true }: { mate: Mate; onClick: () => void; star?: boolean }) {
  const fav = useFavoritos().mates.includes(mate.id);
  return (
    <button type="button" className="card mate-sq" onClick={onClick}
      style={{ '--c': mate.color, '--blur': blurVar(mate.blur) } as CSSProperties}>
      <span className="mate-sq-cover">
        <span className="mate-sq-fig"><img src={mateImg(mate)} alt="" decoding="async" /></span>
        {fav && star && <i className="home-star"><StarIcon filled /></i>}
      </span>
      <strong>{mate.name}</strong>
      <span>{mateEdad(mate)}</span>
    </button>
  );
}
