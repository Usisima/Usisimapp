import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import LyricCard from './LyricCard';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import {
  coverColors, fetchLyrics, FALLBACK_COLORS, MAX_LINES, newId, searchSongs,
  type SearchHit, type Song,
} from '../data/songs';

type Step = 'search' | 'lyrics' | 'preview';

// Hoja a pantalla completa para añadir una canción: buscar → elegir versos → vista previa con color → guardar
export default function AddSongSheet({ onClose, onSave }: { onClose: () => void; onSave: (s: Song) => void }) {
  const [shown, setShown] = useState(false);
  const [step, setStep] = useState<Step>('search');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchHit[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [song, setSong] = useState<SearchHit | null>(null);
  const [lines, setLines] = useState<string[] | null>(null);
  const [colors, setColors] = useState<string[]>([]);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [own, setOwn] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [color, setColor] = useState('');
  const seq = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const t = setTimeout(() => inputRef.current?.focus(), 320);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, []);

  const close = () => { setShown(false); setTimeout(onClose, 300); };

  // «Atrás» retrocede un paso; desde la búsqueda cierra la hoja
  useBackHandler(true, () => {
    if (step === 'preview') setStep('lyrics');
    else if (step === 'lyrics') setStep('search');
    else close();
  });
  // Arrastrar la cabecera hacia abajo cierra la hoja (sigue al dedo)
  useDrag(headRef, {
    axis: 'y',
    onMove: (d) => {
      const el = sheetRef.current!;
      el.style.transition = 'none';
      el.style.transform = `translateY(${Math.max(0, d)}px)`;
    },
    onEnd: (d, v) => {
      const el = sheetRef.current!;
      el.style.transition = el.style.transform = '';
      if (d > 120 || v > 0.6) close();
    },
  });

  // Búsqueda con espera de 350 ms; se ignoran respuestas viejas
  useEffect(() => {
    const qq = q.trim();
    const my = ++seq.current;
    if (qq.length < 2) { setResults([]); setStatus('idle'); return; }
    const t = setTimeout(async () => {
      setStatus('loading');
      try {
        const res = await searchSongs(qq);
        if (my === seq.current) { setResults(res); setStatus('idle'); }
      } catch {
        if (my === seq.current) setStatus('error');
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const pickSong = async (s: SearchHit) => {
    setSong(s); setStep('lyrics'); setLines(null); setPicked(new Set()); setOwn(''); setColor('');
    const [lyr, cols] = await Promise.all([fetchLyrics(s).catch(() => []), coverColors(s.cover)]);
    setColors(cols.length ? cols : FALLBACK_COLORS);
    setLines(lyr);
  };

  const toggle = (i: number) => {
    const next = new Set(picked);
    if (next.has(i)) next.delete(i); else if (next.size < MAX_LINES) next.add(i);
    setPicked(next);
  };

  const hasLyrics = !!lines?.some((l) => l);
  const toPreview = () => {
    const sel = hasLyrics
      ? [...picked].sort((a, b) => a - b).map((i) => lines![i])
      : own.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, MAX_LINES);
    setChosen(sel);
    setColor((c) => c || colors[0]);
    setStep('preview');
  };

  const save = () => {
    if (!song) return;
    onSave({ id: newId(), title: song.title, artist: song.artist, album: song.album, cover: song.cover, color, lines: chosen, added: Date.now() });
    close();
  };

  const songHead = song && (
    <div className="ss-songhead">
      <img src={song.thumb} alt="" />
      <span><b>{song.title}</b><small>{song.artist}</small></span>
    </div>
  );

  let title = 'Añadir canción';
  let action = null;
  let body;
  if (step === 'search') {
    body = (
      <>
        <input ref={inputRef} className="ss-q" type="search" placeholder="Busca una canción o artista"
          value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        <div className="ss-results">
          {status === 'loading' && <p className="muted">Buscando…</p>}
          {status === 'error' && <p className="muted">No se pudo buscar. Revisa la conexión a internet.</p>}
          {status === 'idle' && q.trim().length >= 2 && results.length === 0 && <p className="muted">Sin resultados</p>}
          {status !== 'error' && results.map((r, i) => (
            <button key={i} className="ss-song" type="button" onClick={() => pickSong(r)}>
              <img src={r.thumb} alt="" />
              <span><b>{r.title}</b><small>{r.artist} · {r.album}</small></span>
            </button>
          ))}
        </div>
      </>
    );
  } else if (step === 'lyrics') {
    title = 'Elige los versos';
    const ready = hasLyrics ? picked.size > 0 : own.trim().length > 0;
    action = (
      <button className="ss-btn ss-primary" type="button" disabled={!ready} onClick={toPreview}>
        {hasLyrics && picked.size ? `Siguiente (${picked.size})` : 'Siguiente'}
      </button>
    );
    body = (
      <>
        {songHead}
        <button className="ss-btn ss-ghost" type="button" onClick={() => setStep('search')}>‹ Otra canción</button>
        {lines === null ? (
          <p className="muted">Buscando la letra…</p>
        ) : hasLyrics ? (
          <>
            <p className="muted">Toca hasta {MAX_LINES} versos.</p>
            <div className="ss-lines">
              {lines.map((l, i) => l
                ? <button key={i} className={picked.has(i) ? 'ss-line sel' : 'ss-line'} type="button" onClick={() => toggle(i)}>{l}</button>
                : <span key={i} className="ss-gap" />)}
            </div>
          </>
        ) : (
          <>
            <p className="muted">No encontré la letra de esta canción. Escribe los versos que quieras (uno por línea):</p>
            <textarea className="ss-own" rows={6} placeholder="Escribe aquí…" value={own} onChange={(e) => setOwn(e.target.value)}
              onFocus={(e) => { const el = e.currentTarget; setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); }} />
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
              aria-label={`Color ${c}`} onClick={() => setColor(c)} />
          ))}
        </div>
        <button className="ss-btn ss-ghost" type="button" onClick={() => setStep('lyrics')}>‹ Cambiar versos</button>
      </>
    );
  }

  return createPortal(
    <div ref={sheetRef} className={shown ? 'songs-sheet in' : 'songs-sheet'}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}>✕</button>
        <b className="ss-title">{title}</b>
        {action}
      </div>
      <div className="ss-body">{body}</div>
    </div>,
    document.querySelector('.app')!,
  );
}
