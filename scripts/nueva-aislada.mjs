// Comprueba que la versión nueva (src/nueva/) no use nada de la app original: ningún import relativo
// puede salir de src/nueva/. Los paquetes de node_modules (react, @capacitor/…) sí se permiten.
// Uso: npm run check:nueva
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, dirname, relative, sep } from 'node:path';

const raiz = resolve('src/nueva');
const malos = [];
const recorrer = (dir) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { recorrer(p); continue; }
    if (!/\.(tsx?|css)$/.test(n)) continue;
    const texto = readFileSync(p, 'utf8');
    const re = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|@import\s+(?:url\()?['"]([^'"]+)['"]/g;
    for (const m of texto.matchAll(re)) {
      const ruta = m[1] ?? m[2] ?? m[3];
      if (!ruta.startsWith('.') && !ruta.startsWith('/')) continue;
      const destino = ruta.startsWith('/') ? resolve('.' + ruta) : resolve(dirname(p), ruta);
      if (destino !== raiz && !destino.startsWith(raiz + sep)) malos.push(`${relative('.', p)} → ${ruta}`);
    }
  }
};
recorrer(raiz);
if (malos.length) {
  console.error('La versión nueva usa archivos de la app original:\n  ' + malos.join('\n  '));
  process.exit(1);
}
console.log('src/nueva/ está aislada: no usa nada de la app original.');
