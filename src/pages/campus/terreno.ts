// @ts-nocheck
// Terreno del campus (traído de Ukishima99, www/js/campus.js): la Casa de la Unión ya convertida
// (scripts/convertir-casa.mjs de Ukishima99), mapa transitable de varios pisos, caminos (A*), mallas
// de la casa por trozos y el pasto infinito alrededor.
import * as THREE from "three";

const SEAT_DROP = 0.12;  // la raíz del personaje queda bajo la superficie del asiento (en bloques): pies en el suelo
const SEAT_FORWARD = 0.15; // y un poco hacia delante, para que la espalda no atraviese el respaldo (en bloques)
// ───────────── Terreno: la Casa de la Unión ─────────────
// La casa viene ya convertida (scripts/convertir-casa.mjs): caras fusionadas, superficies pisables por
// columna (varios pisos) y zonas (habitaciones, pasillos, escaleras) con su función.
// Cada bloque mide B unidades (los hearthlings miden ≈1.8 bloques, como una persona en Minecraft).
export const B = 1.39;
export const NONE = -32768;

// Mapa transitable de varios pisos. Cada columna (i, j) tiene hasta NL superficies pisables (niveles);
// un "nodo" es una superficie concreta: n = (j·W + i)·NL + nivel. Se pasa de un nodo a la columna vecina
// por el nivel cuya altura difiere como mucho un bloque (así se suben y bajan las escaleras).
export function makeTerrain(meta, levels, roof, zoneMap) {
  const [W, , L] = meta.size, q = meta.q, NL = meta.nl || 1, NN = W * L * NL;
  // Altura de referencia del suelo exterior = la más común → queda en y = 0
  const hist = new Map();
  for (const v of levels) if (v !== NONE) hist.set(v, (hist.get(v) || 0) + 1);
  let ground = 0, best = -1;
  for (const [v, n] of hist) if (n > best) { best = n; ground = v; }
  const unit = B / q;
  const zones = meta.zones || [], floors = meta.floors || [];
  const T = {
    W, L, q, NL, ground, unit, zones, floors,
    halfX: (W / 2) * B, halfZ: (L / 2) * B,
    cx: (i) => (i - W / 2 + 0.5) * B,
    cz: (j) => (j - L / 2 + 0.5) * B,
    toI: (x) => Math.floor(x / B + W / 2),
    toJ: (z) => Math.floor(z / B + L / 2),
    inside: (i, j) => i >= 0 && j >= 0 && i < W && j < L,
    hn: (n) => (n < 0 ? NONE : levels[n]),
    ni: (n) => ((n / NL) | 0) % W,
    nj: (n) => ((n / NL / W) | 0),
    nx: (n) => T.cx(T.ni(n)), nz: (n) => T.cz(T.nj(n)),
    ny: (n) => (levels[n] - ground) * unit,
    // nivel de la columna (i, j) más cercano a la altura h (en unidades del archivo), con tolerancia
    near: (i, j, h, tol = q) => {
      if (!T.inside(i, j)) return -1;
      let bn = -1, bd = tol + 1;
      for (let l = 0; l < NL; l++) { const n = (j * W + i) * NL + l, v = levels[n]; if (v === NONE) continue; const d = Math.abs(v - h); if (d < bd) { bd = d; bn = n; } }
      return bd <= tol ? bn : -1;
    },
    step: (n, i, j) => T.near(i, j, levels[n], q),               // vecino alcanzable desde n (o -1)
    nodeAt: (x, y, z) => T.near(T.toI(x), T.toJ(z), y / unit + ground, 1e9), // nodo bajo un punto del mundo
    zoneOf: (n) => (n >= 0 && zoneMap[n] ? zones[zoneMap[n] - 1] : null),
    indoorN: (n) => n >= 0 && roof[n] === 1,
    // piso (0, 1…) de una altura del mundo, o -1 si es el jardín
    floorOfY: (y) => { const v = y / unit + ground; let f = -1; floors.forEach((F, k) => { if (v >= F.q - 4.5 * q) f = k; }); return f; },
    cutY: (k) => (floors[k].cutQ - ground) * unit + 0.06,
  };
  // Nodos conectados con el componente más grande (todos los destinos serán alcanzables)
  const comp = new Int32Array(NN).fill(-1);
  let bestC = -1, bestN = 0, c = 0;
  const stack = new Int32Array(NN);
  for (let s = 0; s < NN; s++) {
    if (comp[s] !== -1 || levels[s] === NONE) continue;
    let sp = 0, n = 0; stack[sp++] = s; comp[s] = c;
    while (sp) {
      const k = stack[--sp], i = T.ni(k), j = T.nj(k); n++;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = T.step(k, i + a, j + b);
        if (nk < 0 || comp[nk] !== -1) continue;
        comp[nk] = c; stack[sp++] = nk;
      }
    }
    if (n > bestN) { bestN = n; bestC = c; }
    c++;
  }
  T.reach = (n) => n >= 0 && comp[n] === bestC;
  // Destinos con espacio alrededor (sus 8 vecinas al mismo nivel): habitaciones de la casa por zona y jardín
  const rooms = [], outside = [], byZone = new Map();
  for (let n = 0; n < NN; n++) {
    if (comp[n] !== bestC) continue;
    const i = T.ni(n), j = T.nj(n);
    let ok = true;
    for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1; a++) { const m = T.near(i + a, j + b, levels[n], 0); if (m < 0) { ok = false; break; } }
    if (!ok) continue;
    const z = T.zoneOf(n);
    if (z && z.kind === "room") { rooms.push(n); if (!byZone.has(z.id)) byZone.set(z.id, []); byZone.get(z.id).push(n); }
    else if ((!z || z.kind === "outdoor") && !roof[n]) outside.push(n); // jardín (con o sin zona exterior propia)
  }
  T.rooms = rooms; T.outside = outside; T.byZone = byZone;
  // Asientos alcanzables: dónde se sienta (x, y, z), hacia dónde mira y el nodo desde donde se llega
  const DIRS = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
  T.seats = (meta.asientos || []).filter((st) => st.n >= 0 && st.n < NN && comp[st.n] === bestC).map((st) => {
    const [dx, dz] = DIRS[st.mira] || [0, 1];
    return { x: T.cx(st.x) + dx * SEAT_FORWARD * B, z: T.cz(st.z) + dz * SEAT_FORWARD * B, y: (st.h - ground) * unit - SEAT_DROP * B, heading: Math.atan2(-dx, -dz), n: st.n, zone: st.zone, by: null };
  });
  // Centro de la casa (donde empieza mirando la cámara)
  let sx = 0, sz = 0;
  for (const n of rooms) { sx += T.nx(n); sz += T.nz(n); }
  T.center = rooms.length ? [sx / rooms.length, sz / rooms.length] : [0, 0];
  return T;
}

