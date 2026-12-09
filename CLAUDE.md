# Usisima

App de React 19 + Vite + TypeScript, empaquetada para Android con Capacitor. Todo el texto de la
app, los comentarios y los mensajes de commit van en español.

## Trabajo en paralelo con agentes

La app está repartida entre agentes (`.claude/agents/`). Cada archivo tiene **un solo dueño**: solo
ese agente lo edita. Así varios agentes pueden trabajar a la vez en el mismo árbol sin pisarse.

| Agente | Se encarga de |
|---|---|
| `nucleo` | Parte técnica: navegación, App, librerías compartidas, build, Android, CI |
| `diseno` | Sistema de diseño: estilos base, tipografía, íconos, piezas visuales comunes |
| `pagina-inicio` | Inicio (`Home`) |
| `pagina-buscar` | Buscar |
| `pagina-biblioteca` | Biblioteca: tus materias, portadas, optativas |
| `pagina-materia` | Página de materia: temario, avance, resultados, bibliografía y visor PDF |
| `pagina-mate` | Página biográfica de los matemáticos y su modelo 3D |
| `pagina-perfil` | Perfil, Letras, Películas y Configuración |
| `social` | Funciones sociales: compartir perfil, amigos, perfiles de otros y chats |
| `legal` | Textos legales: aviso de privacidad, términos, normas de la comunidad, derechos de autor |
| `campus` | Campus: el recorrido por el campus (la casa de portada) y sus funciones |
| `contenido-materias` | Contenido fijo de las materias: transcripciones y ejercicios resueltos |
| `rendimiento` | Optimización de toda la app. Puede editar cualquier archivo, pero solo cuando no hay otros agentes trabajando (al final de una ronda) |

### Mapa de dueños

**nucleo**
- `src/App.tsx`, `src/main.tsx`, `src/vite-env.d.ts`, `src/components/MiniPlayer.tsx`
- `index.html` (incluye la pantalla de carga con el logo que se dibuja; `main.tsx` la quita)
- `src/lib/back.ts`, `tap.ts`, `drag.ts`, `preload.ts`, `safeArea.ts`, `rich.tsx`,
  `permisos.ts` (`pedirPermisoFotos()`: llámalo antes de abrir un selector de fotos),
  `arriba.ts` (`alTope()`: sube al principio de la pantalla, animado; al tocar la pestaña activa),
  `sheet.ts` (`useSheet`: entrada, cierre, «atrás» y arrastre de las hojas; lo usan biblioteca y perfil)
