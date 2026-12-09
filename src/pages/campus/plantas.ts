// @ts-nocheck
// Plantas, flores y pasto del campus como objetos instanciados (no voxel). El conversor
// (scripts/campus/convertir-casa.mjs) deja en public/campus/plantas.bin un registro por planta; aquí cada
// modelo low-poly se arma una sola vez y la GPU lo dibuja en todas sus posiciones.
// · Color liso, como la casa: el verde va en el modelo; los pétalos toman el color de cada tipo de flor.
// · Se mecen con el viento (en el sombreador) y no se dibujan lejos de la cámara.
// · Se agrupan por modelo, por casa/jardín (las de la casa se cortan por pisos) y en trozos de 64 bloques.
import * as THREE from "three";

const REG = 12;          // bytes por planta: x, y, z (u16, dieciseisavos) · tipo, giro, escala, tono, casa, fase (u8)
const TROZO = 64;        // bloques por trozo (cada trozo se descarta solo si queda fuera de cámara)
const VERDE = [86, 130, 48], TALLO = [74, 122, 44], POLEN = [236, 200, 64], BAYA = [170, 30, 40];

export async function cargarPlantas(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("plantas.bin: HTTP " + res.status);
  return new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
}

// ───────────── Modelos (en bloques; origen en la base, al centro) ─────────────
// parte de cada vértice: 0 = verde (lo aclara u oscurece el tono de la planta), 1 = pétalo (color del tipo),
// 2 = color fijo (centro de la flor, bayas). El color del vértice ya trae su sombreado.
class Malla {
  pos = []; col = []; parte = []; alto = 1;
  tri(a, b, c, rgb, parte = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
    const luz = 0.72 + 0.22 * Math.abs(ny / nl) + 0.06 * (nx / nl); // de cara al cielo, más clara
    for (const p of [a, b, c]) {
      const base = 0.62 + 0.38 * Math.min(1, Math.max(0, p[1]) / (this.alto * 0.6)); // más oscura abajo
      const k = luz * base / 255;
      this.pos.push(p[0], p[1], p[2]);
      if (parte === 1) this.col.push(luz * base, luz * base, luz * base); // el pétalo lo pinta el tipo
      else this.col.push(rgb[0] * k, rgb[1] * k, rgb[2] * k);
      this.parte.push(parte);
    }
  }
  quad(a, b, c, d, rgb, parte = 0) { this.tri(a, b, c, rgb, parte); this.tri(a, c, d, rgb, parte); }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("parte", new THREE.Float32BufferAttribute(this.parte, 1));
    g.computeBoundingSphere();
    return g;
  }
}
const giro = (ang, r, y, ox = 0, oz = 0) => [ox + Math.cos(ang) * r, y, oz + Math.sin(ang) * r];
// fronda u hoja: cinta que sale del centro, sube y cae hacia la punta (3 triángulos)
function fronda(m, ang, largo, alto, ancho, caida, rgb, y0 = 0, ox = 0, oz = 0, parte = 0) {
  const px = -Math.sin(ang), pz = Math.cos(ang), w0 = ancho * 0.2, w1 = ancho * 0.5;
  const b = giro(ang, 0.02, y0, ox, oz), mid = giro(ang, largo * 0.55, y0 + alto, ox, oz), tip = giro(ang, largo, y0 + alto * (1 - caida), ox, oz);
  m.quad([b[0] - px * w0, b[1], b[2] - pz * w0], [b[0] + px * w0, b[1], b[2] + pz * w0],
    [mid[0] + px * w1, mid[1], mid[2] + pz * w1], [mid[0] - px * w1, mid[1], mid[2] - pz * w1], rgb, parte);
  m.tri([mid[0] - px * w1, mid[1], mid[2] - pz * w1], [mid[0] + px * w1, mid[1], mid[2] + pz * w1], tip, rgb, parte);
}
// brizna de pasto: casi vertical, se angosta y se inclina hacia la punta (3 triángulos)
function brizna(m, ox, oz, alto, ang, rgb) {
  const px = -Math.sin(ang) * 0.035, pz = Math.cos(ang) * 0.035, lx = Math.cos(ang) * 0.14, lz = Math.sin(ang) * 0.14;
  const mx = ox + lx * 0.3, mz = oz + lz * 0.3;
  m.quad([ox - px, 0, oz - pz], [ox + px, 0, oz + pz], [mx + px * 0.6, alto * 0.6, mz + pz * 0.6], [mx - px * 0.6, alto * 0.6, mz - pz * 0.6], rgb);
  m.tri([mx - px * 0.6, alto * 0.6, mz - pz * 0.6], [mx + px * 0.6, alto * 0.6, mz + pz * 0.6], [ox + lx, alto, oz + lz], rgb);
}
// tallo: delgado, una lámina (2 triángulos; se ve por los dos lados); grueso, prisma de 3 caras (6 triángulos)
function tallo(m, alto, grosor = 0.025, ox = 0, oz = 0, rgb = TALLO, y0 = 0) {
  if (grosor <= 0.025) { m.quad([ox - grosor, y0, oz], [ox + grosor, y0, oz], [ox + grosor, y0 + alto, oz], [ox - grosor, y0 + alto, oz], rgb); return; }
  const p = [0, 1, 2].map((k) => giro(k * 2.094, grosor, 0, ox, oz));
  for (let k = 0; k < 3; k++) { const a = p[k], b = p[(k + 1) % 3]; m.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y0 + alto, b[2]], [a[0], y0 + alto, a[2]], rgb); }
}
// corola: pétalos en rombo alrededor y centro en pirámide
function corola(m, y, radio, petalos, alzado, ox = 0, oz = 0, centro = true) {
  const c = [ox, y, oz];
  for (let k = 0; k < petalos; k++) {
    const a = (k / petalos) * Math.PI * 2, d = (Math.PI / petalos) * 0.8;
    const tip = giro(a, radio, y + alzado * radio, ox, oz), s1 = giro(a - d, radio * 0.45, y + alzado * radio * 0.4, ox, oz), s2 = giro(a + d, radio * 0.45, y + alzado * radio * 0.4, ox, oz);
    m.tri(c, s1, tip, null, 1); m.tri(c, tip, s2, null, 1);
  }
  if (centro) { const r = radio * 0.3, top = [ox, y + radio * 0.35, oz]; for (let k = 0; k < 3; k++) m.tri(giro(k * 2.094, r, y + 0.01, ox, oz), giro((k + 1) * 2.094, r, y + 0.01, ox, oz), top, POLEN, 2); }
}
// bola facetada (octaedro; doble = dos octaedros girados, más redonda)
function bola(m, cx, cy, cz, r, rgb, parte, doble = false) {
  for (const rot of doble ? [0, Math.PI / 4] : [0]) {
    const e = [0, 1, 2, 3].map((k) => giro(rot + k * Math.PI / 2, r, cy, cx, cz)), arriba = [cx, cy + r, cz], abajo = [cx, cy - r, cz];
    for (let k = 0; k < 4; k++) { const a = e[k], b = e[(k + 1) % 4]; m.tri(a, b, arriba, rgb, parte); m.tri(b, a, abajo, rgb, parte); }
  }
}
// copa abierta (tulipán, jarra): lados que se abren hacia arriba y fondo
function copa(m, y0, alto, radio, lados, rgb, parte) {
  const ab = [], ar = [];
  for (let k = 0; k < lados; k++) { const a = (k / lados) * Math.PI * 2; ab.push(giro(a, radio * 0.45, y0)); ar.push(giro(a, radio, y0 + alto)); }
  for (let k = 0; k < lados; k++) { const j = (k + 1) % lados; m.quad(ab[k], ab[j], ar[j], ar[k], rgb, parte); m.tri([0, y0, 0], ab[j], ab[k], rgb, parte); }
}
function cono(m, y0, alto, radio, lados, rgb, parte, ox = 0, oz = 0) {
  const top = [ox, y0 + alto, oz];
  for (let k = 0; k < lados; k++) m.tri(giro((k / lados) * 6.283, radio, y0, ox, oz), giro(((k + 1) / lados) * 6.283, radio, y0, ox, oz), top, rgb, parte);
}
const mata = (m, n, largo, alto, ancho, caida, rgb, y0 = 0, desfase = 0) => { for (let k = 0; k < n; k++) fronda(m, desfase + (k / n) * 6.283 + (k % 2) * 0.3, largo * (k % 2 ? 0.85 : 1), alto * (k % 2 ? 0.8 : 1), ancho, caida, rgb, y0); };

