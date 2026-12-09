// Clasificación y colores de los bloques de Minecraft, para el conversor de la casa del campus (convertir-casa.mjs).
// Copia de Ukishima99/scripts/bloques.mjs (allí también la usa su editor del campus); aquí solo se añadió el
// export de los colores de las piezas (VERDE, LLAMA, MADERA, HIERRO, BARRO).

export const nameOf = (s) => s.replace("minecraft:", "").split("[")[0];
export const propsOf = (s) => Object.fromEntries(((s.match(/\[(.*)\]/) || [])[1] || "").split(",").filter(Boolean).map((p) => p.split("=")));
export const SKIP = /^(air|cave_air|void_air|light|barrier|structure_void|short_grass|tall_grass|grass|pitcher_crop|potted_.*|flower_pot|.*torch|lantern|soul_lantern|.*candle|.*_sign|.*_hanging_sign|.*banner|.*_button|lever|.*pressure_plate|tripwire.*|.*rail|redstone.*|snow|vine|cave_vines.*|weeping_vines.*|twisting_vines.*|sea_pickle|.*coral_fan|.*coral_wall_fan|.*coral|small_dripleaf|big_dripleaf.*|lily_pad|.*_head|.*_skull|.*wall_head|.*wall_skull|end_rod|.*lightning_rod|.*chain|daylight_detector|.*trapdoor|.*_door|.*fence_gate|scaffolding|cake|bell|turtle_egg|decorated_pot|hopper|brewing_stand|campfire|soul_campfire|kelp|kelp_plant|seagrass|tall_seagrass|bamboo|cobweb|moss_carpet|glow_lichen|spore_blossom|hanging_roots|pointed_dripstone|amethyst_cluster|.*_bud|heavy_core|item_frame|painting|ladder|comparator|repeater|observer|tripwire_hook|end_portal_frame|frogspawn|sculk_vein|sugar_cane|cactus_flower|leaf_litter|wildflowers|pink_petals|short_dry_grass|tall_dry_grass)$/;
// Plantas que se dibujan como matas (y no se pisan)
export const PLANT = /^(fern|large_fern|dead_bush|dandelion|poppy|blue_orchid|allium|azure_bluet|.*_tulip|oxeye_daisy|cornflower|lily_of_the_valley|torchflower|pitcher_plant|sunflower|lilac|rose_bush|peony|wither_rose|.*_sapling|sweet_berry_bush|azalea|flowering_azalea|bush|firefly_bush)$/;
export const PLANT_BIG = /^(large_fern|lilac|rose_bush|peony|sunflower|pitcher_plant|sweet_berry_bush|azalea|flowering_azalea|bush|firefly_bush)$/;
export const PLANT_COLOR = { fern: [78, 128, 46], large_fern: [72, 120, 42], dead_bush: [140, 105, 60], dandelion: [246, 214, 52], poppy: [196, 36, 30],
  blue_orchid: [42, 160, 214], allium: [176, 112, 214], azure_bluet: [214, 222, 232], red_tulip: [200, 44, 36], orange_tulip: [236, 128, 40],
  white_tulip: [232, 234, 228], pink_tulip: [236, 160, 196], oxeye_daisy: [232, 232, 214], cornflower: [72, 104, 206], lily_of_the_valley: [226, 232, 220],
  torchflower: [232, 120, 44], pitcher_plant: [96, 142, 176], sunflower: [246, 200, 40], lilac: [196, 150, 206], rose_bush: [150, 46, 44],
  peony: [228, 170, 200], wither_rose: [40, 36, 30], sweet_berry_bush: [56, 98, 44], azalea: [96, 132, 52], flowering_azalea: [150, 118, 150],
  bush: [80, 120, 46], firefly_bush: [70, 104, 50] };