- `src/data/profile.ts`, `favoritos.ts`, `mock.ts` (almacenes compartidos)
- `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `capacitor.config.ts`,
  `android/`, `.github/`, `scripts/`, `dev-connect/`, `README.md`, `CLAUDE.md`, `.claude/`

**diseno**
- `src/styles/tipografia.css`, `src/assets/fonts/`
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
- `src/styles/inicio.css`, `src/styles/calendario.css`

**pagina-buscar**
- `src/pages/Search.tsx`, `src/components/MateWall.tsx`, `src/lib/fuzzy.ts`
- `src/styles/buscar.css`

**pagina-biblioteca**
- `src/pages/Library.tsx`, `src/components/AddOptativaSheet.tsx`, `CoverPickerSheet.tsx`
- `src/lib/customCover.ts`, `src/lib/flip.ts`
- `src/data/materias.ts`, `plan.ts`, `discos.ts`, `public/discos/`
- `src/styles/biblioteca.css`

**pagina-materia**
- `src/pages/MateriaPage.tsx`, `src/pages/PdfViewer.tsx`
- `src/components/MateriaAvance.tsx`, `MateriaBiblio.tsx`, `MateriaResultados.tsx`,
  `MateriaTemario.tsx`, `BookCover.tsx`, `BookSheet.tsx`
- `src/components/MateriaFavStar.tsx`, `MateriaContenido.tsx`, `src/lib/librosRecientes.ts`,
  `src/data/contenido/tipos.ts`, `src/data/contenido/index.ts`
- `src/lib/pdf.ts`, `pdfStore.ts`, `driveCarpeta.ts`, `emparejar.ts`, `public/pdfjs/`
- `src/components/LibrosDriveSheet.tsx`, `src/data/librosDrive.ts` (carpeta de Drive que vincula cada usuario)
- `src/data/avance.ts`, `libros.ts`, `temario.ts`, `temarioCarga.ts`
- `src/styles/materia.css`

**pagina-mate**
- `src/pages/MatePage.tsx`, `src/components/TheoremCard.tsx`, `Bookshelf.tsx`, `MateStage.tsx`,
  `MateRelaciones.tsx`
- `src/lib/hearthling/` (incluye `eventos.ts`: reacciones del modelo a la página), `src/data/mates.ts`, `matematicos.json`, `public/mates/`, `extras/animlab/`
- `src/data/caracter.ts` (carácter de cada matemático: temple, energía, sociable, enseñar, gestos; lo lee también el campus)
- `extras/packs/mates-pack.json` (fuente del pack: `node extras/animlab/pack-mates.mjs` y luego `scripts/pack-bin.mjs ... --mates`)
- `src/styles/mate.css`

**pagina-perfil**
- `src/pages/Profile.tsx`, `Lyrics.tsx`, `Peliculas.tsx`, `Settings.tsx`
- `src/components/LyricCard.tsx`, `Masonry.tsx`, `SongDetail.tsx`, `AddSongSheet.tsx`,
  `FavMusicSheet.tsx`, `MovieDetail.tsx`, `MoviePoster.tsx`, `MovieSearchSheet.tsx`,
  `MovieStars.tsx`, `MovieSuggestions.tsx`, `hojas.tsx` (búsqueda de las hojas)
- `src/data/songs.ts`, `peliculas.ts`, `musicaFav.ts`, `red.ts` (peticiones web y sus errores)
- `src/data/gustosMusica.ts` (me gusta, seguidos e historial predictivo de artistas), `src/components/MusicaGustos.tsx`,
  `BuscadorMusica.tsx`, `BuscadorPeliculas.tsx`, `MuroOrden.tsx`, `iconosMusica.tsx`
- `src/styles/perfil.css`

**social**
- `src/pages/social/`, `src/components/social/`, `src/data/social/` (toda la capa del servidor)
- `src/styles/social.css` (se importará en `main.tsx` después de `perfil.css`)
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
- `src/styles/legal.css` (se importa en `main.tsx` después de `social.css`)

**campus**
- `src/pages/campus/` (`grafo.ts`: amistades y rivalidades; `social.ts`: director de actividades — charlas, clases, comidas, discusiones), `public/campus/`
- `casa.json → puntos: [{ tipo, x, z, h, mira }]` (gancho para el entorno: `pizarra`, `chimenea`/`fogata`/`corro`; hoy vacío)
- `scripts/campus/`: conversor de la casa (`convertir-casa.mjs`), el modelo original (`Casa_de_la_union.schem`,
  copia del de Ukishima99), sus zonas (`.zonas.json`) y las librerías `nbt.mjs` y `bloques.mjs`. Regenera
  `public/campus/casa.json`, `casa.bin` (formato 2: malla por material, color liso) y `plantas.bin` (plantas,
  flores y pasto como objetos; los dibuja `src/pages/campus/plantas.ts` con modelos low-poly instanciados):
  `node --max-old-space-size=6144 scripts/campus/convertir-casa.mjs` (~1 min)
- `src/styles/campus.css` (se importa en `main.tsx` después de `legal.css`)

**contenido-materias**
- `src/data/contenido/materias/` (un archivo `<idMateria>.ts` por materia; el formato y el cargador,
  `src/data/contenido/tipos.ts` e `index.ts`, son de `pagina-materia`)
- Sin estilos propios: lo muestra la página de materia (dueño `pagina-materia`), que lee estos datos.

Un archivo nuevo es del agente que lo crea; se anota aquí al terminar (el orquestador lo hace).

### Reglas para todos los agentes

1. **Edita solo tus archivos.** Puedes leer cualquiera. Si necesitas un cambio en un archivo de
   otro (una ruta nueva en `App.tsx`, un ícono en `Icons.tsx`, un campo en `favoritos.ts`…), no lo
   hagas: escríbelo en tu informe final bajo «Cambios pedidos a otros dueños», con el archivo, el
   cambio exacto y por qué.
2. **Estilos: un archivo por dueño** (`src/styles/`, importados en `main.tsx` en este orden: base,
   inicio, calendario, buscar, biblioteca, materia, mate, perfil, social, legal, campus, tipografía). Escribe solo en el tuyo. Puedes
   usar clases de `base.css` o de otro dueño, y sobrescribirlas desde tu archivo con un selector de
   tu página (`.materia-page .chip`), sin depender del orden de los archivos. Una clase nueva
   que vayan a usar varias páginas se pide a `diseno` para `base.css`.
3. **No cambies interfaces públicas sin avisar.** Si otro archivo importa algo tuyo (props,
   tipos, funciones exportadas), mantenlo compatible o pídelo como cambio coordinado.
4. **Verifica sin pisar a otros:** usa `npx tsc --noEmit -p .` (no escribe nada). No corras
   `npm run build`, `npm install`, `cap sync` ni el servidor de desarrollo: eso lo hace el
   orquestador al final. Si `tsc` marca errores en archivos que no son tuyos, repórtalos, no los arregles.
5. **Nada de git que escriba:** no hagas commit, stash, checkout, reset ni ramas. Solo
   `git status`/`git diff` para leer.
6. **Informe final:** archivos que cambiaste, qué hiciste, resultado de `tsc`, y la lista de
   «Cambios pedidos a otros dueños» (o «ninguno»).

### Cómo orquestar (sesión principal)

1. Divide la petición por dueño según el mapa. Si una tarea cae en varios dueños, sepárala en una
   tarea por dueño con la interfaz acordada (nombres de props, tipos, clases CSS) escrita en cada prompt.
2. Lanza los agentes independientes **en un mismo mensaje** para que corran a la vez.
3. Al terminar, aplica los «Cambios pedidos a otros dueños» relanzando al agente dueño (o
   directamente si es trivial), corre `npm run build` una vez y revisa el resultado.
4. Usa `isolation: "worktree"` solo si el árbol de trabajo está limpio (todo commiteado): un
   worktree parte del último commit y no ve los cambios sin commitear.