// A* sobre los nodos (8 direcciones, montículo binario, desnivel máximo de un bloque entre vecinos)
export function makePathfinder(T) {
  const { W, NL } = T, NN = W * T.L * NL;
  const g = new Float32Array(NN), from = new Int32Array(NN), stamp = new Uint32Array(NN), closed = new Uint32Array(NN);
  let run = 0;
  const q = T.q;
  // Casillas pegadas a un muro o a un desnivel (alguna de sus 8 vecinas no se puede pisar): cuestan más,
  // así los caminos van por el centro de pasillos y cuartos y dan la vuelta a las esquinas con holgura
  const tight = new Uint8Array(NN);
  for (let n = 0; n < NN; n++) {
    if (T.hn(n) === NONE) continue;
    const i = T.ni(n), j = T.nj(n);
    for (let b = -1; b <= 1 && !tight[n]; b++) for (let a = -1; a <= 1; a++) if ((a || b) && T.step(n, i + a, j + b) < 0) { tight[n] = 1; break; }
  }
  const WALL_COST = 0.8;   // costo extra por pisar una casilla junto a un muro
  const BODY_R = 0.38;     // radio del cuerpo (en casillas) al recortar el camino en línea recta
  const heap = [], fv = new Float32Array(NN);
  const push = (k) => { heap.push(k); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (fv[heap[p]] <= fv[k]) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0; const n = heap.length;
      for (;;) { let m = 2 * i + 1; if (m >= n) break; if (m + 1 < n && fv[heap[m + 1]] < fv[heap[m]]) m++; if (fv[heap[m]] >= fv[last]) break; heap[i] = heap[m]; i = m; }
      heap[i] = last;
    }
    return top;
  };
  // vecino en diagonal: también deben poder pisarse las dos casillas de la esquina
  const diag = (n, a, b) => { const i = T.ni(n), j = T.nj(n); return T.step(n, i + a, j) >= 0 && T.step(n, i, j + b) >= 0 ? T.step(n, i + a, j + b) : -1; };
  // Recorre la recta de (x0,z0) a (x1,z1) (en casillas, el centro de la casilla i es i + 0.5) desde el nodo a,
  // casilla por casilla, sin desniveles mayores que maxDh. Devuelve el nodo de llegada o -1.
  const ray = (a, x0, z0, x1, z1, maxDh) => {
    let cur = a, pi = Math.floor(x0), pj = Math.floor(z0);
    if (pi !== T.ni(a) || pj !== T.nj(a)) return -1;
    const steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 4);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps, i = Math.floor(x0 + (x1 - x0) * t), j = Math.floor(z0 + (z1 - z0) * t);
      if (i === pi && j === pj) continue;
      const nx = i !== pi && j !== pj ? diag(cur, i - pi, j - pj) : T.step(cur, i, j);
      if (nx < 0 || Math.abs(T.hn(nx) - T.hn(cur)) > maxDh) return -1;
      cur = nx; pi = i; pj = j;
    }
    return cur;
  };
  // ¿Cabe el cuerpo entero en línea recta de un nodo a otro? Se prueban la línea central y dos paralelas a
  // BODY_R de cada lado: así el modelo no atraviesa las paredes al cortar una esquina.
  const los = (a, b, maxDh) => {
    const ax = T.ni(a) + 0.5, az = T.nj(a) + 0.5, bx = T.ni(b) + 0.5, bz = T.nj(b) + 0.5;
    const len = Math.hypot(bx - ax, bz - az) || 1, px = -(bz - az) / len * BODY_R, pz = (bx - ax) / len * BODY_R;
    for (const k of [0, 1, -1]) if (ray(a, ax + px * k, az + pz * k, bx + px * k, bz + pz * k, maxDh) !== b) return false;
    return true;
  };
  function find(S, G) {
    if (S < 0 || G < 0) return null;
    run++; heap.length = 0;
    const gi = T.ni(G), gj = T.nj(G), gh = T.hn(G) * T.unit / B;
    const hfn = (k) => Math.hypot(T.ni(k) - gi, T.nj(k) - gj, (T.hn(k) * T.unit / B - gh) * 2);
    // Destino a la misma altura: subir o bajar escalones sale muy caro, así rodea los bloques sueltos (+1)
    // en lugar de treparlos. Si el destino está en otro nivel, los desniveles cuestan poco (escaleras).
    const climb = Math.abs(T.hn(G) - T.hn(S)) <= q * 0.3 ? 6 : 0.5;
    stamp[S] = run; g[S] = 0; from[S] = -1; fv[S] = hfn(S); push(S);
    let found = S === G, guard = 0;
    while (heap.length && !found && guard++ < 90000) {
      const cur = pop();
      if (closed[cur] === run) continue;
      closed[cur] = run;
      const ci = T.ni(cur), cj = T.nj(cur);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue;
        const nk = a && b ? diag(cur, a, b) : T.step(cur, ci + a, cj + b);
        if (nk < 0 || closed[nk] === run) continue;
        const ng = g[cur] + (a && b ? 1.414 : 1) + (tight[nk] ? WALL_COST : 0) + Math.abs(T.hn(nk) - T.hn(cur)) / q * climb;
        if (stamp[nk] !== run || ng < g[nk]) {
          stamp[nk] = run; g[nk] = ng; from[nk] = cur; fv[nk] = ng + hfn(nk) * 1.2; push(nk);
          if (nk === G) found = true;
        }
      }
    }
    if (!found) return null;
    const nodes = [];
    for (let k = G; k !== -1; k = from[k]) nodes.push(k);
    nodes.reverse();
    // Suavizado: se saltan los nodos intermedios con línea recta posible
    // (la recta no puede tener desniveles mayores que los del tramo del camino que reemplaza)
    const out = [nodes[0]];
    const dh = (k) => Math.abs(T.hn(nodes[k]) - T.hn(nodes[k - 1]));
    let anchor = 0, segDh = nodes.length > 1 ? dh(1) : 0;
    for (let k = 2; k < nodes.length; k++) {
      const d = Math.max(segDh, dh(k));
      if (!los(nodes[anchor], nodes[k], Math.max(d, q * 0.3))) { out.push(nodes[k - 1]); anchor = k - 1; segDh = dh(k); }
      else segDh = d;
    }
    if (nodes.length > 1) out.push(nodes[nodes.length - 1]);
    return out;
  }
  return { find };
}

