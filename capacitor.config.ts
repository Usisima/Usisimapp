import type { CapacitorConfig } from '@capacitor/cli';

// Si CAP_LIVE_URL está definida (la pone scripts/dev-device.mjs), la app
// nativa carga el servidor de desarrollo y se recarga al guardar cambios.
const liveUrl = process.env.CAP_LIVE_URL;

const config: CapacitorConfig = {
  appId: 'com.usisima.app',
  appName: 'Usisima',
  webDir: 'dist',
  backgroundColor: '#121212',
  ...(liveUrl && {
    server: { url: liveUrl, cleartext: true },
  }),
};

export default config;
