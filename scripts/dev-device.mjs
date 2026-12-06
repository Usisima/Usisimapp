// Servidor de desarrollo para dispositivo: detecta la IP local, apunta la app
// nativa a ella (live reload) y arranca Vite. Cada cambio guardado se ve al
// instante en el teléfono.
import { networkInterfaces } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';

const PORT = 5173;

function lanIp() {
  for (const list of Object.values(networkInterfaces())) {
    for (const net of list ?? []) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return 'localhost';
}

const url = `http://${lanIp()}:${PORT}`;
const env = { ...process.env, CAP_LIVE_URL: url };
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

console.log(`\n▶ Live reload en: ${url}`);
console.log('  Sincronizando proyecto Android con esa URL...');
spawnSync(npx, ['cap', 'sync', 'android'], { stdio: 'inherit', env, shell: true });

console.log('\n  Instala/ejecuta la app (Android Studio ▶ o `npx cap run android`).');
console.log('  También puedes abrir la URL en el navegador del celular (misma Wi-Fi).\n');

spawn(npx, ['vite'], { stdio: 'inherit', env, shell: true });
