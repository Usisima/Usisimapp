import type { CapacitorConfig } from '@capacitor/cli';

// CAP_LIVE_URL (la pone scripts/dev-device.mjs): la app nativa carga el
// servidor de desarrollo de tu PC y se recarga al guardar cambios.
const liveUrl = process.env.CAP_LIVE_URL;

// CAP_DEV_APP=1 (lo usa el workflow): genera "UsisiMath Dev", una app que pide
// la IP del PC al abrirse y se conecta a su servidor de desarrollo.
const devApp = process.env.CAP_DEV_APP === '1';

const config: CapacitorConfig = {
  appId: 'com.usisima.app',
  appName: 'UsisiMath',
  webDir: 'dist',
  backgroundColor: '#000000',
  plugins: {
    // index.html usa viewport-fit=cover. Sin esta pista, SystemBars arranca suponiendo que no, encoge
    // el WebView con el alto de las barras del sistema y, al cargar la página y leer la meta, se lo
    // devuelve: el WebView cambiaba de tamaño a media pantalla de carga y el fondo y el logo saltaban.
    SystemBars: { initialViewportFitValueHint: 'cover' },
  },
  ...(liveUrl && {
    server: { url: liveUrl, cleartext: true },
  }),
  ...(devApp && {
    appId: 'com.usisima.app.dev',
    appName: 'UsisiMath Dev',
    webDir: 'dev-connect',
    server: { cleartext: true, allowNavigation: ['*'] },
    android: { allowMixedContent: true },
  }),
};

export default config;
