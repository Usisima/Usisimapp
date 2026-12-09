/// <reference types="vite/client" />

// Matemáticos partidos desde src/data/matematicos.json (plugin en vite.config.ts; tipos en mates.ts)
declare module 'virtual:mates/ligeros' { const datos: unknown[]; export default datos; }
declare module 'virtual:mates/detalle' { const datos: Record<string, unknown>; export default datos; }
