// @ts-nocheck
// Hilo aparte (traído de Ukishima99, www/js/casa-worker.js) que arma la geometría de la casa a partir
// de las caras ya fusionadas (casa.bin), sin bloquear la app. Agrupa las caras en trozos de 32×32 bloques para que la GPU solo dibuje lo que se ve.
// Cada cara: [x, y, z, w, h, dir, color] en cuartos de bloque. dir: 0 +X, 1 -X, 2 +Y, 3 -Y, 4 +Z, 5 -Z
const CHUNK = 32;
const SHADE = [0.8, 0.8, 1.0, 0.58, 0.9, 0.9]; // iluminación incluida en el color de cada cara

self.onmessage = (e) => build(e.data).catch((err) => self.postMessage({ error: String(err) }));

async function build({ url, meta }) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("casa.bin: " + res.status);
  const raw = await new Response(res.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
  const [lo, lg, lw, lf, lr, lz = 0] = meta.lengths;
  let off = 0;
  const take = (n, T) => { const a = new T(raw, off, n / T.BYTES_PER_ELEMENT); off += n; return a; };
  const opaque = take(lo, Uint16Array), glass = take(lg, Uint16Array), water = take(lw, Uint16Array);
  const floor = new Int16Array(take(lf, Int16Array)), roof = new Uint8Array(take(lr, Uint8Array)); // niveles pisables y techo por nivel
  const zone = lz ? new Uint16Array(raw.slice(off, off + lz)) : new Uint16Array(floor.length);       // zona de cada nivel
  const q = meta.q, pal = meta.palette, [W, , L] = meta.size;
  const cx = Math.ceil(W / CHUNK), cz = Math.ceil(L / CHUNK);

  const chunks = [];
  for (const [kind, quads] of [["opaque", opaque], ["glass", glass], ["water", water]]) {
    // contar caras por trozo
    // cada trozo se separa en exterior (bit 15 del color = 0) y casa (= 1), que es lo único que se corta
    const NB = cx * cz * 2, count = new Uint32Array(NB), which = new Uint32Array(quads.length / 7);
    for (let k = 0, f = 0; k < quads.length; k += 7, f++) {
      if (kind === "opaque" && quads[k + 5] === 3 && quads[k + 1] === 0) { which[f] = 0xffffffff; continue; } // parte de abajo del terreno: nunca se ve
      const c = (Math.min(cz - 1, Math.floor(quads[k + 2] / q / CHUNK)) * cx + Math.min(cx - 1, Math.floor(quads[k] / q / CHUNK))) * 2 + (quads[k + 6] >> 15);
      which[f] = c; count[c]++;
    }
    const bufs = [];
    for (let c = 0; c < NB; c++) {
      const n = count[c];
      bufs.push(n ? { pos: new Int16Array(n * 12), col: new Uint8Array(n * 12), leaf: new Uint8Array(n * 4), quad: new Int16Array(n * 16), idx: new Uint32Array(n * 6), n: 0, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] } : null);
    }
    for (let k = 0, f = 0; k < quads.length; k += 7, f++) {
      const c = which[f]; if (c === 0xffffffff) continue;
      const b = bufs[c], x = quads[k], y = quads[k + 1], z = quads[k + 2], w = quads[k + 3], h = quads[k + 4], dir = quads[k + 5];
      // color: bits 0–7 paleta, 8–11 lados que siguen en algo sólido (sin borde oscuro), 14 hojas, 15 casa
      const cw = quads[k + 6], rgb = pal[cw & 0xff], leafy = (cw >> 14) & 1, smooth = (cw >> 8) & 15, s = SHADE[dir];
      // 4 esquinas según la orientación (orden antihorario visto desde fuera)
      let v;
      switch (dir) {
        case 0: v = [x, y, z, x, y + w, z, x, y + w, z + h, x, y, z + h]; break;
        case 1: v = [x, y, z + h, x, y + w, z + h, x, y + w, z, x, y, z]; break;
        case 2: v = [x, y, z + h, x + w, y, z + h, x + w, y, z, x, y, z]; break;
        case 3: v = [x, y, z, x + w, y, z, x + w, y, z + h, x, y, z + h]; break;
        case 4: v = [x + w, y, z, x + w, y + h, z, x, y + h, z, x, y, z]; break;
        default: v = [x, y, z, x, y + h, z, x + w, y + h, z, x + w, y, z]; break;
      }
      // coordenadas dentro de la cara (para los bordes redondeados): [u, v, ancho, alto] en cuartos de bloque
      const UV = dir === 1 || dir === 2 ? [0, h, w, h, w, 0, 0, 0] : dir === 4 ? [w, 0, w, h, 0, h, 0, 0] : dir === 5 ? [0, 0, 0, h, w, h, w, 0] : [0, 0, w, 0, w, h, 0, h];
      for (let i = 0; i < 4; i++) b.quad.set([UV[i * 2], UV[i * 2 + 1], w, h], (b.n * 4 + i) * 4);
      const base = b.n * 4;
      b.pos.set(v, b.n * 12);
      b.leaf.fill(leafy | (smooth << 1), b.n * 4, b.n * 4 + 4); // bit 0: hojas y plantas (textura); bits 1–4: lados sin borde
      for (let i = 0; i < 4; i++) {
        b.col[b.n * 12 + i * 3] = rgb[0] * s; b.col[b.n * 12 + i * 3 + 1] = rgb[1] * s; b.col[b.n * 12 + i * 3 + 2] = rgb[2] * s;
        for (let a = 0; a < 3; a++) { const val = v[i * 3 + a]; if (val < b.min[a]) b.min[a] = val; if (val > b.max[a]) b.max[a] = val; }
      }
      b.idx.set([base, base + 1, base + 2, base, base + 2, base + 3], b.n * 6);
      b.n++;
    }
    bufs.forEach((b, c) => { if (b && b.n) chunks.push({ kind, house: (c & 1) === 1, pos: b.pos, col: b.col, leaf: b.leaf, quad: b.quad, idx: b.idx, min: b.min, max: b.max }); });
  }
  const transfer = [floor.buffer, roof.buffer, zone.buffer];
  for (const c of chunks) transfer.push(c.pos.buffer, c.col.buffer, c.leaf.buffer, c.quad.buffer, c.idx.buffer);
  self.postMessage({ chunks, floor, roof, zone }, transfer);
}
