import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { CloseIcon, PencilIcon, PlusIcon, SearchIcon, SectionsIcon, SortIcon, StarIcon, ViewIcon } from '../components/Icons';
import Avatar from '../components/Avatar';
import AddOptativaSheet from '../components/AddOptativaSheet';
import CoverPickerSheet from '../components/CoverPickerSheet';
import { useBackHandler } from '../lib/back';
import type { CustomCover } from '../lib/customCover';
import { useFlip } from '../lib/flip';
import { tapProps } from '../lib/tap';
import {
  BLOQUES, ORDENES, SEMESTRES, materiaBlur, materiaColor, materiaImg, matches, optativa, ordinal, setMaterias, sortBy, useMaterias,
  type Bloque, type Filtro, type Materia, type Orden,
} from '../data/materias';
import { useFavoritos } from '../data/favoritos';

interface Item { m: Materia; tag?: string }
// addSem: semestre sin materias; en su lugar va un hueco para añadirle una optativa
interface Group { key: string; title?: string; note?: string; items: Item[]; addSem?: number }

const sub = (m: Materia) => `${m.creditos} créditos${m.clave ? ` · ${m.clave}` : ''}`;
/** '#rrggbb' → 'r, g, b' para rgba(var(--c-rgb), …). Si el color no se lee, gris. */
const rgb = (hex: string) => (/^#[0-9a-f]{6}$/i.test(hex)
  ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')
  : '128, 128, 128');
const creditosDe = (items: Item[]) => items.reduce((n, it) => n + it.m.creditos, 0);

/** Nota del bloque: semestres que le tocan y créditos que pide (y los que llevas con tus optativas). */
function notaBloque(b: Bloque, llevas: number) {
  if (b.creditos) return `${b.semLabel} · ${llevas ? `llevas ${llevas} de ${b.creditos}` : b.creditos} créditos`;
  return llevas ? `${b.semLabel} · llevas ${llevas} créditos` : b.semLabel;
}

// Grupos a mostrar según filtro, búsqueda, orden y seccionado.
// Sin filtro: obligatorias + las optativas que metiste en cada semestre.
// «Obligatorias» quita esas optativas (las portadas se recorren a su nuevo sitio).
// «Optativas» cambia a otra sección: el catálogo de optativas por bloque.
function armarGrupos(filtro: Filtro, orden: Orden, agrupar: boolean, added: { id: string; semestre: number }[], fq: string): Group[] {
  const q = fq.trim();
  const where = new Map(added.map((a) => [a.id, a.semestre]));
  const bloqueGroups = (): Group[] => BLOQUES.map((b) => ({
    key: b.key, title: b.label,
    note: notaBloque(b, b.materias.reduce((n, m) => n + (where.has(m.id) ? m.creditos : 0), 0)),
    items: b.materias.filter((m) => matches(m, q)).map((m) => {
      const s = where.get(m.id);
      return { m, tag: s ? `En tu ${ordinal(s)}` : undefined };
    }),
  }));
  // withExtra: las optativas que metiste aparecen también en su semestre (y los semestres vacíos
  // muestran el hueco para añadir una)
  const semGroups = (withExtra: boolean): Group[] => SEMESTRES.map((s) => {
    const extra = !withExtra ? [] : added
      .filter((a) => a.semestre === s.semestre && optativa(a.id))
      .map((a) => ({ m: optativa(a.id).m, tag: 'Optativa' }));
    const all: Item[] = [...s.materias.map((m) => ({ m })), ...extra];
    const creditos = creditosDe(all);
    return {
      key: `S${s.semestre}`, title: s.titulo, note: creditos ? `${creditos} créditos` : undefined,
      items: all.filter((it) => matches(it.m, q)),
      addSem: withExtra && !q && all.length === 0 ? s.semestre : undefined,
    };
  });
  const tidy = (gs: Group[], key: string, title?: string): Group[] => (agrupar ? gs : [{ key, title, items: gs.flatMap((g) => g.items) }])
    .map((g) => ({ ...g, items: sortBy(g.items, orden, (it) => it.m) }))
    .filter((g) => g.items.length > 0 || g.addSem !== undefined);
  // Al buscar se muestran siempre ambas categorías: primero las optativas que coinciden y al final
  // las de los semestres (sin repetir ahí las optativas que metiste, ya salen en su bloque)
  if (q) return [...tidy(bloqueGroups(), 'todas-opt', 'Optativas'), ...tidy(semGroups(false), 'todas', 'Obligatorias')];
  return filtro === 'optativas' ? tidy(bloqueGroups(), 'todas') : tidy(semGroups(filtro !== 'obligatorias'), 'todas');
}

