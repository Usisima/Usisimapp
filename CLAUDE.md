# UsisiMath

App de React 19 + Vite + TypeScript, empaquetada para Android con Capacitor. Todo el texto de la
app, los comentarios y los mensajes de commit van en español.

## Trabajo en paralelo con agentes

La app está repartida entre agentes (`.claude/agents/`). Cada archivo tiene **un solo dueño**: solo
ese agente lo edita. Así varios agentes pueden trabajar a la vez en el mismo árbol sin pisarse.

| Agente | Se encarga de |
|---|---|
| `nucleo` | Parte técnica: navegación, App, librerías compartidas, build, Android, CI |
| `diseno` | **Todo el estilo de la app**: todos los archivos de `src/styles/`, tipografía, íconos, piezas visuales comunes |
| `pagina-inicio` | Inicio (`Home`) |
| `pagina-buscar` | Buscar |
| `pagina-biblioteca` | Biblioteca: tus materias, portadas, optativas |
| `pagina-materia` | Página de materia: temario, avance, resultados, bibliografía y visor PDF |
| `libros` | Página de cada libro (explicación por capítulos, temas y subtemas, con «Ver PDF») y acomodo de clases por materia |
| `pagina-mate` | Página biográfica de los matemáticos y su modelo 3D |
| `pagina-perfil` | Perfil, Letras, Películas y Configuración |
| `pagina-noticias` | Noticias: muro de arXiv y divulgación (se abre desde la pill de Inicio) |
| `social` | Funciones sociales: compartir perfil, amigos, perfiles de otros y chats |
| `legal` | Textos legales: aviso de privacidad, términos, normas de la comunidad, derechos de autor |
| `campus` | Campus: el recorrido por el campus (la casa de portada) y sus funciones |
| `contenido-materias` | Contenido fijo de las materias: transcripciones y ejercicios resueltos |
| `bienvenida` | Bienvenida de la primera vez: perfil, cuenta opcional y mapa curricular |
| `rendimiento` | Optimización de toda la app. Puede editar cualquier archivo, pero solo cuando no hay otros agentes trabajando (al final de una ronda) |
| `ideas` | Propone funciones nuevas y mejoras (crítica de pantallas, comparación con otras apps). No edita la app: solo escribe propuestas |

### Mapa de dueños

**nucleo**
- `src/App.tsx`, `src/main.tsx`, `src/vite-env.d.ts`, `src/components/MiniPlayer.tsx`
- `index.html` (incluye la pantalla de carga con el logo que se dibuja; `main.tsx` la quita).
  Ganchos del arranque: `window.splashJs(fuentes)` (el paquete ya se evaluó; recibe la promesa de las fuentes: el trazo
  empieza cuando llegan, tras un hueco libre, para que nada caiga a mitad del dibujo) y
  `window.prepSplash()` (opacidad .999 para que Inicio se rasterice debajo antes del fundido). Las
  imágenes de la primera pantalla se decodifican antes de salir; lo demás se precarga después, por tandas
- `src/lib/back.ts`, `tap.ts`, `drag.ts`, `preload.ts`, `safeArea.ts`, `rich.tsx`,
  `permisos.ts` (`pedirPermisoFotos()`: llámalo antes de abrir un selector de fotos),
  `arriba.ts` (`alTope()`: sube al principio de la pantalla, animado; al tocar la pestaña activa),
  `bienvenidaCarga.ts` (`cargarBienvenida()`: trozo de la bienvenida con su CSS; solo se pide la primera vez),
  `sheet.ts` (`useSheet`: entrada, cierre, «atrás» y arrastre de las hojas; lo usan biblioteca y perfil)
  `remoto.ts` (contenido remoto: `useIndice`, `cargarJson`, `urlContenido`; índice en localStorage, JSON en IndexedDB)
