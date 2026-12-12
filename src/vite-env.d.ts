/// <reference types="vite/client" />

// Matemáticos partidos desde src/data/matematicos.json (plugin en vite.config.ts; tipos en mates.ts)
declare module 'virtual:mates/ligeros' { const datos: unknown[]; export default datos; }
declare module 'virtual:mates/detalle' { const datos: Record<string, unknown>; export default datos; }

// Base del contenido remoto (clases y libros como JSON; ver src/lib/remoto.ts). Opcional: sin ella, el
// build usa https://usisima-99092.web.app/contenido
interface ImportMetaEnv { readonly VITE_CONTENIDO_URL?: string }
