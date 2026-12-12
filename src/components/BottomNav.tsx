import { HomeIcon, LibraryIcon, SearchIcon } from './Icons';
import { tapProps } from '../lib/tap';

// Solo home, search y library tienen botón en la barra; las demás (lyrics, profile, settings,
// calendario, campus…) se abren desde Inicio o el menú lateral
export type Tab = 'home' | 'search' | 'library' | 'lyrics' | 'peliculas' | 'profile' | 'settings' | 'mate' | 'materia' | 'pdf' | 'social' | 'legal' | 'calendario' | 'campus' | 'noticias';

const tabs: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Inicio' },
  { id: 'search', label: 'Buscar' },
  { id: 'library', label: 'Tus materias' },
];

export default function BottomNav({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Secciones">
      {tabs.map(({ id, label }) => {
        const on = active === id;
        return (
          <button key={id} type="button" className={on ? 'active' : ''} aria-current={on ? 'page' : undefined}
            {...tapProps(() => onChange(id))}>
            {id === 'home' && <HomeIcon filled={on} />}
            {id === 'search' && <SearchIcon />}
            {id === 'library' && <LibraryIcon filled={on} />}
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
