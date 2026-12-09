import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Item } from '../data/mock';
import { mateById, mateImg, type Mate } from '../data/mates';
import { materiaBlur, materiaById, materiaColor, materiaImg, semestreOOptativa, useMaterias, type Materia } from '../data/materias';
import { isFavMate, isFavMateria, toggleFavMate, toggleFavMateria, useFavoritos } from '../data/favoritos';
import { useBackHandler } from '../lib/back';
import { tapProps } from '../lib/tap';
import { PauseIcon, PlayIcon, StarIcon } from './Icons';
import { blurVar } from './mateTinte';

// Lo último que abriste: un matemático (con su portada circular, como en Inicio), una materia
// (con su disco) o un elemento suelto (una canción de las letras). Tocar portada o nombre lleva a
// su página.
export type Now = { kind: 'item'; item: Item } | { kind: 'mate'; mate: Mate } | { kind: 'materia'; materia: Materia };

// El reproductor recuerda lo último que abriste entre sesiones. Del matemático y la materia se
// guarda el id (se buscan de nuevo al abrir: si ya no existen, no hay reproductor); del elemento
// suelto, sus datos. Si nunca abriste nada, o el dato está dañado, no se muestra.
const NOW_KEY = 'usisima:reproductor';
type Saved = { kind: 'mate' | 'materia'; id: string } | { kind: 'item'; item: Item };

export function loadNow(): Now | null {
  try {
    const v = JSON.parse(localStorage.getItem(NOW_KEY) ?? 'null') as Partial<Saved & { id: string; item: unknown }> | null;
    if (v?.kind === 'mate' && typeof v.id === 'string') { const mate = mateById(v.id); if (mate) return { kind: 'mate', mate }; }
    if (v?.kind === 'materia' && typeof v.id === 'string') { const materia = materiaById(v.id); if (materia) return { kind: 'materia', materia }; }
    // Lo último guardado era una canción o película (de antes): ya no van al reproductor
  } catch { /* dato viejo o dañado: sin reproductor */ }
  return null;
}

export function saveNow(n: Now) {
  const v: Saved = n.kind === 'mate' ? { kind: 'mate', id: n.mate.id }
    : n.kind === 'materia' ? { kind: 'materia', id: n.materia.id }
    : { kind: 'item', item: { id: n.item.id, title: n.item.title, subtitle: n.item.subtitle, color: n.item.color } };
  try { localStorage.setItem(NOW_KEY, JSON.stringify(v)); } catch { /* sin espacio: solo en esta sesión */ }
}

const nowKey = (n: Now) => n.kind === 'mate' ? `mate:${n.mate.id}` : n.kind === 'materia' ? `materia:${n.materia.id}` : `item:${n.item.id}`;

