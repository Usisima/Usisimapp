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

### Mapa de dueños

**nucleo**
- `src/App.tsx`, `src/main.tsx`, `src/vite-env.d.ts`, `src/components/MiniPlayer.tsx`
- `src/lib/back.ts`, `tap.ts`, `drag.ts`, `preload.ts`, `safeArea.ts`, `rich.tsx`
- `src/data/profile.ts`, `favoritos.ts`, `mock.ts` (almacenes compartidos)
- `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `capacitor.config.ts`,
  `android/`, `.github/`, `scripts/`, `dev-connect/`, `README.md`, `CLAUDE.md`, `.claude/`

**diseno**
- `src/styles/tipografia.css`, `src/assets/fonts/`
- `src/components/Icons.tsx`, `Card.tsx`, `ListRow.tsx`, `Avatar.tsx`, `Background.tsx`,
  `BottomNav.tsx`, `SideMenu.tsx`
- En `global.css`: todo lo que no esté asignado abajo a una página (variables y base, escritorio
  como teléfono, Vidrio, Fondo animado, Transición entre pestañas, Ajustes del slime, Foto de perfil,
  Menú lateral, Gestos, Reproductor, títulos de sección con «Ver todos ›»)

**pagina-inicio**
- `src/pages/Home.tsx`, `src/components/MateSquare.tsx`, `src/data/temasRecientes.ts`
- En `global.css`: Recientes en Inicio, Tarjeta de Inicio que abre Letras, Portadas en abanico,
  carrusel de materias recientes, «Inicio: favoritos y pill de perfil» y lo que siga de Inicio

**pagina-buscar**
- `src/pages/Search.tsx`, `src/components/MateWall.tsx`, `src/lib/fuzzy.ts`
- En `global.css`: Matemáticos: muro en Buscar, Buscar: resultados de materias y temas

**pagina-biblioteca**
- `src/pages/Library.tsx`, `src/components/AddOptativaSheet.tsx`, `CoverPickerSheet.tsx`
- `src/lib/customCover.ts`, `src/lib/flip.ts`
- `src/data/materias.ts`, `plan.ts`, `discos.ts`, `public/discos/`
- En `global.css`: Tus materias, Tarjeta de materia, Selector de portada, Hoja «Añadir optativa»,
  Modo edición de portadas, herramientas y vista lista/portadas

**pagina-materia**
- `src/pages/MateriaPage.tsx`, `src/pages/PdfViewer.tsx`
- `src/components/MateriaAvance.tsx`, `MateriaBiblio.tsx`, `MateriaResultados.tsx`,
  `MateriaTemario.tsx`, `BookCover.tsx`, `BookSheet.tsx`
- `src/lib/pdf.ts`, `pdfStore.ts`, `public/pdfjs/`
- `src/data/avance.ts`, `libros.ts`, `temario.ts`, `temarioCarga.ts`
- En `global.css`: Página de una materia y todo lo de temario, avance, resultados, bibliografía y visor

**pagina-mate**
- `src/pages/MatePage.tsx`, `src/components/TheoremCard.tsx`, `Bookshelf.tsx`
- `src/lib/hearthling/`, `src/data/mates.ts`, `matematicos.json`, `public/mates/`, `extras/animlab/`
- En `global.css`: Página biográfica, pestañas, biografía, etiquetas, obras, Librero, lomos, libro
  abierto, relaciones, Teoremas, Pizarra, KaTeX en la pizarra

**pagina-perfil**
- `src/pages/Profile.tsx`, `Lyrics.tsx`, `Peliculas.tsx`, `Settings.tsx`
- `src/components/LyricCard.tsx`, `Masonry.tsx`, `SongDetail.tsx`, `AddSongSheet.tsx`,
  `FavMusicSheet.tsx`, `MovieDetail.tsx`, `MoviePoster.tsx`, `MovieSearchSheet.tsx`,
  `MovieShelf.tsx`, `MovieStars.tsx`, `MovieSuggestions.tsx`
- `src/data/songs.ts`, `peliculas.ts`, `musicaFav.ts`
- En `global.css`: Muro de letras, Hoja de añadir canción, Vista ampliada, Perfil, Configuración

Un archivo nuevo es del agente que lo crea; se anota aquí al terminar (el orquestador lo hace).

### Reglas para todos los agentes

1. **Edita solo tus archivos.** Puedes leer cualquiera. Si necesitas un cambio en un archivo de
   otro (una ruta nueva en `App.tsx`, un ícono en `Icons.tsx`, un campo en `favoritos.ts`…), no lo
   hagas: escríbelo en tu informe final bajo «Cambios pedidos a otros dueños», con el archivo, el
   cambio exacto y por qué.
2. **`global.css` es compartido por secciones.** Edita solo las secciones de tu lista, identificadas
   por su comentario `/* ---------- … ---------- */` o `/* … */`. Reglas nuevas: al final de tu
   propia sección, con un comentario que diga de qué son. No reordenes, reformatees ni muevas
   reglas ajenas. Si el archivo cambió desde que lo leíste, vuelve a leerlo antes de editar.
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
