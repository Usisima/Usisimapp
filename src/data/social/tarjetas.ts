import type { Materia } from '../materias';
import type { Mate } from '../mates';
import type { Movie } from '../peliculas';
import type { Song } from '../songs';
import { LIM, type Tarjeta } from './modelo';

// Lo que se puede enviar a un amigo como tarjeta: una letra del muro, una canción (de las letras o de
// la música favorita), una película, una materia o un matemático. La tarjeta lleva lo necesario para
// dibujarse en el otro teléfono sin buscar nada: título, subtítulo, una imagen que ya está en
// internet (portada o póster) y, en las letras, los versos elegidos.

export type Compartible =
  | { tipo: 'letra'; cancion: Pick<Song, 'id' | 'title' | 'artist' | 'cover' | 'color' | 'lines'> }
  | { tipo: 'cancion'; cancion: { title: string; artist: string; cover?: string } }
  | { tipo: 'pelicula'; pelicula: Pick<Movie, 'id' | 'title' | 'year' | 'cast' | 'poster'> }
  | { tipo: 'materia'; materia: Pick<Materia, 'id' | 'name'> }
  | { tipo: 'mate'; mate: Pick<Mate, 'id' | 'name' | 'vida' | 'area'> };

const corta = (t: string, n = LIM.tarjetaTexto) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const https = (u: string | null | undefined) => (u && /^https:\/\//.test(u) && u.length <= LIM.imagen ? u : undefined);
const claveCancion = (title: string, artist: string) =>
  `${artist}::${title}`.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();

export function tarjetaDe(item: Compartible): Tarjeta {
  switch (item.tipo) {
    case 'letra': {
      const s = item.cancion;
      const t: Tarjeta = {
        tipo: 'letra', id: corta(claveCancion(s.title, s.artist)), titulo: corta(s.title), subtitulo: corta(s.artist),
        extracto: corta(s.lines.filter((l) => l.trim()).slice(0, LIM.versos * 2).join('\n'), LIM.extracto),
      };
      const img = https(s.cover);
      if (img) t.imagen = img;
      if (/^#[0-9a-f]{6}$/i.test(s.color)) t.color = s.color;
      return t;
    }
    case 'cancion': {
      const c = item.cancion;
      const t: Tarjeta = { tipo: 'cancion', id: corta(claveCancion(c.title, c.artist)), titulo: corta(c.title), subtitulo: corta(c.artist) };
      const img = https(c.cover);
      if (img) t.imagen = img;
      return t;
    }
    case 'pelicula': {
      const m = item.pelicula;
      const t: Tarjeta = { tipo: 'pelicula', id: corta(m.id), titulo: corta(m.title), subtitulo: corta([m.year, m.cast].filter(Boolean).join(' · ')) };
      const img = https(m.poster);
      if (img) t.imagen = img;
      return t;
    }
    case 'materia':
      return { tipo: 'materia', id: item.materia.id, titulo: corta(item.materia.name), subtitulo: 'Materia' };
    case 'mate':
      return { tipo: 'mate', id: item.mate.id, titulo: corta(item.mate.name), subtitulo: corta([item.mate.vida, item.mate.area].filter(Boolean).join(' · ')) };
  }
}

export { claveCancion };
