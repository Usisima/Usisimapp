import type { CapacitorConfig } from '@capacitor/cli';

// CAP_LIVE_URL (la pone scripts/dev-device.mjs): la app nativa carga el
// servidor de desarrollo de tu PC y se recarga al guardar cambios.
const liveUrl = process.env.CAP_LIVE_URL;

// CAP_DEV_APP=1 (lo usa el workflow): genera "Usisima Dev", una app que pide
// la IP del PC al abrirse y se conecta a su servidor de desarrollo.
const devApp = process.env.CAP_DEV_APP === '1';

const config: CapacitorConfig = {
  appId: 'com.usisima.app',
  appName: 'Usisima',
  webDir: 'dist',
  backgroundColor: '#121212',
  ...(liveUrl && {
    server: { url: liveUrl, cleartext: true },
  }),
  ...(devApp && {
    appId: 'com.usisima.app.dev',
    appName: 'Usisima Dev',
    webDir: 'dev-connect',
    server: { cleartext: true, allowNavigation: ['*'] },
    android: { allowMixedContent: true },
  }),
};

export default config;
