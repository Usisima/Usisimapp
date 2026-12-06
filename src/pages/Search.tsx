import { useState } from 'react';
import { SearchIcon } from '../components/Icons';
import MateWall from '../components/MateWall';
import { searchMates, type Mate } from '../data/mates';

// Lo escrito se conserva al volver de la página de un matemático
let lastQ = '';

export default function Search({ onOpenMate }: { onOpenMate: (m: Mate) => void }) {
  const [q, setQ] = useState(lastQ);
  lastQ = q;
  const results = searchMates(q);

  return (
    <div className="page">
      <h1 className="page-title">Buscar</h1>
      <label className="search-box">
        <SearchIcon />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un matemático, un área o un lugar" />
      </label>

      <h2>{q.trim() ? `${results.length} resultado${results.length === 1 ? '' : 's'}` : 'Matemáticos'}</h2>
      {results.length ? <MateWall mates={results} onOpen={onOpenMate} />
        : <p className="empty">Nadie coincide con “{q}”</p>}
    </div>
  );
}
