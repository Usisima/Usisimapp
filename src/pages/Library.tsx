import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { CloseIcon, PencilIcon, PlusIcon, SearchIcon, SectionsIcon, SortIcon, StarIcon, ViewIcon } from '../components/Icons';
import Avatar from '../components/Avatar';
import AddOptativaSheet from '../components/AddOptativaSheet';
import CoverPickerSheet from '../components/CoverPickerSheet';
import { useBackHandler } from '../lib/back';
import { useFlip } from '../lib/flip';
import { tapProps } from '../lib/tap';
import {
  BLOQUES, ORDENES, SEMESTRES, materiaBlur, materiaColor, materiaImg, matches, optativa, ordinal, setMaterias, sortBy, useMaterias,
  type Filtro, type Materia,
} from '../data/materias';
import { useFavoritos } from '../data/favoritos';

interface Item { m: Materia; tag?: string }
interface Group { key: string; title?: string; note?: string; items: Item[] }

const sub = (m: Materia) => `${m.creditos} créditos${m.clave ? ` · ${m.clave}` : ''}`;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

// Tus materias. Sin filtro: obligatorias + las optativas que metiste en cada semestre.
// «Obligatorias» quita esas optativas (las portadas se recorren a su nuevo sitio).
// «Optativas» cambia a otra sección: el catálogo de optativas por bloque.
export default function Library({ active = true, onOpenMateria }: { active?: boolean; onOpenMateria?: (m: Materia) => void }) {
  const { filtro, orden, agrupar, vista, added, covers, custom } = useMaterias();
  const favs = useFavoritos().materias;
  const lista = vista === 'lista';
  // Portadas ↔ lista: mismas tarjetas con otra clase; el contenedor hace un fundido corto
  const listRef = useRef<HTMLDivElement>(null);
  const lastVista = useRef(vista);
  useLayoutEffect(() => {
    if (lastVista.current === vista) return;
    lastVista.current = vista;
    listRef.current?.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: 'ease-out' });
  }, [vista]);
  const [q, setQ] = useState('');
  // Lo que se filtra va un instante detrás de lo escrito: con el teclado de Android, poner un acento
  // o aceptar una sugerencia reemplaza la palabra en varios pasos (se borra y se vuelve a escribir),
  // y filtrar cada paso recargaba la lista entera aunque el resultado final fuera el mismo.
  const [fq, setFq] = useState('');
  useEffect(() => {
    if (q === fq) return;
    const t = setTimeout(() => setFq(q), q ? 140 : 0);
    return () => clearTimeout(t);
  }, [q, fq]);
  // Barra de búsqueda: entra y sale animada ('closing' mientras se pliega). Se cierra al cambiar de
  // pestaña porque la página se desmonta.
  const [search, setSearch] = useState<'off' | 'on' | 'closing'>('off');
  const searching = search === 'on';
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState<Materia | null>(null); // materia a la que se le cambia la portada
  // Modo edición (lápiz junto a los chips): solo así tocar una portada abre el selector de portadas
  const [editing, setEditing] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const opt = filtro === 'optativas';
  // Las portadas se reacomodan animadas al cambiar filtro, orden, seccionado u optativas; al buscar
  // la lista cambia al instante
  // (cambiar de vista no se anima con FLIP: la lista entra con un fundido)
  useFlip(gridRef, `${filtro}|${orden}|${agrupar}|${added.map((a) => a.id + a.semestre).join()}`, `${opt}|${vista}`);

  // Abrir y cerrar la barra sin animar alturas (eso reacomoda la página en cada cuadro y hace
  // parpadear las portadas): la barra aparece con su alto final y lo que está debajo se desliza
  // con transform desde donde estaba. Al cerrar, se desliza hacia arriba y se quita la barra en el
  // mismo cuadro en que terminan las animaciones.
  const barRef = useRef<HTMLLabelElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const EASE = { duration: 260, easing: 'cubic-bezier(.32, .72, 0, 1)' };
  const slideBelow = (from: number, to: number, fill: FillMode = 'none') => {
    const out: Animation[] = [];
    for (let el = chipsRef.current as Element | null; el; el = el.nextElementSibling) {
      out.push(el.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { ...EASE, fill }));
    }
    return out;
  };
  // Se monta y enfoca dentro del mismo toque: así Android sí abre el teclado (fuera del gesto lo
  // ignora). preventScroll: el foco no desplaza nada; solo si la barra quedaría fuera de la vista
  // se sube la página.
  const openSearch = () => {
    const before = chipsRef.current!.getBoundingClientRect().top;
    flushSync(() => setSearch('on'));
    const bar = barRef.current!, input = inputRef.current!;
    const content = bar.closest('.content');
    if (content && content.scrollTop > 40) content.scrollTop = 0;
    else {
      const dy = chipsRef.current!.getBoundingClientRect().top - before;
      slideBelow(-dy, 0);
    }
    bar.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.97)' }, { opacity: 1, transform: 'none' }], EASE);
    input.focus({ preventScroll: true });
  };
  const closeSearch = () => {
    const bar = barRef.current;
    inputRef.current?.blur();
    setQ(''); setFq('');
    if (!bar || search !== 'on') { setSearch('off'); return; }
    setSearch('closing');
    const dy = chipsRef.current!.getBoundingClientRect().top - bar.getBoundingClientRect().top;
    const anims = [
      ...slideBelow(0, -dy, 'forwards'),
      bar.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px) scale(.97)' }], { ...EASE, duration: 200, fill: 'forwards' }),
    ];
    // Se quita al terminar; el temporizador es de respaldo por si la animación no avanza (app en
    // segundo plano, ahorro de energía): la barra nunca se queda a medio cerrar
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      flushSync(() => setSearch('off'));
      anims.forEach((x) => x.cancel());
    };
    anims[0].onfinish = finish;
    setTimeout(finish, 340);
  };
  // Al irse de la pestaña la búsqueda deja de atender «atrás». Si se regresa mientras la página aún
  // sale deslizándose, App reutiliza esta misma instancia: la búsqueda se cierra al volver (no al
  // irse, para que la página que sale no dé un salto). Si ya se desmontó, empieza cerrada.
  useBackHandler(searching && active, closeSearch);
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current) { setSearch('off'); setQ(''); setFq(''); setEditing(false); }
    wasActive.current = active;
  }, [active]);
  useBackHandler(editing && active, () => setEditing(false));

  const toggle = (f: Exclude<Filtro, null>) => setMaterias({ filtro: filtro === f ? null : f });

  // Grupos a mostrar según filtro, búsqueda, orden y seccionado
  const where = new Map(added.map((a) => [a.id, a.semestre]));
  const bloqueGroups = (): Group[] => BLOQUES.map((b) => ({
    key: b.key, title: b.label, note: b.semLabel + (b.creditos ? ` · ${b.creditos} créditos` : ''),
    items: b.materias.filter((m) => matches(m, fq)).map((m) => {
      const s = where.get(m.id);
      return { m, tag: s ? `En tu ${ordinal(s)}` : undefined };
    }),
  }));
  // withExtra: las optativas que metiste aparecen también en su semestre
  const semGroups = (withExtra: boolean): Group[] => SEMESTRES.map((s) => {
    const extra = !withExtra ? [] : added
      .filter((a) => a.semestre === s.semestre && optativa(a.id))
      .map((a) => ({ m: optativa(a.id).m, tag: 'Optativa' }));
    return {
      key: `S${s.semestre}`, title: s.titulo,
      items: [...s.materias.map((m) => ({ m })), ...extra].filter((it) => matches(it.m, fq)),
    };
  });
  const tidy = (gs: Group[], key: string, title?: string): Group[] => (agrupar ? gs : [{ key, title, items: gs.flatMap((g) => g.items) }])
    .map((g) => ({ ...g, items: sortBy(g.items, orden, (it) => it.m) }))
    .filter((g) => g.items.length > 0);
  // Al buscar se muestran siempre ambas categorías: primero las optativas que coinciden y al final
  // las de los semestres (sin repetir ahí las optativas que metiste, ya salen en su bloque)
  const groups: Group[] = fq.trim()
    ? [...tidy(bloqueGroups(), 'todas-opt', 'Optativas'), ...tidy(semGroups(false), 'todas', 'Obligatorias')]
    : opt ? tidy(bloqueGroups(), 'todas') : tidy(semGroups(filtro !== 'obligatorias'), 'todas');

  // En tus materias no hay resultados pero sí optativas que coinciden: se ofrece verlas
  const optHits = !opt && fq.trim() && groups.length === 0
    ? BLOQUES.reduce((n, b) => n + b.materias.filter((m) => matches(m, fq)).length, 0) : 0;

  return (
    <div className="page">
      <header className="library-header">
        <Avatar />
        <h1 className="page-title">Tus materias</h1>
        <button className={searching ? 'icon-btn on' : 'icon-btn'} aria-label="Buscar materias"
          {...tapProps(() => (searching ? closeSearch() : openSearch()))}><SearchIcon /></button>
        <button className="icon-btn" aria-label="Añadir optativa" {...tapProps(() => setAdding(true))}><PlusIcon /></button>
      </header>

      {search !== 'off' && (
        <label ref={barRef} className="search-box mt-search">
          <SearchIcon />
          <input ref={inputRef} type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off"
            placeholder={opt ? 'Busca una optativa o su clave' : 'Busca en tus materias'} />
          {/* Borra lo escrito sin cerrar la barra ni el teclado (la barra se cierra con la lupa o «atrás») */}
          {q && (
            <button type="button" aria-label="Borrar búsqueda" onPointerDown={(e) => e.preventDefault()}
              onClick={() => { setQ(''); setFq(''); inputRef.current?.focus({ preventScroll: true }); }}><CloseIcon /></button>
          )}
        </label>
      )}

      <div ref={chipsRef} className="chips">
        <button className={filtro === 'obligatorias' ? 'chip active' : 'chip'} {...tapProps(() => toggle('obligatorias'))}>Obligatorias</button>
        <button className={opt ? 'chip active' : 'chip'} {...tapProps(() => toggle('optativas'))}>Optativas</button>
        <button className={editing ? 'chip chip-edit active' : 'chip chip-edit'} aria-pressed={editing}
          aria-label={editing ? 'Terminar de editar portadas' : 'Editar portadas'} {...tapProps(() => setEditing((e) => !e))}>
          <PencilIcon /><span className="chip-edit-label">Listo</span>
        </button>
      </div>

      <div className="mt-tools">
        <span className="mt-tools-left">
          {/* Seccionado por semestre/bloque (títulos): verde = separadas; apagado = todas juntas */}
          <button className={agrupar ? 'mt-icon on' : 'mt-icon'} aria-pressed={agrupar}
            aria-label={agrupar ? 'Mostrar todas juntas' : opt ? 'Separar por bloque' : 'Separar por semestre'}
            {...tapProps(() => setMaterias({ agrupar: !agrupar }))}><SectionsIcon /></button>
          {/* Cada toque pasa al siguiente orden (sin menú) */}
          <button className="mt-tool" aria-label={`Orden: ${ORDENES.find((o) => o.id === orden)!.label}. Tocar para cambiar`}
            {...tapProps(() => setMaterias({ orden: ORDENES[(ORDENES.findIndex((o) => o.id === orden) + 1) % ORDENES.length].id }))}>
            <SortIcon /> {ORDENES.find((o) => o.id === orden)!.label}
          </button>
        </span>
        <span className="mt-tools-right">
          <button className="mt-icon mt-view-btn" aria-label={lista ? 'Ver como portadas' : 'Ver como lista'}
            {...tapProps(() => setMaterias({ vista: lista ? 'portadas' : 'lista' }))}><ViewIcon lista={lista} /></button>
        </span>
      </div>

      {/* Cambiar entre tus materias y optativas es cambiar de sección: se monta de nuevo y entra deslizando */}
      <div key={opt ? 'opt' : 'sem'} ref={gridRef} className={`mt-view ${opt ? 'from-right' : 'from-left'}${editing ? ' editing' : ''}`}>
        {/* Títulos y tarjetas son hermanos en un solo contenedor (los títulos ocupan la fila entera):
            al separar/juntar semestres o cambiar portadas↔lista las tarjetas siguen montadas y solo
            se reacomodan. Con un contenedor por semestre se volvían a crear y las portadas parpadeaban. */}
        <div ref={listRef} className={lista ? 'materia-list' : 'materia-grid'}>
          {groups.flatMap((g) => [
            g.title && <h2 key={`h-${g.key}`} data-flip={`h-${g.key}`} className="mt-head">{g.title}{g.note && <small>{g.note}</small>}</h2>,
            ...g.items.map(({ m, tag }) => {
              const c = materiaColor(m, covers, custom);
              const blur = materiaBlur(m, covers, custom);
              const fav = favs.includes(m.id);
              return (
                <button key={m.id} data-flip={m.id} className={lista ? 'materia row' : 'materia'} aria-label={editing ? `${m.name}: cambiar portada` : m.name}
                  style={{ '--c': c, '--c-rgb': rgb(c), '--blur': blur ? `url("${blur}")` : 'none' } as CSSProperties} {...tapProps(() => { if (editing) setPicking(m); else onOpenMateria?.(m); })}>
                  <img className="materia-cover" src={materiaImg(m, covers, custom)} alt=""
                    loading={opt ? 'lazy' : 'eager'} decoding="async" /* las tuyas siempre cargadas; las optativas vienen precargadas */ />
                  {tag && <i className="materia-tag">{tag}</i>}
                  {fav && <i className="materia-fav" aria-label="Favorita"><StarIcon filled /></i>}
                  {/* Siempre en el DOM y solo se muestra con .editing: activar la edición no
                      inserta 255 elementos ni repinta las tarjetas (eso hacía parpadear la pestaña) */}
                  <i className="materia-edit" aria-hidden><PencilIcon /></i>
                  <span className="materia-pill">
                    <strong>{m.name}</strong>
                    <small>{sub(m)}</small>
                  </span>
                </button>
              );
            }),
          ])}
        </div>
        {groups.length === 0 && (
          <div className="empty">
            {fq.trim() ? <>Ninguna materia coincide con “{fq}”</> : <>Aún no hay materias aquí</>}
            {optHits > 0 && (
              <button className="chip mt-jump" {...tapProps(() => setMaterias({ filtro: 'optativas' }))}>
                Ver {optHits} optativa{optHits === 1 ? '' : 's'} que coinciden
              </button>
            )}
          </div>
        )}
      </div>

      {adding && <AddOptativaSheet onClose={() => setAdding(false)} />}
      {picking && <CoverPickerSheet materia={picking} onClose={() => setPicking(null)} />}
    </div>
  );
}
