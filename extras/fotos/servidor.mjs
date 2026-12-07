// Servidor de un solo uso: levanta Vite, abre la página en Chrome sin ventana y guarda lo que
// la página envía (PNG). Uso: node extras/fotos/servidor.mjs <salida> "<query>"
//   node extras/fotos/servidor.mjs public/mates "modo=fotos"   → luego convertir a webp
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PACK_COMPLETO = process.env.PACK || '../Ukishima99/www/assets/local/hearthlings-pack.json';

const out = resolve(process.argv[2] || 'fotos-out'), query = process.argv[3] || 'modo=fotos';
mkdirSync(out, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let chrome;
const body = (req) => new Promise((ok) => { let s = ''; req.on('data', (c) => (s += c)); req.on('end', () => ok(s)); });
const server = await createServer({
  configFile: false, root: process.cwd(), logLevel: 'warn', server: { port: 5199, strictPort: true },
  plugins: [{
    name: 'guardar', configureServer(s) {
      s.middlewares.use(async (req, res, next) => {
        if (req.url.startsWith('/__save')) {
          const name = new URL(req.url, 'http://x').searchParams.get('name');
          const data = await body(req);
          if (data.startsWith('data:image/png;base64,')) writeFileSync(join(out, name + '.png'), Buffer.from(data.slice(22), 'base64'));
          else writeFileSync(join(out, name), data); // texto (p. ej. JSON)
          console.log('guardado', name);
          return res.end('ok');
        }
        if (req.url.startsWith('/__pack')) { res.setHeader('content-type', 'application/json'); return res.end(readFileSync(PACK_COMPLETO)); }
        if (req.url.startsWith('/__done')) { res.end('ok'); chrome?.kill(); await s.close(); process.exit(0); }
        next();
      });
    },
  }],
});
await server.listen();
const url = `http://localhost:5199/extras/fotos/index.html?${query}`;
chrome = spawn(CHROME, ['--headless=new', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-sandbox',
  `--user-data-dir=${join(out, '.chrome')}`, url], { stdio: 'ignore' });
setTimeout(() => { console.error('tiempo agotado'); chrome.kill(); process.exit(1); }, 300000);
