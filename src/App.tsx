import { useState } from 'react';
import BottomNav, { type Tab } from './components/BottomNav';
import MiniPlayer from './components/MiniPlayer';
import Home from './pages/Home';
import Search from './pages/Search';
import Library from './pages/Library';
import { items, type Item } from './data/mock';

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [current, setCurrent] = useState<Item>(items[0]);

  return (
    <div className="app">
      <main className="content">
        {tab === 'home' && <Home onSelect={setCurrent} />}
        {tab === 'search' && <Search onSelect={setCurrent} />}
        {tab === 'library' && <Library onSelect={setCurrent} />}
      </main>
      <MiniPlayer item={current} />
      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
