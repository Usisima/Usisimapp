import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { BackIcon, StarIcon } from '../components/Icons';
import MateriaTemario from '../components/MateriaTemario';
import MateriaBiblio from '../components/MateriaBiblio';
import MateriaAvance from '../components/MateriaAvance';
import MateriaResultados from '../components/MateriaResultados';
import { goBack } from '../lib/back';
import { stopScroll, tapProps } from '../lib/tap';
import { materiaBlur, materiaColor, materiaImg, ubicacion, useMaterias, type Materia } from '../data/materias';
import { isFavMateria, toggleFavMateria, useFavoritos } from '../data/favoritos';
import { useTemario } from '../data/temarioCarga';
import { avanceDe, useAvance } from '../data/avance';

// «#rrggbb» o «#rgb» → «r, g, b» (para rgba(var(--c-rgb), α)); otro formato: gris neutro
const rgb = (hex: string) => {
  const h = /^#[0-9a-f]{3}$/i.test(hex) ? hex.replace(/[0-9a-f]/gi, (x) => x + x) : hex;
  if (!/^#[0-9a-f]{6}$/i.test(h)) return '85, 85, 102';
  const n = parseInt(h.slice(1), 16);
  return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
};

type Tab = 'temario' | 'biblio' | 'avance' | 'resultados';

// Página de una materia: su disco, nombre, créditos y clave; debajo, pestañas con el temario
// oficial, la bibliografía, el avance del estudiante y su teoremario.
// temaId: tema del temario en el que se abre (si viene de «temas recientes» o favoritos)
// desdePdf: se regresa del visor de PDF (abierto desde la bibliografía): vuelve a Bibliografía
export default function MateriaPage({ materia: m, temaId, desdePdf }: { materia: Materia; temaId?: string; desdePdf?: boolean }) {
  const { covers, custom } = useMaterias(); // si le cambias la portada, se actualiza aquí también
  const c = materiaColor(m, covers, custom);
  const blur = materiaBlur(m, covers, custom);
  const fav = isFavMateria(m.id, useFavoritos());
  const t = useTemario(m.id);
  const a = useAvance(m.id);
  const [tab, setTab] = useState<Tab>(desdePdf ? 'biblio' : 'temario');
  const visto = useRef(desdePdf ? `${m.id}|${temaId}` : ''); // al volver del PDF no se reinicia
  const [foco, setFoco] = useState(temaId); // tema pedido; se olvida al cambiar de pestaña
  const tabsMark = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  // Otra materia (o el mismo tema pedido de nuevo): el id de un resultado propio abre Resultados;
  // cualquier otro (unidad o subtema) abre el temario
  useEffect(() => {
    if (visto.current === `${m.id}|${temaId}`) return;
    visto.current = `${m.id}|${temaId}`;
    const res = !!temaId && avanceDe(m.id).resultados.some((r) => r.id === temaId);
    setTab(res ? 'resultados' : 'temario');
    setFoco(temaId);
  }, [m.id, temaId]);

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

  // Con las pestañas ya pegadas arriba, la nueva empieza desde su inicio
  const go = (k: Tab) => {
    setTab(k);
    setFoco(undefined);
    const r = falta();
    if (!r) return;
    stopScroll(r.box);
    if (r.d < 0) r.box.scrollTop += r.d;
  };

  const pendientes = a.tareas.filter((x) => !x.hecha).length;
  const tabs: [Tab, string, number | null][] = [
    ['temario', 'Temario', t ? t.u.length : null],
    ['biblio', 'Bibliografía', t ? (t.b?.length ?? 0) + (t.c?.length ?? 0) || null : null],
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
        <img className="mp-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" />
        <p className="mp-where">{ubicacion(m)}</p>
        <h1 className="mp-name">{m.name}</h1>
        <p className="mp-facts">{m.creditos} créditos{m.clave ? ` · Clave ${m.clave}` : ''}</p>
      </header>

      <div ref={tabsMark} />
      <div ref={stickRef} className={`mp-stick${stuck ? ' stuck' : ''}`}>
        <div className="mp-mini" aria-hidden={!stuck} inert={!stuck}>
          <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
          <img className="mp-mini-disc" src={materiaImg(m, covers, custom)} alt="" decoding="async" />
          <b className="mp-mini-name">{m.name}</b>
        </div>
        <nav className="mate-tabs mp-tabs" role="tablist">
          {tabs.map(([k, label, n]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} {...tapProps(() => go(k))}>
              {label}{n != null && <small>{n}</small>}
            </button>
          ))}
        </nav>
      </div>

      <div className="mate-panel mp-panel" key={tab}>
        {tab === 'temario' && <MateriaTemario key={m.id} m={m} t={t} temaId={foco} />}
        {tab === 'biblio' && <MateriaBiblio t={t} />}
        {tab === 'avance' && <MateriaAvance materiaId={m.id} />}
        {tab === 'resultados' && <MateriaResultados key={m.id} m={m} temaId={foco} />}
      </div>
    </div>
  );
}