- `src/data/profile.ts`, `favoritos.ts`, `mock.ts` (almacenes compartidos)
- `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `capacitor.config.ts`,
  `android/`, `.github/`, `scripts/`, `dev-connect/`, `README.md`, `CLAUDE.md`, `.claude/`
- `npm run dev:limpio` (puerto 5174, plugin `modoLimpio` de `vite.config.ts`): la misma app, pero cada carga
  borra todo el estado del navegador (localStorage, IndexedDB, cachés, service workers) antes de arrancar,
  como una instalación nueva (para ver la bienvenida).
- Contenido remoto: `npm run contenido` (`scripts/contenido-remoto.mjs`) genera `hosting/contenido/` desde
  `src/data/contenido/materias/`, `src/data/libros/` y las figuras SVG de `contenido/figuras-libros/<libro>/`
  (fuera de `public/`, no entran al paquete; se sirven como `<base>/libros/<libro>/…`). En desarrollo lo
  relanza el plugin `contenidoRemoto` de `vite.config.ts` al cambiar esas carpetas. `npm run dev` (`scripts/dev-todos.mjs`) levanta los tres
  servidores: 5173 normal, 5174 limpio y 5175 nueva (salta el que ya esté corriendo); `npm run dev:normal` solo el 5173
- Versión nueva (`npm run dev:nueva`, puerto 5175, plugin `modoNueva` de `vite.config.ts`): `nueva.html` y `src/nueva/`.
  Se rediseña elemento por elemento a partir de 0 elementos: solo se agrega lo que el usuario pide y con el estilo que
  dicta; lo que llega sin diseño va con `<Pendiente nombre ancho alto radio />` (contorno punteado, nombre gris al centro,
  fondo transparente, forma de la app original). No importa nada de `src/styles/`. La lleva el orquestador
  directamente, sin subagentes: un elemento por pedido, estructura y estilo en el mismo cambio. Es una app aparte:
  no importa nada del original (lo que necesite se copia a `src/nueva/sistema/`; `npm run check:nueva` lo comprueba,
  con `scripts/nueva-aislada.mjs`). Estructura y reglas en `src/nueva/README.md`; cada estilo dictado, con fecha y
  texto del usuario, en `src/nueva/DISENO.md` (si no está ahí, no existe)

**diseno** (dueño único de todo el CSS)
- **Todos los archivos de `src/styles/`**: `base.css`, `inicio.css`, `calendario.css`, `buscar.css`,
  `biblioteca.css`, `materia.css`, `mate.css`, `perfil.css`, `social.css`, `legal.css`, `campus.css`,
  `bienvenida.css`, `noticias.css`, `libro.css`, `tipografia.css`. Cada archivo sigue siendo el de su página (no se mezclan), pero solo `diseno` los edita
- `src/assets/fonts/`
- `src/components/SearchField.tsx` (barra de búsqueda común: úsala en toda barra; cada página busca
  solo en su propio contenido, la pestaña Buscar es la única general)
- `src/components/Icons.tsx`, `Avatar.tsx`, `Background.tsx`, `BottomNav.tsx`, `SideMenu.tsx`
- `src/styles/base.css`: variables y base, vidrio, fondo animado, transiciones, menú lateral,
  reproductor y las clases que usan varias páginas (chips, tarjetas, `.icon-btn`, hojas `.ss-*`,
  `.mate-sq`, `.face`…)

**pagina-inicio**
- `src/pages/Home.tsx`, `src/pages/home/` (`piezas.tsx`, `ProfilePill.tsx`, `HomeTodo.tsx`,
  `HomeFavs.tsx`, `HomeSongs.tsx`, `HomeMovies.tsx`, `Pills.tsx`), `src/components/MateSquare.tsx`,
  `src/components/mateTinte.ts` (tinte de las fotos blur; regenerar si cambian los discos),
  `src/data/temasRecientes.ts`. Usa `public/campus/portada.webp` (la carpeta es de `campus`)
- Calendario: `src/pages/Calendario.tsx`, `src/pages/calendario/`, `src/data/calendario.ts`

**pagina-buscar**
- `src/pages/Search.tsx`, `src/components/MateWall.tsx`, `src/lib/fuzzy.ts`

**pagina-biblioteca**
- `src/pages/Library.tsx`, `src/components/AddOptativaSheet.tsx`, `CoverPickerSheet.tsx`
- `src/lib/customCover.ts`, `src/lib/flip.ts`
- `src/data/materias.ts`, `plan.ts`, `discos.ts`, `public/discos/`

**pagina-materia**
- `src/pages/MateriaPage.tsx`, `src/pages/PdfViewer.tsx`
- `src/components/MateriaAvance.tsx`, `MateriaBiblio.tsx`, `MateriaResultados.tsx`,
  `MateriaTemario.tsx`, `BookCover.tsx`, `BookSheet.tsx`
- `src/components/MateriaFavStar.tsx`, `MateriaContenido.tsx`, `MateriaClase.tsx` (pestaña «Clase»: demostraciones y ejercicios, aparte del temario), `src/lib/librosRecientes.ts`,
  `src/data/contenido/tipos.ts`, `src/data/contenido/index.ts`
- `src/lib/pdf.ts`, `pdfStore.ts`, `driveCarpeta.ts`, `emparejar.ts`, `public/pdfjs/`
- `src/components/LibrosDriveSheet.tsx`, `src/data/librosDrive.ts` (carpeta de Drive que vincula cada usuario)
- `src/data/avance.ts`, `libros.ts`, `temario.ts`, `temarioCarga.ts`

**libros**
- `src/pages/LibroPage.tsx`, `src/pages/libro/`, `src/lib/libroPagina.ts` (`openLibro`: al tocar un libro de la
  bibliografía se abre su página, no el visor; desde ahí «Ver PDF», vincular archivo o carpeta de Drive)
- `src/data/libros/` (`tipos.ts`, `index.ts`, un `<libroId>.ts` por libro, `acomodo.ts`: a qué materia y tema va cada clase).
  El CSS va en `src/styles/libro.css` (de `diseno`)
- `contenido/figuras-libros/` (figuras SVG de las explicaciones; no van en `public/`, se publican con el contenido remoto)

**pagina-mate**
- `src/pages/MatePage.tsx`, `src/components/TheoremCard.tsx`, `Bookshelf.tsx`, `MateStage.tsx`,
  `MateRelaciones.tsx`
- `src/lib/hearthling/` (incluye `eventos.ts`: reacciones del modelo a la página), `src/data/mates.ts`, `matematicos.json`, `public/mates/`, `extras/animlab/`
- `src/data/caracter.ts` (carácter de cada matemático: temple, energía, sociable, enseñar, gestos; lo lee también el campus)
- `extras/packs/mates-pack.json` (fuente del pack: `node extras/animlab/pack-mates.mjs` y luego `scripts/pack-bin.mjs ... --mates`)

**pagina-perfil**
- `src/pages/Profile.tsx`, `Lyrics.tsx`, `Peliculas.tsx`, `Settings.tsx`
- `src/components/LyricCard.tsx`, `Masonry.tsx`, `SongDetail.tsx`, `AddSongSheet.tsx`,
  `FavMusicSheet.tsx`, `MovieDetail.tsx`, `MoviePoster.tsx`, `MovieSearchSheet.tsx`,
  `MovieStars.tsx`, `MovieSuggestions.tsx`, `hojas.tsx` (búsqueda de las hojas)
- `src/data/songs.ts`, `peliculas.ts`, `musicaFav.ts`, `red.ts` (peticiones web y sus errores)
- `src/data/gustosMusica.ts` (me gusta, seguidos e historial predictivo de artistas), `src/components/MusicaGustos.tsx`,
  `BuscadorMusica.tsx`, `BuscadorPeliculas.tsx`, `MuroOrden.tsx`, `iconosMusica.tsx`

**pagina-noticias**
- `src/pages/Noticias.tsx`, `src/pages/noticias/`, `src/data/noticias/` (fuentes: arXiv, Quanta Magazine,
  Plus Magazine y Gaussianos; caché, categorías de arXiv por materia, guardados). Se abre solo desde la pill
  de Inicio (`NoticiasPill` en `src/pages/home/Pills.tsx`). Los PDF de arXiv van al visor con
  `openPdf({ arxiv: id })` (`src/lib/pdf.ts`). En desarrollo los feeds pasan por los proxies `/px/...` de `vite.config.ts`

**social**
- `src/pages/social/`, `src/components/social/`, `src/data/social/` (toda la capa del servidor)
- `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `.env.example`, `.firebaserc`, `hosting/`
  (Firebase Hosting en `usisima-99092.web.app`: páginas de los enlaces para agregar amigos; también
  gratis en el plan Spark)
