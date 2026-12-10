// Conversor de la casa del campus: schematic de Minecraft (.schem, Sponge v2/v3) → public/campus/casa.json + casa.bin
//
// Criterios (acordados el 9 dic 2026; el original está en Ukishima99/scripts/convertir-casa.mjs):
//  - No se omite ningún bloque visible. Solo quedan fuera los invisibles de Minecraft (aire, light, barrier…).
//    Los que no tienen forma en bloques.mjs llevan una forma sencilla de cajas (FORMAS_EXTRA) o, si tampoco, una caja genérica.
//  - Los bloques del mismo MATERIAL forman una sola malla continua: tablones, escaleras, losas, vallas, trampillas,
//    puertas, botones y carteles de roble son todos «oak». Entre ellos no queda ninguna cara y las caras de un mismo
//    plano se fusionan en el rectángulo más grande posible. Dos materiales distintos nunca se fusionan.
//  - Color liso por material: sin texturas, sin bordes oscuros ni moteado. La sombra por orientación la pone el visor.
//  - Resolución: octavos de bloque en los tres ejes, así hasta las piezas delgadas (antorchas, cristales de ventana,
//    cadenas) entran en la cuadrícula y se juntan con sus vecinas del mismo material.
//  - Vegetación (plantas, flores, pasto y demás bloques que se atraviesan; las hojas de los árboles NO, siguen como
//    cubos): cuadrícula aparte de dieciseisavos, con formas más fieles (frondas, briznas, tallo, hojas y pétalos).
//    casa.bin guarda todo en dieciseisavos (meta.q = 16).
//  - Plantas, flores y pasto (CONFIG.plantasObjetos): no generan caras. Se exporta una lista de objetos a
//    public/campus/plantas.bin (tipo, posición, giro, escala, tono) y el campus los dibuja con modelos low-poly
//    instanciados (src/pages/campus/plantas.ts). En voxel fino solo queda la vegetación rara (enredaderas, corales…).
//  - Terreno: se quita la columna marcadora de hojas y se aplana en pasto lo que queda fuera de la finca. Los huecos sin
//    fondo de las fuentes NO se rellenan de agua (CONFIG.rellenarAgua).
//  - Árboles ralos: en el .schem muchos árboles del jardín son un tronco de muro con ramas de vallas y puertas de valla
//    y solo 3–4 hojas sueltas (también salían así en Ukishima99). Se detectan y se les genera una copa de su mismo
//    tipo de hoja alrededor de las ramas (CONFIG.completarCopas). Solo se rellena aire: no se quita ningún bloque.
//  - Suelo transitable, casa/jardín, pisos, zonas y asientos: igual que el conversor de Ukishima99.
//
// Uso (desde la raíz de UsisiMath): node scripts/campus/convertir-casa.mjs [archivo.schem]
//   CASA_OUT=carpeta  → escribe en otra carpeta (pruebas)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { readNBT, readVarints } from "./nbt.mjs";
import { nameOf, propsOf, PLANT, PASSABLE, shapeOf, colorOf, cajasDe, DYE, VERDE, LLAMA, MADERA, HIERRO, BARRO } from "./bloques.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.argv[2] || path.join(DIR, "Casa_de_la_union.schem");
const OUT = path.resolve(process.env.CASA_OUT || path.join(DIR, "../../public/campus"));

// ───────────── Parámetros ─────────────
const CONFIG = {
  celdas: 8,                 // celdas por bloque en cada eje (8 = octavos)
  celdasPlantas: 16,         // vegetación que sigue en voxel (enredaderas, corales…): más fina (16 = dieciseisavos)
  plantasObjetos: true,      // plantas, flores y pasto como objetos (public/campus/plantas.bin), no como caras
  quitarColumna: true,       // quitar columnas marcadoras (un mismo bloque de abajo arriba)
  aplanarAfuera: true,       // fuera de la finca: pasto plano
  rellenarAgua: false,       // huecos sin ningún bloque dentro de la finca → agua
  completarCopas: true,      // árboles ralos (tronco de muro, ramas de valla, pocas hojas): se les genera la copa
  alturaCasa: 25,            // columnas con algo a esta altura o más son casa (se cortan por pisos)
  casillasPiso: 1500,        // casillas mínimas para que una altura cuente como piso
  // Bloques invisibles en Minecraft: no se dibujan (sí cuentan para caminar como hasta ahora)
  invisibles: /^(air|cave_air|void_air|light|barrier|structure_void|moving_piston)$/,
};
const Q = 4; // el análisis del recorrido trabaja en cuartos de bloque, como el conversor original

// ───────────── Leer la schematic ─────────────
let root = readNBT(fs.readFileSync(SRC)).value;
if (root.Schematic) root = root.Schematic;
const W = root.Width, H = root.Height, L = root.Length;
const blk = root.Blocks || root;
const states = []; for (const [k, v] of Object.entries(blk.Palette)) states[v] = k;
const ids = readVarints(blk.Data || blk.BlockData, W * H * L);
const at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L) ? -1 : ids[(y * L + z) * W + x];
// Columnas marcadoras (un mismo bloque de abajo arriba, como la de hojas de la esquina): se quitan
if (CONFIG.quitarColumna) {
  const AIR = states.findIndex((n) => n === "minecraft:air");
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const first = ids[(2 * L + z) * W + x]; if (first === AIR) continue;
    let same = 0; for (let y = 2; y < H; y++) if (ids[(y * L + z) * W + x] === first) same++;
    if (same > H * 0.8) for (let y = 1; y < H; y++) ids[(y * L + z) * W + x] = AIR;
  }
}

// ───────────── Bordes limpios ─────────────
// Fuera de la finca (lo que se alcanza desde el borde del mapa pasando solo por terreno natural bajo o
// huecos) queda pasto plano. Los huecos sin ningún bloque dentro de la finca (fondos de fuentes) se llenan de agua
// solo si CONFIG.rellenarAgua.
if (CONFIG.aplanarAfuera) {
  const sid = (name) => { let k = states.indexOf("minecraft:" + name); if (k < 0) { k = states.length; states.push("minecraft:" + name); } return k; };
  const AIR = sid("air"), GRASS = sid("grass_block"), WATER = sid("water");
  const isSkipName = (st) => /^minecraft:(air|cave_air|short_grass|tall_grass|grass|fern|large_fern|dandelion|poppy|.*_tulip|oxeye_daisy|cornflower|azure_bluet|allium|blue_orchid|lily_of_the_valley|dead_bush|sunflower|lilac|rose_bush|peony|bush|leaf_litter|wildflowers|pink_petals|short_dry_grass|tall_dry_grass|firefly_bush)(\[|$)/.test(st);
  const NATURAL = /^minecraft:(grass_block|dirt|coarse_dirt|podzol|rooted_dirt|water|mud|sand|gravel)(\[|$)/;
  const topY = new Int16Array(W * L).fill(-1), topNat = new Uint8Array(W * L);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++)
    for (let y = H - 1; y >= 0; y--) { const st = states[ids[(y * L + z) * W + x]]; if (isSkipName(st)) continue; topY[z * W + x] = y; topNat[z * W + x] = NATURAL.test(st) ? 1 : 0; break; }
  const open = (k) => topY[k] < 0 || (topNat[k] && topY[k] <= 1);
  const out = new Uint8Array(W * L), st = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) { const k = z * W + x; if ((!x || !z || x === W - 1 || z === L - 1) && open(k)) { out[k] = 1; st.push(k); } }
  while (st.length) { const k = st.pop(), x = k % W, z = (k / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, nk = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= L || out[nk] || !open(nk)) continue; out[nk] = 1; st.push(nk); } }
  let flat = 0, filled = 0;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const k = z * W + x;
    if (out[k]) { ids[z * W + x] = GRASS; for (let y = 1; y < H; y++) ids[(y * L + z) * W + x] = AIR; flat++; }
    else if (CONFIG.rellenarAgua && topY[k] < 0) { ids[z * W + x] = WATER; filled++; }
  }
  console.log(`Bordes: ${flat} columnas aplanadas` + (CONFIG.rellenarAgua ? `, ${filled} huecos llenados con agua` : ""));
}

// ───────────── Copas de los árboles ralos ─────────────
// Árbol = tronco de 4+ muros seguidos que nace de tierra natural (pasto, tierra, musgo…), más lo que se le pega (26 vecinos) de muros, vallas, puertas
// de valla y hojas, dentro de ±5 bloques y hasta 20 de alto. Si es pequeño (no un pilar de la casa) y tiene pocas
// hojas, cada rama (valla, puerta de valla u hoja a 3+ bloques del suelo) y la punta del tronco reciben una bola de
// hojas, con el borde algo irregular. Solo se ocupa aire.
if (CONFIG.completarCopas) {
  const nm = (k) => states[ids[k]].replace("minecraft:", "").split("[")[0];
  const I = (x, y, z) => (y * L + z) * W + x;
  const esMuro = (n) => /_wall$/.test(n) && !/(sign|banner|torch|head|skull|fan)$/.test(n);
  const SUELO = /^(grass_block|dirt|coarse_dirt|podzol|rooted_dirt|moss_block|mud|muddy_mangrove_roots|dirt_path)$/;
  const esRama = (n) => /_fence$|_fence_gate$/.test(n), esHoja = (n) => /_leaves$/.test(n);
  const libre = (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L) return false; const n = nm(I(x, y, z)); return n === "air" || n === "light" || n === "cave_air"; };
  const hojaId = new Map();
  const sidHoja = (n) => { if (!hojaId.has(n)) { const st = `minecraft:${n}[distance=1,persistent=true,waterlogged=false]`; let k = states.indexOf(st); if (k < 0) { k = states.length; states.push(st); } hojaId.set(n, k); } return hojaId.get(n); };
  const visto = new Uint8Array(W * H * L);
  let arboles = 0, puestas = 0;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) for (let y = 1; y < H - 4; y++) {
    const k0 = I(x, y, z);
    if (visto[k0] || !esMuro(nm(k0)) || !SUELO.test(nm(I(x, y - 1, z)))) continue; // base del tronco, en tierra (los muros de la casa nacen de piedra o escaleras)
    let alto = 0; while (y + alto < H && esMuro(nm(I(x, y + alto, z)))) alto++;
    if (alto < 4) continue;
    // lo que se le pega al tronco
    const comp = [], pila = [[x, y, z]]; visto[k0] = 1; let hojas = 0, demasiado = false;
    while (pila.length) {
      const [a, b, c] = pila.pop(); comp.push([a, b, c]);
      if (comp.length > 160) { demasiado = true; break; }
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const p = [a + dx, b + dy, c + dz];
        if (Math.abs(p[0] - x) > 5 || Math.abs(p[2] - z) > 5 || p[1] < y || p[1] > y + 20 || p[1] >= H || p[0] < 0 || p[2] < 0 || p[0] >= W || p[2] >= L) continue;
        const kk = I(...p); if (visto[kk]) continue;
        const n = nm(kk); if (!esMuro(n) && !esRama(n) && !esHoja(n)) continue;
        visto[kk] = 1; if (esHoja(n)) hojas++; pila.push(p);
      }
    }
    if (demasiado || hojas >= 25) continue; // pilar de la casa, o árbol que ya tiene copa
    const ramas = comp.filter(([a, b, c]) => b >= y + 3 && (esRama(nm(I(a, b, c))) || esHoja(nm(I(a, b, c)))));
    if (!ramas.length) continue; // sin ramas: poste o farol, no árbol
    // tipo de hoja: el que más tenga (si no tiene ninguna, abeto como sus ramas)
    const tipos = new Map(); for (const [a, b, c] of comp) { const n = nm(I(a, b, c)); if (esHoja(n)) tipos.set(n, (tipos.get(n) || 0) + 1); }
    const hoja = sidHoja([...tipos].sort((p, q) => q[1] - p[1])[0]?.[0] || "spruce_leaves");
    const bola = (cx, cy, cz, r, semilla) => {
      const R = Math.ceil(r);
      for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const px = cx + dx, py = cy + dy, pz = cz + dz;
        if (py < y + 3 || !libre(px, py, pz)) continue;
        const d2 = dx * dx + dy * dy * 1.3 + dz * dz, borde = (r - 0.6) * (r - 0.6);
        if (d2 > r * r) continue;
        if (d2 > borde && azarCopa(px, py, pz, semilla) < 0.45) continue; // borde irregular
        ids[I(px, py, pz)] = hoja; puestas++;
      }
    };
    for (const [a, b, c] of ramas) bola(a, b, c, 1.7, arboles);
    bola(x, y + alto, z, 2.3, arboles + 1);
    arboles++;
  }
  console.log(`Copas: ${arboles} árboles ralos completados con ${puestas} bloques de hojas`);
}
function azarCopa(x, y, z, s) { let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(s, 2654435761)) | 0; h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }

