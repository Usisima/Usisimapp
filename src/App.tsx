import { useEffect, useRef, useState } from 'react';
import Background from './components/Background';
import BottomNav, { type Tab } from './components/BottomNav';
import MiniPlayer from './components/MiniPlayer';
import SideMenu from './components/SideMenu';
import Home from './pages/Home';
import Search from './pages/Search';
import Library from './pages/Library';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import { items, type Item } from './data/mock';
import { settingsStore, useSettings } from './data/profile';
import { setBackFallback } from './lib/back';

// Perfil y Configuración van "a la derecha" de las pestañas de la barra
const order: Tab[] = ['home', 'search', 'library', 'profile', 'settings'];

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  // Dirección de entrada de la página; 'static' sin animación. Se decide al navegar, así cambiar
  // el ajuste no reinicia la animación de la página que ya está en pantalla.
  const [dir, setDir] = useState<'from-left' | 'from-right' | 'static'>('static');
  const [current, setCurrent] = useState<Item>(items[0]);
  const { animatedBg } = useSettings();
  const contentRef = useRef<HTMLElement>(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const history = useRef<Tab[]>([]); // pantallas anteriores, para «atrás»

  const changeTab = (next: Tab, record = true) => {
    const cur = tabRef.current;
    if (next === cur) return;
    if (record) history.current = [...history.current.filter((t) => t !== cur), cur].slice(-10);
    setDir(!settingsStore.get().tabAnim ? 'static' : order.indexOf(next) > order.indexOf(cur) ? 'from-right' : 'from-left');
    setTab(next);
    contentRef.current?.scrollTo({ top: 0 });
  };

  // «Atrás» sin capas abiertas: a la pantalla anterior; en Inicio sin historial, sale
  useEffect(() => setBackFallback(() => {
    const prev = history.current.pop() ?? (tabRef.current !== 'home' ? 'home' : undefined);
    if (!prev) return false;
    changeTab(prev, false);
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  const cls = animatedBg ? 'app' : 'app still-bg';
  return (
    <div className={cls}>
      <Background />
      <main className="content" ref={contentRef}>
        {/* key={tab} remonta el contenedor y dispara la animación de entrada */}
        <div key={tab} className={`page-anim ${dir}`}>
          {tab === 'home' && <Home onSelect={setCurrent} />}
          {tab === 'search' && <Search onSelect={setCurrent} />}
          {tab === 'library' && <Library onSelect={setCurrent} />}
          {tab === 'profile' && <Profile onNavigate={(t) => changeTab(t)} />}
          {tab === 'settings' && <Settings />}
        </div>
      </main>
      <MiniPlayer item={current} />
      <BottomNav active={tab} onChange={(t) => changeTab(t)} />
      <SideMenu onNavigate={(t) => changeTab(t)} />
    </div>
  );
}
