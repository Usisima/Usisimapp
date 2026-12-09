// @ts-nocheck
// Núcleo de los hearthlings traído de Ukishima99 (www/js/hearthling-core.js): composición por capas,
// colores, mallas de vóxeles por hueso y animaciones. Los modelos son de referencia.
import * as THREE from "three";
import { bytesDeBase64, leerPack } from "./packBin";

// Pack reducido (solo las piezas que usan los matemáticos y las animaciones del visor), generado desde
// Ukishima99 y pasado a binario con scripts/pack-bin.mjs (fuente: extras/packs/mates-pack.json).
// Animaciones (57 por sexo; las ajusta extras/animlab/pack-mates.mjs al repertorio de viewer.ts):
//  · reposo: idle_breathe, happy_idle_breathe(_simple), idle_sway, idle_look_around, idle_count,
//    idle_warm_hands, yawn, goto_sleep_from_standing, sleeping_while_standing
//  · emociones: emote_* (applaud(_upward), browwipe, complete, concerned, count, cry, dance_handsup,
//    dance_shuffle, dance_themonkey, delighted, fistpump, foottap, laugh, proud, relieved, reservation,
//    roar, shout, toolinspection, watch(_upward), wave), promote, despair
//  · conversación: talk_* (consideration, exclamation(_irritated), generic, idontknow, listen, no,
//    no_quick, no_think, question, surprise, yes_quick, yes_think)
//  · toques: on_hit, cower, combat_1h_backhand, combat_1h_parry, combat_1h_shield_block,
//    goto_knockout(_extended), combat_goto_knockout, knockout
//  Sin andar ni correr: la página no pasea (el campus tiene su propio pack).
export const PACK_URL = `${import.meta.env.BASE_URL}mates/pack.bin`;
export const validPack = (p) => !!(p && p.format === 2 && p.sexes && p.models);

export let pack = null;
let loading = null;
// Si falla la descarga (sin red, 404) se olvida la promesa: la próxima llamada lo vuelve a intentar
export function loadPack() {
  loading ??= leerPack(PACK_URL)
    .then((p) => (pack = validPack(p) ? p : null))
    .catch((e) => { console.warn("Pack de modelos:", e); loading = null; return null; });
  return loading;
}

// ───────────── Modelos: vóxeles (ya en bytes en el pack binario; base64 en el JSON) ─────────────
const decoded = new Map();
export function modelMatrices(id) {
  if (!id) return [];
  if (!decoded.has(id)) {
    decoded.set(id, normalizePieces((pack.models[id] || []).map((m) => {
      const v = typeof m.v === "string" ? bytesDeBase64(m.v) : m.v;
      return { name: m.n, pos: m.p, v };
    })));
  }
  return decoded.get(id);
}

// Algunos modelos de mods traen piezas con nombres que el esqueleto no conoce o en el lado equivocado:
//  · «r_hand», «r_thumb», «r_finger_2»… → rightHand, rightThumb1/2, rightFinger21/22 (el segmento de
//    arriba es el 1 y el de abajo el 2, como en el cuerpo base).
//  · una pieza «rightShoulder» que en realidad está a la izquierda (o al revés) → se renombra al lado correcto.
const MID_X = 15.5; // eje de simetría de los modelos (x del hueso root)
function pieceBox(m) {
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < m.v.length; i += 6) {
    const x = m.pos[0] + m.v[i], y = m.pos[1] + m.v[i + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y;
  }
  return { cx: (x0 + x1 + 1) / 2, top: y1 };
}
function normalizePieces(list) {
  const SIDE = { r: "right", l: "left" };
  const groups = new Map();
  for (const m of list) {
    const a = m.name.match(/^([rl])_(hand|thumb|finger_(\d))$/);
    if (a) {
      const base = SIDE[a[1]] + (a[2] === "hand" ? "Hand" : a[2] === "thumb" ? "Thumb" : "Finger" + a[3]);
      if (a[2] === "hand") m.name = base;
      else { if (!groups.has(base)) groups.set(base, []); groups.get(base).push(m); }
    }
    const s = m.name.match(/^(left|right)([A-Z].*)$/);
    if (s && m.v.length) {
      const { cx } = pieceBox(m);
      if (s[1] === "right" && cx > MID_X + 3) m.name = "left" + s[2];
      else if (s[1] === "left" && cx < MID_X - 3) m.name = "right" + s[2];
    }
  }
  for (const [base, ms] of groups) {
    ms.sort((a, b) => pieceBox(b).top - pieceBox(a).top);
    ms.forEach((m, i) => (m.name = base + (i + 1)));
  }
  return list;
}

