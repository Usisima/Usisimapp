import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import LyricCard from './LyricCard';
import { AvisoBusqueda, Miniatura, useBusqueda, useFocoAlEntrar } from './hojas';
import { useSheet } from '../lib/sheet';
import { useBackHandler } from '../lib/back';
import { RedError } from '../data/red';
import {
  coverColors, fetchLyrics, FALLBACK_COLORS, loadSongs, MAX_LINES, newId, searchSongs, songKey, sugerirCanciones,
  type SearchHit, type Song,
} from '../data/songs';
import { PESOS, registrarArtista } from '../data/gustosMusica';
import { CloseIcon } from './Icons';

type Step = 'search' | 'lyrics' | 'preview';
// Letra de la canción elegida: cargando, lista (puede venir vacía si no la hay) o sin poder consultarla
type Letra = { estado: 'cargando' } | { estado: 'lista'; lines: string[] } | { estado: 'error'; offline: boolean };

// Hoja a pantalla completa para añadir una canción: buscar → elegir versos → vista previa con color → guardar.
// Con el buscador vacío sugiere canciones «Para ti» (de tus artistas y parecidos). Opcionales: `initial`
// abre directo en los versos de esa canción (desde la barra de búsqueda); `initialQuery` llena el buscador.
export default function AddSongSheet({ onClose, onSave, initial, initialQuery }: {
  onClose: () => void;
  onSave: (s: Song) => void;
  initial?: SearchHit;
  initialQuery?: string;
}) {
  const hoja = useSheet(onClose);
  const [step, setStep] = useState<Step>(initial ? 'lyrics' : 'search');
  const [q, setQ] = useState(initialQuery ?? '');
  const busqueda = useBusqueda(q, searchSongs);
  const [song, setSong] = useState<SearchHit | null>(initial ?? null);
  const [paraTi, setParaTi] = useState<SearchHit[]>([]);
  const [letra, setLetra] = useState<Letra>({ estado: 'cargando' });
  const [colors, setColors] = useState<string[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [own, setOwn] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [color, setColor] = useState('');
  const pickSeq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useFocoAlEntrar(inputRef, !initial);
  // Canciones que ya están en el muro (se avisa, pero se puede guardar otra vez con otros versos)
  const guardadas = useMemo(() => new Set(loadSongs().map(songKey)), []);
  // Sugerencias «Para ti» (si fallan, simplemente no salen)
  useEffect(() => {
    let vivo = true;
    sugerirCanciones(guardadas, 10).then((l) => { if (vivo) setParaTi(l); }, () => undefined);
    return () => { vivo = false; };
  }, [guardadas]);

  // «Atrás» retrocede un paso; desde la búsqueda cierra la hoja. Se registra después de useSheet,
  // así queda encima de su «atrás» (que solo cerraría) y es el que responde.
  useBackHandler(true, () => {
    if (step === 'preview') setStep('lyrics');
    else if (step === 'lyrics' && !initial) setStep('search');
    else hoja.close();
  });

  // Pide letra y colores de la portada; si mientras tanto se eligió otra canción, se ignora la respuesta
  const loadLyrics = async (s: SearchHit) => {
    const my = ++pickSeq.current;
    setLetra({ estado: 'cargando' });
    const [lyr, cols] = await Promise.all([
      fetchLyrics(s).then((lines): Letra => ({ estado: 'lista', lines }))
        .catch((e): Letra => ({ estado: 'error', offline: e instanceof RedError && e.kind === 'offline' })),
      coverColors(s.cover),
    ]);
    if (my !== pickSeq.current) return;
    setColors(cols.length ? cols : FALLBACK_COLORS);
    setLetra(lyr);
  };

  const pickSong = (s: SearchHit) => {
    setSong(s); setStep('lyrics'); setPicked(new Set()); setOwn(''); setColor('');
    registrarArtista(s.artist, PESOS.busqueda, s.genre);
    loadLyrics(s);
  };
  // Abierta con una canción ya elegida: se pide su letra al entrar
  useEffect(() => {
    if (initial) { registrarArtista(initial.artist, PESOS.busqueda, initial.genre); loadLyrics(initial); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = (i: number) => {
    const next = new Set(picked);
    if (next.has(i)) next.delete(i); else if (next.size < MAX_LINES) next.add(i);
    setPicked(next);
  };

  const lines = letra.estado === 'lista' ? letra.lines : [];
  const hasLyrics = lines.some((l) => l);
  const ownLines = own.split('\n').map((l) => l.trim()).filter(Boolean);
  const toPreview = () => {
    setChosen(hasLyrics ? [...picked].sort((a, b) => a - b).map((i) => lines[i]) : ownLines.slice(0, MAX_LINES));
    setColor((c) => c || colors[0] || FALLBACK_COLORS[0]);
    setStep('preview');
  };

  const save = () => {
    if (!song) return;
    onSave({
      id: newId(), title: song.title, artist: song.artist, album: song.album, cover: song.cover, color, lines: chosen, added: Date.now(),
      ...(song.genre ? { genre: song.genre } : {}),
    });
    registrarArtista(song.artist, PESOS.letra, song.genre);
    hoja.close();
  };

  const songHead = song && (
    <div className="ss-songhead">
      <Miniatura src={song.thumb} />
      <span><b>{song.title}</b><small>{song.artist}</small></span>
    </div>
  );

  let title = 'Añadir canción';
  let action = null;
  let body;
  if (step === 'search') {
    body = (
      <>
        <input ref={inputRef} className="ss-q" type="search" placeholder="Busca una canción o artista" enterKeyHint="search"
          value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        <div className="ss-results">
          {q.trim().length < 2 && <p className="muted ss-aviso">Escribe el título, el artista o los dos.</p>}
          {q.trim().length < 2 && paraTi.length > 0 && (
            <>
              <h3 className="pf-sub">Para ti</h3>
              {paraTi.map((r, i) => (
                <button key={`p${i}`} className="ss-song" type="button" onClick={() => pickSong(r)}>
                  <Miniatura src={r.thumb} />
                  <span><b>{r.title}</b><small>{[r.artist, r.genre].filter(Boolean).join(' · ')}</small></span>
                </button>
              ))}
            </>
          )}
          <AvisoBusqueda {...busqueda} servicio="El buscador de canciones" />
          {busqueda.status !== 'error' && busqueda.status !== 'offline' && busqueda.results.map((r, i) => (
            <button key={i} className="ss-song" type="button" onClick={() => pickSong(r)}>
              <Miniatura src={r.thumb} />
              <span>
                <b>{r.title}</b>
                <small>{[r.artist, r.album].filter(Boolean).join(' · ')}</small>
                {guardadas.has(songKey(r)) && <small className="ss-ya">Ya está en tus letras</small>}
              </span>
            </button>
          ))}
        </div>
      </>
    );
  } else if (step === 'lyrics') {
    title = 'Elige los versos';
    const ready = hasLyrics ? picked.size > 0 : ownLines.length > 0;
    action = (
      <button className="ss-btn ss-primary" type="button" disabled={!ready} onClick={toPreview}>
        {hasLyrics && picked.size ? `Siguiente (${picked.size})` : 'Siguiente'}
      </button>
    );
    body = (
      <>
        {songHead}
        {!initial && <button className="ss-btn ss-ghost" type="button" onClick={() => setStep('search')}>‹ Otra canción</button>}
        {letra.estado === 'cargando' ? (
          <p className="muted ss-aviso"><span className="ss-spin" aria-hidden />Buscando la letra…</p>
        ) : hasLyrics ? (
          <>
            <p className="muted">
              {picked.size >= MAX_LINES ? `Llegaste al máximo de ${MAX_LINES} versos. Toca uno para quitarlo.` : `Toca hasta ${MAX_LINES} versos.`}
            </p>
            <div className="ss-lines">
              {lines.map((l, i) => l
                ? <button key={i} className={picked.has(i) ? 'ss-line sel' : 'ss-line'} type="button" aria-pressed={picked.has(i)} onClick={() => toggle(i)}>{l}</button>
                : <span key={i} className="ss-gap" />)}
            </div>
          </>
        ) : (
          <>
            <p className="muted">
              {letra.estado === 'error'
                ? <>{letra.offline ? 'Sin conexión: no se pudo traer la letra.' : 'El buscador de letras no respondió.'}{' '}
                    <button type="button" className="link" onClick={() => song && loadLyrics(song)}>Reintentar</button>{' '}
                    o escribe los versos que quieras (uno por línea):</>
                : 'No encontré la letra de esta canción. Escribe los versos que quieras (uno por línea):'}
            </p>
            <textarea className="ss-own" rows={6} placeholder="Escribe aquí…" value={own} onChange={(e) => setOwn(e.target.value)}
              onFocus={(e) => { const el = e.currentTarget; setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); }} />
            {ownLines.length > MAX_LINES && <p className="muted">Solo se guardan los primeros {MAX_LINES} versos.</p>}
          </>
        )}
      </>
    );
  } else if (song) {
    title = 'Vista previa';
    action = <button className="ss-btn ss-primary" type="button" onClick={save}>Guardar</button>;
    body = (
      <>
        <div className="ss-center">
          <LyricCard className="big" song={{ title: song.title, artist: song.artist, cover: song.cover, color, lines: chosen }} />
        </div>
        <p className="muted">Color de la portada:</p>
        <div className="ss-colors">
          {colors.map((c) => (
            <button key={c} className={c === color ? 'ss-sw sel' : 'ss-sw'} style={{ background: c }} type="button"
              aria-label={`Color ${c}`} aria-pressed={c === color} onClick={() => setColor(c)} />
          ))}
        </div>
        <button className="ss-btn ss-ghost" type="button" onClick={() => setStep('lyrics')}>‹ Cambiar versos</button>
      </>
    );
  }

  return createPortal(
    <div ref={hoja.sheetRef} className={hoja.className}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">{title}</b>
        {action}
      </div>
      <div className="ss-body">{body}</div>
    </div>,
    document.querySelector('.app')!,
  );
}