// ───────────── Clasificación de bloques (tablas en bloques.mjs) ─────────────

const SHAPE = states.map((st) => shapeOf(nameOf(st), propsOf(st)));
const PROPS = states.map(propsOf), NAMES = states.map(nameOf);
let house = null; // columnas de la casa (se calcula más abajo)
const sh = (x, y, z) => {
  const i = at(x, y, z); if (i < 0) return "skip";
  const s = SHAPE[i];
  return s === "wallX" ? (house && house[z * W + x] ? "full" : "wall") : s;
};
const isFull = (x, y, z) => sh(x, y, z) === "full";
const LEAVES = (i) => i >= 0 && /leaves$/.test(NAMES[i]);

// ───────────── Suelo transitable y zonas bajo techo ─────────────
// Puntos donde se puede estar de pie: bloque firme debajo y 2 de aire encima. Se recorren en 3D desde
// el borde del mapa (como si alguien entrara caminando, subiendo o bajando como mucho 1 bloque), así los
// huecos cerrados (bajo los pisos elevados, dentro de muros) no cuentan. Por columna se guarda la
// superficie alcanzable más baja.
const NONE = -32768;
const floor = new Int16Array(W * L).fill(NONE), roof = new Uint8Array(W * L);
const passable = (x, y, z) => { const i = at(x, y, z); if (i < 0) return true; return PASSABLE(NAMES[i]) && NAMES[i] !== "water"; };
const standTop = (x, y, z) => { const n = NAMES[at(x, y, z)] || ""; if (/_wall$/.test(n) || /leaves$/.test(n)) return 0; const s = sh(x, y, z); return s === "full" ? 4 : s === "slabT" ? 4 : s === "slabB" ? 2 : 0; };
const stand = new Uint8Array(W * H * L), seen = new Uint8Array(W * H * L);
const idx = (x, y, z) => (y * L + z) * W + x;
for (let y = 0; y < H - 2; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
  const top = standTop(x, y, z);
  if (top && passable(x, y + 1, z) && passable(x, y + 2, z) && NAMES[at(x, y + 1, z)] !== "water") stand[idx(x, y, z)] = top;
}
const queue = new Int32Array(W * H * L);
let qh = 0, qt = 0;
for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
  if (x && z && x < W - 1 && z < L - 1) continue;
  for (let y = 0; y < H - 2; y++) if (stand[idx(x, y, z)]) { seen[idx(x, y, z)] = 1; queue[qt++] = idx(x, y, z); break; }
}
while (qh < qt) {
  const k = queue[qh++], x = k % W, z = ((k / W) | 0) % L, y = (k / (W * L)) | 0, h = y * Q + stand[k];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, nz = z + dz;
    if (nx < 0 || nz < 0 || nx >= W || nz >= L) continue;
    for (let ny = Math.max(0, y - 2); ny <= Math.min(H - 3, y + 1); ny++) {
      const nk = idx(nx, ny, nz), t = stand[nk];
      if (!t || seen[nk] || Math.abs(ny * Q + t - h) > Q) continue;
      seen[nk] = 1; queue[qt++] = nk;
    }
  }
}
for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
  for (let y = 0; y < H - 2; y++) {
    if (!seen[idx(x, y, z)]) continue;
    floor[z * W + x] = y * Q + stand[idx(x, y, z)];
    for (let k = y + 3; k < Math.min(H, y + 16); k++) if (sh(x, k, z) !== "skip" && !LEAVES(at(x, k, z))) { roof[z * W + x] = 1; break; }
    break;
  }
}

// ───────────── Qué es casa (se corta en la vista entre muros) y qué es exterior (nunca se corta) ─────────────
// Casa = columnas con algo (que no sea árbol) a 25 bloques o más: el jardín y sus fuentes no pasan de ~19,
// el palacio empieza en ~32. Se rellenan los patios encerrados y se ensancha 1 bloque.
house = new Uint8Array(W * L);
{
  const TALL = CONFIG.alturaCasa;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++)
    for (let y = H - 1; y >= TALL; y--) { const i = at(x, y, z); if (SHAPE[i] !== "skip" && SHAPE[i] !== "plant" && !LEAVES(i) && !/_log$/.test(NAMES[i])) { house[z * W + x] = 1; break; } }
  const grow = new Uint8Array(house);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (house[z * W + x])
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, nz = z + dz; if (nx >= 0 && nz >= 0 && nx < W && nz < L) grow[nz * W + nx] = 1; }
  // patios: lo que no se alcanza desde el borde sin cruzar la casa también es casa
  const out = new Uint8Array(W * L), st = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if ((!x || !z || x === W - 1 || z === L - 1) && !grow[z * W + x]) { out[z * W + x] = 1; st.push(z * W + x); }
  while (st.length) { const k = st.pop(), x = k % W, z = (k / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, nk = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= L || out[nk] || grow[nk]) continue; out[nk] = 1; st.push(nk); } }
  for (let k = 0; k < W * L; k++) house[k] = out[k] ? 0 : 1;
}

// ───────────── Análisis de la casa: pisos, escaleras, habitaciones y pasillos ─────────────
// 1) Niveles: hasta NL superficies pisables alcanzables por columna (de abajo arriba), para poder subir de piso.
// 2) Pisos: alturas con muchas casillas dentro de la casa (picos del histograma).
// 3) Escaleras: casillas de la casa entre dos pisos (o sobre bloques de escalera que suben de uno a otro).
// 4) Zonas de cada piso: las aberturas angostas (puertas de 1–2 bloques) separan zonas; cada núcleo abierto
//    (casillas con sus 8 vecinas pisables) es una zona y el resto se reparte a la más cercana.
// 5) Función de cada zona según sus muebles (camas, libreros, hornos…), su forma (pasillo) y su tamaño.
const NL = 3;
const levels = new Int16Array(W * L * NL).fill(NONE), lvRoof = new Uint8Array(W * L * NL);
for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
  let n = 0;
  for (let y = 0; y < H - 2 && n < NL; y++) {
    const k = idx(x, y, z); if (!seen[k]) continue;
    const s = (z * W + x) * NL + n;
    levels[s] = y * Q + stand[k];
    for (let kk = y + 3; kk < Math.min(H, y + 16); kk++) if (sh(x, kk, z) !== "skip" && !LEAVES(at(x, kk, z))) { lvRoof[s] = 1; break; }
    n++;
  }
}
// Pisos de la casa (picos de altura con ≥ 1500 casillas, agrupando ±3 bloques)
const FLOORS = [];
{
  const hist = new Map();
  for (let c = 0; c < W * L; c++) if (house[c]) for (let l = 0; l < NL; l++) { const h = levels[c * NL + l]; if (h !== NONE) hist.set(h, (hist.get(h) || 0) + 1); }
  const sorted = [...hist].sort((a, b) => b[1] - a[1]);
  for (const [h, n] of sorted) {
    if (n < CONFIG.casillasPiso) break;
    if (FLOORS.some((f) => Math.abs(f.q - h) <= 3 * Q)) continue;
    FLOORS.push({ q: h });
  }
  FLOORS.sort((a, b) => a.q - b.q);
  const NAMES_F = ["Planta principal", "Planta alta", "Segundo piso alto", "Tercer piso alto"];
  FLOORS.forEach((f, i) => { f.name = NAMES_F[i] || `Piso ${i + 1}`; f.cutQ = f.q + Q + 1; }); // corte: un bloque y un octavo sobre el suelo
}

const FURN = [];                               // (sin muebles detectados)
const furnCells = FLOORS.map(() => new Set());

