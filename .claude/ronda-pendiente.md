# Ronda pendiente (pedida el 8 dic 2026)

Se interrumpió por el límite de uso (se restablece a las 4:30 pm). Repartida por dueño según CLAUDE.md.

## Ya hecho, sin commit
- social: chat sin hora por mensaje; «Continuar con Google» (web y APK con @capgo/capacitor-social-login), solo se toma la foto.
- nucleo: pantalla de carga sin el nombre.
- legal (a medias, se cortó): añadir Google a privacidad.md (~l. 58, 71, 147), terminos.md (~l. 31), eliminar-cuenta.md (~l. 29, 43); regenerar con `node scripts/legal-html.mjs .`. Luego social sube `VERSION_TERMINOS`.

## nucleo
- Pantalla de carga: el nombre vuelve debajo del logo, pero sin animarlo. Durante el dibujo del logo se ve el fondo blur animado; al terminar, transición suave al mismo fondo con los elementos de Inicio (sin corte).
- Quitar parpadeos de imágenes y texto al cambiar de pestaña; mejorar la fluidez de las transiciones.
- Permisos: pedir acceso a fotos y los demás que haga falta (AndroidManifest + petición en tiempo de uso).
- Ruta nueva `calendario` y ruta `campus` (App.tsx).
- Hecho: CI ya no publica UsisiMath Dev salvo a mano (Run workflow → «dev»), y pasa los secretos VITE_* al build.
- `npx cap sync android` por el plugin de Google.

## diseno
- Fondo animado: pausarlo con la app en segundo plano y conservar la posición; al volver, arrancar acelerando poco a poco hasta la velocidad normal.

## pagina-inicio
- Calendario colapsado en Inicio: avance del semestre y fecha de hoy; la pill lleva a la página Calendario (tareas, exámenes pendientes, días restantes, horario…). Página nueva = archivos nuevos de inicio (o agente nuevo `calendario`).
- Al final de Inicio: pill ancha con foto del campus/la casa de portada y «Campus →» en una esquina; abre el campus de Ukishima99 (`C:\Users\aramg\Desktop\Ukishima99`), mismas funciones, al estilo UsisiMath.
- Carrusel de matemáticos populares: no reordenar al elegir uno; mantener los del principio.
- Pills de matemáticos: sombra desde la versión blur de la foto (sin tirón de brillante a oscuro); cargar solo la foto blur.
- «Seguir leyendo»: actualizar el nombre si el teorema cambia en resultados; añadir libros abiertos recientemente con la página donde se quedó (dato de pdfStore → pedir a pagina-materia).
- Pedir confirmación al quitar de favoritos (coordinar con todas las páginas).

## pagina-biblioteca
- Pestaña Materias: al abrir su buscador de materias, abrir el teclado solo (autofocus).
- Portadas de semestres: quitar la clave y los créditos.
- Fondo transparente de portadas: malla/degradado suave del color hacia el borde del recuadro.

## pagina-materia
- Rediseñar temario, bibliografía, avance y resultados.
- Resultados: quitar la fuente de los resultados de los matemáticos (¿o va en pagina-mate?).
- Confirmación al quitar de favoritos.
- Crear un agente nuevo `contenido-materias`: transcribir a contenido fijo un PDF LaTeX de demostraciones de Cálculo 1 y resolver ejercicios de Geometría Moderna (el usuario pasará los PDFs).

## pagina-mate
- Más brillo en los modelos 3D de las portadas.
- Quitar la fuente en los resultados de los matemáticos.
- Añadir matemáticos que salen en relaciones y no tienen perfil.
- Confirmación al quitar de favoritos.

## pagina-perfil
- Películas «para ver después»: reiniciar regresa al inicio del carrusel; quitar el snap.
- Canciones: historial predictivo de artistas (priorizar esos y similares al elegir letras/canciones; búsquedas según sus géneros).
- Barra de búsqueda global arriba de Canciones (artistas, canciones, añadir letras) y de Películas (con las mismas opciones: vistas, por ver… y calificación).
- Distinguir likes de canciones vs canciones favoritas, artistas seguidos vs favoritos.
- Fijar letras al principio del muro; botón de edición para reordenar las letras.

## social
- Terminar la parte social para que funcione en el APK (Google en el APK: ID de cliente web en .env.local + SHA-1 de android/app/debug.keystore en Firebase; cap sync; probar flujo).

## Estado a las 17:30 (límite de uso hasta las 9:30 pm)
Terminados: nucleo, diseno, biblioteca, materia, perfil, social, legal. tsc limpio.
Cortados por el límite (retomar con SendMessage, su trabajo está guardado):
- campus: portar el campus de Ukishima99; crear public/campus/portada.webp (800×330, ≤60 KB), rellenar campus.css, borrar src/pages/campus/_chk/.
- pagina-mate: brillo de modelos, quitar fuentes, confirmación de favoritos, matemáticos nuevos (iba por la cabecera de MatePage y el CSS).
- pagina-inicio: BuscadorMusica/BuscadorPeliculas arriba de HomeSongs/HomeMovies, onPin en SongDetail, BotonesCancion/BotonesArtista en FavMusicDetail.
Pendientes menores: perfil → iconosMusica.tsx reexporta de Icons.tsx (ojo: allí llevan width/height 24);
orquestador → npm install @capacitor/share@^9, npx cap sync android, npm run build; luego agente rendimiento.

## Para rendimiento (decidido con el usuario)
- NO precargar el campus de fondo: carga solo al abrirlo.
- Pasar a binario public/campus/pack.json (4,7 MB) y public/mates/pack.json (6 MB); recortar el de mates a lo que usa (como hizo campus).
