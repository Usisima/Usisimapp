import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// host: true expone el servidor en la red local para verlo desde el celular
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
  },
});