// Piso de cada nivel (o escalera / jardín)
const floorOf = (h) => { for (let i = 0; i < FLOORS.length; i++) if (h >= FLOORS[i].q - 4.5 * Q && h <= FLOORS[i].q + 3 * Q) return i; return -1; };
const isPatio = (h) => FLOORS.length && h < FLOORS[0].q - 4.5 * Q;
const ZK = { room: 0, corridor: 1, stairs: 2 };
const zone = new Uint16Array(W * L * NL); // id de zona + 1 (0 = fuera de la casa / jardín)
const ZONES = [];
// Funciones de la Academia: primero lo que el edificio ya trae (libreros, estandartes, archivos…),
// después por tamaño y piso (salas públicas abajo; seminarios, salas de estudio y despachos arriba)
const FUNC = [
  // primero, los muebles reales del palacio
  [(c) => c.cama >= 1, "Dormitorio"],
  [(c) => c.filas && c.mesa <= 2, "Aula"],
  [(c) => (c.mesasLargas || 0) >= 3, "Aula"],
  [(c) => (c.grupos || 0) >= 3 && c.silla + c.sillon >= 6, "Comedor"],
  [(c) => (c.mesaGrande || 0) >= 6 && c.silla + c.sillon >= 4, "Sala de reuniones"],
  [(c) => c.escritorio >= 1 || (c.mesa >= 1 && c.mesa <= 2 && c.silla >= 1 && c.area < 200), "Despacho"],
  [(c) => c.sillon >= 3, "Salón"],
  [(c) => c.mesa >= 1 && c.silla + c.sillon >= 2, "Sala de reuniones"],
  [(c) => c.comoda >= 3, "Archivo"],
  [(c) => c.books >= 25, "Biblioteca"],
  [(c) => c.kitchen >= 2 && c.area < 600, "Cocina"],
  [(c) => c.bed >= 1, "Dormitorio"],
  [(c) => c.lab >= 2, "Laboratorio"],
  [(c) => c.banner >= 30, "Sala de ceremonias"],
  [(c) => c.store >= 15, "Archivo"],
  [(c) => c.green >= 30, "Jardín de invierno"],
  [(c) => c.loom >= 3, "Taller de artes"],
  [(c) => c.fire >= 6 && c.area >= 120, "Salón de chimenea"],
  [(c) => c.smith >= 4, "Taller"],
  [(c, f) => f === 0 && c.area >= 500, "Aula"],
  [(c, f) => f === 0 && c.area >= 200, "Seminario"],
  [(c, f) => f === 0 && c.area >= 60, "Sala de estudio"],
  [(c, f) => f > 0 && c.area >= 450, "Sala de profesores"],
  [(c, f) => f > 0 && c.area >= 150, "Seminario"],
  [(c, f) => f > 0 && c.area >= 40, "Despacho"],
  [() => true, "Vestíbulo"],
];
const furnitureKind = (n) => /_bed$/.test(n) ? "bed" : /bookshelf|lectern/.test(n) ? "books" : /^(furnace|smoker)$/.test(n) ? "kitchen" : /campfire/.test(n) ? "fire"
  : /brewing_stand|enchanting_table/.test(n) ? "lab" : /smithing_table|anvil|grindstone|stonecutter/.test(n) ? "smith" : /^loom$/.test(n) ? "loom"
  : /chest|barrel/.test(n) ? "store" : /banner/.test(n) ? "banner" : /_stairs$/.test(n) ? "seats" : /carpet$/.test(n) ? "carpet"
  : /flower_pot|potted_|composter|azalea|_sapling$|fern$/.test(n) ? "green" : null;
for (let f = 0; f < FLOORS.length; f++) {
  // casillas de este piso dentro de la casa: celda → nivel
  const lvAt = new Int8Array(W * L).fill(-1);
  for (let c = 0; c < W * L; c++) if (house[c]) for (let l = 0; l < NL; l++) { const h = levels[c * NL + l]; if (h !== NONE && floorOf(h) === f) { lvAt[c] = l; break; } }
  for (const c of furnCells[f]) if (lvAt[c] < 0) lvAt[c] = -2; // bajo un mueble: suelo para las zonas, aunque no se pise
  const isF = (x, z) => x >= 0 && z >= 0 && x < W && z < L && lvAt[z * W + x] !== -1;
  // Distancia de cada casilla al muro más cercano (8 vecinas)
  const dist = new Int16Array(W * L).fill(-1), dq = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!isF(x, z)) continue;
    let edge = false; for (let b = -1; b <= 1 && !edge; b++) for (let a = -1; a <= 1; a++) if (!isF(x + a, z + b)) { edge = true; break; }
    if (edge) { dist[z * W + x] = 1; dq.push(z * W + x); }
  }
  for (let h = 0; h < dq.length; h++) { const c = dq[h], x = c % W, z = (c / W) | 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const nx = x + a, nz = z + b, nc = nz * W + nx;
      if (!isF(nx, nz) || dist[nc] >= 0) continue; dist[nc] = dist[c] + 1; dq.push(nc); } }
  // Cuencas: de lo más abierto a lo más estrecho. Cada casilla se une a la región vecina; si toca dos regiones,
  // se funden solo si la abertura (su distancia) es casi tan ancha como la más pequeña de las dos.
  const order = []; for (let c = 0; c < W * L; c++) if (dist[c] > 0) order.push(c);
  order.sort((a, b) => dist[b] - dist[a]);
  const lab = new Int32Array(W * L).fill(-1), parent = [], peak = [];
  const find = (r) => { while (parent[r] !== r) { parent[r] = parent[parent[r]]; r = parent[r]; } return r; };
  for (const c of order) {
    const x = c % W, z = (c / W) | 0, d = dist[c], roots = new Set();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = (z + dz) * W + x + dx; if (isF(x + dx, z + dz) && lab[nc] >= 0) roots.add(find(lab[nc])); }
    if (!roots.size) { const r = parent.length; parent.push(r); peak.push(d); lab[c] = r; continue; }
    const rs = [...roots].sort((a, b) => peak[b] - peak[a]);
    lab[c] = rs[0];
    for (const r of rs.slice(1)) if (d >= 0.72 * Math.min(peak[rs[0]], peak[r]) || peak[r] <= 2) { parent[r] = rs[0]; }
  }
  const comps = [], idOf = new Map();
  for (let c = 0; c < W * L; c++) if (lab[c] >= 0) { const r = find(lab[c]); if (!idOf.has(r)) { idOf.set(r, comps.length); comps.push([]); } lab[c] = idOf.get(r); comps[lab[c]].push(c); }
  // regiones diminutas: a la vecina con la que comparten más borde
  for (let id = 0; id < comps.length; id++) {
    if (comps[id].length >= 16 || !comps[id].length) continue;
    const touch = new Map();
    for (const c of comps[id]) { const x = c % W, z = (c / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = (z + dz) * W + x + dx; if (isF(x + dx, z + dz) && lab[nc] >= 0 && lab[nc] !== id) touch.set(lab[nc], (touch.get(lab[nc]) || 0) + 1); } }
    if (!touch.size) continue;
    const to = [...touch].sort((a, b) => b[1] - a[1])[0][0];
    for (const c of comps[id]) { lab[c] = to; comps[to].push(c); } comps[id] = [];
  }
  // muebles: cada bloque del piso (hasta 5 bloques sobre el suelo) cuenta para la zona más cercana
  const near = new Int32Array(lab), q2 = []; for (let c = 0; c < W * L; c++) if (near[c] >= 0) q2.push(c);
  for (let h = 0; h < q2.length; h++) { const c = q2[h], x = c % W, z = (c / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, nc = nz * W + nx;
      if (nx < 0 || nz < 0 || nx >= W || nz >= L || near[nc] >= 0 || !house[nc]) continue;
      if (Math.abs(nx - (q2[0] % W)) > 9999) continue; near[nc] = near[c]; q2.push(nc); } }
  const counts = comps.map((cells) => ({ area: cells.length, bed: 0, books: 0, kitchen: 0, lab: 0, smith: 0, loom: 0, store: 0, banner: 0, seats: 0, carpet: 0, green: 0, fire: 0,
    silla: 0, sillon: 0, mesa: 0, escritorio: 0, cama: 0, comoda: 0, lampara: 0, filas: 0 }));
  const facings = comps.map(() => new Map()), groupsZ = [];
  for (const it of FURN) {
    if (it.floor !== f) continue;
    const id = it.cells.map(([a, b]) => lab[b * W + a]).find((v) => v >= 0); if (id === undefined) continue;
    const k = { "silla": "silla", "sillón": "sillon", "mesa": "mesa", "escritorio": "escritorio", "cama": "cama", "cómoda": "comoda", "lámpara": "lampara" }[it.kind];
    if (k) counts[id][k] += it.cells.length;
    if (it.kind === "silla" || it.kind === "sillón") facings[id].set(it.rot, (facings[id].get(it.rot) || 0) + it.cells.length);
    if (it.kind === "mesa") { const g = (groupsZ[id] ??= new Map()); if (!g.has(it.grp)) g.set(it.grp, []); g.get(it.grp).push(it.cells[0]); }
  }
  // mesas por zona: cuántas hay (grupos), la más grande y cuántas son largas (filas de mesas de un aula)
  groupsZ.forEach((g, id) => {
    if (!g) return;
    let big = 0, long = 0;
    for (const cells of g.values()) {
      big = Math.max(big, cells.length);
      const xs = cells.map((p) => p[0]), zs = cells.map((p) => p[1]);
      const a = Math.max(...xs) - Math.min(...xs) + 1, b = Math.max(...zs) - Math.min(...zs) + 1;
      if (Math.max(a, b) >= 3 * Math.min(a, b) && Math.max(a, b) >= 4) long++;
    }
    counts[id].grupos = g.size; counts[id].mesaGrande = big; counts[id].mesasLargas = long;
  });
  // asientos mirando casi todos al mismo lado = filas de un aula o sala de actos
  facings.forEach((m, id) => { const tot = [...m.values()].reduce((a, b) => a + b, 0), top = Math.max(0, ...m.values()); counts[id].filas = tot >= 8 && top / tot >= 0.7 ? 1 : 0; });
  const y0 = Math.floor(FLOORS[f].q / Q);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const id = near[z * W + x]; if (id < 0) continue;
    for (let y = y0; y <= y0 + 2; y++) {
      const k = furnitureKind(NAMES[at(x, y, z)] || "");
      if (k && (y === y0 || k === "books" || k === "banner" || k === "green")) counts[id][k]++;
    }
  }
  // zonas finales: las diminutas se funden con su vecina más grande; forma → pasillo; muebles → función
  comps.forEach((cells, id) => {
    if (!cells.length) return;
    let x0 = W, x1 = 0, z0 = L, z1 = 0, sx = 0, sz = 0;
    for (const c of cells) { const x = c % W, z = (c / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); sx += x; sz += z; }
    // pasillo: angosto en todas partes (como mucho 2 casillas hasta la pared) y alargado o en anillo
    let maxD = 0, sumD = 0; for (const c of cells) { maxD = Math.max(maxD, dist[c]); sumD += dist[c]; }
    const long = Math.max(x1 - x0, z1 - z0) + 1, meanD = sumD / cells.length;
    const kind = cells.length >= 24 && long >= 10 && maxD <= 3 && meanD <= 1.9 && (long * long / cells.length >= 3 || cells.length >= 300) ? "corridor" : "room";
    const cnt = counts[id];
    const name = kind === "corridor" ? (cells.length >= 300 ? "Galería" : "Pasillo") : FUNC.find(([r]) => r(cnt, f))[1];
    const zid = ZONES.length;
    ZONES.push({ id: zid, floor: f, kind, name, cells: cells.length, center: [Math.round(sx / cells.length), Math.round(sz / cells.length)],
      box: [x0, z0, x1, z1], muebles: Object.fromEntries(Object.entries(cnt).filter(([k, v]) => k !== "area" && v > 0)) });
    for (const c of cells) if (lvAt[c] >= 0) zone[c * NL + lvAt[c]] = zid + 1;
    for (const it of FURN) if (it.floor === f && it.zone === undefined && it.cells.some(([a, b]) => lab[b * W + a] === id)) it.zone = zid;
  });
}
// Escaleras: casillas de la casa que no son de ningún piso (entre pisos), agrupadas por conexión
{
  const st = [], seenS = new Uint8Array(W * L * NL);
  for (let s0 = 0; s0 < W * L * NL; s0++) {
    const c0 = (s0 / NL) | 0;
    if (!house[c0] || levels[s0] === NONE || zone[s0] || seenS[s0] || floorOf(levels[s0]) >= 0 || isPatio(levels[s0])) continue;
    const zid = ZONES.length, cells = []; st.push(s0); seenS[s0] = 1;
    let lo = 1e9, hi = -1e9, sx = 0, sz = 0;
    while (st.length) { const s = st.pop(), c = (s / NL) | 0, x = c % W, z = (c / W) | 0; cells.push(s); sx += x; sz += z; lo = Math.min(lo, levels[s]); hi = Math.max(hi, levels[s]);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= L) continue;
        for (let l = 0; l < NL; l++) { const ns = (nz * W + nx) * NL + l, h = levels[ns];
          if (h === NONE || seenS[ns] || zone[ns] || !house[nz * W + nx] || floorOf(h) >= 0 || isPatio(h) || Math.abs(h - levels[s]) > Q) continue; seenS[ns] = 1; st.push(ns); } } }
    if (cells.length < 3) { for (const s of cells) zone[s] = 0; continue; }
    const fl = FLOORS.findIndex((F) => F.q >= lo - Q); // piso al que sube
    ZONES.push({ id: zid, floor: Math.max(0, fl - 1), kind: "stairs", name: "Escalera", cells: cells.length, center: [Math.round(sx / cells.length), Math.round(sz / cells.length)],
      desde: +(lo / Q).toFixed(1), hasta: +(hi / Q).toFixed(1) });
    for (const s of cells) zone[s] = zid + 1;
  }
}
// Nombres finales: la sala más grande de la planta principal es el Aula magna; el aula más cercana a la
// cocina, el Comedor; las demás repetidas se numeran de oeste a este y de norte a sur.
{
  const main = ZONES.filter((z) => z.floor === 0 && z.kind === "room");
  const big = main.filter((z) => /^(Aula|Seminario)$/.test(z.name)).sort((a, b) => b.cells - a.cells)[0];
  if (big) big.name = "Aula magna";
  const kitchen = ZONES.find((z) => z.name === "Cocina");
  const d2 = (a, b) => (a.center[0] - b.center[0]) ** 2 + (a.center[1] - b.center[1]) ** 2;
  for (let fi = 0; fi < FLOORS.length; fi++) {
    const ds = ZONES.filter((z) => z.floor === fi && z.name === "Comedor").sort((a, b) => b.cells - a.cells);
    ds.slice(1).forEach((z) => { z.name = "Sala de estudio"; });
  }
  const hasDining = ZONES.some((z) => z.name === "Comedor");
  const dining = hasDining ? null : main.filter((z) => /^(Aula|Seminario)$/.test(z.name) && z !== big).sort((a, b) => (kitchen ? d2(a, kitchen) - d2(b, kitchen) : b.cells - a.cells))[0];
  if (dining) dining.name = "Comedor";
  // si no hay cocina: la sala mediana de la planta principal con más hornos, barriles y fogatas
  if (!kitchen) {
    const sc = (z) => (z.muebles.kitchen || 0) * 3 + (z.muebles.store || 0) + (z.muebles.fire || 0);
    const k = main.filter((z) => z.cells >= 60 && z.cells <= 450 && z !== dining && z.name !== "Aula magna").sort((a, b) => sc(b) - sc(a))[0];
    if (k) k.name = "Cocina";
  }
  // salas grandes de la planta alta: cada una con un uso distinto
  const UPPER = ["Sala de profesores", "Sala de lectura", "Galería de retratos", "Salón de té", "Sala de música", "Gabinete de curiosidades"];
  ZONES.filter((z) => z.name === "Sala de profesores").sort((a, b) => b.cells - a.cells).forEach((z, i) => { z.name = UPPER[i % UPPER.length]; });
  const groups = new Map();
  for (const z of ZONES) { const k = z.floor + "|" + z.name; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(z); }
  for (const list of groups.values()) {
    if (list.length === 1) continue;
    list.sort((a, b) => (a.center[0] - b.center[0]) || (a.center[1] - b.center[1])).forEach((z, i) => { z.name = `${z.name} ${i + 1}`; });
  }
}
console.log(`Pisos: ${FLOORS.map((f) => `${f.name} (${(f.q / Q).toFixed(1)} bloques)`).join(", ")}`);
console.log(`Zonas: ${ZONES.length} · ${ZONES.filter((z) => z.kind === "room").length} habitaciones, ${ZONES.filter((z) => z.kind === "corridor").length} pasillos, ${ZONES.filter((z) => z.kind === "stairs").length} escaleras`);