const MODELOS = {
  pasto: (m) => { m.alto = 0.55; [[-0.15, -0.1, 0.5, 0.3], [0.12, -0.14, 0.38, 2.1], [0.1, 0.15, 0.55, 3.9], [-0.12, 0.16, 0.42, 5.2]].forEach(([x, z, h, a]) => brizna(m, x, z, h, a, VERDE)); },
  pasto_alto: (m) => { m.alto = 1.6; [[-0.15, -0.1, 1.5, 0.3], [0.12, -0.14, 1.2, 2.1], [0.1, 0.15, 1.7, 3.9], [-0.12, 0.16, 1.35, 5.2], [0, 0, 1.6, 1.2]].forEach(([x, z, h, a]) => brizna(m, x, z, h, a, VERDE)); },
  helecho: (m) => { m.alto = 0.7; mata(m, 5, 0.5, 0.7, 0.18, 0.55, [78, 128, 46]); },
  helecho_grande: (m) => { m.alto = 1.7; mata(m, 6, 0.6, 1.25, 0.24, 0.5, [72, 120, 42]); mata(m, 3, 0.32, 1.75, 0.18, 0.3, [72, 120, 42], 0, 1); },
  mata: (m) => { m.alto = 0.6; mata(m, 7, 0.48, 0.6, 0.24, 0.4, TALLO); },
  brote: (m) => { m.alto = 0.6; tallo(m, 0.4, 0.02, 0, 0, [110, 80, 50]); mata(m, 4, 0.22, 0.2, 0.16, 0.2, [82, 124, 50], 0.38); },
  seco: (m) => { m.alto = 0.6; for (let k = 0; k < 6; k++) fronda(m, k * 1.05, 0.35, 0.55, 0.05, 0.1, [140, 105, 60]); },
  bayas: (m) => { m.alto = 0.9; [[0.18, 0.5, 0.05], [-0.15, 0.62, 0.12], [0.02, 0.45, -0.2]].forEach(([x, y, z]) => bola(m, x, y, z, 0.06, BAYA, 2)); mata(m, 7, 0.45, 0.85, 0.24, 0.35, TALLO); },
  flor: (m) => { m.alto = 0.6; tallo(m, 0.5); fronda(m, 0.4, 0.22, 0.18, 0.09, 0.3, TALLO); fronda(m, 3.5, 0.2, 0.26, 0.09, 0.3, TALLO, 0.05); corola(m, 0.5, 0.16, 5, 0.35); },
  flor_peq: (m) => { m.alto = 0.4; [[-0.12, -0.08, 0.32], [0.14, 0.1, 0.25], [0.02, 0.16, 0.38]].forEach(([x, z, h]) => { tallo(m, h, 0.015, x, z); corola(m, h, 0.07, 4, 0.2, x, z, false); }); fronda(m, 0.8, 0.18, 0.1, 0.08, 0.3, TALLO); },
  tulipan: (m) => { m.alto = 0.6; tallo(m, 0.44); fronda(m, 0.6, 0.2, 0.34, 0.1, 0.1, TALLO); fronda(m, 3.8, 0.18, 0.3, 0.1, 0.1, TALLO); copa(m, 0.42, 0.17, 0.1, 6, null, 1); },
  bola: (m) => { m.alto = 0.45; tallo(m, 0.34); fronda(m, 0.2, 0.22, 0.04, 0.1, 0.5, TALLO); fronda(m, 3.3, 0.2, 0.05, 0.1, 0.5, TALLO); bola(m, 0, 0.4, 0, 0.08, null, 1); },
  allium: (m) => { m.alto = 0.8; tallo(m, 0.62); fronda(m, 1, 0.2, 0.2, 0.08, 0.4, TALLO); bola(m, 0, 0.7, 0, 0.13, null, 1, true); },
  antorcha: (m) => { m.alto = 0.65; tallo(m, 0.42); fronda(m, 2, 0.2, 0.18, 0.09, 0.3, TALLO); copa(m, 0.4, 0.1, 0.1, 5, null, 1); cono(m, 0.48, 0.18, 0.06, 5, null, 1); },
  campanilla: (m) => {
    m.alto = 0.55; tallo(m, 0.45, 0.015); fronda(m, 0.3, 0.25, 0.4, 0.15, 0.3, TALLO); fronda(m, 3.4, 0.22, 0.35, 0.14, 0.3, TALLO);
    [[0.08, 0.38, 0.02], [-0.07, 0.33, 0.05], [0.02, 0.28, -0.08]].forEach(([x, y, z]) => cono(m, y - 0.06, 0.07, 0.04, 4, null, 1, x, z));
  },
  rosal: (m) => {
    m.alto = 1.8; [[0.2, 1.2, 0.1], [-0.2, 1.45, -0.05], [0.05, 1.65, -0.2], [-0.1, 0.95, 0.22], [0.25, 1.5, -0.2]].forEach(([x, y, z]) => bola(m, x, y, z, 0.09, null, 1, true));
    mata(m, 6, 0.5, 1.4, 0.32, 0.35, TALLO); mata(m, 4, 0.4, 1.7, 0.26, 0.3, TALLO, 0.2, 0.5);
  },
  lila: (m) => { m.alto = 1.8; mata(m, 6, 0.45, 1.0, 0.28, 0.35, TALLO); for (const [x, z] of [[0.1, 0.05], [-0.12, -0.08]]) { cono(m, 1.0, 0.35, 0.18, 6, null, 1, x, z); cono(m, 1.25, 0.4, 0.11, 6, null, 1, x, z); } },
  peonia: (m) => { m.alto = 1.5; mata(m, 6, 0.45, 1.05, 0.28, 0.35, TALLO); bola(m, 0.08, 1.2, 0.04, 0.2, null, 1, true); bola(m, -0.15, 1.05, -0.12, 0.15, null, 1, true); },
  girasol: (m) => {
    m.alto = 1.8; tallo(m, 1.6, 0.035); fronda(m, 0.5, 0.3, 0.6, 0.16, 0.3, TALLO, 0.4); fronda(m, 3.6, 0.3, 0.6, 0.16, 0.3, TALLO, 0.8);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; m.tri([0.04, 1.65, 0], [0.04, 1.65 + Math.sin(a) * 0.32, Math.cos(a) * 0.32], [0.04, 1.65 + Math.sin(a + 0.785) * 0.32, Math.cos(a + 0.785) * 0.32], null, 1); }
    for (let k = 0; k < 6; k++) { const a = k * 1.047; m.tri([0.06, 1.65, 0], [0.06, 1.65 + Math.sin(a) * 0.13, Math.cos(a) * 0.13], [0.06, 1.65 + Math.sin(a + 1.047) * 0.13, Math.cos(a + 1.047) * 0.13], [110, 70, 30], 2); }
  },
  jarra: (m) => { m.alto = 1.6; mata(m, 5, 0.4, 0.8, 0.22, 0.4, TALLO); tallo(m, 1.0, 0.03); copa(m, 0.95, 0.5, 0.24, 6, null, 1); },
};

