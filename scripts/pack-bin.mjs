// Convierte un pack de hearthlings en JSON (base64 dentro) al formato binario que lee la app
// (src/lib/hearthling/packBin.ts):
//
//   «UPK1» · uint32 LE: largo de la cabecera · cabecera JSON (UTF-8) · relleno hasta múltiplo de 8 · datos
//
// La cabecera es el mismo pack con cada `v` de los modelos y cada `d` de las animaciones cambiados
// por [desplazamiento, bytes] dentro de los datos (alineados a 8; los iguales se guardan una vez).
// Así la app no decodifica base64 ni lee 6 MB de JSON: los vóxeles y las pistas quedan como vistas
// (Uint8Array, Int16Array) sobre el mismo ArrayBuffer.
//
// Uso:
//   node scripts/pack-bin.mjs <pack.json> <salida.bin> [--mates src/data/matematicos.json]
// Con --mates se quedan solo los modelos que usan los estados de los matemáticos (las listas de
// piezas no cambian: los índices de `state` siguen valiendo; las piezas sin usar quedan sin modelo).
import { readFileSync, writeFileSync } from 'node:fs';

const [entrada, salida, ...resto] = process.argv.slice(2);
if (!entrada || !salida) {
  console.error('Uso: node scripts/pack-bin.mjs <pack.json> <salida.bin> [--mates matematicos.json]');
  process.exit(1);
}
const pack = JSON.parse(readFileSync(entrada, 'utf8'));
const iMates = resto.indexOf('--mates');

if (iMates >= 0) {
  const mates = JSON.parse(readFileSync(resto[iMates + 1], 'utf8'));
  const SHARED = ['hair', 'beard', 'brows'], BASE = ['body', 'head', 'eyes', ...SHARED], EQUIP = ['clothing', 'armor', 'hat', 'accessory'];
  const options = (part, sex) => (SHARED.includes(part) && pack.shared?.[part]) || pack.sexes[sex][part] || [];
  const usados = new Set();
  for (const { state: s } of mates) {
    // Como compose() y defaultState() de core.ts
    for (const part of BASE) {
      const o = options(part, s.sex)[s[part] ?? 0];
      for (const id of o?.models || [o?.model]) if (id) usados.add(id);
    }
    for (const e of EQUIP) {
      const it = pack.equipment[e]?.[s[e]];
      if (!it) continue;
      usados.add(s.sex === 'female' ? (it.female || it.male) : (it.male || it.female));
    }
  }
  // El primer pelo y cejas propios de cada sexo (defaultState) también, por si un estado no los trae
  for (const sex of Object.keys(pack.sexes)) for (const part of ['hair', 'brows']) {
    const o = options(part, sex).find((x) => x.model && (!x.sex || x.sex === sex));
    if (o) usados.add(o.model);
  }
  const antes = Object.keys(pack.models).length;
  for (const id of Object.keys(pack.models)) if (!usados.has(id)) delete pack.models[id];
  const faltan = [...usados].filter((id) => !pack.models[id]);
  console.log(`Modelos: ${Object.keys(pack.models).length} de ${antes}` + (faltan.length ? ` (faltan en el pack: ${faltan.join(', ')})` : ''));
}

const trozos = [];
const vistos = new Map(); // base64 → [desplazamiento, bytes]
let largo = 0;
function guardar(b64) {
  if (vistos.has(b64)) return vistos.get(b64);
  const buf = Buffer.from(b64, 'base64');
  const ref = [largo, buf.length];
  trozos.push(buf);
  largo += buf.length;
  const pad = (8 - (largo % 8)) % 8;
  if (pad) { trozos.push(Buffer.alloc(pad)); largo += pad; }
  vistos.set(b64, ref);
  return ref;
}
for (const list of Object.values(pack.models)) for (const m of list) m.v = guardar(m.v);
for (const list of Object.values(pack.animations || {})) for (const a of list) a.d = guardar(a.d);
pack.bin = 1;

const cabecera = Buffer.from(JSON.stringify(pack), 'utf8');
const inicio = 8 + cabecera.length, relleno = (8 - (inicio % 8)) % 8;
const pre = Buffer.alloc(8);
pre.write('UPK1', 0, 'latin1');
pre.writeUInt32LE(cabecera.length, 4);
const out = Buffer.concat([pre, cabecera, Buffer.alloc(relleno), ...trozos]);
writeFileSync(salida, out);
console.log(`${salida}: ${(out.length / 1024).toFixed(0)} KB (cabecera ${(cabecera.length / 1024).toFixed(0)} KB, datos ${(largo / 1024).toFixed(0)} KB)`);
