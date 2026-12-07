import { useState, type CSSProperties } from 'react';
import type { Item } from '../data/mock';
import { mateImg, type Mate } from '../data/mates';
import { materiaBlur, materiaColor, materiaImg, semestreOOptativa, useMaterias, type Materia } from '../data/materias';
import { tapProps } from '../lib/tap';
import { HeartIcon, PauseIcon, PlayIcon } from './Icons';

// Lo último que abriste: un matemático (con su portada circular, como en Inicio), una materia
// (con su disco) o, al arrancar, un elemento de ejemplo. Tocar portada o nombre lleva a su página.
export type Now = { kind: 'item'; item: Item } | { kind: 'mate'; mate: Mate } | { kind: 'materia'; materia: Materia };

export default function MiniPlayer({ now, onOpen }: { now: Now; onOpen: (n: Now) => void }) {
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(false);
  const { covers, custom } = useMaterias();

  let cover, title: string, sub: string, blur: string | null = null, color: string | undefined;
  if (now.kind === 'mate') {
    const m = now.mate;
    cover = (
      <span className="mate-sq mini-mate" style={{ '--c': m.color, '--blur': m.blur ? `url("${m.blur}")` : 'none' } as CSSProperties}>
        <span className="mate-sq-cover"><span className="mate-sq-fig"><img src={mateImg(m)} alt="" decoding="async" /></span></span>
      </span>
    );
    title = m.full; sub = m.vida; blur = m.blur; color = m.color;
  } else if (now.kind === 'materia') {
    const m = now.materia;
    cover = <img className="mini-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async"
      style={{ '--c': materiaColor(m, covers, custom) } as CSSProperties} />;
    title = m.name; sub = semestreOOptativa(m); blur = materiaBlur(m, covers, custom); color = materiaColor(m, covers, custom);
  } else {
    cover = <div className="cover sm" style={{ background: `linear-gradient(135deg, ${now.item.color}, #000a)` }} />;
    title = now.item.title; sub = now.item.subtitle;
  }

  return (
    // Fondo: el blur de su portada (el mismo que usan las portadas de los matemáticos) bajo el vidrio
    <div className={blur ? 'mini-player glass has-bg' : 'mini-player glass'}
      style={{ '--bg-img': blur ? `url("${blur}")` : 'none', '--c': color } as CSSProperties}>
      <button type="button" className="mini-open" aria-label={`Abrir ${title}`} {...tapProps(() => onOpen(now))}>
        {cover}
        <span className="mini-info">
          <strong>{title}</strong>
          <span>{sub}</span>
        </span>
      </button>
      <button className={liked ? 'icon-btn liked' : 'icon-btn'} onClick={() => setLiked(!liked)}>
        <HeartIcon filled={liked} />
      </button>
      <button className="icon-btn" onClick={() => setPlaying(!playing)}>
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
      <div className="progress"><div style={{ width: playing ? '45%' : '20%' }} /></div>
    </div>
  );
}
