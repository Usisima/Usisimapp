# Uso: python scripts/discos-transparentes.py origen.webp destino.webp [origen2 destino2 ...]
# (se aplicó a public/discos partiendo de los originales de Ukishima/assets/images)
# Vuelve transparente el fondo negro de las portadas de disco (misma plantilla de caja de CD).
# Disco: opaco. Fuera del disco y en el agujero central: el brillo pasa a ser opacidad
# (la caja de plástico queda translúcida) y el color se "despremultiplica".
import sys, numpy as np
from PIL import Image

CX, CY, R = 257.0, 253.0, 219.0   # disco, en coordenadas de 512×512
HX, HY, HR = 258.0, 258.0, 28.0   # agujero central
BLACK = 14.0                       # por debajo de esto es negro puro → transparente

def process(src, dst):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    a = np.asarray(im, dtype=np.float32)
    sx, sy = w / 512.0, h / 512.0
    s = (sx + sy) / 2
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot((xx - CX * sx), (yy - CY * sy)) / s
    dh = np.hypot((xx - HX * sx), (yy - HY * sy)) / s
    disc = np.clip((R - d) / 2.0 + 0.5, 0, 1)              # borde suave de ~2 px
    disc *= np.clip((dh - HR) / 2.0 + 0.5, 0, 1)            # menos el agujero
    v = a.max(axis=2)
    key = np.clip((v - BLACK) / (255.0 - BLACK), 0, 1)
    alpha = np.maximum(disc, key)
    # color despremultiplicado donde se aplica la llave
    safe = np.maximum(key, 1e-3)[..., None]
    unprem = np.clip(a / 255.0 / safe, 0, 1) * 255.0
    t = (1 - disc)[..., None]
    rgb = a * (1 - t) + unprem * t
    out = np.dstack([rgb, alpha * 255.0]).round().astype(np.uint8)
    Image.fromarray(out).save(dst, 'WEBP', quality=88, method=4)

if __name__ == '__main__':
    for src, dst in zip(sys.argv[1::2], sys.argv[2::2]):
        process(src, dst)
