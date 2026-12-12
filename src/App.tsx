import { Suspense, lazy, startTransition, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import Background from './components/Background';
import BottomNav, { type Tab as TabBarra } from './components/BottomNav';
import MiniPlayer, { loadNow, saveNow, type Now } from './components/MiniPlayer';
import SideMenu from './components/SideMenu';
import Home from './pages/Home';
import Search, { clearSearch } from './pages/Search';
import Library from './pages/Library';
import { setPdfOpener, type PdfFuente } from './lib/pdf';
import { setLibroOpener, type LibroAbierto } from './lib/libroPagina';
import { SEMESTRES, pushMateriaReciente, type Materia } from './data/materias';
import { MATES, cargarDetallesMates, type Mate } from './data/mates';
import { type Item } from './data/mock';
import { pushRecent, settingsStore, useSettings } from './data/profile';
import { setBackFallback, useBackHandler } from './lib/back';
import { escucharEnlaces } from './data/social/enlaces';
import { calentar, colaLibre, fotogramas, fotosMates, huecoLibre, preloadMates, preloadMaterias, trasArranque, type ColaLibre, type Tarea } from './lib/preload';
import { bienvenidaLista, cargarBienvenida } from './lib/bienvenidaCarga';
import { stopScroll } from './lib/tap';
import { alTope } from './lib/arriba';

// Pantallas de la app: las de BottomNav más la página de un libro (materia → libro → visor de PDF)
type Tab = TabBarra | 'libro';
const BAR: Tab[] = ['home', 'search', 'library']; // pestañas de la barra inferior, de izquierda a derecha
// Pantallas que conservan la búsqueda: un resultado abierto desde Buscar y lo que se abre desde él
const KEEP_SEARCH: Tab[] = ['search', 'mate', 'materia', 'libro', 'pdf'];
// Pantallas cuyo «atrás» lleva siempre a Inicio (se abren desde Inicio o desde el menú lateral)
const BACK_HOME: Tab[] = ['calendario', 'campus', 'noticias'];
// Páginas que reciben active (= !leave): las únicas que cambian cuando empiezan a salir
const CON_ACTIVE: Tab[] = ['search', 'library', 'libro', 'pdf', 'social', 'calendario', 'noticias'];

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
// Página de un libro de la bibliografía (se abre desde la materia; de ahí, al visor de PDF)
const LibroPage = perezosa(() => import('./pages/LibroPage'));
const Social = perezosa(() => import('./pages/social/Social'));
const Legal = perezosa(() => import('./pages/legal/Legal'));
const Calendario = perezosa(() => import('./pages/Calendario'));
// Noticias: muro de noticias matemáticas (arXiv y divulgación); se abre desde Inicio
const Noticias = perezosa(() => import('./pages/Noticias'));
// Campus trae su visor 3D (three.js y trabajadores): no se precarga; se descarga solo al abrirlo y,
// una vez abierto, se queda montado (ver campusVisto abajo)
const Campus = perezosa(() => conDetalles(import('./pages/campus/Campus')));
const PEREZOSAS: Partial<Record<Tab, { cargar: () => Promise<void>; lista: () => boolean }>> = {
  lyrics: Lyrics, profile: Profile, peliculas: Peliculas, settings: Settings, mate: MatePage, materia: MateriaPage,
  pdf: PdfViewer, social: Social, legal: Legal, calendario: Calendario, campus: Campus,
  noticias: Noticias, libro: LibroPage,
};
// Orden de la precarga en segundo plano: lo que más se abre primero. El campus no va.
const PRECARGA: Tab[] = ['mate', 'materia', 'calendario', 'lyrics', 'profile', 'peliculas', 'settings', 'libro', 'pdf', 'social', 'legal', 'noticias'];
// Bienvenida: la ya cargada (main.tsx la trae antes de montar) se dibuja directo; si no, con Suspense
function Bienvenida(props: { onTerminar: () => void; onPaso: (paso: 1 | 2) => void }) {
  const Lista = bienvenidaLista();
  return Lista ? <Lista {...props} /> : <Suspense fallback={null}><BienvenidaDiferida {...props} /></Suspense>;
}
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

// Bienvenida de la primera vez (src/pages/bienvenida/): main.tsx ya trajo su trozo antes de montar
// (bienvenidaLista); BienvenidaDiferida solo actúa si no hubiera llegado
const BienvenidaDiferida = lazy(() => cargarBienvenida().then((c) => ({ default: c })));
// Fases: bv, solo la bienvenida (ni Inicio ni la barra detrás: su velo deja ver lo de abajo y no debe
// costar nada); saliendo, Inicio se monta oculto debajo y se decodifican sus imágenes; revelando,
// Inicio y la barra a la vista y la bienvenida se desvanece encima; app, lo normal.
// previa: con la bienvenida aún en el mapa, Inicio ya se montó debajo, oculto (visibility: hidden: ni
// se pinta ni se compone mientras se usa el mapa), como última tarea de la precarga espaciada; así al
// terminar no hay que montarlo (era una tarea de ~350 ms con CPU 4x justo después de tocar «Terminar»).
type Fase = 'bv' | 'previa' | 'saliendo' | 'revelando' | 'app';
const PREVIA: CSSProperties = { visibility: 'hidden', pointerEvents: 'none' };
// Inicio montado bajo la bienvenida mientras sale: casi transparente en vez de visibility: hidden. Con
// hidden el navegador no lo pinta ni lo rasteriza, y todo ese trabajo (pintar Inicio entero, ~100 ms
// en un teléfono medio) caía en el primer fotograma de la revelación. Con opacidad .002 (bajo el velo
// de la bienvenida no se distingue) se pinta y rasteriza antes; revelarlo es solo un cambio de
// opacidad que hace la GPU. Sin toques mientras tanto (la bienvenida inerte no los detiene).
const OCULTO: CSSProperties = { opacity: 0.002, pointerEvents: 'none' };
const PORTADA_CAMPUS = `${import.meta.env.BASE_URL}campus/portada.webp`;

export default function App({ bienvenida = false }: { bienvenida?: boolean }) {
  const [fase, setFase] = useState<Fase>(bienvenida ? 'bv' : 'app');
  const enApp = fase === 'app';
  const conInicio = fase !== 'bv'; // Inicio (o la pantalla actual) montado
  const conBarra = fase === 'revelando' || enApp;
  // La barra se monta ya al salir, casi transparente bajo la bienvenida (clase bv-saliendo en .app, como
  // OCULTO): montarla en el primer fotograma de la revelación costaba ~50-100 ms con CPU 4x
  const conNav = fase === 'saliendo' || conBarra;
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
  // Se regresa de la página de un libro (o del visor de PDF, si se abrió directo): la materia vuelve a su bibliografía
  const desdePdf = useRef(false);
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
    desdePdf.current = back && (cur === 'libro' || cur === 'pdf');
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
  // Con bienvenida empieza al terminarla (lo que ya se precargó durante ella no se repite).
  useEffect(() => {
    if (!enApp) return;
    preloadMaterias(); preloadMates();
    // Cuenta desde que se fue la pantalla de carga, para no competir con su animación
    let t = 0, vivo = true;
    trasArranque(() => { if (vivo) t = window.setTimeout(() => { precargarPaginas(); cargarDetallesMates().catch(() => {}); }, 1500); });
    return () => { vivo = false; clearTimeout(t); };
  }, [enApp]);

  // ---------- Bienvenida de la primera vez ----------
  // Mientras dura, la app se precarga por partes y espaciada (colaLibre: una tarea por hueco libre, en
  // pausa durante las animaciones de la bienvenida, los toques y el desplazamiento). Paso 1 (perfil):
  // lo que enseña la primera pantalla de Inicio (portadas de tus materias y sus fotos borrosas, las
  // primeras fotos de matemáticos). Paso 2 (mapa): el código de las páginas, los detalles de los
  // matemáticos, el resto de sus fotos y la portada del campus. El visor 3D y KaTeX no: van después,
  // como siempre (preloadMates, arriba), porque leer el pack de modelos ocupa el hilo principal.
  const cola = useRef<ColaLibre | null>(null);
  const tandas = useRef({ uno: false, dos: false });
  useEffect(() => {
    if (!bienvenida) return;
    const c = colaLibre('.bv');
    cola.current = c;
    tandas.current = { uno: false, dos: false };
    let t = 0, vivo = true;
    // Tras el fundido de la pantalla de carga y un respiro (la bienvenida acaba de aparecer)
    trasArranque(() => { if (vivo) t = window.setTimeout(() => agregarTanda(1), 600); });
    return () => { vivo = false; clearTimeout(t); c.detener(); if (cola.current === c) cola.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const agregarTanda = (n: 1 | 2) => {
    const c = cola.current, hecho = tandas.current;
    if (!c) return;
    if (n === 2 && !hecho.uno) agregarTanda(1); // se llegó al mapa antes de empezar: primero lo de Inicio
    if (n === 1 ? hecho.uno : hecho.dos) return;
    if (n === 1) hecho.uno = true; else hecho.dos = true;
    const tareas: Tarea[] = n === 1
      ? [() => preloadMaterias(), () => fotosMates(0, 6), () => fotosMates(6, 12)]
      : [
        ...PRECARGA.map((p): Tarea => () => PEREZOSAS[p]!.cargar()),
        // Inicio oculto debajo, ya con su código y sus imágenes (tanda 1): montarlo pronto en el mapa
        // hace más probable que al tocar «Terminar» ya esté listo (ver la fase previa)
        () => startTransition(() => setFase((f) => (f === 'bv' ? 'previa' : f))),
        () => cargarDetallesMates(),
        ...Array.from({ length: Math.ceil(Math.max(0, MATES.length - 12) / 8) }, (_, i): Tarea => () => fotosMates(12 + i * 8, 20 + i * 8)),
        () => calentar(PORTADA_CAMPUS),
      ];
    c.agregar(tareas);
  };
  // onPaso: 1 al montarse (perfil) y al volver a él, 2 al entrar al mapa. El cambio de pantalla empieza
  // ahora: nada de la cola durante su transición
  const alPaso = useCallback((p: 1 | 2) => {
    cola.current?.pausar(450);
    if (p === 2) agregarTanda(2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Al terminar: la cola se suelta (lo que falte lo hace la precarga normal) y se monta Inicio debajo,
  // oculto, en una transición (React lo reparte en trozos y deja pasar los fotogramas). Sus datos, código
  // e imágenes ya están precargados: montarlo es solo React.
  const terminarBienvenida = useCallback(() => {
    cola.current?.detener();
    cola.current = null;
    startTransition(() => setFase((f) => (f === 'bv' || f === 'previa' ? 'saliendo' : f)));
  }, []);
  // Inicio ya montado (oculto): dos fotogramas, sus imágenes visibles decodificadas, otros dos y un hueco
  // libre (efectos de Inicio y tandas de sus carruseles terminados), como antes del fundido del logo.
  // Mientras tanto la bienvenida sigue encima, sin responder a toques.
  useLayoutEffect(() => {
    if (fase !== 'saliendo') return;
    const bv = document.querySelector<HTMLElement>('.app .bv');
    if (bv) bv.inert = true;
    let vivo = true;
    fotogramas(2).then(() => imagenesListas(contentRef.current, 350)).then(() => fotogramas(2)).then(() => huecoLibre(400))
      .then(() => { if (vivo) setFase('revelando'); });
    return () => { vivo = false; };
  }, [fase]);
  // Inicio y la barra a la vista en el mismo fotograma en que empieza a irse la bienvenida (solo
  // opacity y transform: lo anima la GPU, aunque el primer fotograma rasterice Inicio). Al terminar se
  // desmonta.
  useLayoutEffect(() => {
    if (fase !== 'revelando') return;
    const bv = document.querySelector<HTMLElement>('.app .bv');
    if (!bv || typeof bv.animate !== 'function') { setFase('app'); return; }
    const quieto = still();
    const anim = bv.animate(
      quieto ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.98)' }],
      { duration: quieto ? 200 : 480, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' },
    );
    let vivo = true;
    anim.finished.then(() => { if (vivo) setFase('app'); }, () => { if (vivo) setFase('app'); });
    return () => { vivo = false; };
  }, [fase]);
  // «Atrás» mientras sale la bienvenida: no hace nada (en el paso 1 sale de la app, como en Inicio, y en
  // el paso 2 la propia bienvenida regresa al perfil)
  useBackHandler(fase === 'saliendo' || fase === 'revelando', () => {});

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
  // Libro abierto en su página (desde la bibliografía de una materia); «atrás» desde el visor vuelve aquí
  const [libro, setLibro] = useState<LibroAbierto | null>(null);
  useEffect(() => setLibroOpener((l) => { setLibro(l); changeTab('libro'); }));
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
  // Chat que pidió abrir el menú lateral (uid del amigo): Social lo abre directo y avisa para limpiarlo
  const [chatPendiente, setChatPendiente] = useState<string | null>(null);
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
      // Desde el menú lateral: guarda el chat y va a Social (si ya está ahí, solo cambia la prop)
      openChat: (uid: string) => { setChatPendiente(uid); a.current.changeTab('social', true, false, true); },
      chatAbierto: () => setChatPendiente(null),
    };
  }, []);
  // Fondo, menú lateral, reproductor y barra: elementos guardados mientras no cambien sus props. App se
  // renderiza tres veces en cada cambio de pantalla (una de ellas en el primer cuadro del deslizamiento)
  // y así no se rehacen; se siguen actualizando solos con sus almacenes.
  const fondo = useMemo(() => <Background />, []);
  const menu = useMemo(() => <SideMenu onNavigate={cb.tabMenu} onOpenMateria={cb.openMateria} onOpenChat={cb.openChat} />, [cb]);
  const barra = useMemo(() => <BottomNav active={tab as TabBarra} onChange={cb.tabBar} />, [tab, cb]);
  const reproductor = useMemo(() => (now ? <MiniPlayer now={now} onOpen={cb.openNow} /> : null), [now, cb]);

  // Enlaces para agregar amigos (https://usisima-99092.web.app/agregar… o usisima://agregar…): abren
  // la parte social, que toma el código pendiente (enlaces.ts no carga Firebase)
  // Durante la bienvenida se guarda para cuando termine
  const socialPendiente = useRef(false);
  const faseRef = useRef(fase);
  faseRef.current = fase;
  useEffect(() => escucharEnlaces(() => {
    if (faseRef.current === 'app') acciones.current.changeTab('social');
    else socialPendiente.current = true;
  }), []);
  useEffect(() => {
    if (enApp && socialPendiente.current) { socialPendiente.current = false; acciones.current.changeTab('social'); }
  }, [enApp]);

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
      case 'libro': return <Suspense fallback={null}><LibroPage.Diferida libro={libro} active={!leave} /></Suspense>;
      case 'pdf': return <Suspense fallback={null}><PdfViewer.Diferida fuente={pdf} active={!leave} /></Suspense>;
      case 'social': return <Suspense fallback={null}><Social.Diferida active={!leave} onOpenMate={cb.openMate} onOpenMateria={cb.openMateria} onNavigate={cb.navigate}
        abrirChat={chatPendiente} onChatAbierto={cb.chatAbierto} /></Suspense>;
      case 'legal': return <Suspense fallback={null}><Legal.Diferida /></Suspense>;
      case 'calendario': return <Suspense fallback={null}><Calendario.Diferida active={!leave} onOpenMateria={cb.openMateria} /></Suspense>;
      case 'noticias': return <Suspense fallback={null}><Noticias.Diferida active={!leave} /></Suspense>;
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
      : t === 'libro' ? [sale, libro]
      : t === 'pdf' ? [leave, pdf]
      : t === 'social' ? [sale, chatPendiente]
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
    <div className={`app${now ? '' : ' no-player'}${animatedBg ? '' : ' still-bg'}${leaving || hold ? ' switching' : ''}${conPdf ? ' con-pdf' : ''}${fase === 'saliendo' ? ' bv-saliendo' : ''}`}>
      {fondo}
      {conInicio && <main className="content" ref={contentRef} style={fase === 'saliendo' ? OCULTO : fase === 'previa' ? PREVIA : undefined}
        aria-hidden={fase === 'saliendo' || fase === 'previa' || undefined}>
        {shown.map(({ t, leave }) => leave ? (
          <div key={keyOf(t, leaving!.mate)} className={`page-anim leave ${leaving!.dir}${hold ? ' hold' : ''}`} style={leaving!.style} aria-hidden
            onAnimationEnd={(e) => { if (e.target === e.currentTarget) setLeaving(null); }}>
            {cached(keyOf(t, leaving!.mate), t, true, leaving!.mate)}
          </div>
        ) : (
          <div key={keyOf(t)} ref={pageRef} className={`page-anim enter ${dir}${hold ? ' hold' : ''}`}>{cached(keyOf(t), t, false)}</div>
        ))}
      </main>}
      {/* Ya descargado al llegar aquí (changeTab espera a su código): se dibuja directo */}
      {conInicio && campusVisto.current && <Suspense fallback={null}><Campus.Diferida active={campusActivo} onOpenMate={cb.openMate} /></Suspense>}
      {conBarra && tab !== 'pdf' && tab !== 'campus' && reproductor}
      {conNav && barra}
      {conInicio && fase !== 'previa' && menu /* el menú lateral (y su gesto desde el borde) no, mientras sigue la bienvenida */}
      {!enApp && <Bienvenida onTerminar={terminarBienvenida} onPaso={alPaso} />}
    </div>
  );
}
