import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Item } from '../data/mock';
import { mateImg, type Mate } from '../data/mates';
import { materiaBlur, materiaColor, materiaImg, semestreOOptativa, useMaterias, type Materia } from '../data/materias';
import { isFavMate, isFavMateria, toggleFavMate, toggleFavMateria, useFavoritos } from '../data/favoritos';
import { useBackHandler } from '../lib/back';
import { tapProps } from '../lib/tap';
import { PauseIcon, PlayIcon, StarIcon } from './Icons';

// Lo último que abriste: un matemático (con su portada circular, como en Inicio), una materia
// (con su disco) o, al arrancar, un elemento de ejemplo. Tocar portada o nombre lleva a su página.
export type Now = { kind: 'item'; item: Item } | { kind: 'mate'; mate: Mate } | { kind: 'materia'; materia: Materia };

const nowKey = (n: Now) => n.kind === 'mate' ? `mate:${n.mate.id}` : n.kind === 'materia' ? `materia:${n.materia.id}` : `item:${n.item.id}`;

type Covers = ReturnType<typeof useMaterias>;
function describe(now: Now, { covers, custom }: Covers): { cover: ReactNode; title: string; sub: string; blur: string | null } {
  if (now.kind === 'mate') {
    const m = now.mate;
    return {
      cover: (
        <span className="mate-sq mini-mate" style={{ '--c': m.color, '--blur': m.blur ? `url("${m.blur}")` : 'none' } as CSSProperties}>
          <span className="mate-sq-cover"><span className="mate-sq-fig"><img src={mateImg(m)} alt="" decoding="async" /></span></span>
        </span>
      ),
      title: m.full, sub: m.vida, blur: m.blur,
    };
  }
  if (now.kind === 'materia') {
    const m = now.materia;
    return {
      cover: <img className="mini-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async"
        style={{ '--c': materiaColor(m, covers, custom) } as CSSProperties} />,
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
        <button className={fav ? 'icon-btn mini-fav on' : 'icon-btn mini-fav'} style={{ '--c': favColor } as CSSProperties}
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
      <button className="icon-btn" onClick={() => setPlaying(!playing)}>
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
    </div>
  );
}