// ───────────── Estado del personaje ─────────────
// Las opciones se guardan por índice dentro de cada lista del pack.
export const BASE_PARTS = ["body", "head", "eyes", "hair", "beard", "brows"];
export const SHARED = ["hair", "beard", "brows"]; // listas universales (ambos sexos)
export const EQUIP = ["clothing", "armor", "hat", "accessory"];
const LAYER = { base: 0, clothing: 1, armor: 2, hat: 3 };
export const options = (part, sex) => (SHARED.includes(part) && pack.shared?.[part]) || pack.sexes[sex][part] || [];
export const animList = (sex) => pack.animations?.[sex] || [];

export function defaultState(sex = "male") {
  const s = { sex, skin: "white", hairColor: "brown", eye: "brown", anim: null };
  for (const p of BASE_PARTS) s[p] = 0;
  for (const e of EQUIP) s[e] = -1; // -1 = nada
  const firstOwn = (part) => Math.max(0, options(part, sex).findIndex((o) => o.model && (!o.sex || o.sex === sex)));
  s.hair = firstOwn("hair");
  if (sex === "male") s.brows = firstOwn("brows");
  return s;
}
export function clampState(s) {
  for (const p of BASE_PARTS) if (!(s[p] < options(p, s.sex).length)) s[p] = 0;
  for (const e of EQUIP) if (!(s[e] < (pack.equipment[e] || []).length)) s[e] = -1;
  if (!pack.colors.skin[s.skin]) s.skin = Object.keys(pack.colors.skin)[0];
  if (!pack.colors.hair[s.hairColor]) s.hairColor = Object.keys(pack.colors.hair)[0];
  if (!pack.colors.eye[s.eye]) s.eye = Object.keys(pack.colors.eye)[0];
  if (s.anim && !animList(s.sex).some((a) => a.name === s.anim)) s.anim = null;
  return s;
}

// Personaje aleatorio "normal": cabezas del juego base, pelo pensado para su sexo, piel humana.
export function randomState({ hatChance = 0.3, keepAnim = null } = {}) {
  const pick = (n) => Math.floor(Math.random() * n);
  const sex = Math.random() < 0.5 ? "male" : "female";
  const S = pack.sexes[sex];
  const s = defaultState(sex);
  s.anim = keepAnim;
  const baseHeads = S.head.map((o, i) => [o, i]).filter(([o]) => !o.label.includes(":")).map(([, i]) => i);
  s.head = baseHeads[pick(baseHeads.length)] ?? 0;
  const ownHair = options("hair", sex).map((o, i) => [o, i]).filter(([o]) => !o.sex || o.sex === sex).map(([, i]) => i);
  s.hair = ownHair[pick(ownHair.length)] ?? 0;
  s.beard = sex === "male" && Math.random() < 0.6 ? pick(options("beard", sex).length) : 0;
  const keys = (o) => Object.keys(o);
  s.skin = keys(pack.colors.skin).filter((k) => k !== "green")[pick(3)] || "white";
  s.hairColor = keys(pack.colors.hair)[pick(keys(pack.colors.hair).length)];
  s.eye = keys(pack.colors.eye)[pick(keys(pack.colors.eye).length)];
  s.clothing = pick((pack.equipment.clothing || []).length + 1) - 1;
  s.hat = Math.random() < hatChance ? pick((pack.equipment.hat || []).length) : -1;
  return clampState(s);
}

// Personaje descrito por NOMBRES de piezas (p. ej. los residentes fijos). Devuelve el estado y la
// lista de piezas que no se encontraron en el pack (se dejan en su valor por defecto).
export function stateFromSpec(spec) {
  const s = defaultState(spec.sex || "male");
  const missing = [];
  const find = (list, want) => {
    const label = typeof want === "string" ? want : want.label;
    const group = typeof want === "string" ? null : want.group;
    return list.findIndex((o) => o.label === label && (!group || (o.group || "").includes(group)));
  };
  for (const part of BASE_PARTS) {
    if (spec[part] === undefined) continue;
    const i = find(options(part, s.sex), spec[part]);
    if (i >= 0) s[part] = i; else missing.push(`${part}: ${spec[part].label || spec[part]}`);
  }
  for (const cat of EQUIP) {
    if (spec[cat] === undefined) continue;
    const i = find(pack.equipment[cat] || [], spec[cat]);
    if (i >= 0) s[cat] = i; else missing.push(`${cat}: ${spec[cat]}`);
  }
  for (const k of ["skin", "hairColor", "eye"]) if (spec[k]) s[k] = spec[k];
  return { state: clampState(s), missing };
}

