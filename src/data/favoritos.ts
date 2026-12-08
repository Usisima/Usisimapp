import { useSyncExternalStore } from 'react';
import { createStore } from './profile';

// Favoritos del usuario: materias, temas (de una materia o teoremas de un matemático) y matemáticos.
// Cada lista va del más reciente marcado al más antiguo. Un tema se identifica con una clave libre
// (p. ej. «materia:<idMateria>:<idTema>» o «mate:<idMate>:<nombre del teorema>») y guarda lo
// necesario para mostrarlo y abrirlo sin buscarlo de nuevo. También películas (id) y canciones y
// artistas sueltos (no dependen de las letras guardadas: se buscan aparte o se marcan desde una letra);
// los datos guardados antes de existir esas listas se completan con las vacías.
export interface FavTema { key: string; titulo: string; sub?: string; materiaId?: string; mateId?: string }
export interface FavCancion { id: string; title: string; artist: string; cover: string }
export interface FavArtista { id: string; name: string; image: string }
interface State { materias: string[]; temas: FavTema[]; mates: string[]; canciones: FavCancion[]; artistas: FavArtista[]; peliculas: string[] }

const store = createStore<State>('usisima:favoritos', { materias: [], temas: [], mates: [], canciones: [], artistas: [], peliculas: [] });
// Limpieza al arrancar: una versión anterior guardaba canciones y artistas como texto, y una lista
// dañada podría traer elementos vacíos o de otro tipo. Se descartan solo esos elementos; los
// válidos se conservan en su orden.
{
  const s = store.get();
  const isId = (x: unknown): x is string => typeof x === 'string';
  const isObj = (k: string) => (x: unknown) => typeof x === 'object' && x !== null && typeof (x as Record<string, unknown>)[k] === 'string';
  const limpio: State = {
    materias: s.materias.filter(isId),
    mates: s.mates.filter(isId),
    peliculas: s.peliculas.filter(isId),
    temas: s.temas.filter(isObj('key')),
    canciones: s.canciones.filter(isObj('id')),
    artistas: s.artistas.filter(isObj('id')),
  };
  if ((Object.keys(limpio) as (keyof State)[]).some((k) => limpio[k].length !== s[k].length)) store.set(limpio);
}
export const useFavoritos = () => useSyncExternalStore(store.subscribe, store.get);
export const isFavMateria = (id: string, s = store.get()) => s.materias.includes(id);
export const isFavMate = (id: string, s = store.get()) => s.mates.includes(id);
export const isFavTema = (key: string, s = store.get()) => s.temas.some((t) => t.key === key);

export function toggleFavMateria(id: string) {
  const l = store.get().materias;
  store.set({ materias: l.includes(id) ? l.filter((x) => x !== id) : [id, ...l] });
}
export function toggleFavMate(id: string) {
  const l = store.get().mates;
  store.set({ mates: l.includes(id) ? l.filter((x) => x !== id) : [id, ...l] });
}
export function toggleFavTema(t: FavTema) {
  const l = store.get().temas;
  store.set({ temas: l.some((x) => x.key === t.key) ? l.filter((x) => x.key !== t.key) : [t, ...l] });
}

// Cambia el título guardado de un tema favorito sin moverlo de lugar (p. ej. un resultado renombrado)
export function renombrarFavTema(key: string, titulo: string) {
  const l = store.get().temas;
  if (!l.some((x) => x.key === key && x.titulo !== titulo)) return;
  store.set({ temas: l.map((x) => (x.key === key ? { ...x, titulo } : x)) });
}

// Claves para reconocer la misma canción o artista venga de donde venga (búsqueda o letra guardada)
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();
export const cancionId = (title: string, artist: string) => `${norm(artist)}::${norm(title)}`;
export const artistaId = (name: string) => norm(name);

export function toggleFavCancion(c: FavCancion) {
  const l = store.get().canciones;
  store.set({ canciones: l.some((x) => x.id === c.id) ? l.filter((x) => x.id !== c.id) : [c, ...l] });
}
export function toggleFavArtista(a: FavArtista) {
  const l = store.get().artistas;
  store.set({ artistas: l.some((x) => x.id === a.id) ? l.filter((x) => x.id !== a.id) : [a, ...l] });
}
export function toggleFavPelicula(id: string) {
  const l = store.get().peliculas;
  store.set({ peliculas: l.includes(id) ? l.filter((x) => x !== id) : [id, ...l] });
}
