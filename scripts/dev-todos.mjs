// `npm run dev`: levanta a la vez los tres servidores de desarrollo, sin dependencias extra:
//  · normal en http://localhost:5173 (`npm run dev:normal`)
//  · limpio en http://localhost:5174 (`npm run dev:limpio`): cada carga empieza como instalación nueva
//  · nueva  en http://localhost:5175 (`npm run dev:nueva`): la versión nueva de la app (src/nueva/)
// Si un puerto ya está ocupado (ese servidor ya corre en otra terminal), se salta y se avisa.
// Ctrl+C cierra todos; si uno se cae, se cierran los demás.
import { spawn } from 'node:child_process';
import { connect } from 'node:net';

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const servidores = [
  { nombre: 'normal', puerto: 5173, args: ['vite'] },
  { nombre: 'limpio', puerto: 5174, args: ['vite', '--mode', 'limpio', '--port', '5174', '--strictPort'] },
  { nombre: 'nueva', puerto: 5175, args: ['vite', '--mode', 'nueva', '--port', '5175', '--strictPort'] },
];

// Libre si nadie contesta en localhost (probar a escuchar no sirve en Windows: deja abrir el puerto
// en otra dirección aunque Vite ya lo use)
const libre = (puerto) => new Promise((r) => {
  const c = connect({ port: puerto, host: 'localhost' });
  c.setTimeout(800);
  c.once('connect', () => { c.destroy(); r(false); });
  c.once('timeout', () => { c.destroy(); r(true); });
  c.once('error', () => r(true));
});

let cerrando = false;
const hijos = [];

function arrancar({ nombre, args }) {
  const hijo = spawn(npx, args, { stdio: ['inherit', 'pipe', 'pipe'], shell: true });
  const prefijo = `[${nombre}] `;
  const reenviar = (destino) => {
    let resto = '';
    return (trozo) => {
      const lineas = (resto + trozo.toString()).split(/\r?\n/);
      resto = lineas.pop() ?? '';
      for (const l of lineas) destino.write(prefijo + l + '\n');
    };
  };
  hijo.stdout.on('data', reenviar(process.stdout));
  hijo.stderr.on('data', reenviar(process.stderr));
  hijo.on('exit', (codigo) => {
    if (cerrando) return;
    console.log(`${prefijo}terminó (código ${codigo}); cerrando los demás servidores`);
    cerrar(codigo ?? 1);
  });
  hijos.push(hijo);
}

function cerrar(codigo = 0) {
  cerrando = true;
  for (const h of hijos) {
    if (h.exitCode !== null) continue;
    // En Windows, con shell: true hay que matar el árbol (cmd → node)
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(h.pid), '/T', '/F'], { stdio: 'ignore' });
    else h.kill('SIGTERM');
  }
  setTimeout(() => process.exit(codigo), 300);
}

process.on('SIGINT', () => cerrar(0));
process.on('SIGTERM', () => cerrar(0));

for (const s of servidores) {
  if (await libre(s.puerto)) arrancar(s);
  else console.log(`[${s.nombre}] el puerto ${s.puerto} ya está en uso; ese servidor ya corre, no se arranca otro`);
}
if (hijos.length === 0) process.exit(0);
