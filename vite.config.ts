import { spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Matemáticos partidos en dos módulos a partir de un solo archivo (src/data/matematicos.json):
//  · virtual:mates/ligeros: lo que pintan el muro, las pills, el reproductor y el visor 3D (≈ 55 KB);
//    va en el arranque.
//  · virtual:mates/detalle: biografía, obras, relaciones y teoremas por id (≈ 670 KB); se carga aparte
//    (mates.ts → cargarDetallesMates) en segundo plano o al abrir una página que los necesita.
// Se emiten como JSON.parse('…'): el motor lo lee bastante más rápido que un objeto literal enorme.
const MATES_JSON = fileURLToPath(new URL('./src/data/matematicos.json', import.meta.url));
const DETALLE = ['bio', 'obras', 'relaciones', 'teoremas'];
function matesPartidos(): Plugin {
  const ids = ['virtual:mates/ligeros', 'virtual:mates/detalle'];
  return {
    name: 'usisima-mates-partidos',
    resolveId(id) { return ids.includes(id) ? '\0' + id : undefined; },
    load(id) {
      if (!id.startsWith('\0virtual:mates/')) return;
      this.addWatchFile(MATES_JSON);
      const datos = JSON.parse(readFileSync(MATES_JSON, 'utf8')) as Record<string, unknown>[];
      const salida = id.endsWith('/detalle')
        ? Object.fromEntries(datos.map((m) => [m.id, Object.fromEntries(DETALLE.filter((k) => k in m).map((k) => [k, m[k]]))]))
        // «color» lo recalcula mates.ts (el de su disco); no hace falta en el arranque
        : datos.map((m) => Object.fromEntries(Object.entries(m).filter(([k]) => !DETALLE.includes(k) && k !== 'color')));
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(salida))});`;
    },
  };
}

// Modo limpio (npm run dev:limpio, puerto 5174): cada carga de la página empieza como una instalación
// nueva, para revisar la bienvenida y el primer arranque. Solo existe en el servidor de desarrollo con
// --mode limpio; el modo normal, el build y Capacitor no lo ven. No toca index.html en disco:
//  · inyecta como primer script del <head> uno que borra localStorage, sessionStorage y cookies
//    (síncrono, antes que la pantalla de carga) y lanza el borrado de IndexedDB, Cache Storage y
//    service workers (asíncrono) en window.__usisimaLimpieza;
//  · cambia el <script type="module" src="/src/main.tsx"> por uno que espera esa promesa antes de
//    importar la app, para que nada lea datos viejos.
const LIMPIEZA = `(function () {
  try { localStorage.clear(); } catch (e) {}
  try { sessionStorage.clear(); } catch (e) {}
  try {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n) document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    });
  } catch (e) {}
  function conTiempo(p) {
    // Una base bloqueada no debe dejar la app sin arrancar
    return Promise.race([p, new Promise(function (r) { setTimeout(r, 3000); })]).catch(function () {});
  }
  function borrarBase(nombre) {
    return new Promise(function (r) {
      var q = indexedDB.deleteDatabase(nombre);
      q.onsuccess = q.onerror = q.onblocked = function () { r(); };
    });
  }
  var tareas = [];
  if (window.indexedDB) {
    // indexedDB.databases() no existe en todos los navegadores: se borran también las conocidas
    var conocidas = ['usisima-contenido', 'firebaseLocalStorageDb', 'firebase-heartbeat-database', 'firestore/[DEFAULT]/usisima-99092/main'];
    var lista = indexedDB.databases ? indexedDB.databases().then(function (dbs) {
      return dbs.map(function (d) { return d.name; }).filter(Boolean);
    }) : Promise.resolve([]);
    tareas.push(lista.then(function (nombres) {
      conocidas.forEach(function (n) { if (nombres.indexOf(n) < 0) nombres.push(n); });
      return Promise.all(nombres.map(borrarBase));
    }));
  }
  if (window.caches) {
    tareas.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
  }
  if (navigator.serviceWorker) {
    tareas.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
      return Promise.all(rs.map(function (r) { return r.unregister(); }));
    }));
  }
  window.__usisimaLimpieza = conTiempo(Promise.all(tareas)).then(function () {
    console.info('%cModo limpio: estado borrado', 'color:#c60;font-weight:bold');
  });
})();`;
const ENTRADA = /<script\s+type="module"\s+src="\/src\/main\.tsx"[^>]*><\/script>/;
function modoLimpio(): Plugin {
  return {
    name: 'usisima-modo-limpio',
    apply: 'serve',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (ENTRADA.test(html)) {
          html = html.replace(
            ENTRADA,
            '<script type="module">await window.__usisimaLimpieza; await import("/src/main.tsx");</script>',
          );
        } else {
          console.warn('[modo limpio] no encontré <script type="module" src="/src/main.tsx"> en index.html: la app no espera a que termine el borrado de IndexedDB');
        }
        return { html, tags: [{ tag: 'script', children: LIMPIEZA, injectTo: 'head-prepend' }] };
      },
    },
  };
}

// Modo nueva (puerto 5175): la versión nueva de la app, que se rediseña elemento por elemento
// (src/nueva/, entrada nueva.html). Solo existe en el servidor de desarrollo; el build no la ve.
function modoNueva(): Plugin {
  return {
    name: 'modo-nueva',
    configureServer(server) {
      // Antes que los middlewares de Vite: la raíz sirve nueva.html en lugar de index.html
      server.middlewares.use((req, _res, next) => {
        const ruta = req.url?.split('?')[0];
        if (ruta === '/' || ruta === '/index.html') req.url = '/nueva.html';
        next();
      });
    },
  };
}

// Contenido remoto en desarrollo (todos los modos): las clases y las explicaciones de libros ya no van en
// el paquete; la app las baja de /contenido/… (src/lib/remoto.ts). Aquí:
//  · se sirve /contenido/* desde hosting/contenido/ (sin caché);
//  · se regenera esa carpeta (scripts/contenido-remoto.mjs, en un proceso aparte) al arrancar y cuando
//    cambia algo en src/data/contenido/materias/, src/data/libros/ o contenido/figuras-libros/, con espera de
//    300 ms para juntar guardados seguidos. Al terminar avisa a la página (evento HMR
//    «usisima:contenido»), que vuelve a pedir el índice: guardar una clase se ve al reabrirla.
// La salida (hosting/contenido/) no se vigila, así no hay bucles.
const CONTENIDO_RAIZ = fileURLToPath(new URL('./', import.meta.url));
const CONTENIDO_SALIDA = fileURLToPath(new URL('./hosting/contenido/', import.meta.url));
// chokidar da rutas con «/» y Windows con «\\»; se comparan sin distinguir mayúsculas
const normalizar = (p: string) => p.replace(/\\/g, '/').toLowerCase();
const CONTENIDO_FUENTES = ['src/data/contenido/materias/', 'src/data/libros/', 'contenido/figuras-libros/']
  .map((d) => normalizar(fileURLToPath(new URL(`./${d}`, import.meta.url))));
const TIPOS: Record<string, string> = {
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};
function contenidoRemoto(): Plugin {
  return {
    name: 'usisima-contenido-remoto',
    apply: 'serve',
    config: () => ({ server: { watch: { ignored: ['**/hosting/contenido/**'] } } }),
    configureServer(server) {
      let espera: ReturnType<typeof setTimeout> | undefined;
      let corriendo = false, otraVez = false;
      const generar = () => {
        if (corriendo) { otraVez = true; return; }
        corriendo = true;
        const hijo = spawn(process.execPath, ['scripts/contenido-remoto.mjs'], { cwd: CONTENIDO_RAIZ, stdio: ['ignore', 'pipe', 'pipe'] });
        let salida = '';
        hijo.stdout.on('data', (d) => { salida += d; });
        hijo.stderr.on('data', (d) => { salida += d; });
        hijo.on('close', (codigo) => {
          corriendo = false;
          if (codigo) server.config.logger.error(`[contenido] falló la generación:\n${salida.trim()}`);
          else if (!/\(0 cambiados/.test(salida)) server.config.logger.info(salida.trim(), { timestamp: true });
          server.ws.send({ type: 'custom', event: 'usisima:contenido' });
          if (otraVez) { otraVez = false; programar(); }
        });
      };
      const programar = () => { clearTimeout(espera); espera = setTimeout(generar, 300); };
      programar();
      const alCambiar = (archivo: string) => {
        const a = normalizar(archivo);
        if (CONTENIDO_FUENTES.some((d) => a.startsWith(d))) programar();
      };
      server.watcher.on('add', alCambiar);
      server.watcher.on('change', alCambiar);
      server.watcher.on('unlink', alCambiar);

      // Antes que los middlewares de Vite (y que el proxy): /contenido/* sale de hosting/contenido/
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';
        if (!url.startsWith('/contenido/')) return next();
        let rel: string;
        try { rel = decodeURIComponent(url.slice('/contenido/'.length)); } catch { res.statusCode = 400; res.end(); return; }
        const archivo = resolvePath(CONTENIDO_SALIDA, rel);
        if (!archivo.startsWith(CONTENIDO_SALIDA) || !existsSync(archivo) || !statSync(archivo).isFile()) {
          res.statusCode = 404;
          res.setHeader('Cache-Control', 'no-store');
          res.end('No existe en hosting/contenido (¿npm run contenido?)');
          return;
        }
        res.setHeader('Content-Type', TIPOS[extname(archivo).toLowerCase()] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(readFileSync(archivo));
      });
    },
  };
}

// host: true expone el servidor en la red local para verlo desde el celular
export default defineConfig(({ mode }) => {
  const limpio = mode === 'limpio';
  const nueva = mode === 'nueva';
  return {
    plugins: [react(), matesPartidos(), contenidoRemoto(), ...(limpio ? [modoLimpio()] : []), ...(nueva ? [modoNueva()] : [])],
    // Caché de dependencias aparte para que los servidores puedan correr a la vez sin pisarse
    ...(limpio ? { cacheDir: 'node_modules/.vite-limpio' } : nueva ? { cacheDir: 'node_modules/.vite-nueva' } : {}),
    server: {
      host: true,
      port: limpio ? 5174 : nueva ? 5175 : 5173,
      strictPort: true,
      // En modo limpio el navegador no guarda nada de lo que sirve Vite
      ...(limpio ? { headers: { 'Cache-Control': 'no-store' } } : {}),
      // Solo en desarrollo: Drive no manda cabeceras CORS, así el navegador puede bajar los PDF de la
      // bibliografía (en el APK se bajan por HTTP nativo)
      proxy: {
        '/gdrive': {
          target: 'https://drive.usercontent.google.com',
          changeOrigin: true,
          followRedirects: true,
          rewrite: (p) => p.replace(/^\/gdrive/, ''),
        },
        // Solo en desarrollo: vista pública de carpetas de Drive («Libros de Drive»), sin CORS en el navegador
        '/gdrive-web': {
          target: 'https://drive.google.com',
          changeOrigin: true,
          followRedirects: true,
          rewrite: (p) => p.replace(/^\/gdrive-web/, ''),
        },
        // Solo en desarrollo: feeds y PDF de Noticias (arXiv y divulgación) no mandan cabeceras CORS; en el
        // APK se piden por HTTP nativo. Cada prefijo termina en barra para que ninguno atrape a otro
        // (/px/arxiv/ no se come /px/arxiv-api/). Ej.: /px/arxiv/pdf/2412.01234 → https://arxiv.org/pdf/2412.01234
        ...Object.fromEntries(Object.entries({
          'arxiv-api': 'https://export.arxiv.org',
          arxiv: 'https://arxiv.org',
          'arxiv-rss': 'https://rss.arxiv.org',
          quanta: 'https://www.quantamagazine.org',
          plus: 'https://plus.maths.org',
          gaussianos: 'https://www.gaussianos.com',
        }).map(([k, target]) => [`/px/${k}/`, {
          target,
          changeOrigin: true,
          followRedirects: true,
          rewrite: (p: string) => p.slice(`/px/${k}`.length), // deja la barra inicial
        }])),
      },
    },
  };
});
