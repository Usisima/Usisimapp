import { useState, type MouseEvent } from 'react';
import Avatar from '../components/Avatar';
import type { Tab } from '../components/BottomNav';
import type { Materia } from '../data/materias';
import type { Mate } from '../data/mates';
import type { Item } from '../data/mock';
import { settingsStore } from '../data/profile';
import HomeTodo from './home/HomeTodo';
import HomeFavs from './home/HomeFavs';
import HomeSongs from './home/HomeSongs';
import HomeMovies from './home/HomeMovies';

// Inicio: el avatar (abre el menú lateral) y las pestañas Todo, Favoritos, Canciones y Películas.
// Cada pestaña vive en src/pages/home/; las piezas que comparten, en home/piezas.tsx.
const chips = ['Todo', 'Favoritos', 'Canciones', 'Películas'] as const;
type Chip = typeof chips[number];

export default function Home({ onSelect, onNavigate, onOpenMate, onOpenMateria }: {
  onSelect?: (i: Item) => void; onNavigate: (t: Tab) => void; onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia, temaId?: string) => void;
}) {
  const [chip, setChip] = useState<Chip>('Todo');
  const [anim, setAnim] = useState(''); // clase de la animación al cambiar de pestaña
  // La pestaña de más a la derecha entra por la derecha; de vuelta, por la izquierda (sin animación si está desactivada)
  const pickChip = (c: Chip, e: MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
    if (c === chip) return;
    const still = !settingsStore.get().tabAnim || matchMedia('(prefers-reduced-motion: reduce)').matches;
    setAnim(still ? '' : chips.indexOf(c) > chips.indexOf(chip) ? ' fwd' : ' back');
    setChip(c);
  };
  const open = { onOpenMate, onOpenMateria };

  return (
    <div className="page home">
      <header className="home-header">
        <Avatar />
        <div className="chips" role="tablist">
          {chips.map((c) => (
            <button key={c} type="button" role="tab" aria-selected={c === chip} className={c === chip ? 'chip active' : 'chip'}
              onClick={(e) => pickChip(c, e)}>{c}</button>
          ))}
        </div>
      </header>

      <div key={chip} className={`home-tab${anim}`} role="tabpanel">
        {chip === 'Favoritos' ? <HomeFavs {...open} />
          : chip === 'Canciones' ? <HomeSongs onSelect={onSelect} />
          : chip === 'Películas' ? <HomeMovies />
          : <HomeTodo onNavigate={onNavigate} {...open} />}
      </div>
    </div>
  );
}