// ───────────── Composición por capas (como el juego) ─────────────
// base (cuerpo, cabeza, pelo...) < ropa < armadura < casco.
// Una capa superior sustituye las piezas de capas inferiores con el mismo nombre de hueso
// (ej. la ropa sustituye "torso"; el casco sustituye "hat", que es el volumen del pelo).
// Los accesorios y los gorros de Frostfeast se suman encima (estos últimos ocultan el volumen del pelo).
export function compose(s) {
  let mats = [];
  for (const p of BASE_PARTS) {
    const o = options(p, s.sex)[s[p]];
    // Pieza hecha para el otro sexo → se recoloca según la diferencia entre cabezas
    const off = o?.sex && o.sex !== s.sex ? pack.anchors[s.sex].map((v, i) => v - pack.anchors[o.sex][i]) : null;
    for (const id of o?.models || [o?.model]) for (const m of modelMatrices(id)) {
      mats.push({ ...m, pos: off ? m.pos.map((v, i) => v + off[i]) : m.pos, layer: 0 });
    }
  }
  const extra = [];
  for (const e of EQUIP) {
    const item = pack.equipment[e]?.[s[e]];
    if (!item) continue;
    const id = s.sex === "female" ? (item.female || item.male) : (item.male || item.female);
    const ms = modelMatrices(id);
    if (e === "accessory") { extra.push(...ms); continue; }
    if (item.overlay) {
      mats = mats.filter((m) => !(m.layer === 0 && item.hides?.includes(m.name)));
      extra.push(...ms);
      continue;
    }
    const L = LAYER[item.layer] ?? 1;
    const names = new Set(ms.map((m) => m.name));
    mats = mats.filter((m) => m.layer >= L || !names.has(m.name));
    for (const m of ms) mats.push({ ...m, layer: L });
  }
  const all = mats.concat(extra.map((m) => ({ ...m, layer: 9 })));
  // Guantes: las prendas de invierno traen el primer tramo de cada dedo (el guante) y la punta de piel viene
  // del cuerpo base. Al doblar los dedos se encimaban y asomaba la piel → la punta toma el color del guante.
  const glove = new Map();
  for (const m of all) {
    const k = m.layer > 0 && m.name.match(/^(left|right)(Finger\d|Thumb)1$/);
    if (k && m.v?.length) glove.set(k[1] + k[2], [m.v[3], m.v[4], m.v[5]]);
  }
  return all.map((m) => {
    const k = m.layer === 0 && m.name.match(/^(left|right)(Finger\d|Thumb)2$/);
    const c = k && glove.get(k[1] + k[2]);
    if (!c) return m;
    const v = Array.from(m.v);
    for (let i = 0; i < v.length; i += 6) { v[i + 3] = c[0]; v[i + 4] = c[1]; v[i + 5] = c[2]; }
    return { ...m, v };
  });
}

// ───────────── Colores: color original → etiqueta → color elegido ─────────────
const hex = (r, g, b) => "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase();
// Pelo de color libre (s.hairHex): de un color base salen los tres tonos que usan los modelos
function hairTones(base) {
  const c = new THREE.Color(base), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const tone = (l, sat = hsl.s) => "#" + new THREE.Color().setHSL(hsl.h, Math.min(1, sat), Math.max(0, Math.min(1, l))).getHexString();
  return {
    "stonehearth:hair:hilight": tone(hsl.l + (1 - hsl.l) * 0.28, hsl.s * 0.95),
    "stonehearth:hair:midtone": tone(hsl.l),
    "stonehearth:hair:shadows": tone(hsl.l * 0.7, hsl.s * 1.05),
  };
}
function recolor(s) {
  const table = new Map();
  const hair = s.hairHex ? hairTones(s.hairHex) : null;
  for (const [src, tag] of Object.entries(pack.colorMap)) {
    const kind = tag.split(":")[1]; // skin | hair | eye
    const sel = kind === "skin" ? s.skin : kind === "hair" ? s.hairColor : s.eye;
    const to = (kind === "hair" && hair?.[tag]) || pack.colors[kind]?.[sel]?.[tag];
    if (to) table.set(src, to);
  }
  return table;
}