// «#rrggbb» o «#rgb» → «r, g, b» (para rgba(var(--c-rgb), α) del tinte del disco); otro formato: gris
const rgb = (hex: string) => {
  const h = /^#[0-9a-f]{3}$/i.test(hex) ? hex.replace(/[0-9a-f]/gi, (x) => x + x) : hex;
  if (!/^#[0-9a-f]{6}$/i.test(h)) return '128, 128, 128';
  const n = parseInt(h.slice(1), 16);
  return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
};

type Covers = ReturnType<typeof useMaterias>;
function describe(now: Now, { covers, custom }: Covers): { cover: ReactNode; title: string; sub: string; blur: string | null } {
  if (now.kind === 'mate') {
    const m = now.mate;
    return {
      cover: (
        <span className="mate-sq mini-mate" style={{ '--c': m.color, '--blur': blurVar(m.blur) } as CSSProperties}>
          <span className="mate-sq-cover"><span className="mate-sq-fig"><img src={mateImg(m)} alt="" decoding="async" /></span></span>
        </span>
      ),
      title: m.full, sub: m.vida, blur: m.blur,
    };
  }
  if (now.kind === 'materia') {
    const m = now.materia;
    return {
      cover: (
        <span className="disco-tinte mini-disc" style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
          <img src={materiaImg(m, covers, custom)} alt="" decoding="async" />
        </span>
      ),
      title: m.name, sub: semestreOOptativa(m), blur: materiaBlur(m, covers, custom),
    };
  }
  return {
    cover: <div className="cover sm" style={{ background: `linear-gradient(135deg, ${now.item.color}, #000a)` }} />,
    title: now.item.title, sub: now.item.subtitle, blur: null,
  };
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function MiniPlayer({ now, onOpen }: { now: Now; onOpen: (n: Now) => void }) {
  const [playing, setPlaying] = useState(false);
  const mats = useMaterias();
  const favs = useFavoritos(); // se actualiza si lo marcas en otra pantalla

  // Capas: la actual y, durante el cambio, la anterior que se desvanece debajo.
  // anim: entró por un cambio (conserva su clase para no cortar la animación al quitar la anterior)
  const key = nowKey(now);
  const [layers, setLayers] = useState<{ key: string; now: Now; anim: boolean }[]>([{ key, now, anim: false }]);
  const cur = layers[layers.length - 1];
  if (cur.key !== key) setLayers(reduced() ? [{ key, now, anim: false }] : [cur, { key, now, anim: true }]);
  else if (cur.now !== now) setLayers([...layers.slice(0, -1), { ...cur, now }]); // mismo, con datos nuevos
  useEffect(() => {
    if (layers.length < 2) return;
    const t = setTimeout(() => setLayers((ls) => ls.slice(-1)), 600); // ya invisible: se quita
    return () => clearTimeout(t);
  }, [layers.length, key]);

  const info = describe(now, mats);

  // Favorito: marcar es inmediato; quitar pide confirmación en un globo sobre el reproductor
  const fav = now.kind === 'mate' ? isFavMate(now.mate.id, favs) : now.kind === 'materia' ? isFavMateria(now.materia.id, favs) : null;
  const toggleFav = () => { if (now.kind === 'mate') toggleFavMate(now.mate.id); else if (now.kind === 'materia') toggleFavMateria(now.materia.id); };
  const favColor = now.kind === 'mate' ? now.mate.color : now.kind === 'materia' ? materiaColor(now.materia, mats.covers, mats.custom) : undefined;
  const [asking, setAsking] = useState(false);
  const askRef = useRef<HTMLDivElement>(null);
  useEffect(() => setAsking(false), [key]); // otro elemento: se cierra
  useBackHandler(asking, () => setAsking(false));
  useEffect(() => {
    if (!asking) return;
    const close = (e: PointerEvent) => { const t = e.target as Element; if (!askRef.current?.contains(t) && !t.closest?.('.mini-fav')) setAsking(false); };
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [asking]);
  const cls = (i: number) => (i < layers.length - 1 ? ' out' : layers[i].anim ? ' in' : '');

  return (
    <div className="mini-player glass">
      {/* Fondo: el blur de su portada bajo el vidrio; al cambiar, el nuevo aparece sobre el anterior */}
      {layers.map((l, i) => {
        const b = l.key === key ? info.blur : describe(l.now, mats).blur;
        return b && <span key={l.key} className={`mini-bg${cls(i)}`} style={{ '--bg-img': `url("${b}")` } as CSSProperties} />;
      })}
      <button type="button" className="mini-open" aria-label={`Abrir ${info.title}`} {...tapProps(() => onOpen(now))}>
        {layers.map((l, i) => {
          const d = l.key === key ? info : describe(l.now, mats);
          const old = i < layers.length - 1;
          return (
            <span key={l.key} className={`mini-layer${cls(i)}`} aria-hidden={old || undefined}>
              <span className="mini-cover">{d.cover}</span>
              <span className="mini-info">
                <strong>{d.title}</strong>
                <span>{d.sub}</span>
                {/* la línea de avance va junto a la portada, bajo el título y el semestre */}
                <span className="progress"><span style={{ width: playing ? '45%' : '20%' }} /></span>
              </span>
            </span>
          );
        })}
      </button>
      {fav !== null && (
        <button type="button" className={fav ? 'icon-btn mini-fav on' : 'icon-btn mini-fav'} style={{ '--c': favColor } as CSSProperties}
          aria-label={fav ? 'Quitar de favoritos' : 'Añadir a favoritos'} aria-pressed={fav}
          onClick={() => { if (!fav) toggleFav(); else setAsking(true); }}>
          <StarIcon filled={fav} />
        </button>
      )}
      {asking && (
        <div ref={askRef} className="mini-confirm glass" role="dialog" aria-label="¿Quitar de favoritos?">
          <span>¿Quitar de favoritos?</span>
          <button type="button" className="mini-confirm-cancel" onClick={() => setAsking(false)}>Cancelar</button>
          <button type="button" className="mini-confirm-ok" onClick={() => { toggleFav(); setAsking(false); }}>Quitar</button>
        </div>
      )}
      <button type="button" className="icon-btn" aria-label={playing ? 'Pausar' : 'Reproducir'} aria-pressed={playing}
        onClick={() => setPlaying((p) => !p)}>
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
    </div>
  );
}