export const PASSABLE = (n) => SKIP.test(n) || /carpet$/.test(n) || n === "water"; // no estorban al caminar (el agua no se pisa)
export function shapeOf(n, p) {
  if (SKIP.test(n)) return "skip";
  if (PLANT.test(n)) return "plant";
  if (/_wall$/.test(n)) return "wallX"; // muro: cubo completo dentro de la casa, forma delgada fuera (troncos, balaustradas)
  if (n === "water" || n === "bubble_column") return "water";
  if (n === "lava") return "lava";
  if (/(^|_)glass$/.test(n) || n === "tinted_glass") return "glass";
  if (/glass_pane$/.test(n)) return "pane";
  if (n === "iron_bars") return "bars";
  if (/_slab$/.test(n)) return p.type === "double" ? "full" : p.type === "top" ? "slabT" : "slabB";
  if (/carpet$/.test(n)) return "carpet";
  if (/_fence$/.test(n)) return "fence";
  return "full"; // escaleras, hojas y el resto: cubo completo
}

// ───────────── Colores (promedio aproximado de la textura de cada bloque) ─────────────
export const DYE = { white: [234, 236, 237], orange: [240, 118, 19], magenta: [189, 68, 179], light_blue: [58, 175, 217], yellow: [248, 197, 39], lime: [112, 185, 25], pink: [237, 141, 172], gray: [62, 68, 71], light_gray: [142, 142, 134], cyan: [21, 137, 145], purple: [121, 42, 172], blue: [53, 57, 157], brown: [114, 71, 40], green: [84, 109, 27], red: [161, 39, 34], black: [20, 21, 25] };
export const TERRA = { white: [209, 178, 161], orange: [161, 83, 37], magenta: [149, 88, 108], light_blue: [113, 108, 137], yellow: [186, 133, 35], lime: [103, 117, 52], pink: [161, 78, 78], gray: [57, 42, 35], light_gray: [135, 106, 97], cyan: [86, 91, 91], purple: [118, 70, 86], blue: [74, 59, 91], brown: [77, 51, 35], green: [76, 83, 42], red: [143, 61, 46], black: [37, 22, 16] };
export const WOOD = { oak: [162, 130, 78], spruce: [114, 84, 48], birch: [192, 175, 121], jungle: [160, 115, 80], acacia: [168, 90, 50], dark_oak: [66, 43, 20], mangrove: [117, 54, 48], cherry: [226, 178, 172], bamboo: [193, 173, 80], crimson: [101, 48, 70], warped: [43, 104, 99], pale_oak: [228, 217, 213] };
export const LOG = { oak: [109, 85, 50], spruce: [58, 37, 16], birch: [216, 215, 210], jungle: [85, 67, 25], acacia: [103, 96, 86], dark_oak: [60, 46, 26], mangrove: [84, 66, 42], cherry: [54, 33, 44], crimson: [92, 25, 29], warped: [58, 58, 77], bamboo: [127, 143, 52], pale_oak: [87, 77, 75] };
export const EXACT = {
  grass_block: [109, 153, 48], dirt: [134, 96, 67], coarse_dirt: [119, 85, 59], rooted_dirt: [144, 103, 76], podzol: [91, 63, 24], mud: [60, 57, 60], packed_mud: [142, 106, 79], mud_bricks: [137, 103, 79], clay: [160, 166, 179],
  sand: [219, 207, 163], red_sand: [190, 102, 33], suspicious_sand: [217, 204, 159], gravel: [131, 127, 126], sandstone: [216, 203, 155], smooth_sandstone: [223, 214, 170], cut_sandstone: [217, 206, 159], chiseled_sandstone: [216, 202, 154],
  stone: [125, 125, 125], smooth_stone: [158, 158, 158], cobblestone: [127, 127, 127], andesite: [136, 136, 136], polished_andesite: [132, 134, 133], diorite: [188, 188, 188], polished_diorite: [192, 193, 194], granite: [149, 103, 85], polished_granite: [154, 106, 89], calcite: [223, 224, 220], tuff: [108, 109, 102], polished_tuff: [97, 104, 99], tuff_bricks: [98, 103, 95], chiseled_tuff: [89, 93, 87], chiseled_tuff_bricks: [98, 102, 96],
  deepslate: [80, 80, 82], cobbled_deepslate: [77, 77, 80], polished_deepslate: [72, 72, 73], deepslate_bricks: [70, 70, 71], deepslate_tiles: [54, 54, 55], chiseled_deepslate: [54, 54, 54], dripstone_block: [134, 107, 92],
  quartz_block: [235, 229, 222], smooth_quartz: [235, 229, 222], quartz_pillar: [235, 230, 224], chiseled_quartz_block: [231, 226, 218], quartz_bricks: [234, 229, 221], bone_block: [229, 225, 207],
  bricks: [150, 97, 83], nether_bricks: [44, 21, 26], red_nether_bricks: [69, 7, 9], chiseled_nether_bricks: [47, 23, 28], netherrack: [97, 38, 38], nether_wart_block: [114, 2, 2], blackstone: [42, 36, 41], polished_blackstone: [53, 48, 56], polished_blackstone_bricks: [48, 42, 49], chiseled_polished_blackstone: [53, 48, 56],
  prismarine: [99, 156, 151], prismarine_bricks: [99, 171, 158], dark_prismarine: [51, 91, 75], sea_lantern: [172, 199, 190], ochre_froglight: [250, 245, 206], verdant_froglight: [229, 244, 228], pearlescent_froglight: [245, 240, 239], glowstone: [171, 131, 84], shroomlight: [240, 146, 70],
  moss_block: [89, 109, 45], azalea_leaves: [90, 115, 44], flowering_azalea_leaves: [100, 111, 61], oak_leaves: [77, 106, 40], birch_leaves: [107, 141, 70], spruce_leaves: [55, 85, 55], jungle_leaves: [70, 120, 30], acacia_leaves: [90, 115, 30], dark_oak_leaves: [60, 90, 30], mangrove_leaves: [95, 120, 45], cherry_leaves: [229, 172, 194],
  mushroom_stem: [203, 196, 185], brown_mushroom_block: [149, 111, 81], red_mushroom_block: [200, 46, 45],
  iron_block: [220, 220, 220], gold_block: [246, 208, 61], raw_gold_block: [221, 169, 46], netherite_block: [66, 61, 63], lapis_block: [31, 67, 140], copper_block: [192, 107, 79], lodestone: [147, 149, 152], honeycomb_block: [229, 148, 29], dried_kelp_block: [50, 58, 38],
  blue_ice: [116, 167, 253], packed_ice: [141, 180, 250], ice: [145, 183, 253], snow_block: [249, 254, 254], beehive: [180, 146, 90], bookshelf: [117, 94, 59], chiseled_bookshelf: [125, 98, 62], barrel: [134, 100, 58], chest: [162, 115, 40], trapped_chest: [162, 115, 40], ender_chest: [35, 50, 52], composter: [117, 72, 33],
  smithing_table: [57, 58, 70], blast_furnace: [108, 107, 108], furnace: [110, 110, 110], smoker: [107, 96, 82], loom: [142, 119, 91], crafting_table: [119, 90, 55], cauldron: [74, 73, 74], anvil: [68, 68, 68], shulker_box: [139, 96, 139], yellow_shulker_box: [248, 188, 29], pink_shulker_box: [230, 121, 157],
  purpur_block: [169, 125, 169], end_stone: [219, 222, 158], obsidian: [15, 10, 24], water: [60, 110, 200], lava: [207, 92, 20], dead_brain_coral_block: [124, 117, 114], dead_fire_coral_block: [131, 123, 119], brain_coral_block: [207, 91, 159], muddy_mangrove_roots: [70, 58, 45], iron_bars: [136, 139, 135],
};
export function colorOf(n) {
  if (EXACT[n]) return EXACT[n];
  if (PLANT_COLOR[n]) return PLANT_COLOR[n];
  if (/_sapling$/.test(n)) return [82, 124, 50];
  const base = n.replace(/^waxed_/, "").replace(/_(stairs|slab|wall|fence|carpet|stained_glass_pane|stained_glass|pane)$/, "");
  if (EXACT[base]) return EXACT[base];
  let m;
  if ((m = base.match(/^(.*)_(concrete_powder)$/)) && DYE[m[1]]) return DYE[m[1]].map((v) => Math.min(255, v * 0.9 + 25));
  if ((m = base.match(/^(.*)_concrete$/)) && DYE[m[1]]) return DYE[m[1]];
  if ((m = base.match(/^(.*)_glazed_terracotta$/)) && DYE[m[1]]) return DYE[m[1]].map((v) => v * 0.85 + 20);
  if ((m = base.match(/^(.*)_terracotta$/)) && TERRA[m[1]]) return TERRA[m[1]];
  if (base === "terracotta") return [152, 94, 67];
  if ((m = base.match(/^(.*)_wool$/)) && DYE[m[1]]) return DYE[m[1]];
  if ((m = n.match(/^(.*)_(stained_glass|stained_glass_pane|carpet)$/)) && DYE[m[1]]) return DYE[m[1]];
  if (/glass/.test(n)) return [200, 220, 225];
  // cobre según su oxidación
  if (/copper|cut_copper/.test(base)) return /oxidized/.test(base) ? [82, 162, 132] : /weathered/.test(base) ? [108, 153, 110] : /exposed/.test(base) ? [161, 125, 103] : [192, 107, 79];
  for (const [w, c] of Object.entries(WOOD)) {
    if (base.includes(w)) {
      if (/stripped/.test(base) && /(log|wood|stem|hyphae)/.test(base)) return WOOD[w].map((v) => v * 0.95);
      if (/(log|_wood|stem|hyphae)$/.test(base)) return LOG[w];
      if (/mosaic|block/.test(base)) return c.map((v) => v * 0.95);
      return c; // tablones, escaleras, losas, vallas…
    }
  }
  if (/brick/.test(base)) return [140, 95, 80];
  if (/deepslate/.test(base)) return [70, 70, 72];
  if (/sandstone/.test(base)) return [216, 203, 155];
  if (/quartz/.test(base)) return [235, 229, 222];
  if (/stone|cobble/.test(base)) return [125, 125, 125];
  return [150, 150, 150];
}

