import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import App from './App';
// Estilos: base primero (compartidos) y luego uno por página, cada uno con su agente dueño
import './styles/base.css';
import './styles/inicio.css';
import './styles/buscar.css';
import './styles/biblioteca.css';
import './styles/materia.css';
import './styles/mate.css';
import './styles/perfil.css';
import './styles/social.css';
import './styles/legal.css';
import './styles/tipografia.css';
import './lib/safeArea';

if (Capacitor.isNativePlatform()) {
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#000000' }).catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Pantalla de carga (index.html): se quita cuando terminan el dibujo del logo y el primer pintado de
// la app (dos fotogramas tras montar), así no asoma una página a medio dibujar
declare global { interface Window { splashAnim?: Promise<void>; hideSplash?: () => void } }
const pintada = new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
Promise.all([window.splashAnim ?? Promise.resolve(), pintada]).then(() => window.hideSplash?.());
