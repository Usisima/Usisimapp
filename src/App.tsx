import { Suspense, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import Background from './components/Background';
import BottomNav, { type Tab } from './components/BottomNav';
import MiniPlayer, { loadNow, saveNow, type Now } from './components/MiniPlayer';
import SideMenu from './components/SideMenu';
import Home from './pages/Home';
import Search, { clearSearch } from './pages/Search';
import Library from './pages/Library';
import { setPdfOpener, type PdfFuente } from './lib/pdf';
import { SEMESTRES, pushMateriaReciente, type Materia } from './data/materias';
import { MATES, cargarDetallesMates, type Mate } from './data/mates';
import { type Item } from './data/mock';
import { pushRecent, settingsStore, useSettings } from './data/profile';
import { setBackFallback, useBackHandler } from './lib/back';
import { escucharEnlaces } from './data/social/enlaces';
import { preloadMates, preloadMaterias, trasArranque } from './lib/preload';
import { stopScroll } from './lib/tap';
import { alTope } from './lib/arriba';

const BAR: Tab[] = ['home', 'search', 'library']; // pestañas de la barra inferior, de izquierda a derecha
// Pantallas que conservan la búsqueda: un resultado abierto desde Buscar y lo que se abre desde él
const KEEP_SEARCH: Tab[] = ['search', 'mate', 'materia', 'pdf'];
// Pantallas cuyo «atrás» lleva siempre a Inicio (se abren desde Inicio o desde el menú lateral)
const BACK_HOME: Tab[] = ['calendario', 'campus'];
// Páginas que reciben active (= !leave): las únicas que cambian cuando empiezan a salir
const CON_ACTIVE: Tab[] = ['search', 'library', 'pdf', 'social', 'calendario'];

// fwd: la nueva entra por la derecha y la anterior sale por la izquierda; back: al revés
// up: abierta desde el reproductor, sube desde abajo; down: al regresar de ella, baja
// static: sin animación (desactivada en Ajustes o por el sistema)
type Dir = 'fwd' | 'back' | 'up' | 'down' | 'static';
const still = () => !settingsStore.get().tabAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
// mate: el matemático de la página que sale, cuando se pasa de uno a otro por sus relaciones
interface Leaving { tab: Tab; dir: Dir; style: CSSProperties; mate?: Mate }
// Ancho de la página que sale, medido en el contenedor (no en la capa, que en vertical se ensancha).
// full: la capa abarca también los márgenes, para que el fondo de la materia no se recorte a los lados
function sides(box: HTMLElement, full = false): CSSProperties {
  const cs = getComputedStyle(box), l = parseFloat(cs.paddingLeft), r = parseFloat(cs.paddingRight);
  return full ? { left: 0, width: box.clientWidth, paddingLeft: l, paddingRight: r } : { left: l, width: box.clientWidth - l - r };
}

// Páginas fuera del arranque: cada una va en su propio trozo y se descarga en segundo plano poco
// después de abrir la app (precargarPaginas). Si se abre una que aún no llegó, changeTab espera a que
// llegue antes de cambiar de pantalla: así nunca se desliza una página vacía. Diferida es un componente
// fijo para cada página (no cambia de tipo al cargar, así React no la vuelve a montar) y, ya cargada,
// dibuja la página directo; el Suspense de alrededor solo actúa si algo la pidiera antes de tiempo.
interface Perezosa<P> { Diferida: ComponentType<P>; cargar: () => Promise<void>; lista: () => boolean }
function perezosa<P extends object>(importar: () => Promise<{ default: ComponentType<P> }>): Perezosa<P> {
  let Comp: ComponentType<P> | null = null;
  let promesa: Promise<void> | null = null;
  // Si falla (sin red en el navegador) se olvida la promesa: el siguiente intento la vuelve a pedir
  const cargar = () => promesa ??= importar().then((m) => { Comp = m.default; }, (e) => { promesa = null; throw e; });
  function Diferida(props: P) {
    if (!Comp) use(cargar());
    return Comp ? <Comp {...props} /> : null;
  }
  return { Diferida, cargar, lista: () => !!Comp };
}
// La página de un matemático y el campus usan su biografía y relaciones (cargadas aparte, mates.ts)
const conDetalles = <M,>(m: Promise<M>) => Promise.all([m, cargarDetallesMates()]).then(([x]) => x);
const Lyrics = perezosa(() => import('./pages/Lyrics'));
const Profile = perezosa(() => import('./pages/Profile'));
const Peliculas = perezosa(() => import('./pages/Peliculas'));
const Settings = perezosa(() => import('./pages/Settings'));
const MatePage = perezosa(() => conDetalles(import('./pages/MatePage')));
const MateriaPage = perezosa(() => import('./pages/MateriaPage'));
const PdfViewer = perezosa(() => import('./pages/PdfViewer'));
const Social = perezosa(() => import('./pages/social/Social'));
const Legal = perezosa(() => import('./pages/legal/Legal'));
const Calendario = perezosa(() => import('./pages/Calendario'));
// Campus trae su visor 3D (three.js y trabajadores): no se precarga; se descarga solo al abrirlo y,
// una vez abierto, se queda montado (ver campusVisto abajo)
const Campus = perezosa(() => conDetalles(import('./pages/campus/Campus')));
const PEREZOSAS: Partial<Record<Tab, { cargar: () => Promise<void>; lista: () => boolean }>> = {
  lyrics: Lyrics, profile: Profile, peliculas: Peliculas, settings: Settings, mate: MatePage, materia: MateriaPage,
  pdf: PdfViewer, social: Social, legal: Legal, calendario: Calendario, campus: Campus,
};
// Orden de la precarga en segundo plano: lo que más se abre primero. El campus no va.
const PRECARGA: Tab[] = ['mate', 'materia', 'calendario', 'lyrics', 'profile', 'peliculas', 'settings', 'pdf', 'social', 'legal'];
function precargarPaginas() {
  const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 200));
  const cola = [...PRECARGA];
  const sigue = () => {
    const t = cola.shift();
    if (t) PEREZOSAS[t]!.cargar().catch(() => {}).finally(() => idle(sigue));
  };
  idle(sigue);
}

