// Contenido remoto: genera hosting/contenido/ (se publica en Firebase Hosting, usisima-99092.web.app/contenido/…)
// a partir de los .ts que escriben los agentes. La app ya no los importa: los baja al abrirlos (src/lib/remoto.ts).
//
//   · materias/<idMateria>.json  ← export default de src/data/contenido/materias/<id>.ts
//   · libros/<archivo>.json      ← export default de src/data/libros/<archivo>.ts (menos index, tipos, acomodo, extra)
//   · acomodo.json               ← los exports con datos de src/data/libros/acomodo.ts ({ ACOMODO: [...] })
//   · libros/**                  ← copia de contenido/figuras-libros/** (figuras: Figura.src = «libros/shively/c1-f1.svg»)
//   · indice.json                ← { version, materias: { id: { v } }, libros: { libroId: { v, archivo } }, acomodo: { v } }
//
// Uso: npm run contenido. En desarrollo lo lanza vite.config.ts al arrancar y al cambiar las fuentes.
// Los .ts importan sin extensión y usan String.raw: se cargan con Vite (ssrLoadModule).
// Varios servidores de desarrollo pueden lanzarlo a la vez: cada archivo se escribe solo si cambió
// (por archivo temporal + rename) y al final se borra lo que sobra, así nunca queda la carpeta vacía
// a medio servir. El resultado es el mismo que borrarla y escribirla de nuevo.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync, copyFileSync, rmdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SALIDA = join(RAIZ, 'hosting', 'contenido');
const MATERIAS = join(RAIZ, 'src', 'data', 'contenido', 'materias');
const LIBROS = join(RAIZ, 'src', 'data', 'libros');
const FIGURAS = join(RAIZ, 'contenido', 'figuras-libros'); // fuera de public/: no entran al paquete
const FUERA_LIBROS = new Set(['index.ts', 'tipos.ts', 'acomodo.ts', 'extra.ts']);

/** Carpetas cuyas modificaciones obligan a regenerar (las vigila vite.config.ts). */
export const FUENTES = [MATERIAS, LIBROS, FIGURAS];

const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 10);
const tsDe = (dir, fuera = new Set()) => existsSync(dir)
  ? readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts') && !fuera.has(f)).sort()
  : [];
function archivosEn(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...archivosEn(p));
    else if (e.isFile()) out.push(p);
  }
  return out;
}

/** Escribe solo si cambió; por temporal + rename para que nadie lea un archivo a medias. */
function escribir(ruta, datos, escritos) {
  escritos.add(ruta);
  const buf = Buffer.isBuffer(datos) ? datos : Buffer.from(datos, 'utf8');
  if (existsSync(ruta)) {
    try { if (readFileSync(ruta).equals(buf)) return false; } catch { /* se reescribe */ }
  }
  mkdirSync(dirname(ruta), { recursive: true });
  const tmp = `${ruta}.${process.pid}.tmp`;
  writeFileSync(tmp, buf);
  try { renameSync(tmp, ruta); } catch {
    // Windows: si otro proceso lo tiene abierto, se escribe directo
    try { writeFileSync(ruta, buf); } finally { rmSync(tmp, { force: true }); }
  }
  return true;
}

/** Quita lo que ya no se genera (y carpetas vacías). */
function limpiar(dir, escritos) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      limpiar(p, escritos);
      try { if (!readdirSync(p).length) rmdirSync(p); } catch { /* otro proceso escribe */ }
    } else if (!escritos.has(p) && !p.endsWith('.tmp')) {
      rmSync(p, { force: true });
    }
  }
}

/** Solo datos (sin funciones): lo que se puede guardar como JSON. */
const esDato = (v) => v !== undefined && typeof v !== 'function' && typeof v !== 'symbol';

/**
 * Genera hosting/contenido/. Devuelve el índice y cuántos archivos cambiaron.
 * @param {{ silencioso?: boolean }} [op]
 */
export async function generarContenido(op = {}) {
  const t0 = Date.now();
  const { createServer } = await import('vite');
  const vite = await createServer({
    root: RAIZ,
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    cacheDir: join(RAIZ, 'node_modules', '.vite-contenido'),
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  const escritos = new Set();
  let cambiados = 0;
  const poner = (rel, datos) => { if (escribir(join(SALIDA, rel), datos, escritos)) cambiados++; };
  const cargar = (ruta) => vite.ssrLoadModule('/' + relative(RAIZ, ruta).split(sep).join('/'));

  const indice = { version: '', materias: {}, libros: {} };
  try {
    for (const f of tsDe(MATERIAS)) {
      const id = f.slice(0, -3);
      const mod = await cargar(join(MATERIAS, f));
      if (mod.default === undefined) { console.warn(`[contenido] ${f}: sin export default, se omite`); continue; }
      const json = JSON.stringify(mod.default);
      poner(`materias/${id}.json`, json);
      indice.materias[id] = { v: hash(json) };
    }
    for (const f of tsDe(LIBROS, FUERA_LIBROS)) {
      const archivo = f.slice(0, -3);
      const mod = await cargar(join(LIBROS, f));
      if (mod.default === undefined) { console.warn(`[contenido] libros/${f}: sin export default, se omite`); continue; }
      const json = JSON.stringify(mod.default);
      poner(`libros/${archivo}.json`, json);
      indice.libros[archivo.replace(/__/g, ':')] = { v: hash(json), archivo };
    }
    const acomodoTs = join(LIBROS, 'acomodo.ts');
    if (existsSync(acomodoTs)) {
      const mod = await cargar(acomodoTs);
      const datos = Object.fromEntries(Object.entries(mod).filter(([, v]) => esDato(v)));
      const json = JSON.stringify(datos);
      poner('acomodo.json', json);
      indice.acomodo = { v: hash(json) };
    }
  } finally {
    await vite.close();
  }

  // Figuras de los libros, tal cual
  let figuras = 0;
  for (const p of archivosEn(FIGURAS)) {
    if (escribir(join(SALIDA, 'libros', relative(FIGURAS, p)), readFileSync(p), escritos)) cambiados++;
    figuras++;
  }

  // La versión del índice solo cambia si cambió algo del contenido (para no invalidar cachés de balde)
  const rutaIndice = join(SALIDA, 'indice.json');
  const sinVersion = (i) => JSON.stringify({ ...i, version: '' });
  let previo = null;
  try { previo = JSON.parse(readFileSync(rutaIndice, 'utf8')); } catch { /* primera vez */ }
  indice.version = previo && sinVersion(previo) === sinVersion(indice) && !cambiados ? previo.version : new Date().toISOString();
  poner('indice.json', JSON.stringify(indice, null, 1));

  limpiar(SALIDA, escritos);
  if (!op.silencioso) {
    console.log(`[contenido] ${Object.keys(indice.materias).length} materias, ${Object.keys(indice.libros).length} libros, `
      + `${figuras} figuras → ${relative(RAIZ, SALIDA).split(sep).join('/')} (${cambiados} cambiados, ${Date.now() - t0} ms)`);
  }
  return { indice, cambiados };
}

// Como programa (npm run contenido)
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  generarContenido().catch((e) => {
    console.error('[contenido] error:', e?.message ?? e);
    process.exit(1);
  });
}
