import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { materiaById, materiaImg } from '../../data/materias';
import { mateById, mateImg } from '../../data/mates';
import { addMovie, useMovies } from '../../data/peliculas';
import { loadSongs, songKey, inkFor } from '../../data/songs';
import { cancionId, toggleFavCancion, useFavoritos } from '../../data/favoritos';
import type { Tarjeta } from '../../data/social';
import { useBackHandler } from '../../lib/back';
import { CloseIcon, StarIcon } from '../Icons';

// Tarjeta compartida en un chat: letra, canción, película, materia o matemático. Las materias y los
// matemáticos son del catálogo de la app (los tiene todo el mundo): se dibujan con su portada o su
// foto. Lo demás trae su imagen de internet (portada o póster) y sus textos.

const ETIQUETA: Record<Tarjeta['tipo'], string> = { letra: 'Letra', cancion: 'Canción', pelicula: 'Película', materia: 'Materia', mate: 'Matemático' };

function Imagen({ t }: { t: Tarjeta }) {
  const [rota, setRota] = useState(false);
  if (t.tipo === 'mate') {
    const m = mateById(t.id);
    if (m) return <span className="face sc-t-face" style={{ '--c': m.color } as CSSProperties}><img src={mateImg(m)} alt="" loading="lazy" /></span>;
  }
  if (t.tipo === 'materia') {
    const m = materiaById(t.id);
    if (m) return <img className="sc-t-img" src={materiaImg(m)} alt="" loading="lazy" />;
  }
  if (t.imagen && !rota) return <img className={`sc-t-img${t.tipo === 'pelicula' ? ' poster' : ''}`} src={t.imagen} alt="" loading="lazy" onError={() => setRota(true)} />;
  return <i className={`sc-t-img ph-cover${t.tipo === 'pelicula' ? ' poster' : ''}`} />;
}

/** La tarjeta tal como se ve en una burbuja o en la vista previa de «Enviar a un amigo». */
export function TarjetaVista({ t, onOpen }: { t: Tarjeta; onOpen?: () => void }) {
  const tinte = t.tipo === 'letra' && t.color ? ({ '--t': t.color, '--ink': inkFor(t.color) } as CSSProperties) : undefined;
  const cuerpo = (
    <>
      <span className="sc-t-top">
        <Imagen t={t} />
        <span className="sc-t-txt">
          <small>{ETIQUETA[t.tipo]}</small>
          <b>{t.titulo}</b>
          {t.subtitulo && <span>{t.subtitulo}</span>}
        </span>
      </span>
      {t.extracto && <span className="sc-t-extracto">{t.extracto.split('\n').slice(0, 4).map((l, i) => <span key={i}>{l}</span>)}</span>}
    </>
  );
  return onOpen
    ? <button type="button" className={`sc-tarjeta tipo-${t.tipo}`} style={tinte} onClick={onOpen}>{cuerpo}</button>
    : <span className={`sc-tarjeta tipo-${t.tipo}`} style={tinte}>{cuerpo}</span>;
}

/**
 * Datos de una tarjeta que no se abre en otra página (letra, canción, o película que no está en
 * tu muro), con lo que se puede hacer con ella: verla en tus letras, marcarla como favorita o
 * añadir la película a «Por ver».
 */
export function TarjetaDetalle({ t, onClose, onVerLetras }: { t: Tarjeta; onClose: () => void; onVerLetras?: () => void }) {
  const [shown, setShown] = useState(false);
  const closing = useRef(false);
  const movies = useMovies();
  const fav = useFavoritos();
  useEffect(() => { const r = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(r); }, []);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    setTimeout(onClose, 250);
  };
  useBackHandler(true, close);

  const [titulo, artista] = [t.titulo, t.subtitulo];
  const tuya = (t.tipo === 'letra' || t.tipo === 'cancion') && loadSongs().some((s) => songKey(s) === songKey({ title: titulo, artist: artista }));
  const cid = cancionId(titulo, artista);
  const esFav = fav.canciones.some((c) => c.id === cid);
  const enMuro = t.tipo === 'pelicula' && movies.some((m) => m.id === t.id);
  const año = Number(/^(\d{4})/.exec(t.subtitulo)?.[1]) || null;

  return createPortal(
    <div className={shown ? 'sc-modal in' : 'sc-modal'} onClick={close}>
      <div className="sc-modal-card glass" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="icon-btn sc-modal-x" aria-label="Cerrar" onClick={close}><CloseIcon /></button>
        <TarjetaVista t={{ ...t, extracto: undefined }} />
        {t.extracto && (
          <div className="sc-letra" style={t.color ? ({ '--t': t.color, '--ink': inkFor(t.color) } as CSSProperties) : undefined}>
            {t.extracto.split('\n').map((l, i) => (l.trim() ? <p key={i}>{l}</p> : <i key={i} />))}
          </div>
        )}
        <div className="sc-modal-btns">
          {tuya && onVerLetras && <button type="button" className="chip" onClick={() => { close(); onVerLetras(); }}>Ver en tus letras</button>}
          {(t.tipo === 'letra' || t.tipo === 'cancion') && (
            <button type="button" className={esFav ? 'chip sc-fav on' : 'chip sc-fav'} aria-pressed={esFav}
              onClick={() => toggleFavCancion({ id: cid, title: titulo, artist: artista, cover: t.imagen ?? '' })}>
              <StarIcon filled={esFav} /> {esFav ? 'En tu música favorita' : 'Añadir a tu música favorita'}
            </button>
          )}
          {t.tipo === 'pelicula' && (enMuro
            ? <span className="muted">Ya está en tus películas.</span>
            : <button type="button" className="chip" onClick={() => addMovie({ id: t.id, title: titulo, year: año, cast: t.subtitulo.replace(/^\d{4}( · )?/, ''), poster: t.imagen ?? null, kind: 'movie' }, 'porver')}>
              Añadir a «Por ver»
            </button>)}
        </div>
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
