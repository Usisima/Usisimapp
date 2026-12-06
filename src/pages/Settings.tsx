import { useState } from 'react';
import { settingsStore, useSettings } from '../data/profile';
import { loadSongs, saveSongs } from '../data/songs';
import { BackIcon } from '../components/Icons';
import { goBack } from '../lib/back';

function Toggle({ label, desc, on, onChange }: { label: string; desc: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className="set-row" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span><strong>{label}</strong><small>{desc}</small></span>
      <i className={on ? 'switch on' : 'switch'} />
    </button>
  );
}

export default function Settings() {
  const { animatedBg, tabAnim } = useSettings();
  const [asking, setAsking] = useState(false);
  const [count, setCount] = useState(() => loadSongs().length);

  return (
    <div className="page settings">
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Configuración</h1>
      </header>

      <h2>Apariencia</h2>
      <div className="set-group glass">
        <Toggle label="Fondo animado" desc="El slime del fondo se mueve sin parar" on={animatedBg}
          onChange={(v) => settingsStore.set({ animatedBg: v })} />
        <Toggle label="Animación entre pestañas" desc="Desliza la página al cambiar de pestaña" on={tabAnim}
          onChange={(v) => settingsStore.set({ tabAnim: v })} />
      </div>

      <h2>Datos</h2>
      <div className="set-group glass">
        {asking ? (
          <div className="set-row">
            <span><strong>¿Borrar {count} letras?</strong><small>No se puede deshacer</small></span>
            <span className="set-btns">
              <button className="chip" onClick={() => setAsking(false)}>Cancelar</button>
              <button className="chip danger" onClick={() => { saveSongs([]); setCount(0); setAsking(false); }}>Borrar</button>
            </span>
          </div>
        ) : (
          <button className="set-row" disabled={!count} onClick={() => setAsking(true)}>
            <span><strong>Borrar todas las letras</strong><small>{count ? `${count} guardadas en este teléfono` : 'No hay letras guardadas'}</small></span>
          </button>
        )}
      </div>
    </div>
  );
}