// ───────────── Formas de las piezas (trampillas, puertas, cadenas, faroles…) ─────────────
// cajasDe(nombre, props) → [{ b: [x0,y0,z0,x1,y1,z1] en dieciseisavos de bloque, rgb?, tr? }] o null si es un cubo
// u otra forma ya conocida (losas, vallas…). Los modelos se escriben mirando al norte y se giran según "facing".
const OPUESTO = { north: "south", south: "north", east: "west", west: "east" };
const HORARIO = { north: "east", east: "south", south: "west", west: "north" };
function girar([x0, y0, z0, x1, y1, z1], facing) {
  const r = (x, z) => facing === "east" ? [16 - z, x] : facing === "south" ? [16 - x, 16 - z] : facing === "west" ? [z, 16 - x] : [x, z];
  const [ax, az] = r(x0, z0), [bx, bz] = r(x1, z1);
  return [Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz)];
}
const eje = (axis, g) => axis === "x" ? [0, 8 - g, 8 - g, 16, 8 + g, 8 + g] : axis === "z" ? [8 - g, 8 - g, 0, 8 + g, 8 + g, 16] : [8 - g, 0, 8 - g, 8 + g, 16, 8 + g];
export const VERDE = [86, 130, 48], LLAMA = [255, 196, 90], MADERA = [120, 90, 52], HIERRO = [62, 64, 70], BARRO = [152, 88, 62];
const dyeOf = (n) => { for (const k of Object.keys(DYE).sort((a, b) => b.length - a.length)) if (n.startsWith(k + "_")) return DYE[k]; return null; };