// ───────────── Zonas propias y asientos (editor del campus → <casa>.zonas.json) ─────────────
// Las zonas propias se ponen encima de las automáticas (casilla a casilla); las automáticas que quedan vacías
// desaparecen. Cada asiento guarda su altura, hacia dónde mira y la casilla desde donde se llega (enfrente).
const ANOT_FILE = SRC.replace(/.schem$/i, "") + ".zonas.json";
const SEATS = [];
{
  let anot = null;
  try { anot = JSON.parse(fs.readFileSync(ANOT_FILE, "utf8")); } catch { /* sin zonas propias */ }
  if (anot) {
    for (const zn of anot.zonas || []) {
      const zid = ZONES.length, porPiso = new Map();
      let n = 0, sx = 0, sz = 0, x0 = W, z0 = L, x1 = -1, z1 = -1;
      for (const b of zn.cajas) for (let z = Math.max(0, b[2]); z <= Math.min(L - 1, b[5]); z++) for (let x = Math.max(0, b[0]); x <= Math.min(W - 1, b[3]); x++)
        for (let l = 0; l < NL; l++) {
          const s = (z * W + x) * NL + l, h = levels[s];
          if (h === NONE) continue;
          const sy = Math.ceil(h / Q); // bloque donde se está de pie
          if (sy < b[1] || sy > b[4] || zone[s] === zid + 1) continue;
          zone[s] = zid + 1; n++; sx += x; sz += z;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
          const fl = floorOf(h); porPiso.set(fl, (porPiso.get(fl) || 0) + 1);
        }
      const fl = zn.tipo === "outdoor" ? -1 : [...porPiso].filter(([k]) => k >= 0).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
      ZONES.push({ id: zid, floor: fl, kind: zn.tipo === "outdoor" ? "outdoor" : zn.tipo === "corridor" ? "corridor" : "room", name: zn.nombre, cells: n,
        center: n ? [Math.round(sx / n), Math.round(sz / n)] : [0, 0], box: [x0, z0, x1, z1], propia: true });
    }
    // recuento y quitar las zonas automáticas vacías (los ids se renumeran)
    const cnt = new Uint32Array(ZONES.length);
    for (let s = 0; s < zone.length; s++) if (zone[s]) cnt[zone[s] - 1]++;
    const nuevo = new Int32Array(ZONES.length).fill(-1), quedan = [];
    ZONES.forEach((z, i) => { if (cnt[i] || z.propia) { nuevo[i] = quedan.length; z.id = quedan.length; z.cells = cnt[i]; quedan.push(z); } });
    for (let s = 0; s < zone.length; s++) if (zone[s]) zone[s] = nuevo[zone[s] - 1] + 1;
    ZONES.length = 0; ZONES.push(...quedan);
    // asientos
    const DIRS = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }, IZQ = { north: "west", west: "south", south: "east", east: "north" }, DER = { north: "east", east: "south", south: "west", west: "north" };
    let malos = 0;
    for (const a of anot.asientos || []) {
      const i = at(a.x, a.y, a.z), n = NAMES[i] || "";
      if (i < 0 || SHAPE[i] === "skip" || !passable(a.x, a.y + 1, a.z)) { malos++; continue; }
      const top = /_stairs$/.test(n) || sh(a.x, a.y, a.z) === "slabB" ? a.y * Q + Q / 2 : sh(a.x, a.y, a.z) === "carpet" ? a.y * Q + 1 : (a.y + 1) * Q;
      // casilla para llegar: enfrente (hacia donde mira), o a los lados; a la altura del pie del asiento (±1 bloque)
      let node = -1;
      for (const d of [a.mira, IZQ[a.mira], DER[a.mira]]) {
        const [dx, dz] = DIRS[d], x = a.x + dx, z = a.z + dz;
        if (x < 0 || z < 0 || x >= W || z >= L) continue;
        for (let l = 0; l < NL; l++) { const s = (z * W + x) * NL + l, h = levels[s]; if (h !== NONE && Math.abs(h - a.y * Q) <= Q && (node < 0 || Math.abs(h - a.y * Q) < Math.abs(levels[node] - a.y * Q))) node = s; }
        if (node >= 0) break;
      }
      if (node < 0) { malos++; continue; }
      SEATS.push({ x: a.x, z: a.z, h: top, mira: a.mira, n: node, zone: zone[node] - 1 });
    }
    console.log(`Zonas propias: ${(anot.zonas || []).length} · asientos: ${SEATS.length}${malos ? ` (${malos} sin bloque o sin por dónde llegar, omitidos)` : ""}`);
  }
}


