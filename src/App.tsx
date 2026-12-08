import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import Background from './components/Background';
import BottomNav, { type Tab } from './components/BottomNav';
import MiniPlayer, { type Now } from './components/MiniPlayer';
import SideMenu from './components/SideMenu';
import Home from './pages/Home';
import Search, { clearSearch } from './pages/Search';
import Library from './pages/Library';
import Lyrics from './pages/Lyrics';
import Profile from './pages/Profile';
import Peliculas from './pages/Peliculas';
import Settings from './pages/Settings';
import MatePage from './pages/MatePage';
import MateriaPage from './pages/MateriaPage';
import PdfViewer from './pages/PdfViewer';
import { setPdfOpener, type PdfFuente } from './lib/pdf';
import { SEMESTRES, materiaById, pushMateriaReciente, type Materia } from './data/materias';
import { MATES, mateById, type Mate } from './data/mates';
import { type Item } from './data/mock';
import { pushRecent, settingsStore, useSettings } from './data/profile';
import { setBackFallback, useBackHandler } from './lib/back';
import { preloadMates, preloadMaterias } from './lib/preload';
import { stopScroll } from './lib/tap';

const BAR: Tab[] = ['home', 'search', 'library']; // pestañas de la barra inferior, de izquierda a derecha

// fwd: la nueva entra por la derecha y la anterior sale por la izquierda; back: al revés
// up: abierta desde el reproductor, sube desde abajo; down: al regresar de ella, baja
// El reproductor recuerda lo último que abriste (matemático o materia) entre sesiones; si nunca
// abriste nada, no se muestra
const NOW_KEY = 'usisima:reproductor';
function loadNow(): Now | null {
  try {
    const v = JSON.parse(localStorage.getItem(NOW_KEY) ?? 'null') as { kind: string; id: string } | null;
    const mate = v?.kind === 'mate' ? mateById(v.id) : undefined;
    if (mate) return { kind: 'mate', mate };
    const materia = v?.kind === 'materia' ? materiaById(v.id) : undefined;
    if (materia) return { kind: 'materia', materia };
  } catch { /* dato viejo o dañado: sin reproductor */ }
  return null;
}
function saveNow(n: Now) {
  if (n.kind === 'mate') localStorage.setItem(NOW_KEY, JSON.stringify({ kind: 'mate', id: n.mate.id }));
  else if (n.kind === 'materia') localStorage.setItem(NOW_KEY, JSON.stringify({ kind: 'materia', id: n.materia.id }));
}

