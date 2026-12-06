import { useState } from 'react';
import Card from '../components/Card';
import { CubeIcon } from '../components/Icons';
import { items, sections, type Item } from '../data/mock';

const chips = ['Todo', 'Colecciones', 'Proyectos', 'Recursos'];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export default function Home({ onSelect, onOpenModel }: { onSelect: (i: Item) => void; onOpenModel: () => void }) {
  const [chip, setChip] = useState('Todo');

  return (
    <div className="page home">
      <header className="home-header">
        <div className="avatar">U</div>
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

      <button className="model-tile glass" onClick={onOpenModel}>
        <div className="model-thumb"><CubeIcon /></div>
        <div>
          <strong>Modelo 3D</strong>
          <span>Toca para verlo y girarlo</span>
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