// ═════════════ Malla por material ═════════════
// Cada bloque se convierte en cajas (en dieciseisavos de bloque) con su material, y las cajas se rasterizan en una
// cuadrícula de celdas de 1/R de bloque. Cada celda guarda qué material la ocupa. Luego, por cada dirección, se
// sacan las caras de celda que no quedan tapadas y se fusionan en rectángulos por plano y material.
const R = CONFIG.celdas, R2 = R * R, R3 = R2 * R, SH = Math.log2(R);
if (!Number.isInteger(SH)) throw new Error("CONFIG.celdas debe ser potencia de 2");
const HOUSE = 0x8000;      // marca de casa en la clave de cada cara (bit 15); bits 0–14 = material
const OPACO = 0, CRISTAL = 1, AGUA = 2;

// ───────────── Materiales ─────────────
// Material = nombre del bloque sin la variante de forma: oak_stairs, oak_slab, oak_fence, oak_trapdoor, oak_wall_sign → oak
function materialDe(n) {
  let b = n.replace(/^waxed_/, "");
  b = b.replace(/_wall_(sign|hanging_sign|banner|torch|head|skull|fan)$/, "_$1");
  const alfombra = b.match(/^(.*)_carpet$/);
  if (alfombra) return DYE[alfombra[1]] ? alfombra[1] + "_wool" : alfombra[1] + "_block"; // white_carpet → white_wool, moss_carpet → moss_block
  b = b.replace(/_(stairs|slab|wall|fence_gate|fence|trapdoor|door|button|pressure_plate|hanging_sign|sign|pane)$/, "");
  return b.replace(/_planks$/, "").replace(/_bricks$/, "_brick").replace(/_tiles$/, "_tile").replace(/^bricks$/, "brick").replace(/^(quartz|purpur)_block$/, "$1");
}
// Partes con color propio dentro de una pieza (llama de una antorcha, hierro de un farol…): material aparte
const VERDE_PLANTA = [74, 122, 44]; // tallos y hojas de las matas y flores
const PARTES = new Map([[VERDE, "hoja"], [VERDE_PLANTA, "tallo"], [MADERA, "madera"], [HIERRO, "hierro"], [LLAMA, "llama"], [BARRO, "barro"]].map(([rgb, k]) => [rgb.join(","), k]));
const MATS = [], matIndex = new Map(); // { key, rgb, cls, n }
function matId(key, rgb, cls) {
  const k = key + "|" + cls;
  let id = matIndex.get(k);
  if (id === undefined) { id = MATS.length; matIndex.set(k, id); MATS.push({ key, rgb: rgb.map(Math.round), cls, n: 0 }); }
  return id;
}
const matDe = (n, rgb, cls = OPACO) => {
  if (!rgb) return matId(materialDe(n), colorOf(n), cls);
  return matId(PARTES.get(rgb.join(",")) || materialDe(n) + "@" + rgb.map(Math.round).join(","), rgb, cls);
};

// ───────────── Formas que bloques.mjs no trae (cajas en dieciseisavos, mirando al norte) ─────────────
const girarN = { north: (b) => b, south: ([x0, y0, z0, x1, y1, z1]) => [16 - x1, y0, 16 - z1, 16 - x0, y1, 16 - z0],
  east: ([x0, y0, z0, x1, y1, z1]) => [16 - z1, y0, x0, 16 - z0, y1, x1], west: ([x0, y0, z0, x1, y1, z1]) => [z0, y0, 16 - x1, z1, y1, 16 - x0] };
function FORMAS_EXTRA(n, p) {
  const g = (b) => (girarN[p.facing] || girarN.north)(b);
  if (/coral_wall_fan$/.test(n)) return [{ b: g([2, 4, 11, 14, 12, 16]) }];
  if (/coral_fan$/.test(n)) return [{ b: [2, 0, 2, 14, 4, 14] }];
  if (n === "decorated_pot") return [{ b: [1, 0, 1, 15, 16, 15], rgb: [150, 85, 60] }];
  if (n === "small_dripleaf") return p.half === "upper" ? [{ b: [2, 0, 2, 14, 4, 14], rgb: VERDE_PLANTA }] : [{ b: [7, 0, 7, 9, 16, 9], rgb: VERDE_PLANTA }];
  if (n === "big_dripleaf") return [{ b: [7, 0, 7, 9, 15, 9], rgb: VERDE_PLANTA }, { b: [0, 15, 0, 16, 16, 16], rgb: VERDE_PLANTA }];
  if (n === "big_dripleaf_stem") return [{ b: [7, 0, 7, 9, 16, 9], rgb: VERDE_PLANTA }];
  if (/^cave_vines/.test(n)) return [{ b: [5, 0, 5, 11, 16, 11], rgb: VERDE_PLANTA }, ...(p.berries === "true" ? [{ b: [6, 2, 6, 10, 6, 10], rgb: [240, 170, 60] }] : [])];
  if (n === "daylight_detector") return [{ b: [0, 0, 0, 16, 6, 16], rgb: [190, 170, 130] }];
  if (n === "scaffolding") return [[0, 0, 0, 2, 16, 2], [14, 0, 0, 16, 16, 2], [0, 0, 14, 2, 16, 16], [14, 0, 14, 16, 16, 16], [0, 14, 0, 16, 16, 16]].map((b) => ({ b, rgb: [205, 175, 95] }));
  if (n === "tripwire_hook") return [{ b: g([6, 2, 14, 10, 10, 16]), rgb: MADERA }];
  if (n === "heavy_core") return [{ b: [4, 0, 4, 12, 8, 12], rgb: [80, 82, 90] }];
  if (n === "hopper") return [{ b: [0, 10, 0, 16, 16, 16] }, { b: [4, 4, 4, 12, 10, 12] }, { b: [6, 0, 6, 10, 4, 10] }].map((c) => ({ ...c, rgb: HIERRO }));
  if (n === "sea_pickle") { const k = Math.min(4, +p.pickles || 1); return [{ b: [8 - k - 1, 0, 8 - k - 1, 8 + k + 1, 6, 8 + k + 1], rgb: [100, 130, 60] }]; }
  if (n === "brewing_stand") return [{ b: [1, 0, 1, 15, 2, 15], rgb: [120, 120, 120] }, { b: [7, 2, 7, 9, 14, 9], rgb: [230, 180, 60] }];
  if (n === "turtle_egg") return [{ b: [5, 0, 5, 11, 7, 11], rgb: [230, 225, 200] }];
  if (n === "end_portal_frame") return [{ b: [0, 0, 0, 16, 13, 16], rgb: [90, 120, 110] }, ...(p.eye === "true" ? [{ b: [4, 13, 4, 12, 16, 12], rgb: [40, 90, 70] }] : [])];
  return null;
}

