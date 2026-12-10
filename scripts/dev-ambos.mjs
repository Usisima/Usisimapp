// Levanta a la vez los dos servidores de desarrollo, sin dependencias extra:
//  · normal en http://localhost:5173 (`npm run dev`)
//  · limpio en http://localhost:5174 (`npm run dev:limpio`): cada carga empieza como instalación nueva.
// Ctrl+C cierra los dos; si uno se cae, se cierra el otro.
import { spawn } from 'node:child_process';

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const servidores = [
  { nombre: 'normal', args: ['vite'] },
  { nombre: 'limpio', args: ['vite', '--mode', 'limpio', '--port', '5174', '--strictPort'] },
];

let cerrando = false;
const hijos = servidores.map(({ nombre, args }) => {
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
    console.log(`${prefijo}terminó (código ${codigo}); cerrando el otro servidor`);
    cerrar(codigo ?? 1);
  });
  return hijo;
});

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