// ───────────── Mallas de vóxeles: una por hueso, solo caras visibles ─────────────
const FACES = [
  { d: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], shade: 0.82 },
  { d: [-1, 0, 0], c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], shade: 0.82 },
  { d: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0 },
  { d: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.55 },
  { d: [0, 0, 1], c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], shade: 0.9 },
  { d: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], shade: 0.9 },
];
const key = (x, y, z) => ((x + 128) & 255) | (((y + 128) & 255) << 8) | (((z + 128) & 255) << 16);
// Pieza → hueso del esqueleto ("hat" = volumen del pelo/casco, va con la cabeza). Si el esqueleto no tiene
// ese hueso (p. ej. el de mujer no tiene cejas), la pieza va con el hueso padre más cercano que sí exista.
export function boneOf(name, skel) {
  if (skel[name]) return name;
  if (name === "hat" || /^head/.test(name)) return "head";
  for (let b = name, i = 0; i < 8; i++) {
    const p = parentOf(b);
    if (p === b) break;
    if (skel[p]) return p;
    b = p;
  }
  return "root";
}

const FACE_PART = /^(eye|eyeBrow)[LR]$/;
// Tono de la ropa de cada personaje: { shift (grados), sMul, lMul } sobre las partes con color de las
// prendas (los grises y blancos se quedan). Permite desde girar el color hasta oscurecerla del todo.
export function toneColor(r, g, b, t) {
  const c = new THREE.Color(r / 255, g / 255, b / 255), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.s < 0.12) return [r, g, b];
  c.setHSL((hsl.h + (t.shift || 0) / 360 + 1) % 1, Math.min(1, hsl.s * (t.sMul ?? 1)), Math.min(0.95, hsl.l * (t.lMul ?? 1)));
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}
// Color dominante de la ropa (sin piel, pelo ni ojos): tono medio del grupo de vóxeles con color más grande
export function outfitColor(s) {
  const bins = new Array(24).fill(0).map(() => ({ n: 0, r: 0, g: 0, b: 0 }));
  const hsl = { h: 0, s: 0, l: 0 }, c = new THREE.Color();
  for (const m of compose(s)) {
    if (!(m.layer > 0)) continue;
    for (let i = 0; i < m.v.length; i += 6) {
      let r = m.v[i + 3], g = m.v[i + 4], b = m.v[i + 5];
      if (pack.colorMap[hex(r, g, b)]) continue;
      if (s.outfitTone) [r, g, b] = toneColor(r, g, b, s.outfitTone);
      c.setRGB(r / 255, g / 255, b / 255).getHSL(hsl);
      if (hsl.s < 0.18 || hsl.l < 0.12 || hsl.l > 0.9) continue;
      const k = Math.floor(hsl.h * 24) % 24, w = hsl.s;
      bins[k].n += w; bins[k].r += r * w; bins[k].g += g * w; bins[k].b += b * w;
    }
  }
  let best = bins[0], bi = 0;
  bins.forEach((x, i) => { const n = x.n + bins[(i + 23) % 24].n * 0.5 + bins[(i + 1) % 24].n * 0.5; if (n > best.n + bins[(bi + 23) % 24].n * 0.5 + bins[(bi + 1) % 24].n * 0.5) { best = x; bi = i; } });
  if (!best.n) return null;
  const rgb = [best.r / best.n, best.g / best.n, best.b / best.n].map(Math.round);
  c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255).getHSL(hsl);
  return { rgb, h: hsl.h * 360, s: hsl.s, l: hsl.l };
}

