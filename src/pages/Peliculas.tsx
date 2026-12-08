import { useState } from 'react';
import { goBack } from '../lib/back';
import { BackIcon, PlusIcon } from '../components/Icons';
import MovieShelf from '../components/MovieShelf';

// Muro de películas (se abre desde el perfil): Vistas / Por ver con tus estrellas y sugerencias.
// «+» busca y añade una.
export default function Peliculas() {
  const [adding, setAdding] = useState(false);
  return (
    <div className="page">
      <header className="library-header lyrics-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Películas</h1>
        <button className="icon-btn" aria-label="Añadir película" onClick={() => setAdding(true)}><PlusIcon /></button>
      </header>
      <MovieShelf adding={adding} setAdding={setAdding} />
    </div>
  );
}
