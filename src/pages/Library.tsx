import { useState } from 'react';
import { items, type Item } from '../data/mock';
import { PlusIcon, SearchIcon } from '../components/Icons';
import ListRow from '../components/ListRow';
import Avatar from '../components/Avatar';

const filters = ['Colección', 'Lista', 'Proyecto', 'Recurso'];

export default function Library({ onSelect }: { onSelect: (i: Item) => void }) {
  const [filter, setFilter] = useState<string | null>(null);
  const list = filter ? items.filter((i) => i.subtitle === filter) : items;

  return (
    <div className="page">
      <header className="library-header">
        <Avatar />
        <h1 className="page-title">Tu biblioteca</h1>
        <button className="icon-btn"><SearchIcon /></button>
        <button className="icon-btn"><PlusIcon /></button>
      </header>
      <div className="chips">
        {filters.map((f) => (
          <button key={f} className={f === filter ? 'chip active' : 'chip'} onClick={() => setFilter(f === filter ? null : f)}>{f}</button>
        ))}
      </div>
      <div className="list">
        {list.map((it) => <ListRow key={it.id} item={it} onClick={() => onSelect(it)} />)}
      </div>
    </div>
  );
}
