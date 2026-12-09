import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronIcon, StarIcon } from '../../components/Icons';
import MateSquare from '../../components/MateSquare';
import MoviePoster from '../../components/MoviePoster';
import { BotonesArtista, BotonesCancion } from '../../components/MusicaGustos';
import { toggleFavArtista, toggleFavCancion, toggleFavMate, toggleFavMateria, useFavoritos, type FavArtista, type FavCancion } from '../../data/favoritos';
import { materiaColor, materiaImg, useMaterias, type Materia } from '../../data/materias';
import type { Mate } from '../../data/mates';
import { rateMovie, type Movie } from '../../data/peliculas';
import { useBackHandler } from '../../lib/back';

// Piezas que comparten varias pestañas de Inicio: títulos de sección, carruseles, filas de música
// y películas, la vista pequeña de un favorito y la carga por tandas de los muros.

/** «#rrggbb» → «r, g, b», para usarlo dentro de rgba(var(--c-rgb), …). */
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

/** Para filtrar los ids que ya no existen: `ids.map(byId).filter(existe)`. */
export const existe = <T,>(x: T | undefined | null): x is T => x != null;

// Título de sección con «Ver todos ›» a la derecha, que lleva a la página donde están todos
export function SectionHead({ title, onAll }: { title: string; onAll: () => void }) {
  return (
    <div className="sec-head">
      <h2>{title}</h2>
      <button type="button" className="see-all" onClick={onAll}>Ver todos <ChevronIcon /></button>
    </div>
  );
}

// Título de sección sin «Ver todos», con una acción opcional a la derecha (el «+» de los muros)
export function Head({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="sec-head home-wall-head"><h2>{title}</h2>{children}</div>;
}

// Carga por tandas: muestra «step» elementos y añade otros tantos cuando el centinela del final
// entra en pantalla, hasta mostrarlos todos
export function useTandas(total: number, step: number) {
  const [n, setN] = useState(step);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || n >= total) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setN((x) => x + step); }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [n, total, step]);
  return { n, sentinel: n < total ? <div ref={ref} className="home-sentinel" /> : null };
}

interface CarouselProps<T> { title: string; list: T[]; onAll?: () => void; onOpen: (x: T) => void; quitable?: boolean }

// Estrella de favorito que se puede tocar (pestaña Favoritos): pide confirmar en el globo antes de quitarlo
function StarBtn({ label, onQuitar }: { label: string; onQuitar: (el: HTMLElement) => void }) {
  return (
    <button type="button" className="home-star home-star-btn" aria-label={`Quitar ${label} de favoritos`}
      onClick={(e: MouseEvent<HTMLButtonElement>) => { e.stopPropagation(); onQuitar(e.currentTarget); }}>
      <StarIcon filled />
    </button>
  );
}

// Carrusel de materias: la portada sola (sobre el tinte de su color) y el nombre debajo; estrella si es favorita.
// Con «onAll» el título lleva «Ver todos»; con «quitable» la estrella se toca para quitarla de favoritos
export function MateriaCarousel({ title, list, onAll, onOpen, quitable }: CarouselProps<Materia>) {
  const { covers, custom } = useMaterias();
  const favs = useFavoritos().materias;
  const { pedir, globo } = useConfirmarQuitar();
  return (
    <section>
      {onAll ? <SectionHead title={title} onAll={onAll} /> : <h2 className="fav-h">{title}</h2>}
      <div className="carousel materias-recent">
        {list.map((m) => {
          const c = materiaColor(m, covers, custom);
          const fav = favs.includes(m.id);
          return (
            <div key={m.id} className="materia-rec-wrap" style={{ '--c': c, '--c-rgb': rgb(c) } as CSSProperties}>
              <button type="button" className="materia-rec" onClick={() => onOpen(m)}>
                <img src={materiaImg(m, covers, custom)} alt="" decoding="async" />
                {fav && !quitable && <i className="home-star"><StarIcon filled /></i>}
                <strong>{m.name}</strong>
              </button>
              {fav && quitable && <StarBtn label={m.name} onQuitar={(el) => pedir(el, () => toggleFavMateria(m.id))} />}
            </div>
          );
        })}
      </div>
      {globo}
    </section>
  );
}