type Dir = 'fwd' | 'back' | 'up' | 'down' | 'static';
// mate: el matemático de la página que sale, cuando se pasa de uno a otro por sus relaciones
interface Leaving { tab: Tab; dir: Dir; style: CSSProperties; mate?: Mate }
// Ancho de la página que sale, medido en el contenedor (no en la capa, que en vertical se ensancha).
// full: la capa abarca también los márgenes, para que el fondo de la materia no se recorte a los lados
function sides(box: HTMLElement, full = false): CSSProperties {
  const cs = getComputedStyle(box), l = parseFloat(cs.paddingLeft), r = parseFloat(cs.paddingRight);
  return full ? { left: 0, width: box.clientWidth, paddingLeft: l, paddingRight: r } : { left: l, width: box.clientWidth - l - r };
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  // La dirección se decide al navegar (no con el ajuste), así cambiarlo no reinicia la página actual
  const [dir, setDir] = useState<Dir>('static');
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  // Pausa de dos cuadros al cambiar: la página nueva se monta y se dibuja antes de que arranque
  // el deslizamiento, así el primer cuadro (el más caro) no se come el inicio de la animación.
  const [hold, setHold] = useState(false);
  // Lo que muestra el reproductor: lo último que abriste (matemático o materia)
  const [now, setNowState] = useState<Now | null>(loadNow);
  const setNow = (n: Now) => { setNowState(n); saveNow(n); };
  const setCurrent = (item: Item) => setNow({ kind: 'item', item });
  const [materia, setMateria] = useState<Materia>(SEMESTRES[0].materias[0]); // la de su página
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

  const upTab = useRef<Tab | null>(null); // la página que se abrió desde el reproductor (al regresar, baja)
  const desdePdf = useRef(false); // se regresa del visor de PDF: la materia vuelve a su bibliografía
  const changeTab = (next: Tab, record = true, back = false, menu = false, up = false) => {
    const cur = tabRef.current;
    if (next !== cur) desdePdf.current = back && cur === 'pdf';
    if (next === cur) return;
    // La búsqueda se conserva al abrir un resultado y volver; al irse a otra pantalla, se borra
    if (next !== 'search' && next !== 'mate' && next !== 'materia' && next !== 'pdf') clearSearch();
    // Un campo enfocado (p. ej. la búsqueda de materias) se suelta al cambiar: el teclado se cierra ya,
    // no cuando termina de salir la página
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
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
      : up ? 'up'
      : back && cur === upTab.current ? 'down'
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
    stopScroll(box); // si la página aún se deslizaba, se frena aquí: la nueva no hereda la inercia
    if (box) scrollMem.current[cur] = box.scrollTop;
    nextScroll.current = back ? scrollMem.current[next] ?? 0 : 0;
    // En vertical (up/down) la que sale se recorta a lo que se ve en pantalla: si es larga, al subir
    // una pantalla su parte de abajo seguiría tapando a la nueva
    const vertical = d === 'up' || d === 'down';
    setLeaving(d !== 'static' && el && box && next !== leaving?.tab
      ? { tab: cur, dir: d, style: vertical
        ? { position: 'absolute', top: nextScroll.current, ...sides(box, true), height: box.clientHeight, overflow: 'hidden', '--shift': `${el.offsetTop - box.scrollTop}px` } as CSSProperties
        : { position: 'absolute', top: el.offsetTop - box.scrollTop + nextScroll.current, ...sides(box) } }
      : null);
    if (up) upTab.current = next; else if (cur === upTab.current) upTab.current = null;
    setHold(d !== 'static');
    setDir(d);
    setTab(next);
  };

  // La nueva página empieza arriba, o donde se dejó si se regresa (después de sacar la anterior del flujo)
  useLayoutEffect(() => { contentRef.current?.scrollTo({ top: nextScroll.current }); }, [tab, mate]);

  useEffect(() => {
    if (!hold) return;
    let raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => setHold(false)); });
    return () => cancelAnimationFrame(raf);
  }, [hold, tab]);

  // «Atrás» sin capas abiertas: a la pantalla anterior; en Inicio sin historial, sale
  // Portadas de tus materias (ya) y de optativas, fotos de los matemáticos y visor 3D, en segundo plano
  useEffect(() => { preloadMaterias(); preloadMates(); }, []);

  useEffect(() => setBackFallback(() => {
    const prev = history.current.pop() ?? (tabRef.current !== 'home' ? 'home' : undefined);
    if (!prev) return false;
    changeTab(prev, false, true);
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }));

  const openMate = (m: Mate, up = false) => { setMateTrail([]); trailScroll.current = []; setMate(m); setNow({ kind: 'mate', mate: m }); changeTab('mate', true, false, false, up); };
  // temaId: abrir la materia directamente en un tema de su temario (desde «temas recientes» o favoritos)
  const [temaId, setTemaId] = useState<string | undefined>();
  // PDF abierto en el visor (desde la bibliografía de una materia)
  const [pdf, setPdf] = useState<PdfFuente | null>(null);
  useEffect(() => setPdfOpener((f) => { setPdf(f); changeTab('pdf'); }));
  const openMateria = (m: Materia, up = false, tema?: string) => { setTemaId(tema); setMateria(m); setNow({ kind: 'materia', materia: m }); changeTab('materia', true, false, false, up); };
  // Tocar el reproductor lleva a la página de lo que muestra (si ya estás en ella, no hace nada)
  const openNow = (n: Now) => {
    if (n.kind === 'mate' && !(tab === 'mate' && mate.id === n.mate.id)) openMate(n.mate, true);
    else if (n.kind === 'materia' && !(tab === 'materia' && materia.id === n.materia.id)) openMateria(n.materia, true);
    else return;
    if (tab === n.kind) { nextScroll.current = 0; contentRef.current?.scrollTo({ top: 0 }); } // misma página con otro contenido: arriba
  };
  // De un matemático a otro (relaciones) con el mismo deslizamiento que entre páginas: la del
  // anterior sale hacia la izquierda y entra la del nuevo; al regresar, al revés y donde se dejó.
  const trailScroll = useRef<number[]>([]);
  const slideMate = (m: Mate, back: boolean, scroll = 0) => {
    const el = pageRef.current, box = contentRef.current;
    stopScroll(box);
    const still = !settingsStore.get().tabAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const d: Dir = still ? 'static' : back ? 'back' : 'fwd';
    nextScroll.current = scroll;
    setLeaving(d !== 'static' && el && box
      ? { tab: 'mate', dir: d, mate, style: { position: 'absolute', top: el.offsetTop - box.scrollTop + scroll, ...sides(box) } }
      : null);
    setHold(d !== 'static');
    setDir(d);
    setMate(m);
  };
  const openRelated = (m: Mate) => {
    trailScroll.current = [...trailScroll.current, contentRef.current?.scrollTop ?? 0].slice(-20);
    setMateTrail((tr) => [...tr, mate].slice(-20));
    setNow({ kind: 'mate', mate: m });
    slideMate(m, false);
  };
  useBackHandler(tab === 'mate' && mateTrail.length > 0, () => {
    const scroll = trailScroll.current.pop() ?? 0;
    slideMate(mateTrail[mateTrail.length - 1], true, scroll);
    setMateTrail((tr) => tr.slice(0, -1));
  });

  // Cada matemático que se abre pasa al principio de «Recientes», pero solo cuando termina el cambio
  // de pantalla: mientras Inicio sale deslizándose sigue montado, y su carrusel se reordenaría a la
  // vista. Ya fuera de pantalla se actualiza en segundo plano y al volver aparece en su nuevo orden.
  const switching = !!leaving || hold;
  useEffect(() => { if (tab === 'mate' && !switching) pushRecent(mate.id); }, [tab, mate, switching]);
  useEffect(() => { if (tab === 'materia' && !switching) pushMateriaReciente(materia.id); }, [tab, materia, switching]);

  const page = (t: Tab, leave = false, leavingMate?: Mate) => {
    switch (t) {
      case 'home': return <Home onSelect={setCurrent} onNavigate={(n) => changeTab(n)} onOpenMate={(m) => openMate(m)} onOpenMateria={(m, tema) => openMateria(m, false, tema)} />;
      case 'search': return <Search active={!leave} onOpenMate={(m) => openMate(m)} onOpenMateria={(m) => openMateria(m)} />;
      case 'library': return <Library active={!leave} onOpenMateria={(m) => openMateria(m)} />;
      case 'lyrics': return <Lyrics onSelect={setCurrent} />;
      case 'profile': return <Profile onNavigate={(n) => changeTab(n)} />;
      case 'peliculas': return <Peliculas />;
      case 'settings': return <Settings />;
      case 'mate': return <MatePage mate={leavingMate ?? mate} onOpenMate={openRelated} />;
      case 'materia': return <MateriaPage materia={materia} temaId={temaId} desdePdf={desdePdf.current} />;
      case 'pdf': return <PdfViewer fuente={pdf} active={!leave} />;
    }
  };

  // Mismas claves (la pestaña) para la que entra y la que sale: React conserva la instancia.
  // La del matemático lleva además su id: de uno a otro son dos páginas que se deslizan a la vez.
  const keyOf = (t: Tab, m: Mate = mate) => (t === 'mate' ? `mate:${m.id}` : t);
  const shown: { t: Tab; leave: boolean }[] = leaving ? [{ t: leaving.tab, leave: true }, { t: tab, leave: false }] : [{ t: tab, leave: false }];

  return (
    <div className={`app${now ? '' : ' no-player'}${animatedBg ? '' : ' still-bg'}${leaving || hold ? ' switching' : ''}`}>
      <Background />
      <main className="content" ref={contentRef}>
        {shown.map(({ t, leave }) => leave ? (
          <div key={keyOf(t, leaving!.mate)} className={`page-anim leave ${leaving!.dir}${hold ? ' hold' : ''}`} style={leaving!.style} aria-hidden
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) setLeaving(null); }}>
            {page(t, true, leaving!.mate)}
          </div>
        ) : (
          <div key={keyOf(t)} ref={pageRef} className={`page-anim enter ${dir}${hold ? ' hold' : ''}`}>{page(t)}</div>
        ))}
      </main>
      {now && tab !== 'pdf' && <MiniPlayer now={now} onOpen={openNow} />}
      <BottomNav active={tab} onChange={(t) => changeTab(t)} />
      <SideMenu onNavigate={(t) => changeTab(t, true, false, true)} />
    </div>
  );
}