// ───────────── Vegetación: plantas, flores, pasto… (cuadrícula fina aparte) ─────────────
// Los bloques que se atraviesan y son vegetación se dibujan en celdas de 1/CONFIG.celdasPlantas de bloque, con
// formas más fieles. Cada posición varía un poco (alturas, briznas) para que las matas vecinas no sean idénticas.
const ES_VEG = (n) => !/^potted_/.test(n) && PLANT.test(n) || /^(short_grass|tall_grass|grass|short_dry_grass|tall_dry_grass|lily_pad|bamboo|sugar_cane|vine|glow_lichen|cave_vines|cave_vines_plant|small_dripleaf|big_dripleaf|big_dripleaf_stem|sea_pickle|seagrass|tall_seagrass|kelp|kelp_plant|pink_petals|wildflowers|leaf_litter|.*_coral|.*_coral_fan|.*_coral_wall_fan)$/.test(n);
const azar = (x, y, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const POLEN = [236, 200, 64], BAYA = [170, 30, 40], SECO = [170, 150, 90];
// Cajas { b: [x0, y0, z0, x1, y1, z1] en dieciseisavos, m } de una planta. La primera caja que llega a una celda se la
// queda: lo que debe verse (bayas, rosas) va antes que las frondas.
function formaPlanta(i, x, y, z) {
  const n = NAMES[i], p = PROPS[i], upper = p.half === "upper";
  let s = 0; const r = () => azar(x, y, z, s++), ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const out = [], B = (b, m) => out.push({ b, m });
  const propio = matDe(n), tallo = matId("tallo", VERDE_PLANTA, OPACO), polen = matId("polen", POLEN, OPACO);
  // plancha de 1/16 de grueso a lo largo de x (en z = c) o de z (en x = c), con su perfil [[a0, a1, alto], …]
  const plancha = (eje, c, perfil, m) => { for (const [a0, a1, h] of perfil) if (h > 0) B(eje === "x" ? [a0, 0, c, a1, h, c + 1] : [c, 0, a0, c + 1, h, a1], m); };
  // mata: dos planchas en cruz, más altas al centro (las frondas caen hacia las puntas)
  const mata = (h, m, ancho = 6) => { const pf = [[8 - ancho, 5, h - 4], [5, 11, h], [11, 8 + ancho, h - 4]]; plancha("x", 7, pf, m); plancha("z", 8, pf, m); };
  const tallito = (h, cx = 7, cz = 7) => B([cx, 0, cz, cx + 1, h, cz + 1], tallo);
  const hojita = (yy, lado) => B(lado ? [8, yy, 7, 11, yy + 1, 8] : [4, yy, 7, 7, yy + 1, 8], tallo);
  // corola: pétalos en cruz y el centro encima
  const corola = (h, m) => { B([7, h + 2, 7, 8, h + 3, 8], polen); B([5, h, 7, 11, h + 2, 8], m); B([7, h, 5, 8, h + 2, 11], m); };
  // briznas de pasto: planchas de 2×1 en huecos repartidos
  const HUECOS = [[3, 4, 0], [9, 2, 1], [12, 8, 0], [6, 11, 1], [11, 12, 0], [2, 9, 1]];
  const briznas = (cuantas, h0, h1, m) => { const s0 = ri(0, 5); for (let k = 0; k < cuantas; k++) { const [hx, hz, o] = HUECOS[(s0 + k * 2 + (k >= 3 ? 1 : 0)) % 6], h = ri(h0, h1); B(o ? [hx, 0, hz, hx + 1, h, hz + 2] : [hx, 0, hz, hx + 2, h, hz + 1], m); } };

  if (n === "fern") { mata(ri(11, 14), propio); return out; }
  if (n === "large_fern") { if (upper) mata(ri(9, 12), propio, 5); else mata(16, propio); return out; }
  if (n === "bush" || n === "firefly_bush") { mata(ri(9, 11), propio, 7); return out; }
  if (/_sapling$/.test(n)) { mata(ri(9, 11), matDe(n, [82, 124, 50]), 4); return out; }
  if (n === "sweet_berry_bush") {
    const age = +p.age || 0, h = [6, 10, 14, 15][age] ?? 14;
    if (age >= 2) for (const [bx, by, bz] of [[3, h - 6, 5], [10, h - 4, 9], [5, h - 8, 10], [11, h - 9, 3]].slice(0, age === 2 ? 2 : 4)) B([bx, by, bz, bx + 2, by + 2, bz + 2], matId("baya", BAYA, OPACO));
    mata(h, propio); return out;
  }
  if (n === "dead_bush") {
    const m = matDe(n, [140, 105, 60]);
    for (const b of [[7, 0, 7, 8, 5, 8], [4, 4, 7, 7, 5, 8], [8, 5, 7, 12, 6, 8], [7, 6, 4, 8, 7, 7], [7, 3, 8, 8, 4, 12], [4, 5, 7, 5, 9, 8], [11, 6, 7, 12, 10, 8], [7, 7, 4, 8, 11, 5]]) B(b, m);
    return out;
  }
  if (n === "azalea" || n === "flowering_azalea") { B([0, 8, 0, 16, 16, 16], propio); B([6, 0, 6, 10, 8, 10], matId("madera", MADERA, OPACO)); return out; }
  if (n === "pitcher_plant") { if (upper) { B([4, 8, 4, 12, 10, 12], propio); B([5, 0, 5, 11, 8, 11], propio); } else mata(16, tallo, 5); return out; }
  if (/^(rose_bush|lilac|peony|sunflower)$/.test(n) && !upper) { mata(16, tallo); return out; }
  if (n === "rose_bush") {
    const SITIOS = [[3, 4, 4], [10, 7, 9], [5, 8, 10], [10, 3, 3]], s0 = ri(0, 3);
    for (let k = 0; k < 3; k++) { const [bx, by, bz] = SITIOS[(s0 + k) % 4]; B([bx, by, bz, bx + 3, by + 3, bz + 3], propio); }
    mata(ri(9, 11), tallo); return out;
  }
  if (n === "lilac") { B([5, 0, 5, 11, 6, 11], propio); B([6, 6, 6, 10, 11, 10], propio); B([7, 11, 7, 9, 14, 9], propio); return out; }
  if (n === "peony") { B([4, 1, 4, 12, 8, 12], propio); B([5, 8, 5, 11, 10, 11], propio); tallito(1); return out; }
  if (n === "sunflower") { B([6, 10, 6, 10, 14, 7], matDe(n, [110, 70, 30])); B([3, 7, 7, 13, 16, 8], propio); tallito(8); return out; }
  if (/_tulip$/.test(n)) { const h = ri(7, 9); B([6, h, 6, 10, h + 4, 10], propio); tallito(h); B([4, 0, 7, 7, 5, 8], tallo); B([8, 0, 8, 11, 4, 9], tallo); return out; }
  if (n === "dandelion") { const h = ri(5, 7); B([6, h, 6, 10, h + 3, 10], propio); tallito(h); hojita(1, 0); hojita(2, 1); return out; }
  if (n === "allium") { const h = ri(9, 10); B([5, h, 5, 11, h + 5, 11], propio); tallito(h); hojita(2, 1); return out; }
  if (n === "torchflower") { const h = ri(6, 8); B([7, h + 2, 7, 9, h + 5, 9], propio); B([6, h, 6, 10, h + 2, 10], propio); tallito(h); hojita(2, 0); return out; }
  if (n === "lily_of_the_valley") { B([10, 7, 7, 11, 9, 8], propio); B([4, 6, 7, 5, 8, 8], propio); tallito(9); B([8, 9, 7, 11, 10, 8], tallo); B([4, 8, 7, 7, 9, 8], tallo); return out; }
  if (n === "azure_bluet") {
    for (const [cx, cz, h] of [[5, 5, ri(5, 7)], [10, 9, ri(4, 6)]]) { B([cx, h + 1, cz, cx + 1, h + 2, cz + 1], polen); B([cx - 1, h, cz - 1, cx + 2, h + 1, cz + 2], propio); tallito(h, cx, cz); }
    hojita(1, 1); return out;
  }
  if (/^(short_grass|grass|short_dry_grass)$/.test(n)) { briznas(3, 5, 11, n.includes("dry") ? matId("pasto_seco", SECO, OPACO) : matId("pasto", VERDE, OPACO)); return out; }
  if (/^tall(_dry)?_grass$/.test(n)) { const m = n.includes("dry") ? matId("pasto_seco", SECO, OPACO) : matId("pasto", VERDE, OPACO); if (upper) briznas(4, 4, 12, m); else briznas(4, 13, 16, m); return out; }
  if (n === "lily_pad") { const m = matDe(n, [60, 120, 40]); B([1, 0, 1, 15, 1, 7], m); B([1, 0, 7, 7, 1, 15], m); B([9, 0, 7, 15, 1, 15], m); return out; }
  if (PLANT.test(n)) { const h = ri(7, 9); corola(h, propio); tallito(h); hojita(2, 0); hojita(4, 1); return out; } // demás flores
  // resto (enredaderas, hojas goteantes, corales, pepinos de mar, bambú…): sus cajas de siempre, ahora sin redondear
  const cajas = cajasDe(n, p) || FORMAS_EXTRA(n, p);
  if (cajas && cajas.length) return cajas.map((c) => ({ b: c.b, m: matDe(n, c.rgb, c.tr ? CRISTAL : OPACO) }));
  sinForma.set(n, (sinForma.get(n) || 0) + 1);
  return [{ b: [4, 0, 4, 12, 8, 12], m: propio }];
}

// ───────────── Geometría de cada estado de bloque ─────────────
// Devuelve null (invisible), { full: material } (cubo completo de un solo material) o una lista de cajas { b, m }.
// Muros y agua dependen de dónde están: se resuelven en geomEn().
const sinForma = new Map(); // nombres dibujados con la caja genérica (se avisan al final)
const GEOM = states.map((st, i) => {
  const n = NAMES[i], p = PROPS[i], s = SHAPE[i];
  if (CONFIG.invisibles.test(n)) return null;
  if (ES_VEG(n)) return { veg: true }; // va en la cuadrícula fina (formaPlanta)
  const caja = (b, m) => ({ b, m });
  const m0 = (cls = OPACO) => matDe(n, null, cls);
  const deCajas = (cajas) => cajas.map((c) => caja(c.b, matDe(n, c.rgb, c.tr ? CRISTAL : OPACO)));
  if (s === "water") return { agua: m0(AGUA) };
  if (s === "lava") return [caja([0, 0, 0, 16, 14, 16], m0())];
  if (s === "glass") return { full: m0(CRISTAL) };
  if (s === "slabB") return [caja([0, 0, 0, 16, 8, 16], m0())];
  if (s === "slabT") return [caja([0, 8, 0, 16, 16, 16], m0())];
  if (s === "carpet") return [caja([0, 0, 0, 16, 1, 16], m0())];
  if (s === "wallX") return { muro: m0() };
  if (s === "fence" || s === "pane" || s === "bars") {
    // poste y brazos hacia los lados conectados (vallas con dos travesaños)
    const m = m0(s === "pane" ? CRISTAL : OPACO), [a, b] = s === "fence" ? [6, 10] : [7, 9];
    const ys = s === "fence" ? [[6, 9], [12, 15]] : [[0, 16]], out = [caja([a, 0, a, b, 16, b], m)];
    const arm = (k) => p[k] && p[k] !== "false" && p[k] !== "none";
    for (const [y0, y1] of ys) {
      if (arm("north")) out.push(caja([a, y0, 0, b, y1, a], m));
      if (arm("south")) out.push(caja([a, y0, b, b, y1, 16], m));
      if (arm("west")) out.push(caja([0, y0, a, a, y1, b], m));
      if (arm("east")) out.push(caja([b, y0, a, 16, y1, b], m));
    }
    return out;
  }
  // Cubos: solo las escaleras tienen forma propia (cajasDe atraparía nombres como sea_lantern con /lantern$/)
  if (s === "full") return /_stairs$/.test(n) ? deCajas(cajasDe(n, p)) : { full: m0() };
  const cajas = cajasDe(n, p) || FORMAS_EXTRA(n, p);
  if (cajas && cajas.length) return deCajas(cajas);
  // sin forma conocida: caja genérica de medio bloque, para no omitirlo
  sinForma.set(n, (sinForma.get(n) || 0) + 1);
  return [caja([4, 0, 4, 12, 8, 12], m0())];
});
function geomEn(i, x, y, z) {
  const g = GEOM[i];
  if (!g || Array.isArray(g) || g.full !== undefined || g.veg) return g;
  if (g.muro !== undefined) {
    if (house[z * W + x]) return { full: g.muro }; // dentro de la casa los muros son cubos (como en el original)
    const p = PROPS[i], arm = (d) => p[d] && p[d] !== "false" && p[d] !== "none", hh = (d) => (p[d] === "tall" ? 16 : 14), m = g.muro;
    const out = [{ b: [4, 0, 4, 12, 16, 12], m }];
    if (arm("north")) out.push({ b: [6, 0, 0, 10, hh("north"), 4], m });
    if (arm("south")) out.push({ b: [6, 0, 12, 10, hh("south"), 16], m });
    if (arm("west")) out.push({ b: [0, 0, 6, 4, hh("west"), 10], m });
    if (arm("east")) out.push({ b: [12, 0, 6, 16, hh("east"), 10], m });
    return out;
  }
  // agua: llena hasta 14/16 si no tiene agua encima (como la superficie del original)
  const arriba = at(x, y + 1, z);
  return [{ b: [0, 0, 0, 16, arriba >= 0 && SHAPE[arriba] === "water" ? 16 : 14, 16], m: g.agua }];
}

// ───────────── Rasterizar en celdas ─────────────
// Bloques que son un cubo completo de un solo material: solo su material (blockMat). Los demás bloques que tocan
// alguna caja guardan sus R³ celdas en un depósito (pool). Valor de celda = material + 1 (0 = vacía).
const NB = W * H * L;
const blockMat = new Uint16Array(NB), partIdx = new Int32Array(NB).fill(-1);
const ajustar = (a, b) => { const e0 = Math.round(a * R / 16), e1 = Math.max(e0 + 1, Math.round(b * R / 16)); return [e0, e1]; }; // nunca más delgada que una celda
const recorrerCajas = (fn) => {
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = at(x, y, z); if (i < 0 || !GEOM[i]) continue;
    const g = geomEn(i, x, y, z);
    if (Array.isArray(g)) for (const c of g) fn(x, y, z, c);
  }
};
// 1) cubos completos
for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
  const i = at(x, y, z); if (i < 0 || !GEOM[i]) continue;
  const g = geomEn(i, x, y, z);
  if (g && g.full !== undefined) blockMat[(y * L + z) * W + x] = g.full + 1;
}
// 2) bloques que tocan alguna caja (una caja puede salirse de su bloque: estandartes, carteles, puertas de valla)
let nPart = 0;
recorrerCajas((x, y, z, { b }) => {
  const [x0, x1] = ajustar(b[0], b[3]), [y0, y1] = ajustar(b[1], b[4]), [z0, z1] = ajustar(b[2], b[5]);
  for (let by = y + Math.floor(y0 / R); by <= y + Math.floor((y1 - 1) / R); by++)
    for (let bz = z + Math.floor(z0 / R); bz <= z + Math.floor((z1 - 1) / R); bz++)
      for (let bx = x + Math.floor(x0 / R); bx <= x + Math.floor((x1 - 1) / R); bx++) {
        if (bx < 0 || by < 0 || bz < 0 || bx >= W || by >= H || bz >= L) continue;
        const k = (by * L + bz) * W + bx;
        if (!blockMat[k] && partIdx[k] < 0) partIdx[k] = nPart++;
      }
});
const pool = new Uint16Array(nPart * R3);
// 3) cajas → celdas (la primera que llega a una celda se la queda; los cubos completos no se tocan)
recorrerCajas((x, y, z, { b, m }) => {
  const [x0, x1] = ajustar(b[0], b[3]), [y0, y1] = ajustar(b[1], b[4]), [z0, z1] = ajustar(b[2], b[5]);
  for (let cy = y * R + y0; cy < y * R + y1; cy++) for (let cz = z * R + z0; cz < z * R + z1; cz++) for (let cx = x * R + x0; cx < x * R + x1; cx++) {
    if (cx < 0 || cy < 0 || cz < 0 || cx >= W * R || cy >= H * R || cz >= L * R) continue;
    const pi = partIdx[((cy >> SH) * L + (cz >> SH)) * W + (cx >> SH)];
    if (pi < 0) continue;
    const o = pi * R3 + ((cy & (R - 1)) * R + (cz & (R - 1))) * R + (cx & (R - 1));
    if (!pool[o]) pool[o] = m + 1;
  }
});
const CW = W * R, CH = H * R, CL = L * R; // celdas en total por eje
const cellAt = (x, y, z) => {
  if (x < 0 || y < 0 || z < 0 || x >= CW || y >= CH || z >= CL) return 0;
  const k = ((y >> SH) * L + (z >> SH)) * W + (x >> SH), pi = partIdx[k];
  return pi < 0 ? blockMat[k] : pool[pi * R3 + ((y & (R - 1)) * R + (z & (R - 1))) * R + (x & (R - 1))];
};
// ───────────── Cuadrícula fina de la vegetación ─────────────
const RF = CONFIG.celdasPlantas, SHF = Math.log2(RF), RF3 = RF * RF * RF, KF = RF / R, SHK = Math.log2(KF);
if (!Number.isInteger(SHF) || !Number.isInteger(SHK)) throw new Error("CONFIG.celdasPlantas debe ser potencia de 2 y múltiplo de CONFIG.celdas");
const vegIdx = new Int32Array(NB).fill(-1), vegBloques = [];
// Plantas como objetos: modelo del campus (plantas.ts) para cada nombre; null = sigue en voxel fino.
// Las plantas de dos bloques se ponen una vez, desde su mitad de abajo (el modelo ya mide dos bloques).
const MODELO_PLANTA = [
  [/^(short_grass|grass|short_dry_grass)$/, "pasto"], [/^tall(_dry)?_grass$/, "pasto_alto"],
  [/^fern$/, "helecho"], [/^large_fern$/, "helecho_grande"], [/^(bush|firefly_bush)$/, "mata"], [/_sapling$/, "brote"],
  [/^dead_bush$/, "seco"], [/^rose_bush$/, "rosal"], [/^lilac$/, "lila"], [/^peony$/, "peonia"], [/^sunflower$/, "girasol"],
  [/^pitcher_plant$/, "jarra"], [/_tulip$/, "tulipan"], [/^dandelion$/, "bola"], [/^allium$/, "allium"],
  [/^torchflower$/, "antorcha"], [/^lily_of_the_valley$/, "campanilla"], [/^azure_bluet$/, "flor_peq"],
];
const tiposPlanta = [], tipoPlantaIdx = new Map(), instancias = [];
function tipoPlanta(i, x, y, z) {
  const n = NAMES[i], p = PROPS[i];
  if (p.half === "upper" && at(x, y - 1, z) >= 0 && NAMES[at(x, y - 1, z)] === n) return -1; // ya está con su mitad de abajo
  let modelo = null;
  for (const [re, m] of MODELO_PLANTA) if (re.test(n)) { modelo = m; break; }
  if (n === "sweet_berry_bush") modelo = (+p.age || 0) >= 2 ? "bayas" : "mata";
  if (!modelo && PLANT.test(n) && !/azalea/.test(n)) modelo = "flor"; // demás flores
  if (!modelo) return null;
  const petalo = colorOf(n).map(Math.round), key = modelo + "|" + petalo.join(",");
  if (!tipoPlantaIdx.has(key)) { tipoPlantaIdx.set(key, tiposPlanta.length); tiposPlanta.push({ modelo, petalo, bloque: n }); }
  return tipoPlantaIdx.get(key);
}
for (let k = 0; k < NB; k++) {
  const g = GEOM[ids[k]]; if (!g || !g.veg) continue;
  if (CONFIG.plantasObjetos) {
    const x = k % W, z = ((k / W) | 0) % L, y = (k / (W * L)) | 0, t = tipoPlanta(ids[k], x, y, z);
    if (t === -1) continue;
    if (t !== null) {
      // posición en dieciseisavos (centro del bloque con un leve corrimiento), giro, escala, tono y fase del viento
      const a = (s) => azar(x, y, z, 100 + s);
      instancias.push(Math.round((x + 0.5 + (a(0) - 0.5) * 0.4) * 16), y * 16, Math.round((z + 0.5 + (a(1) - 0.5) * 0.4) * 16),
        t, Math.floor(a(2) * 256), Math.floor(a(3) * 256), Math.floor(a(4) * 256), house[z * W + x] ? 1 : 0, Math.floor(a(5) * 256));
      continue;
    }
  }
  vegIdx[k] = vegBloques.length; vegBloques.push(k);
}
if (CONFIG.plantasObjetos) console.log(`Plantas como objetos: ${instancias.length / 9} (${tiposPlanta.length} tipos)`);
const poolF = new Uint16Array(vegBloques.length * RF3);
vegBloques.forEach((k, vi) => {
  const x = k % W, z = ((k / W) | 0) % L, y = (k / (W * L)) | 0, base = vi * RF3;
  for (const { b, m } of formaPlanta(ids[k], x, y, z)) {
    const aj = (a, c) => { const e0 = Math.max(0, Math.round(a * RF / 16)), e1 = Math.min(RF, Math.max(e0 + 1, Math.round(c * RF / 16))); return [e0, e1]; }; // dentro de su bloque
    const [x0, x1] = aj(b[0], b[3]), [y0, y1] = aj(b[1], b[4]), [z0, z1] = aj(b[2], b[5]);
    for (let cy = y0; cy < y1; cy++) for (let cz = z0; cz < z1; cz++) for (let cx = x0; cx < x1; cx++) {
      const o = base + (cy * RF + cz) * RF + cx;
      if (!poolF[o]) poolF[o] = m + 1;
    }
  }
});
const FW = W * RF, FH = H * RF, FL = L * RF;
// celda fina: la de la planta si el bloque es vegetación; si no, la celda gruesa que la contiene
const cellF = (x, y, z) => {
  if (x < 0 || y < 0 || z < 0 || x >= FW || y >= FH || z >= FL) return 0;
  const vi = vegIdx[((y >> SHF) * L + (z >> SHF)) * W + (x >> SHF)];
  return vi >= 0 ? poolF[vi * RF3 + ((y & (RF - 1)) * RF + (z & (RF - 1))) * RF + (x & (RF - 1))] : cellAt(x >> SHK, y >> SHK, z >> SHK);
};
const CLS = Uint8Array.from(MATS, (m) => m.cls);
// ¿La celda vecina (valor v) tapa una cara de clase c? Lo opaco tapa todo; el cristal tapa cristal y el agua tapa agua.
const tapa = (c, v) => v !== 0 && (CLS[v - 1] === OPACO || CLS[v - 1] === c);
console.log(`Celdas: ${R}×${R}×${R} por bloque (${nPart} bloques con forma) · vegetación ${RF}×${RF}×${RF} (${vegBloques.length} bloques) · ${MATS.length} materiales`);

