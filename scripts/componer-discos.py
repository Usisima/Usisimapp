# Uso: python scripts/componer-discos.py
# Rehace public/discos/dN.webp con la misma caja para todas: la foto extras/cd/fuentes/dN.jpg
# recortada como disco (igual que src/lib/customCover.ts) bajo public/discos/cd-clear.webp.
# d0 es la caja vacía. Las dN sin foto nueva se dejan como están. Al final reescribe DISC_COLORS
# en src/data/discos.ts con el color destacado de la foto desenfocada (lo que se ve en las píldoras;
# mismo cálculo que customCover.ts). Con --solo-colores solo recalcula los colores desde blur/.
# La primera vez guarda las portadas anteriores en extras/cd/discos-viejos/.
# También deja public/discos/blur/dN.webp: la foto muy desenfocada y diminuta, fondo de la píldora de
# cada materia (ya viene borrosa: así no hace falta filter: blur en vivo). Con --solo-blur hace solo esas.
import colorsys, os, re, shutil, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

SIZE, SS = 512, 4
DISC = (262, 256, 221)
HOLE = (258, 258, 66)
COUNT = 132
FUENTES, OUT, VIEJOS = 'extras/cd/fuentes', 'public/discos', 'extras/cd/discos-viejos'
caja = Image.open(f'{OUT}/cd-clear.webp').convert('RGBA')

def mask():
    m = Image.new('L', (SIZE * SS,) * 2, 0)
    d = ImageDraw.Draw(m)
    x, y, r = DISC; d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=255)
    x, y, r = HOLE; d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=0)
    return m.resize((SIZE, SIZE), Image.LANCZOS)
MASK = mask()

def vignette():
    yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
    t = np.clip((np.hypot(xx - DISC[0], yy - DISC[1]) - DISC[2] * 0.2) / (DISC[2] * 0.8), 0, 1)
    a = (0.1 + 0.25 * t) * 255
    return Image.fromarray(np.dstack([np.zeros_like(a)] * 3 + [a]).astype(np.uint8), 'RGBA')
VIG = vignette()

def dominant(img):
    px = np.asarray(img.convert('RGB').resize((20, 20), Image.BILINEAR), dtype=np.float32).reshape(-1, 3)
    bins = np.zeros((12, 4))
    for r, g, b in px:
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        w = 0.05 + s * v
        bins[int(h * 12) % 12] += (w, r * w, g * w, b * w)
    best = bins[bins[:, 0].argmax()]
    return '#' + ''.join(f'{round(c / best[0]):02x}' for c in best[1:])

def compose(photo):
    w, h = photo.size
    s = DISC[2] * 2 / min(w, h)
    p = photo.convert('RGB').resize((round(w * s), round(h * s)), Image.LANCZOS)
    layer = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    layer.paste(p, (round(DISC[0] - p.width / 2), round(DISC[1] - p.height / 2)))
    layer.alpha_composite(VIG)
    layer.putalpha(Image.fromarray(np.minimum(np.asarray(layer)[..., 3], np.asarray(MASK))))
    layer.alpha_composite(caja)
    return layer

def blurred(photo):
    p = photo.convert('RGB')
    w, h = p.size; m = min(w, h)
    p = p.crop(((w - m) // 2, (h - m) // 2, (w + m) // 2, (h + m) // 2)).resize((96, 96), Image.LANCZOS)
    p = p.filter(ImageFilter.GaussianBlur(9))
    p = ImageEnhance.Color(p).enhance(1.35)
    return p.resize((48, 48), Image.LANCZOS)

os.makedirs(f'{OUT}/blur', exist_ok=True)
if '--solo-colores' in sys.argv:
    src = open('src/data/discos.ts', encoding='utf-8').read()
    for i in range(1, COUNT):
        f = f'{OUT}/blur/d{i}.webp'
        if os.path.exists(f):
            src = re.sub(rf"'#[0-9a-f]{{6}}', // d{i}\n", f"'{dominant(Image.open(f))}', // d{i}\n", src)
    open('src/data/discos.ts', 'w', encoding='utf-8').write(src)
    sys.exit()
if '--solo-blur' in sys.argv:
    for i in range(1, COUNT):
        f = f'{FUENTES}/d{i}.jpg'
        if os.path.exists(f): blurred(Image.open(f)).save(f'{OUT}/blur/d{i}.webp', 'WEBP', quality=80)
    sys.exit()

if not os.path.isdir(VIEJOS):
    os.makedirs(VIEJOS)
    for i in range(COUNT):
        shutil.copy2(f'{OUT}/d{i}.webp', f'{VIEJOS}/d{i}.webp')

src = open('src/data/discos.ts', encoding='utf-8').read()
colors = re.findall(r"'(#[0-9a-f]{6})', // d(\d+)", src)
colors = {int(i): c for c, i in colors}
done = []
for i in range(COUNT):
    f = f'{FUENTES}/d{i}.jpg'
    if i == 0:
        caja.save(f'{OUT}/d0.webp', 'WEBP', quality=88, method=4); continue
    if not os.path.exists(f):
        continue
    photo = Image.open(f)
    compose(photo).save(f'{OUT}/d{i}.webp', 'WEBP', quality=88, method=4)
    b = blurred(photo)
    b.save(f'{OUT}/blur/d{i}.webp', 'WEBP', quality=80)
    colors[i] = dominant(b)
    done.append(i)

body = ''.join(f"  '{colors[i]}', // d{i}\n" for i in range(COUNT))
src = re.sub(r"(export const DISC_COLORS: string\[\] = \[\n).*?(\];)", lambda m: m.group(1) + body + m.group(2), src, flags=re.S)
open('src/data/discos.ts', 'w', encoding='utf-8').write(src)
print(f'{len(done)} portadas nuevas; sin foto: {[i for i in range(1, COUNT) if i not in done]}')
