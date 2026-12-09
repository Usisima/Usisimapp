import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Matemáticos partidos en dos módulos a partir de un solo archivo (src/data/matematicos.json):
//  · virtual:mates/ligeros: lo que pintan el muro, las pills, el reproductor y el visor 3D (≈ 55 KB);
//    va en el arranque.
//  · virtual:mates/detalle: biografía, obras, relaciones y teoremas por id (≈ 670 KB); se carga aparte
//    (mates.ts → cargarDetallesMates) en segundo plano o al abrir una página que los necesita.
// Se emiten como JSON.parse('…'): el motor lo lee bastante más rápido que un objeto literal enorme.
const MATES_JSON = fileURLToPath(new URL('./src/data/matematicos.json', import.meta.url));
const DETALLE = ['bio', 'obras', 'relaciones', 'teoremas'];
function matesPartidos(): Plugin {
  const ids = ['virtual:mates/ligeros', 'virtual:mates/detalle'];
  return {
    name: 'usisima-mates-partidos',
    resolveId(id) { return ids.includes(id) ? '\0' + id : undefined; },
    load(id) {
      if (!id.startsWith('\0virtual:mates/')) return;
      this.addWatchFile(MATES_JSON);
      const datos = JSON.parse(readFileSync(MATES_JSON, 'utf8')) as Record<string, unknown>[];
      const salida = id.endsWith('/detalle')
        ? Object.fromEntries(datos.map((m) => [m.id, Object.fromEntries(DETALLE.filter((k) => k in m).map((k) => [k, m[k]]))]))
        // «color» lo recalcula mates.ts (el de su disco); no hace falta en el arranque
        : datos.map((m) => Object.fromEntries(Object.entries(m).filter(([k]) => !DETALLE.includes(k) && k !== 'color')));
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(salida))});`;
    },
  };
}

// host: true expone el servidor en la red local para verlo desde el celular
export default defineConfig({
  plugins: [react(), matesPartidos()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // Solo en desarrollo: Drive no manda cabeceras CORS, así el navegador puede bajar los PDF de la
    // bibliografía (en el APK se bajan por HTTP nativo)
    proxy: {
      '/gdrive': {
        target: 'https://drive.usercontent.google.com',
        changeOrigin: true,
        followRedirects: true,
        rewrite: (p) => p.replace(/^\/gdrive/, ''),
      },
      // Solo en desarrollo: vista pública de carpetas de Drive («Libros de Drive»), sin CORS en el navegador
      '/gdrive-web': {
        target: 'https://drive.google.com',
        changeOrigin: true,
        followRedirects: true,
        rewrite: (p) => p.replace(/^\/gdrive-web/, ''),
      },
    },
  },
});
