import { readFileSync } from 'node:fs';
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
    var conocidas = ['firebaseLocalStorageDb', 'firebase-heartbeat-database', 'firestore/[DEFAULT]/usisima-99092/main'];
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

// host: true expone el servidor en la red local para verlo desde el celular
export default defineConfig(({ mode }) => {
  const limpio = mode === 'limpio';
  return {
    plugins: [react(), matesPartidos(), ...(limpio ? [modoLimpio()] : [])],
    // Caché de dependencias aparte para que los dos servidores puedan correr a la vez sin pisarse
    ...(limpio ? { cacheDir: 'node_modules/.vite-limpio' } : {}),
    server: {
      host: true,
      port: limpio ? 5174 : 5173,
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