const EASE = { duration: 260, easing: 'cubic-bezier(.32, .72, 0, 1)' };

// Barra de búsqueda: entra y sale animada ('closing' mientras se pliega) sin animar alturas (eso
// reacomoda la página en cada cuadro y hace parpadear las portadas): la barra aparece con su alto
// final y lo que está debajo (desde los chips) se desliza con transform desde donde estaba. Al
// cerrar, se desliza hacia arriba y se quita la barra en el mismo cuadro en que terminan las animaciones.
function useBarraBusqueda(chipsRef: RefObject<HTMLDivElement | null>) {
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
  const [estado, setEstado] = useState<'off' | 'on' | 'closing'>('off');
  const barRef = useRef<HTMLLabelElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const slideBelow = (from: number, to: number, fill: FillMode = 'none') => {
    const out: Animation[] = [];
    for (let el = chipsRef.current as Element | null; el; el = el.nextElementSibling) {
      out.push(el.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { ...EASE, fill }));
    }
    return out;
  };
  const clear = () => { setQ(''); setFq(''); };
  // Se monta y enfoca dentro del mismo toque: así Android sí abre el teclado (fuera del gesto lo
  // ignora). preventScroll: el foco no desplaza nada; solo si la barra quedaría fuera de la vista
  // se sube la página.
  const open = () => {
    const chips = chipsRef.current;
    if (!chips) return;
    const before = chips.getBoundingClientRect().top;
    flushSync(() => setEstado('on'));
    const bar = barRef.current!, input = inputRef.current!;
    const content = bar.closest('.content');
    if (content && content.scrollTop > 40) content.scrollTop = 0;
    else slideBelow(-(chips.getBoundingClientRect().top - before), 0);
    bar.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.97)' }, { opacity: 1, transform: 'none' }], EASE);
    input.focus({ preventScroll: true });
    // Respaldo: si algo le quitó el foco en este mismo toque (el mousedown de compatibilidad que el
    // navegador manda tras el pointerup), se vuelve a enfocar en el siguiente cuadro, aún dentro de la
    // activación del gesto, para que el teclado de Android se abra.
    requestAnimationFrame(() => {
      if (inputRef.current && document.activeElement !== inputRef.current) inputRef.current.focus({ preventScroll: true });
    });
  };
  const close = () => {
    const bar = barRef.current, chips = chipsRef.current;
    inputRef.current?.blur();
    clear();
    if (!bar || !chips || estado !== 'on') { setEstado('off'); return; }
    setEstado('closing');
    const dy = chips.getBoundingClientRect().top - bar.getBoundingClientRect().top;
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
      flushSync(() => setEstado('off'));
      anims.forEach((x) => x.cancel());
    };
    anims[0].onfinish = finish;
    setTimeout(finish, 340);
  };
  const reset = () => { setEstado('off'); clear(); };
  return { q, setQ, fq, estado, barRef, inputRef, open, close, clear, reset };
}

