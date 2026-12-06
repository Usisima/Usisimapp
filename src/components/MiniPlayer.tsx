import { useState } from 'react';
import type { Item } from '../data/mock';
import { HeartIcon, PauseIcon, PlayIcon } from './Icons';

export default function MiniPlayer({ item }: { item: Item }) {
  const [playing, setPlaying] = useState(false);
  const [liked, setLiked] = useState(false);

  return (
    <div className="mini-player" style={{ background: item.color }}>
      <div className="cover sm" style={{ background: `linear-gradient(135deg, ${item.color}, #000a)` }} />
      <div className="mini-info">
        <strong>{item.title}</strong>
        <span>{item.subtitle}</span>
      </div>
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
