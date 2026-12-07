// Portada propia: la foto elegida se recorta como disco (con su agujero) y encima va la caja de CD
// transparente (public/discos/cd-clear.webp, hecha con scripts/cd-clear.py), igual que las d*.webp.
// Geometría en la plantilla de 512×512 (ver scripts/cd-clear.py).
const SIZE = 512;
const DISC = { x: 262, y: 256, r: 221 };
// Centro sin imagen: agujero + zona de los circulitos hasta el primer anillo (la plantilla sí pinta
// ahí el plástico; solo el agujero, r 32, es transparente del todo)
const HOLE = { x: 258, y: 258, r: 66 };

export interface CustomCover { src: string; color: string; blur?: string }

const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => fail(new Error('No se pudo abrir la imagen'));
  img.src = src;
});

/** Color destacado: el matiz más pesado (por saturación) de la foto ya desenfocada, a 20×20, como
 *  DISC_COLORS (scripts/componer-discos.py). Así sale del mismo fondo que se ve en la píldora. */
function dominant(img: CanvasImageSource) {
  const c = document.createElement('canvas');
  c.width = c.height = 20;
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, 20, 20);
  const px = g.getImageData(0, 0, 20, 20).data;
  const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < px.length; i += 4) {
    const [r, gg, b] = [px[i], px[i + 1], px[i + 2]];
    const max = Math.max(r, gg, b), min = Math.min(r, gg, b);
    const s = max ? (max - min) / max : 0;
    let h = 0;
    if (max !== min) {
      h = max === r ? (gg - b) / (max - min) : max === gg ? 2 + (b - r) / (max - min) : 4 + (r - gg) / (max - min);
      h = ((h * 60) + 360) % 360;
    }
    const bin = bins[Math.floor(h / 30) % 12], w = 0.05 + s * (max / 255);
    bin.w += w; bin.r += r * w; bin.g += gg * w; bin.b += b * w;
  }
  const best = bins.reduce((a, b) => (b.w > a.w ? b : a));
  const hex = (v: number) => Math.round(v / best.w).toString(16).padStart(2, '0');
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`;
}

/** La foto muy desenfocada y en miniatura, para el fondo de la píldora (como public/discos/blur). */
function blurred(img: HTMLImageElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  const m = Math.min(img.naturalWidth, img.naturalHeight);
  g.filter = 'blur(5px) saturate(1.35)';
  g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, -8, -8, 64, 64);
  return c;
}

export async function makeCustomCover(file: File): Promise<CustomCover> {
  const url = URL.createObjectURL(file);
  try {
    const [photo, caja] = await Promise.all([load(url), load(`${import.meta.env.BASE_URL}discos/cd-clear.webp`)]);
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const g = c.getContext('2d')!;

    // Foto recortada como disco: llena el círculo (cover) y se le quita el agujero central
    g.save();
    g.beginPath();
    g.arc(DISC.x, DISC.y, DISC.r, 0, Math.PI * 2);
    g.arc(HOLE.x, HOLE.y, HOLE.r, 0, Math.PI * 2, true);
    g.clip('evenodd');
    const s = (DISC.r * 2) / Math.min(photo.naturalWidth, photo.naturalHeight);
    const w = photo.naturalWidth * s, h = photo.naturalHeight * s;
    g.drawImage(photo, DISC.x - w / 2, DISC.y - h / 2, w, h);
    // Un poco más oscura hacia el borde, para que el brillo del plástico se lea como en las otras
    const v = g.createRadialGradient(DISC.x, DISC.y, DISC.r * 0.2, DISC.x, DISC.y, DISC.r);
    v.addColorStop(0, 'rgba(0,0,0,0.1)');
    v.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = v;
    g.fillRect(0, 0, SIZE, SIZE);
    g.restore();

    g.drawImage(caja, 0, 0, SIZE, SIZE);
    let src = c.toDataURL('image/webp', 0.86);
    if (!src.startsWith('data:image/webp')) src = c.toDataURL('image/png');
    const blur = blurred(photo);
    return { src, color: dominant(blur), blur: blur.toDataURL('image/webp', 0.8) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
