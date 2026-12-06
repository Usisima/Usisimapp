import { useState } from 'react';
import Avatar from '../components/Avatar';
import Card from '../components/Card';
import type { Tab } from '../components/BottomNav';
import { NoteIcon } from '../components/Icons';
import { loadSongs } from '../data/songs';
import { items, sections, type Item } from '../data/mock';

const chips = ['Todo', 'Colecciones', 'Proyectos', 'Recursos'];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function Home({ onSelect, onNavigate }: { onSelect: (i: Item) => void; onNavigate: (t: Tab) => void }) {
  const [chip, setChip] = useState('Todo');
  const songs = loadSongs();

  return (
    <div className="page home">
      <header className="home-header">
        <Avatar />
        <div className="chips">
          {chips.map((c) => (
            <button key={c} className={c === chip ? 'chip active' : 'chip'} onClick={() => setChip(c)}>{c}</button>
          ))}
        </div>
      </header>

      <h1 className="greeting">{greeting()}</h1>
      <div className="quick-grid">
        {items.slice(0, 6).map((it) => (
          <button key={it.id} className="quick" onClick={() => onSelect(it)}>
            <div className="cover xs" style={{ background: `linear-gradient(135deg, ${it.color}, #000c)` }} />
            <span>{it.title}</span>
          </button>
        ))}
      </div>

      {/* Tarjeta que abre el muro de letras; muestra las portadas de las últimas canciones */}
      <button className="feature-tile glass" onClick={() => onNavigate('lyrics')}>
        <div className="ft-thumb">
          {songs.length
            ? songs.slice(0, 3).map((s, i) => <img key={s.id} src={s.cover} alt="" style={{ zIndex: 3 - i }} />)
            : <NoteIcon />}
        </div>
        <div>
          <strong>Letras</strong>
          <span>{songs.length ? `${songs.length} ${songs.length === 1 ? 'canción' : 'canciones'} en tu muro` : 'Guarda los versos de tus canciones favoritas'}</span>
        </div>
      </button>

      {sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <div className="carousel">
            {s.items.map((it) => <Card key={it.id} item={it} onClick={() => onSelect(it)} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
