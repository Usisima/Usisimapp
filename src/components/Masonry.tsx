import type { Song } from '../data/songs';
import LyricCard from './LyricCard';

// Muro en dos columnas. No usa column-count: en Chrome, las capas de vidrio (backdrop-filter)
// dentro de columnas CSS se pintan encima de la barra inferior. Cada tarjeta va a la columna
// más baja según una estimación de su alto (cabecera + versos), y mantiene el orden de lectura.
export default function Masonry({ songs, onCard }: { songs: Song[]; onCard: (s: Song, el: HTMLElement) => void }) {
  const cols: Song[][] = [[], []];
  const h = [0, 0];
  for (const s of songs) {
    const est = 3 + s.lines.reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 22)), 0);
    const i = h[0] <= h[1] ? 0 : 1;
    cols[i].push(s);
    h[i] += est;
  }
  return (
    <div className="masonry">
      {cols.map((col, i) => (
        <div key={i} className="masonry-col">
          {col.map((s) => <LyricCard key={s.id} song={s} onClick={(el) => onCard(s, el)} />)}
        </div>
      ))}
    </div>
  );
}
