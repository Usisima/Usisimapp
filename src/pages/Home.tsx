import { useEffect, useRef, useState } from 'react';
import Avatar from '../components/Avatar';
import type { Tab } from '../components/BottomNav';
import { CameraIcon, ChevronIcon, PencilIcon, PlusIcon, StarIcon } from '../components/Icons';
import { mateById, type Mate } from '../data/mates';
import MateSquare from '../components/MateSquare';
import { photoFromFile, profileStore, settingsStore, useProfile, useRecent } from '../data/profile';
import type { CSSProperties } from 'react';
import type { Item } from '../data/mock';
import { loadSongs, saveSongs, type Song } from '../data/songs';
import { isVista, rateMovie, useMovies, type Movie, type MovieHit } from '../data/peliculas';
import Masonry from '../components/Masonry';
import MoviePoster from '../components/MoviePoster';
import MovieDetail from '../components/MovieDetail';
import MovieSearchSheet from '../components/MovieSearchSheet';
import MovieSuggestions from '../components/MovieSuggestions';
import AddSongSheet from '../components/AddSongSheet';
import SongDetail from '../components/SongDetail';
import { artistaId, toggleFavArtista, toggleFavCancion, useFavoritos, type FavArtista, type FavCancion, type FavTema } from '../data/favoritos';
import FavMusicSheet from '../components/FavMusicSheet';
import { useBackHandler } from '../lib/back';
import { createPortal } from 'react-dom';
import { useTemasRecientes } from '../data/temasRecientes';
import { BLOQUES, SEMESTRES, materiaById, materiaColor, materiaImg, useMateriasRecientes, useMaterias, type Materia } from '../data/materias';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

const chips = ['Todo', 'Favoritos', 'Canciones', 'Películas'] as const;
type Chip = typeof chips[number];

// Título de sección con «Ver todos ›» a la derecha, que lleva a la página donde están todos
function SectionHead({ title, onAll }: { title: string; onAll: () => void }) {
  return (
    <div className="sec-head">
      <h2>{title}</h2>
      <button type="button" className="see-all" onClick={onAll}>Ver todos <ChevronIcon /></button>
    </div>
  );
}

// Sin historial: materias del primer semestre y unas optativas al azar (sobre todo del Bloque I,
// el que toca primero), elegidas una vez por sesión; y los matemáticos más conocidos.
const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const RECOMENDADAS: Materia[] = [
  ...SEMESTRES[0].materias,
  ...shuffle(BLOQUES.find((b) => b.key === 'BI')?.materias ?? []).slice(0, 4),
  ...shuffle(BLOQUES.filter((b) => b.key !== 'BI').flatMap((b) => b.materias)).slice(0, 3),
];
const POPULARES: Mate[] = ['euler', 'gauss', 'newton', 'arquimedes', 'pitagoras', 'euclides', 'leibniz', 'riemann',
  'fermat', 'descartes', 'hipatia', 'noether', 'ramanujan', 'turing', 'galois', 'ada-lovelace', 'pascal', 'fibonacci']
  .map(mateById).filter((m): m is Mate => !!m);
const OBLIGATORIAS = SEMESTRES.reduce((n, s) => n + s.materias.length, 0);