- Servidor: **Firebase**, proyecto `usisima-99092`, plan **Spark** (gratis). Se usa Authentication
  (correo y contraseña) y Firestore. Sin Cloud Storage ni Cloud Functions (piden el plan Blaze):
  las fotos de perfil van pequeñas dentro de Firestore y no hay notificaciones con la app cerrada.
  La configuración web va en `.env.local` (variables `VITE_FIREBASE_*`, ignorado por git). Nunca
  van al proyecto claves de cuenta de servicio (Admin SDK).
- Consola lista (8 dic 2026): Firestore creado (`(default)`) y Authentication con correo y con
  Google habilitados.
- **Segunda etapa** (pendiente): inicio de sesión con Google en el APK. Necesita un plugin nativo de
  Capacitor para Firebase Auth, la huella SHA-1 de la firma registrada en Firebase y
  `google-services.json` en `android/app/`. También pendiente: notificaciones de mensajes (plan
  Blaze + Cloud Functions) y App Check.

**legal**
- `docs/legal/` (textos fuente), `src/pages/legal/`, `public/legal/` (URL pública para Google Play)
- `scripts/legal-html.mjs`: regenera `public/legal/*.html` desde `docs/legal/*.md` (`node scripts/legal-html.mjs .`)

**campus**
- `src/pages/campus/` (`grafo.ts`: amistades y rivalidades; `social.ts`: director de actividades — charlas, clases, comidas, discusiones), `public/campus/`
- `casa.json → puntos: [{ tipo, x, z, h, mira }]` (gancho para el entorno: `pizarra`, `chimenea`/`fogata`/`corro`; hoy vacío)
- `scripts/campus/`: conversor de la casa (`convertir-casa.mjs`), el modelo original (`Casa_de_la_union.schem`,
  copia del de Ukishima99), sus zonas (`.zonas.json`) y las librerías `nbt.mjs` y `bloques.mjs`. Regenera
  `public/campus/casa.json`, `casa.bin` (formato 2: malla por material, color liso) y `plantas.bin` (plantas,
  flores y pasto como objetos; los dibuja `src/pages/campus/plantas.ts` con modelos low-poly instanciados):
  `node --max-old-space-size=6144 scripts/campus/convertir-casa.mjs` (~1 min)

