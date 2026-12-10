import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { closeMenu, useMenu, useProfile } from '../data/profile';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import type { Tab } from './BottomNav';
import Avatar from './Avatar';
import {
  CalendarIcon, CampusIcon, ChevronIcon, FilmIcon, GearIcon, LibraryIcon, NoteIcon, PlusIcon, SearchIcon, UserIcon, UsersIcon,
} from './Icons';
import { useNoLeidos } from '../data/social';
import { ordenarPendientes, useCalendario } from '../data/calendario';
import { materiaById, materiaColor, materiaImg, useMaterias, useMateriasRecientes, type Materia } from '../data/materias';
import { cuando } from '../pages/calendario/piezas';
import { rgb } from '../pages/home/piezas';

// Los chats los da social; se cargan aparte (Firebase) y solo con el menú abierto.
const ChatsMenu = lazy(() => import('./social/ChatsMenu'));

const ACCESOS: { tab: Tab; label: string; icon: ReactNode }[] = [
  { tab: 'calendario', label: 'Calendario', icon: <CalendarIcon /> },
  { tab: 'campus', label: 'Campus', icon: <CampusIcon /> },
  { tab: 'peliculas', label: 'Películas y series', icon: <FilmIcon /> },
  { tab: 'lyrics', label: 'Tus letras', icon: <NoteIcon /> },
  { tab: 'library', label: 'Tus materias', icon: <LibraryIcon /> },
  { tab: 'search', label: 'Buscar', icon: <SearchIcon /> },
];

const existe = <T,>(x: T | undefined): x is T => x !== undefined;

/** Esqueleto de las filas de chat mientras carga ChatsMenu. */
const ChatsSkel = () => (
  <ul className="smc-lista" aria-hidden="true">
    {[0, 1, 2].map((i) => <li key={i} className="smc-skel" />)}
  </ul>
);

