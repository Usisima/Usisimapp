import { useRef } from 'react';
import { closeMenu, useMenu, useProfile } from '../data/profile';
import { useBackHandler } from '../lib/back';
import { useDrag } from '../lib/drag';
import type { Tab } from './BottomNav';
import Avatar from './Avatar';
import { GearIcon, NoteIcon, UserIcon } from './Icons';

// Menú lateral: entra desde la izquierda al tocar la foto de perfil. Se cierra con «atrás»,
// tocando fuera o arrastrándolo hacia la izquierda (sigue al dedo).
export default function SideMenu({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const open = useMenu();
  const { name } = useProfile();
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
    <div ref={rootRef} className={open ? 'side-menu open' : 'side-menu'} aria-hidden={!open}>
      <div ref={scrimRef} className="sm-scrim" onClick={closeMenu} />
      <aside ref={panelRef} className="sm-panel glass">
        <div className="sm-profile" onClick={() => go('profile')}>
          <Avatar size={52} onClick={() => go('profile')} />
          <span><strong>{name}</strong><small>Ver perfil</small></span>
        </div>
        <nav className="sm-items">
          <button onClick={() => go('profile')}><UserIcon /> Ver perfil</button>
          <button onClick={() => go('library')}><NoteIcon /> Tus letras</button>
          <button onClick={() => go('settings')}><GearIcon /> Configuración</button>
        </nav>
      </aside>
    </div>
  );
}
