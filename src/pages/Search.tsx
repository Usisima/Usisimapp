import { useState } from 'react';
import { categories, items, type Item } from '../data/mock';
import { SearchIcon } from '../components/Icons';
import ListRow from '../components/ListRow';

export default function Search({ onSelect }: { onSelect: (i: Item) => void }) {
  const [q, setQ] = useState('');
  const results = items.filter((i) => i.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page">
      <h1 className="page-title">Buscar</h1>
      <label className="search-box">
        <SearchIcon />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="¿Qué quieres encontrar?" />
      </label>

      {q ? (
        <div className="list">
          {results.map((it) => <ListRow key={it.id} item={it} onClick={() => onSelect(it)} />)}
          {results.length === 0 && <p className="empty">Sin resultados para “{q}”</p>}
        </div>
      ) : (
        <>
          <h2>Explorar todo</h2>
          <div className="category-grid">
            {categories.map((c) => (
              <div key={c.name} className="category" style={{ background: c.color }}>
                <strong>{c.name}</strong>
                <div className="category-art" />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