// Carrusel de matemáticos con su portada circular
export function MatesCarousel({ title, list, onAll, onOpen, quitable }: CarouselProps<Mate>) {
  const favs = useFavoritos().mates;
  const { pedir, globo } = useConfirmarQuitar();
  return (
    <section>
      {onAll ? <SectionHead title={title} onAll={onAll} /> : <h2 className="fav-h">{title}</h2>}
      <div className="carousel mates-recent">
        {list.map((m) => quitable ? (
          <div key={m.id} className="mate-sq-wrap" style={{ '--c': m.color } as CSSProperties}>
            <MateSquare mate={m} star={false} onClick={() => onOpen(m)} />
            {favs.includes(m.id) && <StarBtn label={m.name} onQuitar={(el) => pedir(el, () => toggleFavMate(m.id))} />}
          </div>
        ) : <MateSquare key={m.id} mate={m} onClick={() => onOpen(m)} />)}
      </div>
      {globo}
    </section>
  );
}

// Globo «¿Quitar de favoritos?» como el del reproductor (clases .mini-confirm* de base.css), junto al
// botón que lo pidió. Se cierra con «atrás», tocando fuera o al desplazar. pedir(el, quitar) lo abre
// sobre el elemento; si se pide otra vez desde el mismo botón, se cierra.
export function useConfirmarQuitar() {
  const [ask, setAsk] = useState<{ el: HTMLElement; quitar: () => void } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useBackHandler(!!ask, () => setAsk(null));
  useEffect(() => {
    if (!ask) return;
    const fuera = (e: Event) => { const t = e.target as Node; if (!ref.current?.contains(t) && !ask.el.contains(t)) setAsk(null); };
    const scroll = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setAsk(null); };
    document.addEventListener('pointerdown', fuera, true);
    document.addEventListener('scroll', scroll, true);
    return () => { document.removeEventListener('pointerdown', fuera, true); document.removeEventListener('scroll', scroll, true); };
  }, [ask]);
  // Encima del botón (debajo si no cabe arriba), alineado a su borde derecho sin salirse de la app
  useLayoutEffect(() => {
    const g = ref.current, app = g?.offsetParent;
    if (!g || !ask || !app) return;
    const a = app.getBoundingClientRect(), r = ask.el.getBoundingClientRect();
    const left = Math.min(Math.max(8, r.right - a.left - g.offsetWidth + 6), a.width - g.offsetWidth - 8);
    let top = r.top - a.top - g.offsetHeight - 8;
    if (top < 8) top = r.bottom - a.top + 8;
    g.style.left = `${left}px`; g.style.top = `${top}px`;
  }, [ask]);
  const pedir = (el: HTMLElement, quitar: () => void) => setAsk((a) => (a?.el === el ? null : { el, quitar }));
  const globo = ask && createPortal(
    <div ref={ref} className="mini-confirm glass home-confirm" role="dialog" aria-label="¿Quitar de favoritos?"
      onClick={(e) => e.stopPropagation()}>
      <span>¿Quitar de favoritos?</span>
      <button type="button" className="mini-confirm-cancel" onClick={() => setAsk(null)}>Cancelar</button>
      <button type="button" className="mini-confirm-ok" onClick={() => { ask.quitar(); setAsk(null); }}>Quitar</button>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
  return { pedir, globo, abierto: !!ask };
}

// Fila de canciones favoritas: portada cuadrada, título y artista
export function FavSongRow({ list, onOpen }: { list: FavCancion[]; onOpen: (c: FavCancion) => void }) {
  return (
    <div className="carousel home-favsongs">
      {list.map((c) => (
        <button key={c.id} type="button" className="home-favsong" onClick={() => onOpen(c)}>
          {c.cover ? <img src={c.cover} alt="" loading="lazy" decoding="async" /> : <i />}
          <strong>{c.title}</strong>
          <span>{c.artist}</span>
        </button>
      ))}
    </div>
  );
}

