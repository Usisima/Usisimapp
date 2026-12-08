import type { CSSProperties } from 'react';
import { ChevronIcon, StarIcon } from '../../components/Icons';
import { toggleFavTema, useFavoritos, type FavTema } from '../../data/favoritos';
import { materiaById, materiaColor, useMaterias, type Materia } from '../../data/materias';
import { mateById, type Mate } from '../../data/mates';
import { MateriaCarousel, MatesCarousel, existe, useConfirmarQuitar } from './piezas';

// Pestaña Favoritos: materias, temas y matemáticos marcados con la estrella (cada sección solo si
// tiene algo), o un aviso si aún no hay ninguno. Canciones, artistas y películas favoritas no salen
// aquí: viven en las pestañas Canciones y Películas. Tocar la estrella quita el favorito tras
// confirmarlo en el globo «¿Quitar de favoritos?» (como en el reproductor)
export default function HomeFavs({ onOpenMate, onOpenMateria }: {
  onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia, temaId?: string) => void;
}) {
  const fav = useFavoritos();
  const { covers, custom } = useMaterias();
  const materias = fav.materias.map(materiaById).filter(existe);
  const mates = fav.mates.map(mateById).filter(existe);
  const vacio = materias.length + fav.temas.length + mates.length === 0;
  const { pedir, globo } = useConfirmarQuitar();

  // Tema favorito: el de una materia abre la materia en ese tema (clave «materia:<id>:<tema>»); el de un matemático, su página
  const openTema = (t: FavTema) => {
    const m = t.materiaId ? materiaById(t.materiaId) : undefined;
    if (m) return onOpenMateria(m, t.key.startsWith('materia:') ? t.key.split(':').slice(2).join(':') : undefined);
    const mate = t.mateId ? mateById(t.mateId) : undefined;
    if (mate) onOpenMate(mate);
  };
  const temaColor = (t: FavTema) => {
    const m = t.materiaId ? materiaById(t.materiaId) : undefined;
    return m ? materiaColor(m, covers, custom) : (t.mateId && mateById(t.mateId)?.color) || '#888888';
  };

  return vacio ? (
    <div className="songs-empty home-favs-empty">
      <i className="home-star"><StarIcon filled /></i>
      <b>Aún no tienes favoritos</b>
      <span>Toca la estrella en una materia, un tema o un matemático para guardarlo aquí.</span>
    </div>
  ) : (
    <div className="home-favs">
      {materias.length > 0 && <MateriaCarousel title="Materias" list={materias} onOpen={(m) => onOpenMateria(m)} quitable />}
      {fav.temas.length > 0 && (
        <section>
          <h2 className="fav-h">Temas</h2>
          <div className="fav-temas">
            {fav.temas.map((t) => (
              <div key={t.key} className="fav-tema glass" style={{ '--c': temaColor(t) } as CSSProperties}>
                <button type="button" className="home-star home-star-btn" aria-label={`Quitar ${t.titulo} de favoritos`}
                  onClick={(e) => pedir(e.currentTarget, () => toggleFavTema(t))}>
                  <StarIcon filled />
                </button>
                <button type="button" className="fav-tema-open" onClick={() => openTema(t)}>
                  <span><strong>{t.titulo}</strong>{t.sub && <small>{t.sub}</small>}</span>
                  <ChevronIcon />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
      {globo}
      {mates.length > 0 && <MatesCarousel title="Matemáticos" list={mates} onOpen={onOpenMate} quitable />}
    </div>
  );
}
