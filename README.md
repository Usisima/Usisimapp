# UsisiMath

App móvil con **Vite + React + TypeScript + Capacitor**. La interfaz, por ahora, sigue el estilo de Spotify (inicio, buscar, biblioteca, mini‑reproductor), con contenido de ejemplo en `src/data/mock.ts`.

## Estructura

```
├── src/
│   ├── components/   BottomNav, MiniPlayer, Card, ListRow, Icons
│   ├── pages/        Home, Search, Library
│   ├── data/         datos de ejemplo
│   └── styles/       base.css + un .css por página
├── android/          proyecto nativo generado por Capacitor
├── scripts/          dev-device.mjs (live reload en el teléfono), dev-todos.mjs (dev normal + limpio + nueva)
├── capacitor.config.ts
└── .github/workflows/android.yml   (compila y publica el APK)
```

## Desarrollo con cambios en tiempo real

| Comando | Qué hace |
|---|---|
| `npm run dev:normal` | Solo el servidor en `http://localhost:5173` y en la IP local (ábrelo en el navegador del celular, misma Wi‑Fi). Recarga al guardar. |
| `npm run dev:device` | Igual, pero además apunta la app nativa a ese servidor: instala la app una vez (`npx cap run android` o Android Studio) y cada cambio se ve al instante en el teléfono. |

| `npm run dev:limpio` | Segunda instancia en `http://localhost:5174` (y la IP local) para probar como instalación nueva: en **cada carga** de la página borra todo lo guardado en ese origen (localStorage, sessionStorage, cookies, IndexedDB —incluida la sesión de Firebase—, Cache Storage y service workers) antes de arrancar la app, y sirve todo con `Cache-Control: no-store`. Así se ve siempre la bienvenida de la primera vez. También al recargar por un cambio guardado. |
| `npm run dev` | Levanta los tres a la vez (5173 normal, 5174 limpio y 5175 nueva) con la salida marcada `[normal]`/`[limpio]`/`[nueva]`; salta el que ya corra; Ctrl+C cierra todos. |
| `npm run dev:nueva` | Solo la versión nueva (5175): `nueva.html` + `src/nueva/`, sin estilos de la app original. |

> El modo limpio solo existe en el servidor de desarrollo (`vite --mode limpio`): `npm run dev`, el build y el APK no cambian. Como cada origen (puerto) tiene su propio almacenamiento, borrar en 5174 no toca lo guardado en 5173.

> Después de usar `dev:device`, ejecuta `npm run cap:sync` antes de generar una versión normal, para que la app vuelva a usar los archivos empaquetados.

## Compilar

- `npm run build` – compila la web en `dist/`
- `npm run cap:sync` – compila y copia a Android
- `npm run android` – abre el proyecto en Android Studio

## APK automático

Cada push a `main` ejecuta GitHub Actions y publica en **Releases** dos APK (*debug*, se instalan activando "apps de origen desconocido"):

- **UsisiMath.apk**: la app con la web empaquetada.
- **UsisiMath-dev.apk** ("UsisiMath Dev", se instala junto a la otra): al abrirla pide la IP de tu PC. Con `npm run dev` corriendo en el PC (misma Wi‑Fi), carga ese servidor y se recarga en vivo al guardar cambios, sin Android Studio. Recuerda la última IP; para cambiarla o reconectar, cierra la app por completo y vuelve a abrirla. La pantalla de conexión está en `dev-connect/index.html`.