// Fila de artistas favoritos: foto circular y nombre; «on» marca el que filtra el muro de letras
export function ArtistRow({ list, on, onOpen }: { list: FavArtista[]; on?: string | null; onOpen: (a: FavArtista) => void }) {
  return (
    <div className="carousel home-artists">
      {list.map((a) => (
        <button key={a.id} type="button" className={on === a.id ? 'home-artist on' : 'home-artist'} onClick={() => onOpen(a)}
          aria-pressed={on ? on === a.id : undefined}>
          {a.image ? <img src={a.image} alt="" loading="lazy" decoding="async" /> : <i>{a.name.trim()[0]?.toUpperCase()}</i>}
          <strong>{a.name}</strong>
        </button>
      ))}
    </div>
  );
}

// Fila deslizable de pósters (tocar abre la vista ampliada)
export function MovieRow({ list, porver, onOpen }: { list: Movie[]; porver?: boolean; onOpen: (id: string) => void }) {
  return (
    <div className={porver ? 'mv-row mv-porver' : 'mv-row'}>
      {list.map((m) => <MoviePoster key={m.id} movie={m} onOpen={() => onOpen(m.id)} onRate={(x) => rateMovie(m.id, x)} />)}
    </div>
  );
}

// Vista pequeña de una canción o artista favorito: imagen, nombre, sus marcas (♥ Me gusta / Seguir y
// ★ favorito, de MusicaGustos) y «Quitar de favoritos». Quitar la ★ (con su botón o con el chip) pide
// confirmar en el globo, como el reproductor; al artista se le puede pedir ver sus letras guardadas
export function FavMusicDetail({ item, onClose, onLetras }: { item: FavCancion | FavArtista; onClose: () => void; onLetras?: () => void }) {
  const [shown, setShown] = useState(false);
  const closing = useRef<number>(0);
  const cancion = 'title' in item;
  const { pedir, globo, abierto } = useConfirmarQuitar();
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => { cancelAnimationFrame(raf); clearTimeout(closing.current); };
  }, []);
  // Se cierra una sola vez aunque se toque varias veces mientras se desvanece
  const close = () => {
    if (closing.current) return;
    setShown(false);
    closing.current = window.setTimeout(onClose, 250);
  };
  useBackHandler(true, close); // con el globo abierto, «atrás» cierra primero el globo (capa más reciente)
  const img = cancion ? item.cover : item.image;
  const quitar = () => {
    if (cancion) toggleFavCancion(item); else toggleFavArtista(item);
    close();
  };
  return createPortal(
    <div className={shown ? 'mv-detail in' : 'mv-detail'} onClick={() => { if (!abierto) close(); }}>
      <div className={cancion ? 'mv-detail-card fm-detail' : 'mv-detail-card fm-detail fm-round'} onClick={(e) => e.stopPropagation()}>
        {img ? <img src={img} alt="" /> : <i />}
        <b>{cancion ? item.title : item.name}</b>
        <small>{cancion ? item.artist : 'Artista favorito'}</small>
        {/* La ★ encendida no se apaga directo: se intercepta su toque (fase de captura) y pide confirmar */}
        <span className="mv-detail-btns fm-gustos" onClickCapture={(e) => {
          const star = (e.target as Element).closest?.('.mu-fav.on');
          if (!star) return;
          e.stopPropagation();
          pedir(star as HTMLElement, quitar);
        }}>
          {cancion ? <BotonesCancion c={item} etiquetas className="chip mu-btn" /> : <BotonesArtista a={item} etiquetas className="chip mu-btn" />}
        </span>
        <span className="mv-detail-btns">
          {onLetras && <button type="button" className="chip" onClick={() => { onLetras(); close(); }}>Ver sus letras</button>}
          <button type="button" className="chip" onClick={(e) => pedir(e.currentTarget, quitar)}>Quitar de favoritos</button>
        </span>
        {globo}
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
