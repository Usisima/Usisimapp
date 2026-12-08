import { useState, type CSSProperties } from 'react';
import { ChevronIcon, StarIcon } from '../../components/Icons';
import MovieDetail from '../../components/MovieDetail';
import { useFavoritos, type FavArtista, type FavCancion, type FavTema } from '../../data/favoritos';
import { materiaById, materiaColor, useMaterias, type Materia } from '../../data/materias';
import { mateById, type Mate } from '../../data/mates';
import { useMovies } from '../../data/peliculas';
import { ArtistRow, FavMusicDetail, FavSongRow, MateriaCarousel, MatesCarousel, MovieRow, existe } from './piezas';

// Pestaña Favoritos: materias, temas, matemáticos, artistas, canciones y películas marcados con la
// estrella (cada sección solo si tiene algo), o un aviso si aún no hay ninguno
export default function HomeFavs({ onOpenMate, onOpenMateria }: {
  onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia, temaId?: string) => void;
}) {
  const fav = useFavoritos();
  const movies = useMovies();
  const { covers, custom } = useMaterias();
  const [mv, setMv] = useState<string | null>(null);
  const [ver, setVer] = useState<FavCancion | FavArtista | null>(null);
  const materias = fav.materias.map(materiaById).filter(existe);
  const mates = fav.mates.map(mateById).filter(existe);
  const pelis = fav.peliculas.map((id) => movies.find((m) => m.id === id)).filter(existe);
  const vacio = materias.length + fav.temas.length + mates.length + fav.artistas.length + fav.canciones.length + pelis.length === 0;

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

  // Las vistas abiertas van fuera del contenido para no volver a montarse (ni perder su cierre) si al
  // quitar el último favorito la pestaña pasa al aviso
  return (
    <>
      {vacio ? (
        <div className="songs-empty home-favs-empty">
          <i className="home-star"><StarIcon filled /></i>
          <b>Aún no tienes favoritos</b>
          <span>Toca la estrella en una materia, un tema, un matemático, una canción o una película para guardarlo aquí.</span>
        </div>
      ) : (
        <div className="home-favs">
          {materias.length > 0 && <MateriaCarousel title="Materias" list={materias} onOpen={(m) => onOpenMateria(m)} />}
          {fav.temas.length > 0 && (
            <section>
              <h2 className="fav-h">Temas</h2>
              <div className="fav-temas">
                {fav.temas.map((t) => (
                  <button key={t.key} type="button" className="fav-tema glass" onClick={() => openTema(t)}
                    style={{ '--c': temaColor(t) } as CSSProperties}>
                    <i className="home-star"><StarIcon filled /></i>
                    <span><strong>{t.titulo}</strong>{t.sub && <small>{t.sub}</small>}</span>
                    <ChevronIcon />
                  </button>
                ))}
              </div>
            </section>
          )}
          {mates.length > 0 && <MatesCarousel title="Matemáticos" list={mates} onOpen={onOpenMate} />}
          {fav.artistas.length > 0 && <section><h2 className="fav-h">Artistas</h2><ArtistRow list={fav.artistas} onOpen={setVer} /></section>}
          {fav.canciones.length > 0 && <section><h2 className="fav-h">Canciones</h2><FavSongRow list={fav.canciones} onOpen={setVer} /></section>}
          {pelis.length > 0 && <section><h2 className="fav-h">Películas</h2><MovieRow list={pelis} onOpen={setMv} /></section>}
        </div>
      )}
      {ver && <FavMusicDetail item={ver} onClose={() => setVer(null)} />}
      {mv && <MovieDetail id={mv} onClose={() => setMv(null)} />}
    </>
  );
}
