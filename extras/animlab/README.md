# Laboratorio de animaciones (fuera de la app)

Se sacó de la app para que no entre en la compilación ni en el APK. Está fuera de `src/` y de
`public/`, así que Vite y TypeScript lo ignoran.

Para volver a ponerlo:

- `AnimLab.tsx` → `src/pages/`
- `lab.ts` → `src/lib/hearthling/`
- `anims/` → `public/anims/`
- el contenido de `lab.css` → al final de `src/styles/global.css`
- en `App.tsx`: `import AnimLab from './pages/AnimLab'` y `case 'anims': return <AnimLab />;`
- en `BottomNav.tsx`: añadir `'anims'` al tipo `Tab`
- en `Home.tsx`: la tarjeta «Animaciones» que llama a `onNavigate('anims')`
