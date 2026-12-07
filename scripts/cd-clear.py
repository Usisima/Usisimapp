# Uso: python scripts/cd-clear.py extras/cd/cd-clear.jpg public/discos/cd-clear.webp
# Foto de la caja de CD transparente vacía (fondo NEGRO, 986×986) → plantilla RGBA de 512×512 para las
# portadas con foto propia: src/lib/customCover.ts pinta debajo la imagen recortada como disco.
# Igual que scripts/discos-transparentes.py: el brillo pasa a ser opacidad y el color se despremultiplica,
# así el plástico queda como brillo translúcido encima de la imagen.
import sys, numpy as np
from PIL import Image

SIZE, BLACK = 512, 14.0
SRC_HOLE = (484.3, 482.8)          # centro del agujero en la foto original
SCALE = 0.592                      # foto → plantilla
HOLE = (258.0, 258.0, 32.0)        # agujero negro: transparente total. El plástico de alrededor se queda
                                   # (customCover.ts no pinta la imagen hasta el anillo de r 66)

def main(src, dst):
    im = Image.open(src).convert('RGB')
    k = im.width / 986                               # por si la foto viene a otro tamaño
    s = SCALE / k
    T = (1 / s, 0, SRC_HOLE[0] * k - HOLE[0] / s, 0, 1 / s, SRC_HOLE[1] * k - HOLE[1] / s)
    a = np.asarray(im.transform((SIZE, SIZE), Image.AFFINE, T, resample=Image.BICUBIC), dtype=np.float32)
    key = np.clip((a.max(axis=2) - BLACK) / (255 - BLACK), 0, 1)
    yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
    key *= np.clip((np.hypot(xx - HOLE[0], yy - HOLE[1]) - HOLE[2]) / 2 + 0.5, 0, 1)
    rgb = np.clip(a / 255 / np.maximum(key, 1e-3)[..., None], 0, 1) * 255
    out = np.dstack([rgb, key * 255]).round().astype(np.uint8)
    Image.fromarray(out).save(dst, 'WEBP', quality=90, method=4)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
