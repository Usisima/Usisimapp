import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import LyricCard from './LyricCard';
import type { Song } from '../data/songs';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import { artistaId, cancionId } from '../data/favoritos';
import { BotonesArtista, BotonesCancion } from './MusicaGustos';
import { PinIcon } from './iconosMusica';
import { CloseIcon } from './Icons';
import CompartirBoton from './social/CompartirBoton';

const EASE = 'cubic-bezier(.2,.8,.2,1)';
const DUR = 420;

// Vista grande de una tarjeta del muro. Para que sea fluida:
// - La copia tiene exactamente el ancho de la tarjeta del muro (mismas líneas, mismos redondeos)
//   y se agranda con zoom; el navegador la rasteriza a la escala máxima de la animación.
// - El fondo desenfocado tiene el radio fijo; solo se anima su opacidad, al mismo ritmo que la
//   tarjeta, así al volver termina a la vez y no da tirones.
// Se cierra con «atrás», con la ✕, tocando fuera o arrastrando la tarjeta hacia arriba o abajo.
// Abajo: la canción (♥ me gusta, ★ favorita), su artista (seguir, ★ favorito), fijar arriba del muro
// (solo si se pasa `onPin`), enviar y borrar.
export default function SongDetail({ song, src, onClose, onDelete, onPin }: {
  song: Song;
  src: HTMLElement;
  onClose: () => void;
  onDelete: (id: string) => void;
  onPin?: (id: string) => void;
}) {
  const lbRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  // w: ancho exacto de la tarjeta del muro; (L, T, K): posición y zoom de la vista ampliada
  const geo = useRef({ w: 0, h: 0, L: 0, T: 0, K: 1, ox: 0, oy: 0 });
  const closing = useRef(false);
  const [shown, setShown] = useState(false);
  const [asking, setAsking] = useState(false);
  // Se guardan como entradas sueltas (como las de la búsqueda); el artista toma la portada como imagen
  const cancion = { id: cancionId(song.title, song.artist), title: song.title, artist: song.artist, cover: song.cover };
  const artista = { id: artistaId(song.artist), name: song.artist, image: song.cover };

  // Rectángulo de la tarjeta del muro sin el encogido de :active (se mide el layout, no el transform)
  const srcRect = () => {
    const r = src.getBoundingClientRect(), cs = getComputedStyle(src);
    const w = parseFloat(cs.width), h = parseFloat(cs.height);
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, w, h };
  };
  // Transform que coloca la copia sobre un punto de pantalla (x, y) con un zoom
  const at = (x: number, y: number, k: number) => {
    const g = geo.current;
    return `translate(${x - g.ox}px, ${y - g.oy}px) scale(${k})`;
  };
  const openT = (dy = 0) => {
    const g = geo.current;
    return at(g.ox + g.L, g.oy + g.T + dy, g.K);
  };

  useLayoutEffect(() => {
    const lb = lbRef.current!, card = cardRef.current!;
    const box = lb.getBoundingClientRect();
    const from = srcRect();
    const K = Math.min((box.width - 40) / from.w, (box.height * 0.6) / from.h, 2.6);
    const W = from.w * K, H = from.h * K;
    geo.current = {
      w: from.w, h: from.h, K,
      L: (box.width - W) / 2, T: Math.max(70, (box.height - H) / 2 - 60), // más arriba: debajo van tres filas de botones
      ox: box.left, oy: box.top,
    };
    // La copia es la MISMA tarjeta del muro (mismo ancho, mismo acomodo de líneas) y solo se
    // agranda con zoom: al cerrar vuelve a ser idéntica, sin que nada se reacomode.
    // Primero se dibuja invisible ya agrandada (con will-change el navegador conserva ese dibujo
    // nítido); dos cuadros después arranca la animación, que solo mueve esa imagen en la GPU.
    Object.assign(card.style, {
      position: 'absolute', left: '0', top: '0', width: `${from.w}px`, margin: '0',
      transformOrigin: '0 0', transform: openT(), opacity: '0',
    });
    const scrim = scrimRef.current!;
    scrim.style.opacity = '0';
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        if (closing.current) return;
        const b = srcRect();
        card.style.opacity = '';
        scrim.style.opacity = '';
        src.style.visibility = 'hidden';
        setShown(true);
        card.animate([{ transform: at(b.left, b.top, 1) }, { transform: openT() }], { duration: DUR, easing: EASE });
        scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR, easing: 'ease-out', fill: 'forwards' });
      });
    });
    return () => { cancelAnimationFrame(raf); src.style.visibility = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fadeScrim = (duration: number) => {
    const s = scrimRef.current!;
    const from = getComputedStyle(s).opacity;
    s.getAnimations().forEach((a) => a.cancel());
    s.style.opacity = '';
    return s.animate([{ opacity: from }, { opacity: 0 }], { duration, easing: 'ease-out', fill: 'forwards' });
  };

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    const card = cardRef.current!;
    const cur = card.style.transform; // por si venía arrastrada
    const dur = DUR * 0.85;
    fadeScrim(dur);
    const anim = src.isConnected
      ? (() => { const b = srcRect(); return card.animate([{ transform: cur }, { transform: at(b.left, b.top, 1) }], { duration: dur, easing: EASE, fill: 'forwards' }); })()
      : card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    // Relevo con la tarjeta del muro: la copia (idéntica) pierde su sombra exterior y se funde
    // encima de la del muro, para que no se note el cambio de nitidez del texto.
    anim.finished.then(() => {
      src.style.visibility = '';
      if (!src.isConnected) { onClose(); return; }
      card.classList.add('ghost');
      card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out', fill: 'forwards' })
        .finished.then(onClose);
    });
  };

  useBackHandler(true, close);
  useDrag(lbRef, {
    axis: 'y',
    onMove: (d) => {
      if (closing.current) return;
      cardRef.current!.style.transform = openT(d);
      scrimRef.current!.style.opacity = String(Math.max(0, 1 - Math.abs(d) / 320));
    },
    onEnd: (d, v) => {
      if (closing.current) return;
      if (Math.abs(d) > 110 || Math.abs(v) > 0.6) { close(); return; }
      const card = cardRef.current!, scrim = scrimRef.current!;
      const cur = card.style.transform, op = scrim.style.opacity;
      card.style.transform = openT();
      scrim.style.opacity = '';
      card.animate([{ transform: cur }, { transform: openT() }], { duration: 220, easing: EASE });
      scrim.animate([{ opacity: op }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    },
  });

  const remove = () => {
    if (closing.current) return;
    closing.current = true;
    setShown(false);
    const { w, h, L, T, K, ox, oy } = geo.current;
    fadeScrim(260);
    cardRef.current!.animate(
      [{ opacity: 1, transform: openT() }, { opacity: 0, transform: at(ox + L + w * K * 0.075, oy + T + h * K * 0.075, K * 0.85) }],
      { duration: 260, easing: 'ease-in', fill: 'forwards' },
    ).finished.then(() => onDelete(song.id));
  };

  const outside = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget || e.target === scrimRef.current) close();
  };

  return createPortal(
    <div ref={lbRef} className={shown ? 'lb in' : 'lb'} onClick={outside}>
      <div ref={scrimRef} className="lb-scrim" />
      <LyricCard cardRef={cardRef} className="lb-card" song={song} />
      <div className="lb-actions">
        {asking ? (
          <>
            <span className="lb-ask">¿Borrar esta canción?</span>
            <button className="ss-btn" type="button" onClick={() => setAsking(false)}>Cancelar</button>
            <button className="ss-btn lb-del lb-yes" type="button" onClick={remove}>Borrar</button>
          </>
        ) : (
          <>
            <span className="lb-grp" role="group" aria-label="Canción"><BotonesCancion c={cancion} etiquetas className="ss-btn lb-fav" /></span>
            {song.artist && <span className="lb-grp" role="group" aria-label={`Artista: ${song.artist}`}><BotonesArtista a={artista} etiquetas className="ss-btn lb-fav" /></span>}
            <span className="lb-grp">
              {onPin && (
                <button className={song.pinned ? 'ss-btn lb-fav lb-pin on' : 'ss-btn lb-fav lb-pin'} type="button" aria-pressed={!!song.pinned}
                  onClick={() => onPin(song.id)}><PinIcon filled={song.pinned} />{song.pinned ? 'Fijada' : 'Fijar'}</button>
              )}
              <CompartirBoton item={{ tipo: 'letra', cancion: song }} className="ss-btn lb-fav sc-share" etiqueta="Enviar" />
              <button className="ss-btn lb-del" type="button" onClick={() => setAsking(true)}>Borrar</button>
            </span>
          </>
        )}
      </div>
      <button className="ss-btn ss-close lb-close" type="button" aria-label="Cerrar" onClick={close}><CloseIcon /></button>
    </div>,
    document.querySelector('.app')!,
  );
}