// ───────────── Material: color por vértice y viento ─────────────
function material(clip, U) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: clip ? [clip] : null });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTiempo = U.uTiempo;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float parte; attribute vec3 iPetalo; attribute vec2 iDatos; uniform float uTiempo;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
  // viento: la punta se mece más que la base (en bloques del modelo)
  float hv = max(position.y, 0.0);
  transformed.x += sin(uTiempo * 1.7 + iDatos.y) * 0.035 * hv * hv;
  transformed.z += cos(uTiempo * 1.3 + iDatos.y * 1.7) * 0.035 * hv * hv;`)
      .replace("#include <color_vertex>", `#include <color_vertex>
  // pétalo: color del tipo de flor; verde: con el tono de la planta; colores sRGB → lineal (como la casa)
  vColor.rgb = parte > 0.5 && parte < 1.5 ? vColor.rgb * iPetalo : vColor.rgb * (parte < 0.5 ? iDatos.x : 1.0);
  vColor.rgb = pow(vColor.rgb, vec3(2.2));`);
  };
  return m;
}

// Arma las mallas instanciadas de las plantas. meta = casa.json (meta.plantas), datos = plantas.bin descomprimido.
// Las coordenadas son las de la casa (dieciseisavos): se agregan al mismo grupo que la casa.
// unidad = tamaño de un bloque en el mundo (hoy sin uso; se deja por compatibilidad).
export function crearPlantas(meta, datos, clip, unidad) {
  const info = meta.plantas, q = meta.q, n = Math.floor(datos.length / REG);
  const U = { uTiempo: { value: 0 } };
  const mats = { "plantas": material(clip, U), "plantas-ext": material(null, U) };
  const geos = {};
  const geo = (modelo) => { if (!geos[modelo]) { const m = new Malla(); (MODELOS[modelo] || MODELOS.flor)(m); geos[modelo] = m.geometria(); } return geos[modelo]; };
  // agrupar: modelo · casa/jardín · trozo
  const grupos = new Map(), dv = new DataView(datos.buffer, datos.byteOffset, datos.byteLength);
  for (let r = 0; r < n; r++) {
    const o = r * REG, x = dv.getUint16(o, true), z = dv.getUint16(o + 4, true), t = datos[o + 6], casa = datos[o + 10];
    const tipo = info.tipos[t]; if (!tipo) continue;
    const key = `${tipo.modelo}|${casa}|${Math.floor(x / q / TROZO)},${Math.floor(z / q / TROZO)}`;
    let g = grupos.get(key); if (!g) grupos.set(key, (g = { modelo: tipo.modelo, casa, regs: [] }));
    g.regs.push(r);
  }
  const meshes = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), EJE = new THREE.Vector3(0, 1, 0);
  const tick = () => { U.uTiempo.value = performance.now() / 1000; };
  for (const g of grupos.values()) {
    const cuenta = g.regs.length, mesh = new THREE.InstancedMesh(geo(g.modelo), g.casa ? mats.plantas : mats["plantas-ext"], cuenta);
    const pet = new Uint8Array(cuenta * 3), dat = new Float32Array(cuenta * 2);
    g.regs.forEach((r, i) => {
      const o = r * REG, tipo = info.tipos[datos[o + 6]];
      const esc = (0.8 + (datos[o + 8] / 255) * 0.4) * q;
      P.set(dv.getUint16(o, true), dv.getUint16(o + 2, true), dv.getUint16(o + 4, true));
      Q.setFromAxisAngle(EJE, (datos[o + 7] / 256) * Math.PI * 2);
      S.set(esc, esc * (0.9 + (datos[o + 11] / 255) * 0.2), esc);
      mesh.setMatrixAt(i, M.compose(P, Q, S));
      pet.set(tipo.petalo, i * 3);
      dat[i * 2] = 0.86 + (datos[o + 9] / 255) * 0.24; // tono del verde
      dat[i * 2 + 1] = (datos[o + 11] / 255) * 6.283;  // fase del viento
    });
    mesh.geometry = mesh.geometry.clone(); // cada malla lleva sus propios atributos por instancia
    mesh.geometry.setAttribute("iPetalo", new THREE.InstancedBufferAttribute(pet, 3, true));
    mesh.geometry.setAttribute("iDatos", new THREE.InstancedBufferAttribute(dat, 2));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.matrixAutoUpdate = false;
    mesh.onBeforeRender = tick;
    meshes.push(mesh);
  }
  for (const g of Object.values(geos)) g.dispose(); // las mallas usan sus copias
  return { meshes, mats };
}