interface CardProps {
  item: Item; lista: boolean; editing: boolean; fav: boolean; lazy: boolean;
  covers: Record<string, number>; custom: Record<string, CustomCover>; onTap: () => void;
}
// Tarjeta de materia: portada de disco y píldora con el nombre (en la lista, en fila y con créditos y clave)
function MateriaCard({ item: { m, tag }, lista, editing, fav, lazy, covers, custom, onTap }: CardProps) {
  const c = materiaColor(m, covers, custom);
  const blur = materiaBlur(m, covers, custom);
  return (
    <button data-flip={m.id} className={lista ? 'materia row' : 'materia'} aria-label={editing ? `${m.name}: cambiar portada` : m.name}
      style={{ '--c': c, '--c-rgb': rgb(c), '--blur': blur ? `url("${blur}")` : 'none' } as CSSProperties} {...tapProps(onTap)}>
      {/* las tuyas siempre cargadas; las optativas vienen precargadas */}
      <img className="materia-cover" src={materiaImg(m, covers, custom)} alt="" loading={lazy ? 'lazy' : 'eager'} decoding="async" />
      {tag && <i className="materia-tag">{tag}</i>}
      {fav && <i className="materia-fav" aria-label="Favorita"><StarIcon filled /></i>}
      {/* Siempre en el DOM y solo se muestra con .editing: activar la edición no
          inserta 255 elementos ni repinta las tarjetas (eso hacía parpadear la pestaña) */}
      <i className="materia-edit" aria-hidden><PencilIcon /></i>
      {/* En portadas solo el nombre; créditos y clave quedan en la vista lista */}
      <span className="materia-pill">
        <strong>{m.name}</strong>
        {lista && <small>{sub(m)}</small>}
      </span>
    </button>
  );
}