// Antes de soltar el deslizamiento: las imágenes que se ven de la página que entra, ya decodificadas.
// Sin esto la página se pinta un fotograma sin ellas (decoding="async", loading="lazy" o los fondos
// --blur en CSS) y aparecen de golpe a media animación. Como mucho `max` ms: una imagen de la red que
// tarda no detiene la transición (sigue cargando y aparece cuando llegue, como antes).
const enEspera: HTMLImageElement[] = [];
function imagenesListas(root: HTMLElement | null, max: number): Promise<unknown> {
  if (!root) return Promise.resolve();
  const vh = window.innerHeight, tareas: Promise<unknown>[] = [], vistas = new Set<string>();
  // Solo lo que queda a la vista en vertical (en horizontal la página aún está fuera, deslizada)
  const visible = (el: Element) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < vh && r.height > 0; };
  const calentar = (src: string) => {
    if (!src || vistas.has(src) || tareas.length >= 24) return;
    vistas.add(src);
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    enEspera.push(img); // referencia viva mientras decodifica
    tareas.push(img.decode().catch(() => {}).finally(() => { const i = enEspera.indexOf(img); if (i >= 0) enEspera.splice(i, 1); }));
  };
  for (const img of root.querySelectorAll('img')) {
    if (tareas.length >= 24) break;
    if (!img.getAttribute('src') || !visible(img)) continue;
    // Las perezosas aún no piden su archivo: se calienta la caché con una copia
    if (img.loading === 'lazy' && !img.complete) calentar(img.currentSrc || img.src);
    else tareas.push(img.decode().catch(() => {}));
  }
  // Fondos en CSS que llegan por estilo en línea (--blur, --cover, --bg-img…)
  for (const el of root.querySelectorAll<HTMLElement>('[style*="url("]')) {
    if (tareas.length >= 24) break;
    if (!visible(el)) continue;
    for (const m of (el.getAttribute('style') ?? '').matchAll(/url\(["']?([^"')]+)["']?\)/g)) calentar(m[1]);
  }
  if (!tareas.length) return Promise.resolve();
  return Promise.race([Promise.all(tareas), new Promise((r) => setTimeout(r, max))]);
}

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  // La dirección se decide al navegar (no con el ajuste), así cambiarlo no reinicia la página actual
  const [dir, setDir] = useState<Dir>('static');
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const leavingRef = useRef(leaving);
  leavingRef.current = leaving;
  // Pausa de dos cuadros al cambiar: la página nueva se monta y se dibuja antes de que arranque
  // el deslizamiento, así el primer cuadro (el más caro) no se come el inicio de la animación.
  const [hold, setHold] = useState(false);
  // Lo que muestra el reproductor: lo último que abriste (matemático o materia)
  const [now, setNowState] = useState<Now | null>(loadNow);
  const setNow = (n: Now) => { setNowState(n); saveNow(n); };
  // Canciones, letras y películas no cambian el reproductor: solo lo cambian matemáticos y materias
  const setCurrent = (_item: Item) => {};
  const [materia, setMateria] = useState<Materia>(SEMESTRES[0].materias[0]); // la de su página
  const [mate, setMate] = useState<Mate>(MATES[0]); // el de la página biográfica
  // Matemáticos abiertos desde las relaciones de otro: «atrás» vuelve al anterior antes de salir
  const [mateTrail, setMateTrail] = useState<Mate[]>([]);
  const { animatedBg } = useSettings();
  const contentRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const backStack = useRef<Tab[]>([]); // pantallas anteriores, para «atrás» (no es el history del navegador)
  const scrollMem = useRef<Partial<Record<Tab, number>>>({}); // scroll de cada pantalla al salir
  const nextScroll = useRef(0);
  const origin = useRef(new Map<Tab, Tab>()); // pestaña de la barra desde la que se abrió cada página interior

  const upTab = useRef<Tab | null>(null); // la página que se abrió desde el reproductor (al regresar, baja)
  const desdePdf = useRef(false); // se regresa del visor de PDF: la materia vuelve a su bibliografía
  const turno = useRef(0); // el último cambio pedido: uno que esperaba su página queda sin efecto
  const changeTab = (next: Tab, record = true, back = false, menu = false, up = false) => {
    const cur = tabRef.current;
    const t = ++turno.current;
    if (next === cur) return;
    // Página aún sin descargar: se cambia cuando llegue (ya montada y dibujable, sin cuadros vacíos)
    const carga = PEREZOSAS[next];
    if (carga && !carga.lista()) {
      carga.cargar().then(() => {
        if (t === turno.current) acciones.current.changeTab(next, record, back, menu, up);
      }, (e) => console.warn(`No se pudo cargar «${next}»:`, e));
      return;
    }
    desdePdf.current = back && cur === 'pdf';
    // La búsqueda se conserva al abrir un resultado y volver; al irse a otra pantalla, se borra
    if (!KEEP_SEARCH.includes(next)) clearSearch();
    // Un campo enfocado (p. ej. la búsqueda de materias) se suelta al cambiar: el teclado se cierra ya,
    // no cuando termina de salir la página
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    // Historial como pila: volver a una pantalla que ya está en él lo recorta hasta ahí
    // (Inicio → Buscar → Biblioteca → Inicio deja el historial vacío: «atrás» en Inicio sale).
    if (record) {
      const i = backStack.current.indexOf(next);
      backStack.current = i >= 0 ? backStack.current.slice(0, i) : [...backStack.current, cur].slice(-10);
    }
    if (record && !BAR.includes(next)) origin.current.set(next, BAR.includes(cur) ? cur : origin.current.get(cur) ?? 'home');
    // La dirección sigue al usuario: abrir una página (también desde el menú lateral) entra por la
    // derecha; regresar, por la izquierda; entre pestañas de la barra, hacia donde está la pestaña.
    const d: Dir = still() ? 'static'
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
    setLeaving(d !== 'static' && el && box && next !== leavingRef.current?.tab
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
  useLayoutEffect(() => { contentRef.current?.scrollTo({ top: nextScroll.current }); }, [tab, mate, materia]);

  useEffect(() => {
    if (!hold) return;
    let vivo = true;
    const listas = imagenesListas(pageRef.current, 160);
    let raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => { listas.then(() => { if (vivo) setHold(false); }); }); });
    return () => { vivo = false; cancelAnimationFrame(raf); };
  }, [hold, tab, mate]);

  // Portadas de tus materias (ya) y de optativas, fotos de los matemáticos y visor 3D, en segundo
  // plano; luego el código de las páginas que no van en el arranque y los detalles de los
  // matemáticos. El campus no se precarga: se descarga solo al abrirlo.
  useEffect(() => {
    preloadMaterias(); preloadMates();
    // Cuenta desde que se fue la pantalla de carga, para no competir con su animación
    let t = 0, vivo = true;
    trasArranque(() => { if (vivo) t = window.setTimeout(() => { precargarPaginas(); cargarDetallesMates().catch(() => {}); }, 1500); });
    return () => { vivo = false; clearTimeout(t); };
  }, []);

  // «Atrás» sin capas abiertas: a la pantalla anterior; en Inicio sin historial, sale
  useEffect(() => setBackFallback(() => {
    if (BACK_HOME.includes(tabRef.current)) {
      // Siempre a Inicio; el historial se recorta hasta él (o se vacía si no estaba)
      const i = backStack.current.indexOf('home');
      backStack.current = i >= 0 ? backStack.current.slice(0, i) : [];
      changeTab('home', false, true);
      return true;
    }
    const prev = backStack.current.pop() ?? (tabRef.current !== 'home' ? 'home' : undefined);
    if (!prev) return false;
    changeTab(prev, false, true);
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }));

  // De un matemático a otro (relaciones): scroll en que se dejó cada uno, para volver ahí
  const trailScroll = useRef<number[]>([]);
  // Abrir una página con contenido (matemático, materia) cuyo código aún no llegó: se espera antes de
  // tocar el estado. Si no, cambiar mate o materia ya movería el scroll de la página actual (efecto de
  // arriba) antes de que empiece el cambio de pantalla.
  const cuandoLista = (t: Tab, f: () => void) => {
    const carga = PEREZOSAS[t];
    if (!carga || carga.lista()) { f(); return; }
    const k = ++turno.current;
    carga.cargar().then(() => { if (k === turno.current) f(); }, (e) => console.warn(`No se pudo cargar «${t}»:`, e));
  };
  const openMate = (m: Mate, up = false) => cuandoLista('mate', () => { setMateTrail([]); trailScroll.current = []; setMate(m); setNow({ kind: 'mate', mate: m }); changeTab('mate', true, false, false, up); });
  // temaId: abrir la materia directamente en un tema de su temario (desde «temas recientes» o favoritos)
  const [temaId, setTemaId] = useState<string | undefined>();
  // PDF abierto en el visor (desde la bibliografía de una materia)
  const [pdf, setPdf] = useState<PdfFuente | null>(null);
  useEffect(() => setPdfOpener((f) => { setPdf(f); changeTab('pdf'); }));
  const openMateria = (m: Materia, up = false, tema?: string) => cuandoLista('materia', () => { setTemaId(tema); setMateria(m); setNow({ kind: 'materia', materia: m }); changeTab('materia', true, false, false, up); });
  // Tocar el reproductor lleva a la página de lo que muestra (si ya estás en ella, no hace nada)
  const openNow = (n: Now) => {
    if (n.kind === 'mate' && !(tab === 'mate' && mate.id === n.mate.id)) openMate(n.mate, true);
    else if (n.kind === 'materia' && !(tab === 'materia' && materia.id === n.materia.id)) openMateria(n.materia, true);
    else return;
    if (tab === n.kind) nextScroll.current = 0; // misma página con otro contenido: arriba (al cambiar mate o materia)
  };
  // De un matemático a otro (relaciones) con el mismo deslizamiento que entre páginas: la del
  // anterior sale hacia la izquierda y entra la del nuevo; al regresar, al revés y donde se dejó.
  const slideMate = (m: Mate, back: boolean, scroll = 0) => {
    const el = pageRef.current, box = contentRef.current;
    stopScroll(box);
    const d: Dir = still() ? 'static' : back ? 'back' : 'fwd';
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

  // Las páginas reciben funciones estables que llaman a la versión más reciente de cada acción: así
  // su elemento puede guardarse (abajo) sin quedarse con un cierre viejo.
  const acciones = useRef({ changeTab, openMate, openMateria, openRelated, setCurrent, openNow });
  acciones.current = { changeTab, openMate, openMateria, openRelated, setCurrent, openNow };
  const cb = useMemo(() => {
    const a = acciones;
    return {
      select: (item: Item) => a.current.setCurrent(item),
      navigate: (n: Tab) => a.current.changeTab(n),
      openMate: (m: Mate) => a.current.openMate(m),
      openMateria: (m: Materia) => a.current.openMateria(m),
      openMateriaTema: (m: Materia, tema?: string) => a.current.openMateria(m, false, tema),
      openRelated: (m: Mate) => a.current.openRelated(m),
      openLegal: () => a.current.changeTab('legal'),
      openNow: (n: Now) => a.current.openNow(n),
      // Tocar la pestaña en la que ya estás sube al principio de esa pantalla, animado
      tabBar: (t: Tab) => (t === tabRef.current ? alTope() : a.current.changeTab(t)),
      tabMenu: (t: Tab) => a.current.changeTab(t, true, false, true),
    };
  }, []);
  // Fondo, menú lateral, reproductor y barra: elementos guardados mientras no cambien sus props. App se
  // renderiza tres veces en cada cambio de pantalla (una de ellas en el primer cuadro del deslizamiento)
  // y así no se rehacen; se siguen actualizando solos con sus almacenes.
  const fondo = useMemo(() => <Background />, []);
  const menu = useMemo(() => <SideMenu onNavigate={cb.tabMenu} />, [cb]);
  const barra = useMemo(() => <BottomNav active={tab} onChange={cb.tabBar} />, [tab, cb]);
  const reproductor = useMemo(() => (now ? <MiniPlayer now={now} onOpen={cb.openNow} /> : null), [now, cb]);

  // Enlaces para agregar amigos (https://usisima-99092.web.app/agregar… o usisima://agregar…): abren
  // la parte social, que toma el código pendiente (enlaces.ts no carga Firebase)
  useEffect(() => escucharEnlaces(() => acciones.current.changeTab('social')), []);

  const page = (t: Tab, leave = false, leavingMate?: Mate) => {
    switch (t) {
      case 'home': return <Home onSelect={cb.select} onNavigate={cb.navigate} onOpenMate={cb.openMate} onOpenMateria={cb.openMateriaTema} />;
      case 'search': return <Search active={!leave} onOpenMate={cb.openMate} onOpenMateria={cb.openMateria} />;
      case 'library': return <Library active={!leave} onOpenMateria={cb.openMateria} />;
      case 'lyrics': return <Suspense fallback={null}><Lyrics.Diferida onSelect={cb.select} /></Suspense>;
      case 'profile': return <Suspense fallback={null}><Profile.Diferida onNavigate={cb.navigate} /></Suspense>;
      case 'peliculas': return <Suspense fallback={null}><Peliculas.Diferida /></Suspense>;
      case 'settings': return <Suspense fallback={null}><Settings.Diferida onOpenLegal={cb.openLegal} /></Suspense>;
      case 'mate': return <Suspense fallback={null}><MatePage.Diferida mate={leavingMate ?? mate} onOpenMate={cb.openRelated} /></Suspense>;
      case 'materia': return <Suspense fallback={null}><MateriaPage.Diferida materia={materia} temaId={temaId} desdePdf={desdePdf.current} /></Suspense>;
      case 'pdf': return <Suspense fallback={null}><PdfViewer.Diferida fuente={pdf} active={!leave} /></Suspense>;
      case 'social': return <Suspense fallback={null}><Social.Diferida active={!leave} onOpenMate={cb.openMate} onOpenMateria={cb.openMateria} onNavigate={cb.navigate} /></Suspense>;
      case 'legal': return <Suspense fallback={null}><Legal.Diferida /></Suspense>;
      case 'calendario': return <Suspense fallback={null}><Calendario.Diferida active={!leave} onOpenMateria={cb.openMateria} /></Suspense>;
      // El campus se dibuja fuera de las páginas (ver abajo): aquí solo queda el hueco para la transición
      case 'campus': return <div className="campus-hueco" />;
    }
  };
  // Elemento de cada página guardado mientras no cambien sus props: React reconoce el mismo objeto y no
  // vuelve a renderizar la página. Al cambiar de pantalla App se renderiza tres veces seguidas (sale
  // la anterior, se suelta la pausa, termina); la del medio cae justo en el primer fotograma del
  // deslizamiento y rehacer ahí Inicio o Biblioteca enteras se comía ese fotograma. Las páginas
  // siguen actualizándose solas con sus almacenes (useSyncExternalStore / estado propio).
  const cache = useRef(new Map<string, { deps: unknown[]; el: ReactNode }>());
  const campusVisto = useRef(false);
  const cached = (k: string, t: Tab, leave: boolean, leavingMate?: Mate) => {
    // leave solo cuenta en las páginas que reciben active: las demás no cambian al empezar a salir y
    // se reutiliza su elemento (antes se rehacía Inicio, la materia o el matemático entero en ese cuadro)
    const sale = CON_ACTIVE.includes(t) ? leave : false;
    const deps: unknown[] = t === 'mate' ? [leavingMate ?? mate]
      : t === 'materia' ? [materia, temaId, desdePdf.current]
      : t === 'pdf' ? [leave, pdf]
      : [sale];
    const prev = cache.current.get(k);
    if (prev && prev.deps.length === deps.length && prev.deps.every((d, i) => Object.is(d, deps[i]))) return prev.el;
    const el = page(t, leave, leavingMate);
    cache.current.set(k, { deps, el });
    return el;
  };

  // Mismas claves (la pestaña) para la que entra y la que sale: React conserva la instancia.
  // La del matemático lleva además su id: de uno a otro son dos páginas que se deslizan a la vez.
  const keyOf = (t: Tab, m: Mate = mate) => (t === 'mate' ? `mate:${m.id}` : t);
  const shown: { t: Tab; leave: boolean }[] = leaving ? [{ t: leaving.tab, leave: true }, { t: tab, leave: false }] : [{ t: tab, leave: false }];
  // Lo guardado de las páginas que ya no están se suelta
  const vivas = new Set(shown.map(({ t, leave }) => keyOf(t, leave ? leaving!.mate : mate)));
  for (const k of cache.current.keys()) if (!vivas.has(k)) cache.current.delete(k);
  // Campus: una vez abierto se queda montado y en pausa al salir, para no volver a cargar el 3D al regresar
  if (tab === 'campus' && !campusVisto.current) campusVisto.current = true;
  const campusActivo = tab === 'campus' && !(leaving && leaving.tab === 'campus');
  // Visor de PDF a la vista (entrando, abierto o saliendo): clase en .app en vez de .app:has(.pdfv), que
  // obligaba al navegador a revisar ese selector en cada cambio del DOM de toda la app
  const conPdf = !!pdf && (tab === 'pdf' || leaving?.tab === 'pdf');

  return (
    <div className={`app${now ? '' : ' no-player'}${animatedBg ? '' : ' still-bg'}${leaving || hold ? ' switching' : ''}${conPdf ? ' con-pdf' : ''}`}>
      {fondo}
      <main className="content" ref={contentRef}>
        {shown.map(({ t, leave }) => leave ? (
          <div key={keyOf(t, leaving!.mate)} className={`page-anim leave ${leaving!.dir}${hold ? ' hold' : ''}`} style={leaving!.style} aria-hidden
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) setLeaving(null); }}>
            {cached(keyOf(t, leaving!.mate), t, true, leaving!.mate)}
          </div>
        ) : (
          <div key={keyOf(t)} ref={pageRef} className={`page-anim enter ${dir}${hold ? ' hold' : ''}`}>{cached(keyOf(t), t, false)}</div>
        ))}
      </main>
      {/* Ya descargado al llegar aquí (changeTab espera a su código): se dibuja directo */}
      {campusVisto.current && <Suspense fallback={null}><Campus.Diferida active={campusActivo} onOpenMate={cb.openMate} /></Suspense>}
      {tab !== 'pdf' && tab !== 'campus' && reproductor}
      {barra}
      {menu}
    </div>
  );
}
