import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// host: true expone el servidor en la red local para verlo desde el celular
export default defineConfig({
  plugins: [react()],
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
