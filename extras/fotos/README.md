# Fotos de los matemáticos (fuera de la app)

Genera `public/mates/<id>.webp` a partir del estado de cada matemático en
`src/data/matematicos.json`: los ojos en el centro de la foto (480×640, fondo transparente) y
la misma cámara que el visor. Levanta Vite y abre la página en Chrome sin ventana.

    node extras/fotos/servidor.mjs <carpeta> "modo=fotos"            # PNG de todos
    node extras/fotos/servidor.mjs <carpeta> "modo=fotos&ids=euler"  # solo algunos
    magick <carpeta>/euler.png -quality 88 -define webp:method=6 public/mates/euler.webp

Otros modos: `modo=hoja` (todos en una cuadrícula para revisar los outfits),
`modo=prendas&cat=clothing&sex=female` (catálogo de prendas) y `modo=base` (color dominante de
cada prenda sin tono, para calcular `outfitTone`). Con `&pack=1` usa el pack completo de
Ukishima99 (`PACK=` para otra ruta) en vez del reducido de `public/mates/pack.json`; si un
matemático usa una prenda que no está en el reducido, hay que copiar su modelo.