// Menú lateral: entra desde la izquierda al tocar la foto de perfil. Se cierra con «atrás»,
// tocando fuera o arrastrándolo hacia la izquierda (sigue al dedo). Va por secciones y se
// desplaza si no cabe: perfil, accesos rápidos, próximo pendiente, seguir estudiando, chats y más.
export default function SideMenu({ onNavigate, onOpenMateria, onOpenChat }: {
  onNavigate: (t: Tab) => void;
  onOpenMateria: (m: Materia) => void;
  onOpenChat: (uid: string) => void;
}) {
  const open = useMenu();
  const { name } = useProfile();
  const noLeidos = useNoLeidos(); // 0 sin cargar Firebase
  const cal = useCalendario();
  const { covers, custom } = useMaterias();
  const recientes = useMateriasRecientes().map(materiaById).filter(existe).slice(0, 3);
  const pendientes = ordenarPendientes(cal.pendientes.filter((p) => !p.hecha)).slice(0, 2);

  // Los chats se montan al abrir y se desmontan cuando el panel ya terminó de salir
  const [chatsVivos, setChatsVivos] = useState(false);
  useEffect(() => {
    if (open) { setChatsVivos(true); return; }
    const t = setTimeout(() => setChatsVivos(false), 400);
    return () => clearTimeout(t);
  }, [open]);

  const go = (t: Tab) => { closeMenu(); onNavigate(t); };
  const abrirMateria = (m: Materia) => { closeMenu(); onOpenMateria(m); };
  const abrirChat = (uid: string) => { closeMenu(); onOpenChat(uid); };

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  useBackHandler(open, closeMenu);
  useDrag(rootRef, {
    axis: 'x',
    enabled: open,
    onMove: (d) => {
      const panel = panelRef.current!, scrim = scrimRef.current!;
      const x = Math.min(0, d);
      panel.style.transition = scrim.style.transition = 'none';
      panel.style.transform = `translateX(${x}px)`;
      scrim.style.opacity = String(Math.max(0, 1 + x / panel.offsetWidth));
    },
    onEnd: (d, v) => {
      const panel = panelRef.current!, scrim = scrimRef.current!;
      panel.style.transition = scrim.style.transition = panel.style.transform = scrim.style.opacity = '';
      if (d < -panel.offsetWidth * 0.3 || v < -0.5) closeMenu();
    },
  });

  const badge = noLeidos > 0 && <span className="sc-badge sm-badge">{noLeidos > 99 ? '99+' : noLeidos}</span>;

  return (
    // Cerrado queda inerte: sus botones no reciben foco ni los lee el lector de pantalla
    <div ref={rootRef} className={open ? 'side-menu open' : 'side-menu'} aria-hidden={!open} inert={!open}>
      <div ref={scrimRef} className="sm-scrim" onClick={closeMenu} />
      <aside ref={panelRef} className="sm-panel glass" aria-label="Menú">
        <div className="sm-scroll">
          {/* Un solo botón para foto y nombre (antes la foto era otro botón dentro y navegaba dos veces) */}
          <button type="button" className="sm-profile" onClick={() => go('profile')}>
            <Avatar size={52} onClick={null} />
            <span><strong>{name}</strong><small>Ver perfil</small></span>
          </button>

          <section className="sm-sec" aria-label="Accesos rápidos">
            <div className="sm-accesos">
              {ACCESOS.map((a) => (
                <button key={a.tab} type="button" className="sm-acceso" onClick={() => go(a.tab)}>
                  {a.icon}<span>{a.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="sm-sec">
            <h2 className="sm-h">Próximo pendiente</h2>
            {pendientes.length > 0 ? (
              <div className="sm-lista">
                {pendientes.map((p) => (
                  <button key={p.id} type="button" className={`sm-pend ${p.tipo}`} onClick={() => go('calendario')}>
                    <i className="sm-pend-dot" aria-hidden />
                    <span className="sm-txt">
                      <b>{p.titulo}</b>
                      <small>
                        {p.tipo === 'examen' ? 'Examen' : 'Tarea'}
                        {p.materiaId && materiaById(p.materiaId) ? ` · ${materiaById(p.materiaId)!.name}` : ''}
                      </small>
                    </span>
                    <span className="sm-cuando">{p.fecha ? cuando(p.fecha) : 'sin fecha'}{p.fecha && p.hora ? <small>{p.hora}</small> : null}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="sm-vacio">
                <span>Sin pendientes</span>
                <button type="button" className="sm-mini-btn" onClick={() => go('calendario')}><PlusIcon /> Añadir</button>
              </div>
            )}
          </section>

          {recientes.length > 0 && (
            <section className="sm-sec">
              <h2 className="sm-h">Seguir estudiando</h2>
              <div className="sm-lista">
                {recientes.map((m) => (
                  <button key={m.id} type="button" className="sm-mat" onClick={() => abrirMateria(m)}>
                    <span className="disco-tinte sm-disc" style={{ '--c-rgb': rgb(materiaColor(m, covers, custom)) } as CSSProperties}>
                      <img src={materiaImg(m, covers, custom)} alt="" loading="lazy" decoding="async" />
                    </span>
                    <span className="sm-txt"><b>{m.name}</b></span>
                    <ChevronIcon />
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="sm-sec">
            <div className="sm-h sm-h-fila">
              <h2>Chats</h2>{badge}
              <button type="button" className="sm-ver" onClick={() => go('social')}>Ver todos</button>
            </div>
            {chatsVivos ? (
              <Suspense fallback={<ChatsSkel />}>
                <ChatsMenu onAbrirChat={abrirChat} onAbrirSocial={() => go('social')} max={4} />
              </Suspense>
            ) : <ChatsSkel />}
          </section>

          <section className="sm-sec">
            <h2 className="sm-h">Más</h2>
            <nav className="sm-items">
              <button type="button" onClick={() => go('profile')}><UserIcon /> Ver perfil</button>
              <button type="button" onClick={() => go('social')}><UsersIcon /> Amigos{badge}</button>
              <button type="button" onClick={() => go('settings')}><GearIcon /> Configuración</button>
            </nav>
          </section>
        </div>
      </aside>
    </div>
  );
}
