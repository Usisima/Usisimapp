import { lazy, Suspense, useRef, useState } from 'react';
import Background from './components/Background';
import BottomNav, { type Tab } from './components/BottomNav';
import MiniPlayer from './components/MiniPlayer';
import Home from './pages/Home';
import Search from './pages/Search';
import Library from './pages/Library';
import { items, type Item } from './data/mock';

// El visor 3D (three.js) se carga solo al abrirlo, para no hacer pesada la portada
const ModelViewer = lazy(() => import('./components/ModelViewer'));

const order: Tab[] = ['home', 'search', 'library'];

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  const [dir, setDir] = useState<'from-left' | 'from-right'>('from-right');
  const [current, setCurrent] = useState<Item>(items[0]);
  const [modelOpen, setModelOpen] = useState(false);
  const contentRef = useRef<HTMLElement>(null);

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    setDir(order.indexOf(next) > order.indexOf(tab) ? 'from-right' : 'from-left');
    setTab(next);
    contentRef.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="app">
      <Background />
      <main className="content" ref={contentRef}>
        {/* key={tab} remonta el contenedor y dispara la animación de entrada */}
        <div key={tab} className={`page-anim ${dir}`}>
          {tab === 'home' && <Home onSelect={setCurrent} onOpenModel={() => setModelOpen(true)} />}
          {tab === 'search' && <Search onSelect={setCurrent} />}
          {tab === 'library' && <Library onSelect={setCurrent} />}
        </div>
      </main>
      <MiniPlayer item={current} />
      <BottomNav active={tab} onChange={changeTab} />
      {modelOpen && (
        <Suspense fallback={null}>
          <ModelViewer onClose={() => setModelOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