export default function Library({ active = true, onOpenMateria }: { active?: boolean; onOpenMateria?: (m: Materia) => void }) {
  const { filtro, orden, agrupar, vista, added, covers, custom } = useMaterias();
  const favs = useFavoritos().materias;
  const lista = vista === 'lista';
  const opt = filtro === 'optativas';
  // Portadas ↔ lista: mismas tarjetas con otra clase; el contenedor hace un fundido corto
  const listRef = useRef<HTMLDivElement>(null);
  const lastVista = useRef(vista);
  useLayoutEffect(() => {
    if (lastVista.current === vista) return;
    lastVista.current = vista;
    listRef.current?.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: 'ease-out' });
  }, [vista]);

  const chipsRef = useRef<HTMLDivElement>(null);
  const search = useBarraBusqueda(chipsRef);
  const { q, fq } = search;
  const searching = search.estado === 'on';
  // Hoja de añadir optativa: abierta (con el semestre ya elegido si se abrió desde un semestre vacío) o null
  const [adding, setAdding] = useState<{ semestre?: number } | null>(null);
  const [picking, setPicking] = useState<Materia | null>(null); // materia a la que se le cambia la portada
  // Modo edición (lápiz junto a los chips): solo así tocar una portada abre el selector de portadas
  const [editing, setEditing] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  // Las portadas se reacomodan animadas al cambiar filtro, orden, seccionado u optativas; al buscar
  // la lista cambia al instante (cambiar de vista no se anima con FLIP: la lista entra con un fundido)
  useFlip(gridRef, `${filtro}|${orden}|${agrupar}|${added.map((a) => a.id + a.semestre).join()}`, `${opt}|${vista}`);

  // Al irse de la pestaña la búsqueda deja de atender «atrás». Si se regresa mientras la página aún
  // sale deslizándose, App reutiliza esta misma instancia: la búsqueda se cierra al volver (no al
  // irse, para que la página que sale no dé un salto). Si ya se desmontó, empieza cerrada.
  useBackHandler(searching && active, search.close);
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current) { search.reset(); setEditing(false); }
    wasActive.current = active;
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useBackHandler(editing && active, () => setEditing(false));

  const toggle = (f: Exclude<Filtro, null>) => setMaterias({ filtro: filtro === f ? null : f });
  const ordenIdx = Math.max(0, ORDENES.findIndex((o) => o.id === orden));
  const groups = armarGrupos(filtro, orden, agrupar, added, fq);
  const vacio = groups.length === 0;

  // En tus materias no hay resultados pero sí optativas que coinciden: se ofrece verlas
  const optHits = !opt && fq.trim() && vacio
    ? BLOQUES.reduce((n, b) => n + b.materias.filter((m) => matches(m, fq)).length, 0) : 0;

  return (
    <div className="page">
      <header className="library-header">
        <Avatar />
        <h1 className="page-title">Tus materias</h1>
        <button className={searching ? 'icon-btn on' : 'icon-btn'} aria-label={searching ? 'Cerrar búsqueda' : 'Buscar materias'}
          aria-pressed={searching} {...tapProps(() => (searching ? search.close() : search.open()))}
          // tapProps abre la barra en el pointerup y enfoca el campo; el mousedown de compatibilidad que
          // Android manda después le daba el foco a este botón y cerraba el teclado recién abierto
          onMouseDown={(e) => e.preventDefault()}><SearchIcon /></button>
        <button className="icon-btn" aria-label="Añadir optativa" {...tapProps(() => setAdding({}))}><PlusIcon /></button>
      </header>

      {search.estado !== 'off' && (
        <label ref={search.barRef} className="search-box mt-search">
          <SearchIcon />
          <input ref={search.inputRef} type="search" value={q} onChange={(e) => search.setQ(e.target.value)} autoComplete="off"
            enterKeyHint="search" onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); /* baja el teclado para ver los resultados */ }}
            placeholder={opt ? 'Busca una optativa o su clave' : 'Busca en tus materias'} />
          {/* Borra lo escrito sin cerrar la barra ni el teclado (la barra se cierra con la lupa o «atrás») */}
          {q && (
            <button type="button" aria-label="Borrar búsqueda" onPointerDown={(e) => e.preventDefault()}
              onClick={() => { search.clear(); search.inputRef.current?.focus({ preventScroll: true }); }}><CloseIcon /></button>
          )}
        </label>
      )}

      <div ref={chipsRef} className="chips">
        <button className={filtro === 'obligatorias' ? 'chip active' : 'chip'} aria-pressed={filtro === 'obligatorias'}
          {...tapProps(() => toggle('obligatorias'))}>Obligatorias</button>
        <button className={opt ? 'chip active' : 'chip'} aria-pressed={opt} {...tapProps(() => toggle('optativas'))}>Optativas</button>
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
          <button className="mt-tool" aria-label={`Orden: ${ORDENES[ordenIdx].label}. Tocar para cambiar`}
            {...tapProps(() => setMaterias({ orden: ORDENES[(ordenIdx + 1) % ORDENES.length].id }))}>
            <SortIcon /> {ORDENES[ordenIdx].label}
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
            ...g.items.map((it) => (
              <MateriaCard key={it.m.id} item={it} lista={lista} editing={editing} fav={favs.includes(it.m.id)} lazy={opt}
                covers={covers} custom={custom} onTap={() => (editing ? setPicking(it.m) : onOpenMateria?.(it.m))} />
            )),
            g.addSem !== undefined && (
              <button key={`add-${g.key}`} data-flip={`add-${g.key}`} className={lista ? 'materia row materia-add' : 'materia materia-add'}
                aria-label={`Añadir una optativa a tu ${ordinal(g.addSem)} semestre`} {...tapProps(() => setAdding({ semestre: g.addSem }))}>
                <span className="materia-cover materia-add-ic"><PlusIcon /></span>
                <span className="materia-pill">
                  <strong>Añadir optativa</strong>
                  <small>Aún no hay materias aquí</small>
                </span>
              </button>
            ),
          ])}
        </div>
        {vacio && (
          <div className="empty mt-empty">
            {fq.trim() ? <><SearchIcon /><p>Ninguna materia coincide con “{fq.trim()}”</p></> : <p>Aún no hay materias aquí</p>}
            {optHits > 0 && (
              <button className="chip mt-jump" {...tapProps(() => setMaterias({ filtro: 'optativas' }))}>
                Ver {optHits} optativa{optHits === 1 ? '' : 's'} que coinciden
              </button>
            )}
          </div>
        )}
      </div>

      {adding && <AddOptativaSheet semestre={adding.semestre} onClose={() => setAdding(null)} />}
      {picking && <CoverPickerSheet materia={picking} onClose={() => setPicking(null)} />}
    </div>
  );
}
