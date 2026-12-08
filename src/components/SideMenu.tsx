import { useRef } from 'react';
import { closeMenu, useMenu, useProfile } from '../data/profile';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import type { Tab } from './BottomNav';
import Avatar from './Avatar';
import { GearIcon, NoteIcon, UserIcon, UsersIcon } from './Icons';
import { useNoLeidos } from '../data/social';

// Menú lateral: entra desde la izquierda al tocar la foto de perfil. Se cierra con «atrás»,
// tocando fuera o arrastrándolo hacia la izquierda (sigue al dedo).
export default function SideMenu({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const open = useMenu();
  const { name } = useProfile();
  const noLeidos = useNoLeidos(); // 0 sin cargar Firebase
  const go = (t: Tab) => { closeMenu(); onNavigate(t); };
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

  return (
    // Cerrado queda inerte: sus botones no reciben foco ni los lee el lector de pantalla
    <div ref={rootRef} className={open ? 'side-menu open' : 'side-menu'} aria-hidden={!open} inert={!open}>
      <div ref={scrimRef} className="sm-scrim" onClick={closeMenu} />
      <aside ref={panelRef} className="sm-panel glass" aria-label="Menú">
        {/* Un solo botón para foto y nombre (antes la foto era otro botón dentro y navegaba dos veces) */}
        <button type="button" className="sm-profile" onClick={() => go('profile')}>
          <Avatar size={52} onClick={null} />
          <span><strong>{name}</strong><small>Ver perfil</small></span>
        </button>
        <nav className="sm-items">
          <button type="button" onClick={() => go('profile')}><UserIcon /> Ver perfil</button>
          <button type="button" onClick={() => go('lyrics')}><NoteIcon /> Tus letras</button>
          <button type="button" onClick={() => go('social')}><UsersIcon /> Amigos{noLeidos > 0 && <span className="sc-badge sm-badge">{noLeidos > 99 ? '99+' : noLeidos}</span>}</button>
          <button type="button" onClick={() => go('settings')}><GearIcon /> Configuración</button>
        </nav>
      </aside>
    </div>
  );
}