// ───────────── Caras visibles y fusión por plano ─────────────
// Cada cara: [x, y, z, w, h, dir, clave] en celdas finas (1/RF de bloque). dir: 0 +X, 1 -X, 2 +Y, 3 -Y, 4 +Z, 5 -Z
// clave = material | HOUSE. El ancho va por el eje wa y el alto por ha (como espera casa.worker.ts).
// Las dos cuadrículas se fusionan por separado; las caras de la gruesa se escalan ×KF al guardarlas.
const opaque = [], glass = [], water = [];
const SALIDA = [opaque, glass, water];
const ocupados = [];
for (let k = 0; k < NB; k++) if (blockMat[k] || partIdx[k] >= 0) ocupados.push(k);
// cortes de la vista entre muros: ahí lo que cruza el corte recibe una cara de arriba con su material
const CORTES = FLOORS.map((F) => Math.round(F.cutQ * R / Q)), CORTES_F = FLOORS.map((F) => Math.round(F.cutQ * RF / Q));
const COL = new Int32Array(Math.max(FW * FL, FW * FH, FH * FL)).fill(-1);
const ejes = (d) => [d === 0 ? 1 : 0, d === 2 ? 1 : 2]; // wa, ha
// lista creciente de caras de celda: plano, a, b, clave
function listaCaras() {
  let F = new Int32Array(1 << 20), n = 0;
  return { push(P, a, b, key) { if (n * 4 + 4 > F.length) { const G = new Int32Array(F.length * 2); G.set(F); F = G; } F[n * 4] = P; F[n * 4 + 1] = a; F[n * 4 + 2] = b; F[n * 4 + 3] = key; n++; },
    get F() { return F; }, get n() { return n; } };
}
// Ordena por plano (conteo) y dentro del plano por fila y columna; luego, de cada celda aún libre, el rectángulo más
// ancho y después más alto con la misma clave. Las caras repetidas en una misma celda (tapas de corte): la primera gana.
function fusionar({ F, n: nf }, d, dir, DIM, esc) {
  const [wa, ha] = ejes(d), NP = DIM[d] + 1, cnt = new Int32Array(NP + 1);
  for (let f = 0; f < nf; f++) cnt[F[f * 4] + 1]++;
  for (let p = 0; p < NP; p++) cnt[p + 1] += cnt[p];
  const ord = new Int32Array(nf), pos = cnt.slice();
  for (let f = 0; f < nf; f++) ord[pos[F[f * 4]]++] = f;
  const AW = DIM[wa];
  let rect = 0;
  for (let p = 0; p < NP; p++) {
    const s = cnt[p], e = cnt[p + 1]; if (s === e) continue;
    const keys = new Float64Array(e - s);
    for (let t = s; t < e; t++) { const f = ord[t]; keys[t - s] = (F[f * 4 + 2] * AW + F[f * 4 + 1]) * 33554432 + (t - s); }
    keys.sort();
    const lista = new Int32Array(e - s);
    for (let t = 0; t < keys.length; t++) {
      const f = ord[s + (keys[t] % 33554432)], m = F[f * 4 + 2] * AW + F[f * 4 + 1];
      lista[t] = m;
      if (COL[m] < 0) COL[m] = F[f * 4 + 3];
    }
    for (let t = 0; t < lista.length; t++) {
      const m = lista[t], key = COL[m]; if (key < 0) continue;
      const a = m % AW, b = (m / AW) | 0;
      let w = 1; while (a + w < AW && COL[m + w] === key) w++;
      let h = 1;
      outer: for (;;) { const r = m + h * AW; if (b + h >= DIM[ha]) break; for (let i = 0; i < w; i++) if (COL[r + i] !== key) break outer; h++; }
      for (let j = 0; j < h; j++) COL.fill(-1, m + j * AW, m + j * AW + w);
      const o = [0, 0, 0]; o[d] = p * esc; o[wa] = a * esc; o[ha] = b * esc;
      SALIDA[CLS[key & 0x7fff]].push(o[0], o[1], o[2], w * esc, h * esc, dir, key);
      MATS[key & 0x7fff].n++; rect++;
    }
  }
  return rect;
}

