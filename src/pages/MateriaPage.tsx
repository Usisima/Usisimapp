import { startTransition, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { BackIcon, StarIcon } from '../components/Icons';
import MateriaTemario from '../components/MateriaTemario';
import MateriaClase from '../components/MateriaClase';
import MateriaBiblio from '../components/MateriaBiblio';
import MateriaAvance from '../components/MateriaAvance';
import MateriaResultados from '../components/MateriaResultados';
import { goBack } from '../lib/back';
import { stopScroll, tapProps } from '../lib/tap';
import { materiaBlur, materiaColor, materiaImg, ubicacion, useMaterias, type Materia } from '../data/materias';
import { isFavMateria, toggleFavMateria, useFavoritos } from '../data/favoritos';
import { bibliografia, useTemario } from '../data/temarioCarga';
import { avanceDe, useAvance } from '../data/avance';
import { useTieneContenido } from '../data/contenido';
import { settingsStore } from '../data/profile';

// «#rrggbb» o «#rgb» → «r, g, b» (para rgba(var(--c-rgb), α)); otro formato: gris neutro
const rgb = (hex: string) => {
  const h = /^#[0-9a-f]{3}$/i.test(hex) ? hex.replace(/[0-9a-f]/gi, (x) => x + x) : hex;
  if (!/^#[0-9a-f]{6}$/i.test(h)) return '85, 85, 102';
  const n = parseInt(h.slice(1), 16);
  return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
};

type Tab = 'temario' | 'clase' | 'biblio' | 'avance' | 'resultados';
const TODAS: Tab[] = ['temario', 'clase', 'biblio', 'avance', 'resultados'];
// Pestañas de una materia: «Clase» (demostraciones y ejercicios) solo si el índice del contenido
// remoto dice que tiene (si el índice llega después, la pestaña aparece entonces)
const SIN_CLASE = TODAS.filter((k) => k !== 'clase');
const quieto = () => !settingsStore.get().tabAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;

// Página de una materia: su disco, nombre, créditos y clave; debajo, pestañas con el temario
// oficial (solo de consulta), el contenido de clase, la bibliografía, el avance y su teoremario.
// temaId: tema del temario en el que se abre (si viene de «temas recientes» o favoritos)
// desdePdf: se regresa del visor de PDF (abierto desde la bibliografía): vuelve a Bibliografía
export default function MateriaPage({ materia: m, temaId, desdePdf }: { materia: Materia; temaId?: string; desdePdf?: boolean }) {
  const { covers, custom } = useMaterias(); // si le cambias la portada, se actualiza aquí también
  const c = materiaColor(m, covers, custom);
  const blur = materiaBlur(m, covers, custom);
  const fav = isFavMateria(m.id, useFavoritos());
  const t = useTemario(m.id);
  const a = useAvance(m.id);
  const hayClase = useTieneContenido(m.id);
  const ORDEN = hayClase ? TODAS : SIN_CLASE;
  const [tabPedida, setTabPanel] = useState<Tab>(desdePdf ? 'biblio' : 'temario');
  const tab = ORDEN.includes(tabPedida) ? tabPedida : 'temario';
  // La pestaña marcada (píldora y botón activo) cambia al instante al tocar; el panel, en una
  // transición: si es la primera vez que se abre (portadas, KaTeX…), React lo dibuja en trozos y
  // la píldora se desliza sin tirones mientras tanto
  const [marcaPedida, setMarca] = useState<Tab>(tabPedida);
  const marca = ORDEN.includes(marcaPedida) ? marcaPedida : 'temario';
  const setTab = (k: Tab) => { setMarca(k); setTabPanel(k); };
  const visto = useRef(desdePdf ? `${m.id}|${temaId}` : ''); // al volver del PDF no se reinicia
  const [foco, setFoco] = useState(temaId); // tema pedido; se olvida al cambiar de pestaña
  const tabsMark = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  // Pestañas ya abiertas de esta materia: se quedan montadas (ocultas) para que al volver no se
  // recarguen portadas ni KaTeX ni parpadee nada; solo se anima la entrada de la nueva
  const [vistas, setVistas] = useState(() => ({ id: m.id, tabs: new Set<Tab>([desdePdf ? 'biblio' : 'temario']) }));
  const tabsVistas = vistas.id === m.id ? vistas.tabs : new Set<Tab>([tab]);
  if (vistas.id !== m.id || !vistas.tabs.has(tab)) setVistas({ id: m.id, tabs: new Set(tabsVistas).add(tab) });
  const paneles = useRef(new Map<Tab, HTMLDivElement>());
  const prevTab = useRef({ tab, id: m.id });

  // Otra materia (o el mismo tema pedido de nuevo): el id de un resultado propio abre Resultados;
  // el de una pieza de contenido («c:…»), Clase; cualquier otro (unidad o subtema), el temario.
  // Pieza de contenido sin índice todavía (primera vez): se abre el temario y, si el índice llega
  // y trae la materia, se pasa a Clase (por eso no se da por vista hasta entonces)
  useEffect(() => {
    if (visto.current === `${m.id}|${temaId}`) return;
    const res = !!temaId && avanceDe(m.id).resultados.some((r) => r.id === temaId);
    const pieza = !res && !!temaId?.startsWith('c:');
    if (!pieza || hayClase) visto.current = `${m.id}|${temaId}`;
    setTab(res ? 'resultados' : pieza && hayClase ? 'clase' : 'temario');
    setFoco(temaId);
  }, [m.id, temaId, hayClase]);

  // Cuánto falta para que la cabecera pegajosa llegue arriba (< 0: ya está pegada)
  const falta = () => {
    const mark = tabsMark.current, el = stickRef.current, box = mark?.closest<HTMLElement>('.content');
    if (!mark || !el || !box) return null;
    const cs = getComputedStyle(el);
    return { box, d: mark.getBoundingClientRect().top + parseFloat(cs.marginTop) - box.getBoundingClientRect().top - parseFloat(cs.top) };
  };

  // Pegada arriba: aparecen la barra compacta (regresar, disco y nombre) y el fondo difuminado
  useEffect(() => {
    const box = tabsMark.current?.closest<HTMLElement>('.content');
    if (!box) return;
    const f = () => { const r = falta(); if (r) setStuck(r.d < 0.5); };
    f();
    box.addEventListener('scroll', f, { passive: true });
    return () => box.removeEventListener('scroll', f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Entrada de la pestaña nueva: se desliza desde el lado de donde está (izquierda o derecha) y aparece.
  // Con la Web Animations API sobre el panel que ya existe: nada se desmonta ni se vuelve a dibujar.
  useLayoutEffect(() => {
    const { tab: de, id } = prevTab.current;
    prevTab.current = { tab, id: m.id };
    if (de === tab || id !== m.id || quieto()) return; // otra materia: entra con la página, sin animar la pestaña
    const el = paneles.current.get(tab);
    const dir = ORDEN.indexOf(tab) > ORDEN.indexOf(de) ? 1 : -1;
    el?.animate(
      [{ opacity: 0, transform: `translate3d(${dir * 28}px, 0, 0)` }, { opacity: 1, transform: 'none' }],
      { duration: 300, easing: 'cubic-bezier(.32, .72, 0, 1)' },
    );
  }, [tab, m.id]);

  // Con las pestañas ya pegadas arriba, la nueva empieza desde su inicio
  const go = (k: Tab) => {
    setMarca(k);
    startTransition(() => { setTabPanel(k); setFoco(undefined); });
    const r = falta();
    if (!r) return;
    stopScroll(r.box);
    if (r.d < 0) r.box.scrollTop += r.d;
  };

  const nLibros = (b: ReturnType<typeof bibliografia>) => b.basica.length + b.complementaria.length;
  const pendientes = a.tareas.filter((x) => !x.hecha).length;
  const tabs: [Tab, string, number | null][] = [
    ['temario', 'Temario', t ? t.u.length : null],
    ['clase', 'Clase', null],
    ['biblio', 'Bibliografía', t !== undefined ? nLibros(bibliografia(t, m.id)) || null : null],
    ['avance', 'Avance', pendientes || null],
    ['resultados', 'Resultados', a.resultados.length || null],
  ];

  return (
    <div className="page materia-page"
      style={{ '--c': c, '--c-rgb': rgb(c), '--blur': blur ? `url("${blur}")` : 'none' } as CSSProperties}>
      <div className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <button className={`icon-btn mp-fav${fav ? ' on' : ''}`} aria-pressed={fav}
          aria-label={fav ? 'Quitar de favoritos' : 'Añadir a favoritos'} onClick={() => toggleFavMateria(m.id)}>
          <StarIcon filled={fav} />
        </button>
      </div>
      <header className="mp-hero">
        <div className="mp-disc-wrap">
          <img className="mp-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" />
        </div>
        <p className="mp-where">{ubicacion(m)}</p>
        <h1 className="mp-name">{m.name}</h1>
        <p className="mp-facts">{m.creditos} créditos{m.clave ? ` · Clave ${m.clave}` : ''}</p>
      </header>

      <div ref={tabsMark} />
      <div ref={stickRef} className={`mp-stick${stuck ? ' stuck' : ''}`}>
        <div className="mp-mini" aria-hidden={!stuck} inert={!stuck}>
          <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
          <span className="disco-tinte mp-mini-disc"><img src={materiaImg(m, covers, custom)} alt="" decoding="async" /></span>
          <b className="mp-mini-name">{m.name}</b>
        </div>
        {/* Una píldora del color de la materia se desliza bajo la pestaña elegida */}
        <nav className="mate-tabs mp-tabs" role="tablist" style={{ '--ti': ORDEN.indexOf(marca), '--tn': ORDEN.length } as CSSProperties}>
          <span className="mp-tab-ind" aria-hidden />
          {tabs.filter(([k]) => ORDEN.includes(k)).map(([k, label, n]) => (
            <button key={k} id={`mp-tab-${k}`} role="tab" aria-selected={marca === k} aria-controls={`mp-panel-${k}`}
              className={marca === k ? 'on' : ''} {...tapProps(() => go(k))}>
              {label}{n != null && <small>{n}</small>}
            </button>
          ))}
        </nav>
      </div>

      <div className="mp-panels" key={m.id}>
        {ORDEN.filter((k) => tabsVistas.has(k)).map((k) => (
          <div key={k} id={`mp-panel-${k}`} role="tabpanel" aria-labelledby={`mp-tab-${k}`} className="mp-panel" hidden={tab !== k}
            ref={(el) => { if (el) paneles.current.set(k, el); else paneles.current.delete(k); }}>
            {k === 'temario' && <MateriaTemario m={m} t={t} temaId={tab === 'temario' ? foco : undefined} />}
            {k === 'clase' && <MateriaClase m={m} t={t} temaId={tab === 'clase' ? foco : undefined} />}
            {k === 'biblio' && <MateriaBiblio t={t} materiaId={m.id} />}
            {k === 'avance' && <MateriaAvance materiaId={m.id} />}
            {k === 'resultados' && <MateriaResultados m={m} temaId={tab === 'resultados' ? foco : undefined} />}
          </div>
        ))}
      </div>
    </div>
  );
}
