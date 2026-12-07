import type { CSSProperties } from 'react';
import { BackIcon } from '../components/Icons';
import { goBack } from '../lib/back';
import { materiaBlur, materiaColor, materiaImg, ubicacion, useMaterias, type Materia } from '../data/materias';

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
};

// Página de una materia: su disco, nombre, créditos y clave. El contenido llegará después.
export default function MateriaPage({ materia: m }: { materia: Materia }) {
  const { covers, custom } = useMaterias(); // si le cambias la portada, se actualiza aquí también
  const c = materiaColor(m, covers, custom);
  const blur = materiaBlur(m, covers, custom);

  return (
    <div className="page materia-page"
      style={{ '--c': c, '--c-rgb': rgb(c), '--blur': blur ? `url("${blur}")` : 'none' } as CSSProperties}>
      <div className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
      </div>
      <header className="mp-hero">
        <img className="mp-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" />
        <p className="mp-where">{ubicacion(m)}</p>
        <h1 className="mp-name">{m.name}</h1>
        <p className="mp-facts">{m.creditos} créditos{m.clave ? ` · Clave ${m.clave}` : ''}</p>
      </header>
      <div className="empty mp-empty">Aún no hay contenido para esta materia</div>
    </div>
  );
}