**bienvenida**
- `src/pages/bienvenida/` (pantallas de la primera vez), `src/data/bienvenida.ts` (si ya se vio)

**contenido-materias**
- `src/data/contenido/materias/` (un archivo `<idMateria>.ts` por materia; el formato y el cargador,
  `src/data/contenido/tipos.ts` e `index.ts`, son de `pagina-materia`)
- Lo muestra la página de materia (dueño `pagina-materia`), que lee estos datos.

**ideas**
- `docs/ideas/` (propuestas, un archivo `AAAA-MM-DD-<tema>.md` por ronda). No edita nada más: lo que
  proponga lo hace después el agente dueño de cada parte.

Un archivo nuevo es del agente que lo crea; se anota aquí al terminar (el orquestador lo hace).

### Reglas para todos los agentes

1. **Edita solo tus archivos.** Puedes leer cualquiera. Si necesitas un cambio en un archivo de
   otro (una ruta nueva en `App.tsx`, un ícono en `Icons.tsx`, un campo en `favoritos.ts`…), no lo
   hagas: escríbelo en tu informe final bajo «Cambios pedidos a otros dueños», con el archivo, el
   cambio exacto y por qué.
2. **Estilos: solo `diseno` escribe CSS.** Todos los archivos de `src/styles/` son suyos (importados
   en `main.tsx` en este orden: base, inicio, calendario, buscar, biblioteca, materia, mate, perfil,
   social, legal, campus, noticias, libro, bienvenida, tipografía; cada página conserva su archivo). Los demás agentes se encargan
   de la lógica y la estructura (TSX, datos, estado): ponen `className` con nombres claros y con el
   prefijo de su página (`mp-`, `cal-`, `home-`…), reutilizan las clases que ya existen, y piden lo que
   falte en su informe bajo «Estilos pedidos a `diseno`»: clase, elemento y cómo debe verse. Nada de
   `style={{…}}` para dar aspecto; solo para pasar valores dinámicos como variables CSS
   (`style={{ '--c': color }}`) o posiciones calculadas. Lo que se dibuja por código (Three.js del
   campus o del modelo 3D, canvas, SVG generado) sigue siendo del dueño de esa lógica.
   Si al unificar `diseno` ve que una pieza común funciona distinto en otra página (una barra de
   búsqueda sin botón de borrar, sin lupa, sin «cancelar»…), lo pide en su informe agrupado por
   dueño, con archivo, qué falta y el código de referencia (JSX y props de la versión buena, con las
   clases comunes). El orquestador se lo pasa tal cual a cada agente dueño.