export function cajasDe(n, p) {
  const f = p.facing in OPUESTO ? p.facing : "north";
  const G = (b, extra = {}) => ({ b: girar(b, f), ...extra });
  if (/_stairs$/.test(n)) {
    return p.half === "top" ? [{ b: [0, 8, 0, 16, 16, 16] }, G([0, 0, 0, 16, 8, 8])] : [{ b: [0, 0, 0, 16, 8, 16] }, G([0, 8, 0, 16, 16, 8])];
  }
  if (/trapdoor$/.test(n)) {
    if (p.open === "true") return [G([0, 0, 13, 16, 16, 16])];
    return [{ b: p.half === "top" ? [0, 13, 0, 16, 16, 16] : [0, 0, 0, 16, 3, 16] }];
  }
  if (/_door$/.test(n)) {
    if (p.open !== "true") return [G([0, 0, 13, 16, 16, 16])];
    return [{ b: girar([0, 0, 13, 16, 16, 16], p.hinge === "right" ? HORARIO[OPUESTO[f]] : HORARIO[f]) }];
  }
  if (/fence_gate$/.test(n)) {
    const y = p.in_wall === "true" ? -3 : 0, out = [G([0, 5 + y, 7, 2, 16 + y, 9]), G([14, 5 + y, 7, 16, 16 + y, 9])];
    if (p.open === "true") out.push(G([0, 6 + y, 9, 2, 15 + y, 16]), G([14, 6 + y, 9, 16, 15 + y, 16]));
    else out.push(G([2, 6 + y, 7, 14, 9 + y, 9]), G([2, 12 + y, 7, 14, 15 + y, 9]));
    return out;
  }
  if (/(^|_)chain$/.test(n)) return [{ b: eje(p.axis || "y", 1.5), rgb: HIERRO }];
  if (/lantern$/.test(n)) {
    const glow = n.startsWith("soul") ? [120, 210, 230] : LLAMA;
    return p.hanging === "true" ? [{ b: [5, 1, 5, 11, 8, 11], rgb: glow }, { b: [6, 8, 6, 10, 10, 10], rgb: HIERRO }, { b: [7.5, 10, 7.5, 8.5, 16, 8.5], rgb: HIERRO }]
      : [{ b: [5, 0, 5, 11, 7, 11], rgb: glow }, { b: [6, 7, 6, 10, 9, 10], rgb: HIERRO }];
  }
  if (/wall_torch$/.test(n)) return [G([7, 3, 12, 9, 12, 16], { rgb: MADERA }), G([7, 12, 11, 9, 14, 13], { rgb: LLAMA })];
  if (/torch$/.test(n)) return [{ b: [7, 0, 7, 9, 9, 9], rgb: MADERA }, { b: [7, 9, 7, 9, 11, 9], rgb: LLAMA }];
  if (/wall_hanging_sign$/.test(n)) return [G([1, 0, 7, 15, 10, 9]), G([0, 14, 6, 16, 16, 10])];
  if (/hanging_sign$/.test(n)) return [{ b: +p.rotation % 8 === 4 ? [7, 0, 1, 9, 10, 15] : [1, 0, 7, 15, 10, 9] }];
  if (/wall_sign$/.test(n)) return [G([0, 4.5, 14, 16, 12.5, 16])];
  if (/_sign$/.test(n)) { const r = +p.rotation % 8; return [{ b: [7.5, 0, 7.5, 8.5, 9, 8.5] }, { b: r === 4 ? [7, 9, 0, 9, 17, 16] : [0, 9, 7, 16, 17, 9] }]; }
  if (n === "ladder") return [G([0, 0, 15, 16, 16, 16])];
  if (/_button$/.test(n) || n === "lever") {
    const face = p.face || "wall", s = n === "lever" ? [5, 0, 4, 11, 3, 12] : [5, 0, 6, 11, 2, 10];
    if (face === "floor") return [{ b: s }];
    if (face === "ceiling") return [{ b: [s[0], 16 - s[4], s[2], s[3], 16, s[5]] }];
    return [G([5, 6, 14, 11, 10, 16])];
  }
  if (/(end_rod|lightning_rod)$/.test(n)) return [{ b: eje(p.facing === "up" || p.facing === "down" || !p.facing ? "y" : p.facing === "east" || p.facing === "west" ? "x" : "z", 1) }];
  if (/rail$/.test(n)) return [{ b: [0, 0, 0, 16, 1, 16], rgb: HIERRO }];
  if (/pressure_plate$/.test(n)) return [{ b: [1, 0, 1, 15, 1, 15] }];
  if (/candle$/.test(n)) return [{ b: [7, 0, 7, 9, 6, 9], rgb: dyeOf(n) || [230, 220, 190] }, { b: [7.5, 6, 7.5, 8.5, 7, 8.5], rgb: LLAMA }];
  if (n === "cake") return [{ b: [1, 0, 1, 15, 8, 15], rgb: [235, 225, 215] }];
  if (n === "flower_pot" || /^potted_/.test(n)) return [{ b: [5, 0, 5, 11, 6, 11], rgb: BARRO }, ...(n === "flower_pot" ? [] : [{ b: [6, 6, 6, 10, 12, 10], rgb: VERDE }])];
  if (/wall_banner$/.test(n)) return [G([1, -14, 15, 15, 14, 16], { rgb: dyeOf(n) })];
  if (/banner$/.test(n)) return [{ b: [7.5, 0, 7.5, 8.5, 28, 8.5], rgb: MADERA }, { b: +p.rotation % 8 === 4 ? [7.5, 4, 1, 8.5, 28, 15] : [1, 4, 7.5, 15, 28, 8.5], rgb: dyeOf(n) }];
  if (/^(short_grass|tall_grass|grass|short_dry_grass|tall_dry_grass|bush|firefly_bush)$/.test(n)) return [{ b: [3, 0, 3, 13, p.half === "lower" ? 16 : 10, 13], rgb: n.includes("dry") ? [170, 150, 90] : VERDE }];
  if (n === "bamboo" || n === "sugar_cane") return [{ b: [6, 0, 6, 10, 16, 10], rgb: n === "bamboo" ? [110, 150, 50] : [140, 190, 90] }];
  if (n === "snow") return [{ b: [0, 0, 0, 16, 2 * (+p.layers || 1), 16], rgb: [245, 250, 252] }];
  if (/campfire$/.test(n)) return [{ b: [0, 0, 0, 16, 4, 16], rgb: MADERA }, { b: [4, 4, 4, 12, 9, 12], rgb: n.startsWith("soul") ? [120, 210, 230] : LLAMA }];
  if (n === "bell") return [{ b: [4, 4, 4, 12, 13, 12], rgb: [230, 190, 60] }];
  if (n === "lily_pad") return [{ b: [1, 0, 1, 15, 1, 15], rgb: [60, 120, 40] }];
  if (/(_head|_skull)$/.test(n)) return [{ b: /wall_/.test(n) ? girar([4, 4, 8, 12, 12, 16], f) : [4, 0, 4, 12, 8, 12] }];
  if (n === "vine" || n === "glow_lichen") {
    const out = []; for (const s of ["north", "south", "east", "west"]) if (p[s] === "true") out.push({ b: girar([0, 0, 0, 16, 16, 1], s), rgb: VERDE });
    if (p.up === "true") out.push({ b: [0, 15, 0, 16, 16, 16], rgb: VERDE });
    return out.length ? out : [{ b: [0, 0, 15, 16, 16, 16], rgb: VERDE }];
  }
  if (n === "cobweb") return [{ b: [2, 2, 2, 14, 14, 14], rgb: [225, 225, 230], tr: true }];
  return null;
}
