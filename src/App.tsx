import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import Background from './components/Background';
import BottomNav, { type Tab } from './components/BottomNav';
import MiniPlayer from './components/MiniPlayer';
import SideMenu from './components/SideMenu';
import Home from './pages/Home';
import Search from './pages/Search';
import Library from './pages/Library';
import Lyrics from './pages/Lyrics';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import MatePage from './pages/MatePage';
import { MATES, type Mate } from './data/mates';
import { items, type Item } from './data/mock';
import { settingsStore, useSettings } from './data/profile';
import { setBackFallback, useBackHandler } from './lib/back';
import { preloadMates } from './lib/preload';

const BAR: Tab[] = ['home', 'search', 'library']; // pestañas de la barra inferior, de izquierda a derecha

// fwd: la nueva entra por la derecha y la anterior sale por la izquierda; back: al revés
type Dir = 'fwd' | 'back' | 'static';
interface Leaving { tab: Tab; dir: Dir; style: CSSProperties }

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  // La dirección se decide al navegar (no con el ajuste), así cambiarlo no reinicia la página actual
  const [dir, setDir] = useState<Dir>('static');
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  // Pausa de dos cuadros al cambiar: la página nueva se monta y se dibuja antes de que arranque
  // el deslizamiento, así el primer cuadro (el más caro) no se come el inicio de la animación.
  const [hold, setHold] = useState(false);
  const [current, setCurrent] = useState<Item>(items[0]);
  const [mate, setMate] = useState<Mate>(MATES[0]); // el de la página biográfica
  // Matemáticos abiertos desde las relaciones de otro: «atrás» vuelve al anterior antes de salir
  const [mateTrail, setMateTrail] = useState<Mate[]>([]);
  const { animatedBg } = useSettings();
  const contentRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const history = useRef<Tab[]>([]); // pantallas anteriores, para «atrás»
  const scrollMem = useRef<Partial<Record<Tab, number>>>({}); // scroll de cada pantalla al salir
  const nextScroll = useRef(0);
  const origin = useRef(new Map<Tab, Tab>()); // pestaña de la barra desde la que se abrió cada página interior

  const changeTab = (next: Tab, record = true, back = false, menu = false) => {
    const cur = tabRef.current;
    if (next === cur) return;
    // Historial como pila: volver a una pantalla que ya está en él lo recorta hasta ahí
    // (Inicio → Buscar → Biblioteca → Inicio deja el historial vacío: «atrás» en Inicio sale).
    if (record) {
      const i = history.current.indexOf(next);
      history.current = i >= 0 ? history.current.slice(0, i) : [...history.current, cur].slice(-10);
    }
    if (record && !BAR.includes(next)) origin.current.set(next, BAR.includes(cur) ? cur : origin.current.get(cur) ?? 'home');
    // La dirección sigue al usuario: abrir una página (también desde el menú lateral) entra por la
    // derecha; regresar, por la izquierda; entre pestañas de la barra, hacia donde está la pestaña.
    const still = !settingsStore.get().tabAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const d: Dir = still ? 'static'
      : menu ? 'fwd'
      : back ? 'back'
      : BAR.includes(cur) && BAR.includes(next) ? (BAR.indexOf(next) > BAR.indexOf(cur) ? 'fwd' : 'back')
      // De una página interior a la barra: está «junto» a la pestaña desde la que se abrió; ir a
      // esa pestaña o a una de su izquierda es regresar, a una de su derecha es avanzar.
      : BAR.includes(next) ? (BAR.indexOf(next) <= BAR.indexOf(origin.current.get(cur) ?? 'home') ? 'back' : 'fwd')
      : 'fwd';
    // La página actual se queda (misma instancia, con su estado) y sale deslizándose desde donde
    // estaba el scroll; se saca del flujo para que la nueva empiece arriba.
    // Al regresar, la pantalla vuelve al scroll en que se dejó; al avanzar, empieza arriba.
    const el = pageRef.current, box = contentRef.current;
    if (box) scrollMem.current[cur] = box.scrollTop;
    nextScroll.current = back ? scrollMem.current[next] ?? 0 : 0;
    setLeaving(d !== 'static' && el && box && next !== leaving?.tab
      ? { tab: cur, dir: d, style: { position: 'absolute', top: el.offsetTop - box.scrollTop + nextScroll.current, left: el.offsetLeft, width: el.offsetWidth } }
      : null);
    setHold(d !== 'static');
    setDir(d);
    setTab(next);
  };

  // La nueva página empieza arriba, o donde se dejó si se regresa (después de sacar la anterior del flujo)
  useLayoutEffect(() => { contentRef.current?.scrollTo({ top: nextScroll.current }); }, [tab]);

  useEffect(() => {
    if (!hold) return;
    let raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setHold(false)); });
    return () => cancelAnimationFrame(raf);
  }, [hold, tab]);

  // «Atrás» sin capas abiertas: a la pantalla anterior; en Inicio sin historial, sale
  // Fotos de los matemáticos y visor 3D, en segundo plano tras arrancar
  useEffect(() => preloadMates(), []);

  useEffect(() => setBackFallback(() => {
    const prev = history.current.pop() ?? (tabRef.current !== 'home' ? 'home' : undefined);
    if (!prev) return false;
    changeTab(prev, false, true);
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }));

  const openMate = (m: Mate) => { setMateTrail([]); setMate(m); changeTab('mate'); };
  const openRelated = (m: Mate) => {
    setMateTrail((tr) => [...tr, mate].slice(-20));
    setMate(m);
    contentRef.current?.scrollTo({ top: 0 });
  };
  useBackHandler(tab === 'mate' && mateTrail.length > 0, () => {
    setMate(mateTrail[mateTrail.length - 1]);
    setMateTrail((tr) => tr.slice(0, -1));
    contentRef.current?.scrollTo({ top: 0 });
  });

  const page = (t: Tab) => {
    switch (t) {
      case 'home': return <Home onSelect={setCurrent} onNavigate={(n) => changeTab(n)} />;
      case 'search': return <Search onOpenMate={openMate} />;
      case 'library': return <Library onSelect={setCurrent} />;
      case 'lyrics': return <Lyrics onSelect={setCurrent} />;
      case 'profile': return <Profile onNavigate={(n) => changeTab(n)} />;
      case 'settings': return <Settings />;
      case 'mate': return <MatePage mate={mate} onOpenMate={openRelated} />;
    }
  };

  // Mismas claves (la pestaña) para la que entra y la que sale: React conserva la instancia
  const shown: { t: Tab; leave: boolean }[] = leaving ? [{ t: leaving.tab, leave: true }, { t: tab, leave: false }] : [{ t: tab, leave: false }];

  return (
    <div className={animatedBg ? 'app' : 'app still-bg'}>
      <Background />
      <main className="content" ref={contentRef}>
        {shown.map(({ t, leave }) => leave ? (
          <div key={t} className={`page-anim leave ${leaving!.dir}${hold ? ' hold' : ''}`} style={leaving!.style} aria-hidden
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) setLeaving(null); }}>
            {page(t)}
          </div>
        ) : (
          <div key={t} ref={pageRef} className={`page-anim enter ${dir}${hold ? ' hold' : ''}`}>{page(t)}</div>
        ))}
      </main>
      <MiniPlayer item={current} />
      <BottomNav active={tab} onChange={(t) => changeTab(t)} />
      <SideMenu onNavigate={(t) => changeTab(t, true, false, true)} />
    </div>
  );
}