// Carga la casa en un hilo aparte y arma sus mallas por trozos (la GPU solo dibuja los trozos visibles)
const BASE = `${import.meta.env.BASE_URL}campus/`;
export async function loadHouse(signal) {
  const res = await fetch(BASE + "casa.json", { signal });
  if (!res.ok) throw new Error("casa.json: HTTP " + res.status);
  const meta = await res.json();
  const data = await new Promise((resolve, reject) => {
    const wk = new Worker(new URL("./casa.worker.ts", import.meta.url), { type: "module" });
    const stop = () => { wk.terminate(); reject(new DOMException("Cancelado", "AbortError")); };
    signal?.addEventListener("abort", stop, { once: true });
    const done = () => { wk.terminate(); signal?.removeEventListener("abort", stop); };
    wk.onmessage = (e) => { done(); if (e.data.error) reject(new Error(e.data.error)); else resolve(e.data); };
    wk.onerror = (e) => { done(); reject(new Error(e.message || "casa.worker")); };
    wk.postMessage({ url: new URL(BASE + "casa.bin", location.href).href, meta });
  });
  return { meta, ...data };
}

// Material de la casa: color por vértice (sombreado ya incluido), sin luces.
// Los muros cortados se ven macizos gracias a las caras que el conversor pone a la altura del corte.
function houseMaterial(kind, clip) {
  const m = new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.FrontSide,
    transparent: kind === "glass", opacity: kind === "glass" ? 0.35 : 1, // el agua es opaca: algunas fuentes no tienen fondo
    depthWrite: kind !== "glass", clippingPlanes: clip ? [clip] : null,
  });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float leaf; attribute vec4 quad; varying float vLeaf; varying vec4 vQuad; varying vec3 vLocal;")
      .replace("#include <color_vertex>", "#include <color_vertex>\n vColor.rgb = pow(vColor.rgb, vec3(2.2)); vLeaf = leaf; vQuad = quad; vLocal = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
varying float vLeaf; varying vec4 vQuad; varying vec3 vLocal;
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
  // vLeaf: bit 0 = hojas/plantas; bits 1–4 = lados de la cara que siguen en otra superficie sólida
  float fl = floor(vLeaf + 0.5), leafy = mod(fl, 2.0), sm = floor(fl / 2.0);
  // Bordes redondeados: la cara se oscurece suavemente hacia sus orillas (en octavos de bloque), pero solo en
  // los lados que dan al aire; entre bloques o rectángulos de una misma superficie no hay margen
  float e = min(min(vQuad.x + mod(sm, 2.0) * 1e4, vQuad.z - vQuad.x + mod(floor(sm / 2.0), 2.0) * 1e4),
                min(vQuad.y + mod(floor(sm / 4.0), 2.0) * 1e4, vQuad.w - vQuad.y + floor(sm / 8.0) * 1e4));
  if (leafy < 0.5) diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.0, 1.1, e));
  // Hojas y plantas: textura de 8×8 por bloque (manchas claras y oscuras, algunos huecos sombreados)
  if (leafy > 0.5) {
    vec3 n = normalize(cross(dFdx(vLocal), dFdy(vLocal)));
    vec3 cell = floor(vLocal - n * 0.02);
    float h = hash3(cell);
    diffuseColor.rgb *= h < 0.16 ? 0.52 : 0.78 + h * 0.42;
  }`);
  };
  return m;
}

export function buildHouseMeshes(house, T, clip) {
  const group = new THREE.Group();
  group.scale.setScalar(T.unit);
  group.position.set(-T.halfX, -T.ground * T.unit, -T.halfZ);
  // Casa (se corta) y exterior: jardines, árboles, fuentes (nunca se cortan)
  const mats = {};
  for (const kind of ["opaque", "glass", "water"]) { mats[kind] = houseMaterial(kind, clip); mats[kind + "-ext"] = houseMaterial(kind, null); }
  group.userData.mats = mats;
  for (const c of house.chunks) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(c.pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(c.col, 3, true));
    geo.setAttribute("leaf", new THREE.BufferAttribute(c.leaf, 1));
    geo.setAttribute("quad", new THREE.BufferAttribute(c.quad, 4));
    geo.setIndex(new THREE.BufferAttribute(c.idx, 1));
    geo.boundingBox = new THREE.Box3(new THREE.Vector3(...c.min), new THREE.Vector3(...c.max));
    geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(geo, mats[c.house ? c.kind : c.kind + "-ext"]);
    mesh.matrixAutoUpdate = false;
    if (c.kind !== "opaque") mesh.renderOrder = c.kind === "water" ? 1 : 2;
    group.add(mesh);
  }
  group.updateMatrixWorld(true);
  group.traverse((o) => { o.matrixWorldAutoUpdate = false; });
  return group;
}

// Pasto infinito alrededor de la casa, a la misma altura que su jardín y con un hueco justo donde está
// la casa (así nunca se pisan). Se oscurece con la distancia hasta fundirse con el negro del fondo.
export function makeGrass(T) {
  const S = 8000, hx = T.halfX, hz = T.halfZ;
  const shape = new THREE.Shape([new THREE.Vector2(-S, -S), new THREE.Vector2(S, -S), new THREE.Vector2(S, S), new THREE.Vector2(-S, S)]);
  shape.holes.push(new THREE.Path([new THREE.Vector2(-hx, -hz), new THREE.Vector2(-hx, hz), new THREE.Vector2(hx, hz), new THREE.Vector2(hx, -hz)]));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uHalf: { value: new THREE.Vector2(hx, hz) }, uColor: { value: new THREE.Color().setRGB(109 / 255, 153 / 255, 48 / 255, THREE.SRGBColorSpace) } },
    vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform vec2 uHalf; uniform vec3 uColor; varying vec2 vP;
      void main(){
        float d = length(max(abs(vP) - uHalf, 0.0));          // distancia al borde de la casa
        float k = mix(1.0, 0.0, smoothstep(0.0, 420.0, d));    // sombra que crece hacia el infinito
        gl_FragColor = vec4(uColor * (k * k), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
