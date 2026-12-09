// Ajusta las animaciones del pack de los matemáticos (extras/packs/mates-pack.json) al repertorio del
// visor (src/lib/hearthling/viewer.ts): quita las que ya no usa y añade otras desde anims/<sexo>/.
// Después hay que pasarlo a binario (lo que lee la app):
//   node extras/animlab/pack-mates.mjs
//   node scripts/pack-bin.mjs extras/packs/mates-pack.json public/mates/pack.bin --mates src/data/matematicos.json
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const PACK = join(aqui, '../packs/mates-pack.json');

/** Andar y correr (el visor no pasea) y golpes que ya no se usan */
const QUITAR = ['walk', 'run', 'happy_run', 'patrol_walk', 'happy_patrol_walk', 'undead_walk', 'combat_1h_forehand', 'combat_2h_attack'];
/** Sobresalto, encogerse, alegría, desánimo, sorpresa y dormirse de pie */
const ANADIR = ['on_hit', 'cower', 'emote_delighted', 'despair', 'talk_surprise', 'goto_sleep_from_standing', 'sleeping_while_standing'];

const pack = JSON.parse(readFileSync(PACK, 'utf8'));
for (const sexo of Object.keys(pack.animations)) {
  let l = pack.animations[sexo].filter((a) => !QUITAR.includes(a.name));
  for (const n of ANADIR) {
    if (l.some((a) => a.name === n)) continue;
    l.push(JSON.parse(readFileSync(join(aqui, 'anims', sexo, `${n}.json`), 'utf8')));
  }
  pack.animations[sexo] = l.sort((a, b) => a.name.localeCompare(b.name));
  console.log(sexo, l.length, 'animaciones');
}
writeFileSync(PACK, JSON.stringify(pack));