export function buildBoneGeometries(s) {
  const colorTable = recolor(s), skel = pack.skeletons[s.sex];
  const vox = new Map(); // key → [x,y,z,r,g,b,bone]
  const tone = s.outfitTone; // tono de la ropa elegido para el personaje
  const skinCount = new Map(); // colores de piel (según el pack) → cuántos vóxeles los usan
  for (const m of compose(s)) {
    const [px, py, pz] = m.pos, v = m.v, bone = boneOf(m.name, skel);
    for (let i = 0; i < v.length; i += 6) {
      const x = px + v[i], y = py + v[i + 1], z = pz + v[i + 2];
      let r = v[i + 3], g = v[i + 4], b = v[i + 5];
      const src = hex(r, g, b), to = colorTable.get(src);
      if (to) { const n = parseInt(to.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
      else if (tone && m.layer > 0) [r, g, b] = toneColor(r, g, b, tone); // color propio de la ropa
      if (pack.colorMap[src]?.split(":")[1] === "skin") { const k = (r << 16) | (g << 8) | b; skinCount.set(k, (skinCount.get(k) || 0) + 1); }
      vox.set(key(x, y, z), [x, y, z, r, g, b, bone]);
    }
  }
  // Detrás de ojos y cejas (uno o dos vóxeles más adentro) la cabeza trae pintado el ojo en oscuro.
  // Las animaciones mueven o encogen ojos y cejas (parpadeo, emociones) y eso asomaba como un hueco
  // negro: se repinta con el color de piel principal del personaje.
  let skin = -1, most = 0;
  for (const [k, n] of skinCount) if (n > most) { most = n; skin = k; }
  if (skin >= 0) {
    for (const vv of vox.values()) {
      if (!FACE_PART.test(vv[6])) continue;
      const [x, y, z] = vv;
      for (let dz = 1; dz <= 2; dz++) {
        const back = vox.get(key(x, y, z + dz));
        if (!back || FACE_PART.test(back[6])) continue;
        back[3] = skin >> 16; back[4] = (skin >> 8) & 255; back[5] = skin & 255;
        break;
      }
    }
  }
  const byBone = new Map();
  const c = new THREE.Color();
  for (const [x, y, z, r, g, b, bone] of vox.values()) {
    if (!byBone.has(bone)) byBone.set(bone, { pos: [], col: [], idx: [] });
    const G = byBone.get(bone);
    // Ojos y cejas un poco hacia el frente (z menor): al animarse se meten en el flequillo, que está en el
    // mismo plano, y las caras coplanares parpadeaban; así siempre se dibujan por delante.
    const front = FACE_PART.test(bone) ? -0.08 : 0;
    for (const f of FACES) {
      // Solo se ocultan caras pegadas a vóxeles del mismo hueso (al animar se separan)
      if (vox.get(key(x + f.d[0], y + f.d[1], z + f.d[2]))?.[6] === bone) continue;
      const base = G.pos.length / 3;
      c.setRGB(r / 255 * f.shade, g / 255 * f.shade, b / 255 * f.shade, THREE.SRGBColorSpace);
      for (const [cx, cy, cz] of f.c) { G.pos.push(x + cx, y + cy, z + cz + front); G.col.push(c.r, c.g, c.b); }
      G.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return [...byBone].map(([bone, G]) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(G.pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(G.col, 3));
    geo.setIndex(G.idx);
    geo.computeVertexNormals();
    return { bone, geo };
  });
}

export const voxelMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// Luces del visor y de las fotos (extras/fotos), las mismas en los dos para que se vean igual.
// Con Lambert cada luz aporta intensidad/π: así la cara de frente queda algo por encima de su color
// tal cual (≈ 1,25) y los lados y la parte de abajo más oscuros para que se lea el volumen.
// Antes el frente se quedaba en ≈ 0,6 y los modelos se veían apagados.
export function addLights(scene) {
  scene.add(new THREE.AmbientLight(0xffffff, 1.35));
  scene.add(new THREE.HemisphereLight(0xffffff, 0x808080, 1.8));
  const key = new THREE.DirectionalLight(0xffffff, 1.75); // desde la cámara, algo arriba
  key.position.set(-24, 40, -84);
  scene.add(key);
  const back = new THREE.DirectionalLight(0xffffff, 0.5); // contraluz: la espalda al girarlo
  back.position.set(30, 30, 60);
  scene.add(back);
}

// Personaje completo: UNA sola malla con esqueleto (SkinnedMesh). Cada vóxel pertenece a un hueso
// (skinIndex) y la GPU lo mueve con la matriz de ese hueso → 1 llamada de dibujo por personaje
// en vez de una por hueso. Los huesos guardan directamente la matriz calculada por boneMatrix().
export function buildCharacter(s, material = voxelMaterial) {
  const parts = buildBoneGeometries(s);
  let nv = 0;
  for (const { geo } of parts) nv += geo.attributes.position.count;
  const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
  const skinIndex = new Uint16Array(nv * 4), skinWeight = new Float32Array(nv * 4);
  const idx = [];
  let base = 0;
  parts.forEach(({ geo }, bi) => {
    const n = geo.attributes.position.count;
    pos.set(geo.attributes.position.array, base * 3);
    col.set(geo.attributes.color.array, base * 3);
    nor.set(geo.attributes.normal.array, base * 3);
    for (let v = 0; v < n; v++) { skinIndex[(base + v) * 4] = bi; skinWeight[(base + v) * 4] = 1; }
    for (const k of geo.index.array) idx.push(k + base);
    base += n;
    geo.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  geo.setIndex(idx);

  const bones = parts.map(({ bone }) => { const b = new THREE.Bone(); b.name = bone; b.matrixAutoUpdate = false; return b; });
  const mesh = new THREE.SkinnedMesh(geo, material);
  for (const b of bones) mesh.add(b);
  mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  mesh.frustumCulled = false; // la caja de la pose de reposo no sirve al animar

  const g = new THREE.Group();
  g.add(mesh);
  g.userData = { sex: s.sex, mesh, bones };
  poseCharacter(g, null, 0);
  return g;
}
export function disposeCharacter(g) {
  const { mesh } = g.userData;
  if (mesh) { mesh.geometry.dispose(); mesh.skeleton.dispose(); }
  g.clear();
}

// ───────────── Animaciones ─────────────
// Espacio del esqueleto: Z arriba; (x,y,z)esqueleto = (x,z,y)qb. Por frame y hueso:
// v' = pos + R·S·(v − reposo), en espacio de modelo relativo a "root" (sin jerarquía).
export const FPS = 30;
const SWAP = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1); // y↔z
const animCache = new Map();
function decodeAnim(a) {
  if (animCache.has(a)) return animCache.get(a);
  // Pack binario: ya es un Int16Array; pack en JSON o animación suelta (extras/animlab): base64
  const d = typeof a.d === "string" ? new Int16Array(bytesDeBase64(a.d).buffer) : a.d;
  const bones = {};
  let o = 0;
  for (const [name, constant] of a.bones) { bones[name] = { o, constant }; o += (constant ? 1 : a.frames) * a.per; }
  const r = { name: a.name, d, bones, per: a.per, frames: a.frames, step: a.step || 1, duration: ((a.total || a.frames) - 1) / FPS };
  animCache.set(a, r);
  return r;
}
// Añade una animación cargada aparte (public/anims) a la lista de su sexo
export function registerAnim(sex, a) {
  const list = (pack.animations[sex] ||= []);
  if (!list.some((x) => x.name === a.name)) list.push(a);
}
// Animación decodificada por nombre (o null si no existe para ese sexo)
export function getAnim(sex, name) {
  const a = name && animList(sex).find((x) => x.name === name);
  return a ? decodeAnim(a) : null;
}
const _p = new THREE.Vector3(), _p2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _s = new THREE.Vector3(), _s2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _t = new THREE.Matrix4();
function readTrack(A, b, f, P, Q, S) {
  const i = b.o + (b.constant ? 0 : f) * A.per, d = A.d;
  P.set(d[i] / 100, d[i + 1] / 100, d[i + 2] / 100);
  Q.set(d[i + 4] / 32767, d[i + 5] / 32767, d[i + 6] / 32767, d[i + 3] / 32767).normalize(); // w,x,y,z → x,y,z,w
  if (A.per === 10) S.set(d[i + 7] / 1000, d[i + 8] / 1000, d[i + 9] / 1000); else S.set(1, 1, 1);
}
// Jerarquía aproximada: si una animación no trae pista para un hueso (p. ej. ojos o dedos del pie),
// el hueso se mueve rígidamente con su padre en vez de quedarse flotando en la pose de reposo.
const PARENT = {
  eyeL: "head", eyeR: "head", eyeBrowL: "head", eyeBrowR: "head", head: "torso",
  leftToe: "leftFoot", rightToe: "rightFoot", leftFoot: "pelvis", rightFoot: "pelvis",
  leftHand: "leftArm", rightHand: "rightArm", leftArm: "leftShoulder", rightArm: "rightShoulder",
  leftShoulder: "torso", rightShoulder: "torso", torso: "pelvis", pelvis: "bodyPosition", bodyPosition: "root",
  mainHand: "rightHand", offHand: "leftHand", carry: "torso", ATTOVERCOG: "head",
};
const parentOf = (bone) => PARENT[bone] || bone.replace(/^(left|right)(Finger|Thumb)\d+$/, "$1Hand");
function trackedBone(bone, A) {
  let b = bone;
  for (let i = 0; A && !A.bones[b] && i < 8; i++) { const p = parentOf(b); if (p === b) break; b = p; }
  return A?.bones[b] ? b : bone;
}
// Matriz del hueso en coordenadas three (qb) para el instante t (s); sin animación = reposo.
export function boneMatrix(out, bone, skel, A, t) {
  bone = trackedBone(bone, A);
  const rest = skel[bone] || skel.root, root = skel.root;
  const b = A?.bones[bone];
  if (!b) { _p.set(rest[0] - root[0], rest[1] - root[1], rest[2] - root[2]); _q.identity(); _s.set(1, 1, 1); }
  else {
    const ft = Math.min((t * FPS) / A.step, A.frames - 1), f0 = Math.floor(ft), f1 = Math.min(f0 + 1, A.frames - 1), k = ft - f0;
    readTrack(A, b, f0, _p, _q, _s);
    if (k > 0 && !b.constant) { readTrack(A, b, f1, _p2, _q2, _s2); _p.lerp(_p2, k); _q.slerp(_q2, k); _s.lerp(_s2, k); }
  }
  _m.compose(_p, _q, _s).multiply(_t.makeTranslation(-rest[0], -rest[1], -rest[2]));
  return out.copy(SWAP).multiply(_m).multiply(SWAP);
}
// Dónde queda el pivote de un hueso (coordenadas three) en el instante t de la animación A.
const _pm = new THREE.Matrix4();
export function pivotAt(out, sex, bone, A, t) {
  const skel = pack.skeletons[sex], rest = skel[bone] || skel.root;
  return out.set(rest[0], rest[2], rest[1]).applyMatrix4(boneMatrix(_pm, bone, skel, A, t));
}
// Coloca cada malla del personaje según la animación A en el instante t.
export function poseCharacter(g, A, t) {
  const skel = pack.skeletons[g.userData.sex];
  for (const b of g.userData.bones) { boneMatrix(b.matrix, b.name, skel, A, t); b.matrixWorldNeedsUpdate = true; }
}

// Fundido entre dos animaciones: w = 0 → pose de A, w = 1 → pose de B.
// Se interpola por hueso la rotación (esférica), la escala y la POSICIÓN DE SU PIVOTE, y la traslación
// se reconstruye a partir de eso. Interpolar la traslación de las matrices tal cual hacía que, cuando
// una animación trae pista para un hueso (p. ej. los dedos) y la otra no (lo mueve con la mano), el
// hueso describiera un arco enorme y apareciera «de la nada» camino de la mano.
const _ma = new THREE.Matrix4(), _mb = new THREE.Matrix4();
const _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _sa = new THREE.Vector3(), _sb = new THREE.Vector3();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const _piv = new THREE.Vector3(), _rp = new THREE.Vector3(), _dump = new THREE.Vector3(), _zero = new THREE.Vector3();
export function poseCharacterBlend(g, A, tA, B, tB, w) {
  if (w >= 1) return poseCharacter(g, B, tB);
  const skel = pack.skeletons[g.userData.sex];
  for (const b of g.userData.bones) {
    const rest = skel[b.name] || skel.root;
    _piv.set(rest[0], rest[2], rest[1]); // pivote del hueso en las coordenadas de los vóxeles (y↔z)
    boneMatrix(_ma, b.name, skel, A, tA); boneMatrix(_mb, b.name, skel, B, tB);
    _pa.copy(_piv).applyMatrix4(_ma); _pb.copy(_piv).applyMatrix4(_mb);
    _ma.decompose(_dump, _qa, _sa); _mb.decompose(_dump, _qb, _sb);
    b.matrix.compose(_zero, _qa.slerp(_qb, w), _sa.lerp(_sb, w));
    _rp.copy(_piv).applyMatrix4(b.matrix);
    b.matrix.setPosition(_pa.lerp(_pb, w).sub(_rp));
    b.matrixWorldNeedsUpdate = true;
  }
}
