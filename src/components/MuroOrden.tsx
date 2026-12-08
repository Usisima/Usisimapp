import { useRef, useState } from 'react';
import type { Song } from '../data/songs';
import { ordenarMuro } from '../data/songs';
import { useDrag } from '../lib/drag';
import { Miniatura } from './hojas';
import { GripIcon, PinIcon } from './iconosMusica';

// Edición del muro de letras: una fila por letra, en el orden del muro. Se arrastra desde el asa (⋮⋮)
// para moverla y la chincheta la fija arriba. Las fijadas forman un grupo arriba: soltar una letra
// dentro de ese grupo la fija, y sacar una fijada de él la suelta. Cada cambio se guarda al momento.
export default function MuroOrden({ songs, onChange }: { songs: Song[]; onChange: (list: Song[]) => void }) {
  // Arrastre en curso: fila de origen, fila sobre la que va, desplazamiento y alto de una fila
  type Arrastre = { from: number; over: number; dy: number; h: number };
  const [drag, setDrag] = useState<Arrastre | null>(null);
  const dragRef = useRef<Arrastre | null>(null);
  const pon = (d: Arrastre | null) => { dragRef.current = d; setDrag(d); };
  const fijadas = songs.filter((s) => s.pinned).length;

  const mover = (from: number, to: number) => {
    if (from === to) return;
    const list = songs.slice();
    const [s] = list.splice(from, 1);
    const fijadasSin = list.filter((x) => x.pinned).length;
    const pinned = to < fijadasSin ? true : to > fijadasSin ? false : !!s.pinned;
    list.splice(to, 0, { ...s, pinned });
    onChange(ordenarMuro(list));
  };
  const fijar = (i: number) => {
    const s = songs[i];
    const list = songs.filter((_, j) => j !== i);
    // Al fijarla va al final de las fijadas; al soltarla, al principio de las demás
    const resto = list.filter((x) => !x.pinned);
    const fij = list.filter((x) => x.pinned);
    if (s.pinned) onChange([...fij, { ...s, pinned: false }, ...resto]);
    else onChange([...fij, { ...s, pinned: true }, ...resto]);
  };

  // Cómo se ve cada fila mientras otra se arrastra: las del camino se corren un lugar
  const desplazamiento = (i: number) => {
    if (!drag) return 0;
    if (i === drag.from) return drag.dy;
    if (drag.from < drag.over && i > drag.from && i <= drag.over) return -drag.h;
    if (drag.from > drag.over && i < drag.from && i >= drag.over) return drag.h;
    return 0;
  };

  return (
    <div className={drag ? 'mo-list arrastrando' : 'mo-list'} role="list" aria-label="Orden de tus letras">
      <p className="muted mo-hint">Arrastra ⋮⋮ para reordenar. La chincheta fija la letra arriba del muro{fijadas ? ` (${fijadas} fijada${fijadas === 1 ? '' : 's'})` : ''}.</p>
      {songs.map((s, i) => (
        <Fila key={s.id} song={s} i={i} n={songs.length} dy={desplazamiento(i)} activa={drag?.from === i}
          enFijadas={i < fijadas}
          onPin={() => fijar(i)}
          onMover={(dy, h) => pon({ from: i, dy, h, over: Math.max(0, Math.min(songs.length - 1, i + Math.round(dy / h))) })}
          onSoltar={() => { const d = dragRef.current; pon(null); if (d) mover(d.from, d.over); }}
          onPaso={(d) => mover(i, Math.max(0, Math.min(songs.length - 1, i + d)))} />
      ))}
    </div>
  );
}

function Fila({ song, i, n, dy, activa, enFijadas, onPin, onMover, onSoltar, onPaso }: {
  song: Song; i: number; n: number; dy: number; activa: boolean; enFijadas: boolean;
  onPin: () => void; onMover: (dy: number, h: number) => void; onSoltar: () => void; onPaso: (d: number) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const asaRef = useRef<HTMLButtonElement>(null);
  const alto = useRef(0);
  useDrag(asaRef, {
    axis: 'y',
    onMove: (d) => {
      if (!alto.current) alto.current = (rowRef.current?.offsetHeight ?? 60) + 8; // + separación entre filas
      onMover(d, alto.current);
    },
    onEnd: () => { alto.current = 0; onSoltar(); },
  });
  return (
    <div ref={rowRef} role="listitem" className={`mo-row${activa ? ' drag' : ''}${enFijadas ? ' fij' : ''}`}
      style={{ transform: dy ? `translateY(${dy}px)` : undefined }}>
      <Miniatura src={song.cover} />
      <span><b>{song.title}</b><small>{song.artist}</small></span>
      <button type="button" className={song.pinned ? 'mu-btn mo-pin on' : 'mu-btn mo-pin'} aria-pressed={!!song.pinned}
        aria-label={song.pinned ? `Soltar ${song.title}` : `Fijar ${song.title} arriba`} onClick={onPin}><PinIcon filled={song.pinned} /></button>
      {/* Asa: arrastre con el dedo; con teclado, flechas arriba y abajo */}
      <button ref={asaRef} type="button" className="mu-btn mo-asa" aria-label={`Mover ${song.title} (posición ${i + 1} de ${n})`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' && i > 0) { e.preventDefault(); onPaso(-1); }
          if (e.key === 'ArrowDown' && i < n - 1) { e.preventDefault(); onPaso(1); }
        }}><GripIcon /></button>
    </div>
  );
}