// Carrusel de materias: la portada sola (sobre el tinte de su color) y el nombre debajo; estrella si es favorita
function MateriaCarousel({ title, list, onAll, onOpen }: { title: string; list: Materia[]; onAll?: () => void; onOpen: (m: Materia) => void }) {
  const { covers, custom } = useMaterias();
  const favs = useFavoritos().materias;
  return (
    <section>
      {onAll ? <SectionHead title={title} onAll={onAll} /> : <h2 className="fav-h">{title}</h2>}
      <div className="carousel materias-recent">
        {list.map((m) => {
          const c = materiaColor(m, covers, custom);
          return (
            <button key={m.id} className="materia-rec" onClick={() => onOpen(m)}
              style={{ '--c': c, '--c-rgb': rgb(c) } as CSSProperties}>
              <img src={materiaImg(m, covers, custom)} alt="" decoding="async" />
              {favs.includes(m.id) && <i className="home-star"><StarIcon filled /></i>}
              <strong>{m.name}</strong>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// Carrusel de matemáticos con su portada circular
function MatesCarousel({ title, list, onAll, onOpen }: { title: string; list: Mate[]; onAll?: () => void; onOpen: (m: Mate) => void }) {
  return (
    <section>
      {onAll ? <SectionHead title={title} onAll={onAll} /> : <h2 className="fav-h">{title}</h2>}
      <div className="carousel mates-recent">
        {list.map((m) => <MateSquare key={m.id} mate={m} onClick={() => onOpen(m)} />)}
      </div>
    </section>
  );
}

// Tarjeta de perfil de Inicio (como la de Letras, más grande): foto, nombre y un resumen; «Perfil
// completo» lleva al perfil. Nombre y foto solo se ponen aquí la primera vez (mientras sigan sin
// definir); después se cambian en Ajustes.
function ProfilePill({ onOpen }: { onOpen: () => void }) {
  const { name, photo } = useProfile();
  const { added } = useMaterias();
  const fav = useFavoritos();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const sinNombre = name === 'Usuario';
  const nFav = fav.materias.length + fav.temas.length + fav.mates.length;
  const nMat = OBLIGATORIAS + added.length;
  const nPel = useMovies().length;

  const save = () => {
    if (draft.trim()) profileStore.set({ name: draft.trim() });
    setEditing(false);
  };
  const pick = async (f?: File) => {
    if (f) try { profileStore.set({ photo: await photoFromFile(f) }); } catch { /* imagen no válida: se queda la inicial */ }
  };

  return (
    <div className="home-pill glass">
      <button className="avatar hp-photo" onClick={photo ? onOpen : () => fileRef.current?.click()}
        aria-label={photo ? 'Abrir perfil' : 'Elegir foto de perfil'}>
        {photo ? <img src={photo} alt="" /> : (name.trim()[0] || 'U').toUpperCase()}
        {!photo && <i className="hp-cam"><CameraIcon /></i>}
      </button>
      {!photo && <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />}
      <div className="hp-text">
        {editing ? (
          <form className="hp-edit" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <input autoFocus value={draft} maxLength={30} placeholder="¿Cómo te llamas?"
              onChange={(e) => setDraft(e.target.value)} onBlur={save} />
          </form>
        ) : sinNombre ? (
          <button className="hp-name" onClick={() => { setDraft(''); setEditing(true); }}>
            <span className="hp-ask">Pon tu nombre</span><PencilIcon />
          </button>
        ) : (
          <strong className="hp-name">{name}</strong>
        )}
        <small>{nMat} materias · {nFav} {nFav === 1 ? 'favorito' : 'favoritos'} · {nPel} {nPel === 1 ? 'película' : 'películas'}</small>
        <button className="chip hp-full" onClick={onOpen}>Perfil completo <ChevronIcon /></button>
      </div>
    </div>
  );
}

// Carga por tandas: muestra «step» elementos y añade otros tantos cuando el centinela del final
// entra en pantalla, hasta mostrarlos todos
function useTandas(total: number, step: number) {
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

// Canciones guardadas con su vista ampliada (abrir la pasa al reproductor; desde ahí se borra)
function useSongs(onSelect?: (i: Item) => void) {
  const [songs, setSongs] = useState<Song[]>(loadSongs);
  const [detail, setDetail] = useState<{ song: Song; el: HTMLElement } | null>(null);
  const update = (list: Song[]) => { saveSongs(list); setSongs(list); };
  const open = (song: Song, el: HTMLElement) => {
    if (detail) return;
    setDetail({ song, el });
    onSelect?.({ id: song.id, title: song.title, subtitle: song.artist, color: song.color });
  };
  const sheet = detail && (
    <SongDetail song={detail.song} src={detail.el} onClose={() => setDetail(null)}
      onDelete={(id) => { setDetail(null); update(songs.filter((x) => x.id !== id)); }} />
  );
  return { songs, update, open, sheet };
}

// Título de sección sin «Ver todos», con una acción opcional a la derecha
function Head({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="sec-head home-wall-head"><h2>{title}</h2>{children}</div>;
}

// Fila de canciones favoritas: portada cuadrada, título y artista
function FavSongRow({ list, onOpen }: { list: FavCancion[]; onOpen: (c: FavCancion) => void }) {
  return (
    <div className="carousel home-favsongs">
      {list.map((c) => (
        <button key={c.id} className="home-favsong" onClick={() => onOpen(c)}>
          {c.cover ? <img src={c.cover} alt="" decoding="async" /> : <i />}
          <strong>{c.title}</strong>
          <span>{c.artist}</span>
        </button>
      ))}
    </div>
  );
}

// Fila de artistas favoritos: foto circular y nombre; «on» marca el que filtra el muro
function ArtistRow({ list, on, onOpen }: { list: FavArtista[]; on?: string | null; onOpen: (a: FavArtista) => void }) {
  return (
    <div className="carousel home-artists">
      {list.map((a) => (
        <button key={a.id} className={on === a.id ? 'home-artist on' : 'home-artist'} onClick={() => onOpen(a)}>
          {a.image ? <img src={a.image} alt="" decoding="async" /> : <i>{a.name.trim()[0]?.toUpperCase()}</i>}
          <strong>{a.name}</strong>
        </button>
      ))}
    </div>
  );
}

// Vista pequeña de una canción o artista favorito: imagen, nombre y «Quitar de favoritos» (con
// confirmación); al artista se le puede pedir ver sus letras guardadas
function FavMusicDetail({ item, onClose, onLetras }: { item: FavCancion | FavArtista; onClose: () => void; onLetras?: () => void }) {
  const [shown, setShown] = useState(false);
  const [asking, setAsking] = useState(false);
  const cancion = 'title' in item;
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  const close = () => { setShown(false); setTimeout(onClose, 250); };
  useBackHandler(true, () => (asking ? setAsking(false) : close()));
  const img = cancion ? item.cover : item.image;
  return createPortal(
    <div className={shown ? 'mv-detail in' : 'mv-detail'} onClick={close}>
      <div className={cancion ? 'mv-detail-card fm-detail' : 'mv-detail-card fm-detail fm-round'} onClick={(e) => e.stopPropagation()}>
        {img ? <img src={img} alt="" /> : <i />}
        <b>{cancion ? item.title : item.name}</b>
        <small>{cancion ? item.artist : 'Artista favorito'}</small>
        {asking ? (
          <span className="mv-detail-btns">
            <button className="chip" onClick={() => setAsking(false)}>Cancelar</button>
            <button className="chip danger" onClick={() => { if (cancion) toggleFavCancion(item); else toggleFavArtista(item); close(); }}>Quitar</button>
          </span>
        ) : (
          <span className="mv-detail-btns">
            {onLetras && <button className="chip" onClick={() => { onLetras(); close(); }}>Ver sus letras</button>}
            <button className="chip" onClick={() => setAsking(true)}>Quitar de favoritos</button>
          </span>
        )}
      </div>
    </div>,
    document.querySelector('.app')!,
  );
}

// Pestaña Canciones: artistas y canciones favoritos (cada uno con «+» para buscar y marcar otros)
// y el muro entero de letras con «+»
function HomeSongs({ onSelect }: { onSelect?: (i: Item) => void }) {
  const { songs, update, open, sheet } = useSongs(onSelect);
  const fav = useFavoritos();
  const [adding, setAdding] = useState(false);
  const [buscar, setBuscar] = useState<'cancion' | 'artista' | null>(null);
  const [ver, setVer] = useState<FavCancion | FavArtista | null>(null);
  const [artista, setArtista] = useState<FavArtista | null>(null);
  const wall = artista ? songs.filter((s) => artistaId(s.artist) === artista.id) : songs;
  const { n, sentinel } = useTandas(wall.length, 12);
  const letrasDe = (a: FavArtista) => songs.some((s) => artistaId(s.artist) === a.id);
  const addBtn = (k: 'cancion' | 'artista', label: string) =>
    <button className="icon-btn" aria-label={label} onClick={() => setBuscar(k)}><PlusIcon /></button>;

  return (
    <>
      <section>
        <Head title="Artistas favoritos">{addBtn('artista', 'Añadir artista favorito')}</Head>
        {fav.artistas.length ? <ArtistRow list={fav.artistas} on={artista?.id} onOpen={setVer} />
          : <p className="quick-hint">Toca + para buscar a tus artistas favoritos.</p>}
      </section>
      <section>
        <Head title="Canciones favoritas">{addBtn('cancion', 'Añadir canción favorita')}</Head>
        {fav.canciones.length ? <FavSongRow list={fav.canciones} onOpen={setVer} />
          : <p className="quick-hint">Toca + para buscar tus canciones favoritas.</p>}
      </section>
      <section>
        <Head title={artista ? `Letras de ${artista.name}` : 'Tus letras'}>
          {artista
            ? <button type="button" className="see-all" onClick={() => setArtista(null)}>Ver todas</button>
            : <button className="icon-btn" aria-label="Añadir canción" onClick={() => setAdding(true)}><PlusIcon /></button>}
        </Head>
        {wall.length ? <><Masonry songs={wall.slice(0, n)} onCard={open} />{sentinel}</> : (
          <div className="songs-empty">
            <b>Todavía no hay letras</b>
            <span>Pulsa <i>+</i> para añadir la primera: busca una canción y elige sus versos.</span>
          </div>
        )}
      </section>
      {adding && <AddSongSheet onClose={() => setAdding(false)} onSave={(s) => update([s, ...songs])} />}
      {buscar && <FavMusicSheet kind={buscar} onClose={() => setBuscar(null)} />}
      {ver && <FavMusicDetail item={ver} onClose={() => setVer(null)}
        onLetras={!('title' in ver) && letrasDe(ver) ? () => setArtista(ver) : undefined} />}
      {sheet}
    </>
  );
}

// Fila deslizable de pósters (tocar abre la vista ampliada)
function MovieRow({ list, porver, onOpen }: { list: Movie[]; porver?: boolean; onOpen: (id: string) => void }) {
  return (
    <div className={porver ? 'mv-row mv-porver' : 'mv-row'}>
      {list.map((m) => <MoviePoster key={m.id} movie={m} onOpen={() => onOpen(m.id)} onRate={(x) => rateMovie(m.id, x)} />)}
    </div>
  );
}

// Pestaña Películas: favoritas, Por ver, sugerencias para ver después y el muro de Vistas; «+» busca y añade
function HomeMovies() {
  const movies = useMovies();
  const favIds = useFavoritos().peliculas;
  const [adding, setAdding] = useState(false);
  const [pick, setPick] = useState<MovieHit | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const favs = favIds.map((id) => movies.find((m) => m.id === id)).filter((m): m is Movie => !!m);
  const porver = movies.filter((m) => !isVista(m));
  const vistas = movies.filter(isVista);
  const { n, sentinel } = useTandas(vistas.length, 18);

  return (
    <>
      {movies.length > 0 && (
        <section>
          <Head title="Películas favoritas" />
          {favs.length ? <MovieRow list={favs} onOpen={setOpen} />
            : <p className="quick-hint">Abre una película y toca ★ para tenerla aquí.</p>}
        </section>
      )}
      {movies.length > 0 && (
        <section>
          <Head title="Por ver" />
          {porver.length ? <MovieRow list={porver} porver onOpen={setOpen} />
            : <p className="quick-hint">Nada en Por ver. Guarda aquí las que quieras ver.</p>}
        </section>
      )}
      <MovieSuggestions onPick={setPick} />
      <section>
        <Head title="Vistas">
          <button className="icon-btn" aria-label="Añadir película" onClick={() => setAdding(true)}><PlusIcon /></button>
        </Head>
        {vistas.length ? (
          <>
            <div className="mv-wall">
              {vistas.slice(0, n).map((m) => <MoviePoster key={m.id} movie={m} onOpen={() => setOpen(m.id)} onRate={(x) => rateMovie(m.id, x)} />)}
            </div>
            {sentinel}
          </>
        ) : movies.length ? <p className="quick-hint">Aún no marcas ninguna como vista.</p> : (
          <div className="songs-empty">
            <b>Todavía no hay películas</b>
            <span>Pulsa <i>+</i> para añadir la primera: búscala y dale estrellas, o guárdala para ver después.</span>
          </div>
        )}
      </section>
      {(adding || pick) && <MovieSearchSheet initial={pick ?? undefined} onClose={() => { setAdding(false); setPick(null); }} />}
      {open && <MovieDetail id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

// Final de la pestaña Favoritos: artistas, canciones y películas favoritos (si hay)
function FavExtras() {
  const movies = useMovies();
  const fav = useFavoritos();
  const [mv, setMv] = useState<string | null>(null);
  const [ver, setVer] = useState<FavCancion | FavArtista | null>(null);
  const favMovies = fav.peliculas.map((id) => movies.find((m) => m.id === id)).filter((m): m is Movie => !!m);
  return (
    <>
      {fav.artistas.length > 0 && <section><h2 className="fav-h">Artistas</h2><ArtistRow list={fav.artistas} onOpen={setVer} /></section>}
      {fav.canciones.length > 0 && <section><h2 className="fav-h">Canciones</h2><FavSongRow list={fav.canciones} onOpen={setVer} /></section>}
      {favMovies.length > 0 && <section><h2 className="fav-h">Películas</h2><MovieRow list={favMovies} onOpen={setMv} /></section>}
      {ver && <FavMusicDetail item={ver} onClose={() => setVer(null)} />}
      {mv && <MovieDetail id={mv} onClose={() => setMv(null)} />}
    </>
  );
}

export default function Home({ onSelect, onNavigate, onOpenMate, onOpenMateria }: {
  onSelect?: (i: Item) => void; onNavigate: (t: Tab) => void; onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia, temaId?: string) => void;
}) {
  const [chip, setChip] = useState<Chip>('Todo');
  const [anim, setAnim] = useState(''); // clase de la animación al cambiar de pestaña
  // La pestaña de más a la derecha entra por la derecha; de vuelta, por la izquierda (sin animación si está desactivada)
  const pickChip = (c: Chip) => {
    if (c === chip) return;
    const still = !settingsStore.get().tabAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
    setAnim(still ? '' : chips.indexOf(c) > chips.indexOf(chip) ? ' fwd' : ' back');
    setChip(c);
  };
  const { name } = useProfile();
  const { covers, custom } = useMaterias();
  const fav = useFavoritos();
  const temasRec = useTemasRecientes().slice(0, 6);
  const recientes = useRecent().map(mateById).filter((m): m is Mate => !!m);
  const materiasRec = useMateriasRecientes().map(materiaById).filter((m): m is Materia => !!m);
  const matProps = { onAll: () => onNavigate('library'), onOpen: (m: Materia) => onOpenMateria(m) };
  const mateProps = { onAll: () => onNavigate('search'), onOpen: onOpenMate };

  const favMaterias = fav.materias.map(materiaById).filter((m): m is Materia => !!m);
  const favMates = fav.mates.map(mateById).filter((m): m is Mate => !!m);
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

  return (
    <div className="page home">
      <header className="home-header">
        <Avatar />
        <div className="chips">
          {chips.map((c) => (
            <button key={c} className={c === chip ? 'chip active' : 'chip'} onClick={(e) => { pickChip(c); e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); }}>{c}</button>
          ))}
        </div>
      </header>

      <div key={chip} className={`home-tab${anim}`}>
      {chip === 'Favoritos' ? (
        <div className="home-favs">
          {favMaterias.length + fav.temas.length + favMates.length + fav.canciones.length + fav.artistas.length + fav.peliculas.length === 0 && (
            <p className="empty">Aún no tienes favoritos. Toca la estrella en una materia, un tema, un matemático, una canción o una película para guardarlo aquí.</p>
          )}
          {favMaterias.length > 0 && <MateriaCarousel title="Materias" list={favMaterias} onOpen={(m) => onOpenMateria(m)} />}
          {fav.temas.length > 0 && (
            <section>
              <h2 className="fav-h">Temas</h2>
              <div className="fav-temas">
                {fav.temas.map((t) => (
                  <button key={t.key} className="fav-tema glass" onClick={() => openTema(t)}
                    style={{ '--c': temaColor(t) } as CSSProperties}>
                    <i className="home-star"><StarIcon filled /></i>
                    <span><strong>{t.titulo}</strong>{t.sub && <small>{t.sub}</small>}</span>
                    <ChevronIcon />
                  </button>
                ))}
              </div>
            </section>
          )}
          {favMates.length > 0 && <MatesCarousel title="Matemáticos" list={favMates} onOpen={onOpenMate} />}
          <FavExtras />
        </div>
      ) : chip === 'Canciones' ? (
        <HomeSongs onSelect={onSelect} />
      ) : chip === 'Películas' ? (
        <HomeMovies />
      ) : (
        <>
          <h1 className="greeting">Bienvenido/a, {name}</h1>
          <ProfilePill onOpen={() => onNavigate('profile')} />

          {/* Resultados leídos hace poco: tocar uno abre su materia en ese resultado */}
          <h2 className="fav-h">Seguir leyendo</h2>
          {temasRec.length > 0 ? (
            <div className="quick-grid">
              {temasRec.map((t) => {
                const m = materiaById(t.materiaId);
                if (!m) return null;
                return (
                  <button key={`${t.materiaId}:${t.temaId}`} className="quick" onClick={() => onOpenMateria(m, t.temaId)}
                    style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
                    <img className="cover xs quick-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" />
                    <span>{t.titulo}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="quick-hint">Los resultados que leas de tus materias aparecerán aquí.</p>
          )}

          {/* Con historial, arriba van tus recientes; sin él, las recomendadas y los populares. Cuando ya
              hay recientes, recomendadas y populares bajan al final de la página. */}
          {materiasRec.length > 0
            ? <MateriaCarousel title="Materias recientes" list={materiasRec} {...matProps} />
            : <MateriaCarousel title="Materias recomendadas" list={RECOMENDADAS} {...matProps} />}
          {recientes.length > 0
            ? <MatesCarousel title="Recientes" list={recientes} {...mateProps} />
            : <MatesCarousel title="Matemáticos populares" list={POPULARES} {...mateProps} />}

          {materiasRec.length > 0 && <MateriaCarousel title="Materias recomendadas" list={RECOMENDADAS} {...matProps} />}
          {recientes.length > 0 && <MatesCarousel title="Matemáticos populares" list={POPULARES} {...mateProps} />}
        </>
      )}
      </div>
    </div>
  );
}