// Caras de la cuadrícula gruesa (todo menos la vegetación)
function carasGruesas(d, sign, dir) {
  const [wa, ha] = ejes(d), lc = listaCaras(), c = [0, 0, 0], q = [0, 0, 0];
  const celda = (x, y, z, v) => {
    q[0] = x; q[1] = y; q[2] = z; q[d] += sign;
    const m = v - 1;
    if (tapa(CLS[m], cellAt(q[0], q[1], q[2]))) return;
    c[0] = x; c[1] = y; c[2] = z;
    lc.push(c[d] + (sign > 0 ? 1 : 0), c[wa], c[ha], m | (house[(z >> SH) * W + (x >> SH)] ? HOUSE : 0));
  };
  for (const k of ocupados) {
    const bx = k % W, bz = ((k / W) | 0) % L, by = (k / (W * L)) | 0, X = bx * R, Y = by * R, Z = bz * R, pi = partIdx[k];
    if (pi < 0) {
      // cubo completo: si el bloque vecino es un cubo completo que lo tapa, la cara entera se va
      const n = [bx, by, bz]; n[d] += sign;
      const inb = n[0] >= 0 && n[1] >= 0 && n[2] >= 0 && n[0] < W && n[1] < H && n[2] < L;
      const v = blockMat[k];
      if (inb) { const nk = (n[1] * L + n[2]) * W + n[0]; if (partIdx[nk] < 0 && tapa(CLS[v - 1], blockMat[nk])) continue; }
      const l = [0, 0, 0]; l[d] = sign > 0 ? R - 1 : 0;
      for (let a = 0; a < R; a++) for (let b = 0; b < R; b++) { l[wa] = a; l[ha] = b; celda(X + l[0], Y + l[1], Z + l[2], v); }
    } else {
      const base = pi * R3;
      for (let sy = 0; sy < R; sy++) for (let sz = 0; sz < R; sz++) for (let sx = 0; sx < R; sx++) {
        const v = pool[base + (sy * R + sz) * R + sx];
        if (v) celda(X + sx, Y + sy, Z + sz, v);
      }
    }
  }
  // tapas de los cortes (solo hacia arriba, solo casa y opaco)
  if (dir === 2) for (const yc of CORTES) for (let z = 0; z < CL; z++) for (let x = 0; x < CW; x++) {
    if (!house[(z >> SH) * W + (x >> SH)]) continue;
    const v = cellAt(x, yc, z); if (!v || CLS[v - 1] !== OPACO) continue;
    if (!cellAt(x, yc - 1, z)) continue; // sin nada debajo: la pieza queda entera sobre el corte y se recorta toda
    lc.push(yc, x, z, (v - 1) | HOUSE);
  }
  return lc;
}

// Caras de la cuadrícula fina (vegetación). Lo que tapa una planta se mira en la fina o, fuera de ella, en la gruesa.
function carasFinas(d, sign, dir) {
  const [wa, ha] = ejes(d), lc = listaCaras(), c = [0, 0, 0];
  vegBloques.forEach((k, vi) => {
    const bx = k % W, bz = ((k / W) | 0) % L, by = (k / (W * L)) | 0, X = bx * RF, Y = by * RF, Z = bz * RF, base = vi * RF3;
    const hf = house[bz * W + bx] ? HOUSE : 0;
    for (let sy = 0; sy < RF; sy++) for (let sz = 0; sz < RF; sz++) for (let sx = 0; sx < RF; sx++) {
      const v = pool0(base, sx, sy, sz); if (!v) continue;
      c[0] = X + sx; c[1] = Y + sy; c[2] = Z + sz; c[d] += sign;
      if (tapa(CLS[v - 1], cellF(c[0], c[1], c[2]))) continue;
      c[d] -= sign;
      lc.push(c[d] + (sign > 0 ? 1 : 0), c[wa], c[ha], (v - 1) | hf);
    }
    // tapas de los cortes
    if (dir === 2 && hf) for (const yc of CORTES_F) {
      if (yc >> SHF !== by) continue;
      for (let sz = 0; sz < RF; sz++) for (let sx = 0; sx < RF; sx++) {
        const v = pool0(base, sx, yc & (RF - 1), sz);
        if (!v || CLS[v - 1] !== OPACO || !cellF(X + sx, yc - 1, Z + sz)) continue;
        lc.push(yc, X + sx, Z + sz, (v - 1) | HOUSE);
      }
    }
  });
  return lc;
}
const pool0 = (base, sx, sy, sz) => poolF[base + (sy * RF + sz) * RF + sx];

for (let d = 0; d < 3; d++) for (const sign of [1, -1]) {
  const dir = d * 2 + (sign > 0 ? 0 : 1);
  const g = carasGruesas(d, sign, dir), rg = fusionar(g, d, dir, [CW, CH, CL], KF);
  const f = carasFinas(d, sign, dir), rf = fusionar(f, d, dir, [FW, FH, FL], 1);
  console.log(`  dir ${dir}: ${g.n} caras de celda → ${rg} rectángulos · vegetación ${f.n} → ${rf}`);
}

// ───────────── Guardar ─────────────
fs.mkdirSync(OUT, { recursive: true });
const OS = RF / Q; // cuartos → celdas finas (para las alturas del recorrido)
const u16 = (a) => { if (a.some((v) => v < 0 || v > 0xffff)) throw new Error("una cara se sale de 16 bits"); return Uint16Array.from(a); };
const levelsOut = levels.map((v) => (v === NONE ? NONE : v * OS));
const parts = [u16(opaque), u16(glass), u16(water), levelsOut, lvRoof, zone];
const raw = Buffer.concat(parts.map((p) => Buffer.from(p.buffer, p.byteOffset, p.byteLength)));
const bin = zlib.deflateRawSync(raw, { level: 9 });
// Escritura atómica: si el proceso se corta a medias queda la casa anterior, nunca un archivo vacío
const writeSafe = (name, data) => { const f = path.join(OUT, name); fs.writeFileSync(f + ".tmp", data); fs.renameSync(f + ".tmp", f); };
if (!bin.length) throw new Error("casa.bin salió vacío; no se sobrescribe la casa actual");
writeSafe("casa.bin", bin);
const meta = { format: 2, source: path.basename(SRC), size: [W, H, L], q: RF, nl: NL,
  palette: MATS.map((m) => m.rgb), materiales: MATS.map((m) => m.key),
  floors: FLOORS.map((F) => ({ name: F.name, q: F.q * OS, cutQ: F.cutQ * OS })),
  zones: ZONES,
  asientos: SEATS.map((s) => ({ ...s, h: s.h * OS })),
  muebles: FURN.map((it) => ({ kind: it.kind, m: it.model, x: it.x, z: it.z, h: it.h * OS, rot: it.rot, zone: it.zone ?? -1 })),
  counts: { opaque: opaque.length / 7, glass: glass.length / 7, water: water.length / 7 }, lengths: parts.map((p) => p.byteLength),
  house: [...house].filter(Boolean).length, walkable: [...floor].filter((v) => v !== NONE).length, indoor: [...roof].filter(Boolean).length };
// Plantas: registros de 12 bytes (x, y, z: u16 en dieciseisavos · tipo, giro, escala, tono, casa, fase: u8)
if (CONFIG.plantasObjetos) {
  const n = instancias.length / 9, buf = Buffer.alloc(n * 12);
  for (let r = 0; r < n; r++) {
    const v = instancias.slice(r * 9, r * 9 + 9), o = r * 12;
    buf.writeUInt16LE(v[0], o); buf.writeUInt16LE(v[1], o + 2); buf.writeUInt16LE(v[2], o + 4);
    for (let j = 0; j < 6; j++) buf[o + 6 + j] = v[3 + j];
  }
  writeSafe("plantas.bin", zlib.deflateRawSync(buf, { level: 9 }));
  meta.plantas = { archivo: "plantas.bin", n, registro: 12, tipos: tiposPlanta };
}
writeSafe("casa.json", JSON.stringify(meta));
console.log(`Listo: ${meta.counts.opaque} caras opacas, ${meta.counts.glass} de cristal, ${meta.counts.water} de agua · ${MATS.length} materiales · casa.bin ${(bin.length / 1048576).toFixed(2)} MB`);
if (sinForma.size) console.log("Con caja genérica (sin forma conocida):", [...sinForma.keys()].join(", "));