3. **No cambies interfaces públicas sin avisar.** Si otro archivo importa algo tuyo (props,
   tipos, funciones exportadas), mantenlo compatible o pídelo como cambio coordinado.
4. **Verifica sin pisar a otros:** usa `npx tsc --noEmit -p .` (no escribe nada). No corras
   `npm run build`, `npm install`, `cap sync` ni el servidor de desarrollo: eso lo hace el
   orquestador al final. Si `tsc` marca errores en archivos que no son tuyos, repórtalos, no los arregles.
5. **Nada de git que escriba:** no hagas commit, stash, checkout, reset ni ramas. Solo
   `git status`/`git diff` para leer.
6. **Informe final:** archivos que cambiaste, qué hiciste, resultado de `tsc`, y la lista de
   «Cambios pedidos a otros dueños» (o «ninguno»). Los agentes de página añaden «Estilos pedidos a
   `diseno`» (o «ninguno»).

### Cómo orquestar (sesión principal)

1. Divide la petición por dueño según el mapa. Si una tarea cae en varios dueños, sepárala en una
   tarea por dueño con la interfaz acordada (nombres de props, tipos, clases CSS) escrita en cada prompt.
   Si una función nueva necesita aspecto, acuerda los nombres de clase y lanza a `diseno` junto con el
   agente de la página (puede escribir el CSS de clases que aún no existen), o después con los «Estilos
   pedidos a `diseno`» de los informes. Un cambio solo visual va directo a `diseno`.
2. Lanza los agentes independientes **en un mismo mensaje** para que corran a la vez.
3. Al terminar, aplica los «Cambios pedidos a otros dueños» relanzando al agente dueño (o
   directamente si es trivial), corre `npm run build` una vez y revisa el resultado.
4. Usa `isolation: "worktree"` solo si el árbol de trabajo está limpio (todo commiteado): un
   worktree parte del último commit y no ve los cambios sin commitear.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
