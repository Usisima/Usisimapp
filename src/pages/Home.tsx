import { useState } from 'react';
import Avatar from '../components/Avatar';
import Card from '../components/Card';
import type { Tab } from '../components/BottomNav';
import { NoteIcon } from '../components/Icons';
import { loadSongs } from '../data/songs';
import { mateById, mateEdad, mateImg, type Mate } from '../data/mates';
import { useRecent } from '../data/profile';
import type { CSSProperties } from 'react';
import { items, sections, type Item } from '../data/mock';
import { materiaBlur, materiaById, materiaColor, materiaImg, useMateriasRecientes, useMaterias, type Materia } from '../data/materias';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

const chips = ['Todo', 'Colecciones', 'Proyectos', 'Recursos'];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

// Portada circular de un matemático: círculo con su portada de disco desenfocada entera y la figura recortada por él en la mitad
// inferior; por encima del centro solo se recorta a los lados, así la cabeza sale del círculo
function MateSquare({ mate, onClick }: { mate: Mate; onClick: () => void }) {
  return (
    <button className="card mate-sq" onClick={onClick}
      style={{ '--c': mate.color, '--blur': mate.blur ? `url("${mate.blur}")` : 'none' } as CSSProperties}>
      <span className="mate-sq-cover">
        <span className="mate-sq-fig"><img src={mateImg(mate)} alt="" decoding="async" /></span>
      </span>
      <strong>{mate.name}</strong>
      <span>{mateEdad(mate)}</span>
    </button>
  );
}

export default function Home({ onSelect, onNavigate, onOpenMate, onOpenMateria }: {
  onSelect: (i: Item) => void; onNavigate: (t: Tab) => void; onOpenMate: (m: Mate) => void; onOpenMateria: (m: Materia) => void;
}) {
  const [chip, setChip] = useState('Todo');
  const songs = loadSongs();
  const recientes = useRecent().map(mateById).filter((m): m is Mate => !!m);
  const materiasRec = useMateriasRecientes().map(materiaById).filter((m): m is Materia => !!m);
  const { covers, custom } = useMaterias();

  return (
    <div className="page home">
      <header className="home-header">
        <Avatar />
        <div className="chips">
          {chips.map((c) => (
            <button key={c} className={c === chip ? 'chip active' : 'chip'} onClick={() => setChip(c)}>{c}</button>
          ))}
        </div>
      </header>

      <h1 className="greeting">{greeting()}</h1>
      <div className="quick-grid">
        {items.slice(0, 6).map((it) => (
          <button key={it.id} className="quick" onClick={() => onSelect(it)}>
            <div className="cover xs" style={{ background: `linear-gradient(135deg, ${it.color}, #000c)` }} />
            <span>{it.title}</span>
          </button>
        ))}
      </div>

      {/* Tarjeta que abre el muro de letras; muestra las portadas de las últimas canciones */}
      <button className="feature-tile glass" onClick={() => onNavigate('lyrics')}>
        <div className="ft-thumb">
          {songs.length
            ? songs.slice(0, 3).map((s, i) => <img key={s.id} src={s.cover} alt="" style={{ zIndex: 3 - i }} />)
            : <NoteIcon />}
        </div>
        <div>
          <strong>Letras</strong>
          <span>{songs.length ? `${songs.length} ${songs.length === 1 ? 'canción' : 'canciones'} en tu muro` : 'Guarda los versos de tus canciones favoritas'}</span>
        </div>
      </button>

      {/* Materias recientes: la misma tarjeta que «Tus materias» en vista de portadas (y del mismo ancho), solo con el nombre */}
      {materiasRec.length > 0 && (
        <section>
          <h2>Materias recientes</h2>
          <div className="carousel materias-recent">
            {materiasRec.map((m) => {
              const c = materiaColor(m, covers, custom), blur = materiaBlur(m, covers, custom);
              return (
                <button key={m.id} className="materia materia-rec" onClick={() => onOpenMateria(m)}
                  style={{ '--c': c, '--c-rgb': rgb(c), '--blur': blur ? `url("${blur}")` : 'none' } as CSSProperties}>
                  <img className="materia-cover" src={materiaImg(m, covers, custom)} alt="" decoding="async" />
                  <span className="materia-pill">
                    <strong>{m.name}</strong>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Recientes: los matemáticos que has leído hace poco */}
      {recientes.length > 0 && (
        <section>
          <h2>Recientes</h2>
          <div className="carousel mates-recent">
            {recientes.map((m) => <MateSquare key={m.id} mate={m} onClick={() => onOpenMate(m)} />)}
          </div>
        </section>
      )}

      {sections.filter((s) => s.title !== 'Recientes').map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <div className="carousel">
            {s.items.map((it) => <Card key={it.id} item={it} onClick={() => onSelect(it)} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
