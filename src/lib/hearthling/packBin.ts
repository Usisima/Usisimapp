// Lectura de los packs de hearthlings (modelos y animaciones) en el formato binario que genera
// scripts/pack-bin.mjs:
//
//   «UPK1» · uint32 LE: largo de la cabecera · cabecera JSON · relleno hasta múltiplo de 8 · datos
//
// La cabecera es el pack de siempre con cada `v` (vóxeles) y `d` (pistas de animación) cambiados por
// [desplazamiento, bytes]; aquí se vuelven vistas sobre el mismo ArrayBuffer (sin copiar ni pasar por
// base64). Lo usan src/lib/hearthling/core.ts (matemáticos) y src/pages/campus/hearthling.ts.
// También acepta el pack en JSON con base64 (el completo de Ukishima99 que usa extras/fotos).

type Ref = [number, number];
interface PackCrudo {
  models?: Record<string, { v: string | Ref | Uint8Array }[]>;
  animations?: Record<string, { d: string | Ref | Int16Array }[]>;
}

export function decodificarPack(buf: ArrayBuffer): unknown {
  const u8 = new Uint8Array(buf);
  const texto = new TextDecoder();
  if (u8[0] === 0x7b) return JSON.parse(texto.decode(u8)); // «{»: pack en JSON
  if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'UPK1') throw new Error('Pack de modelos con formato desconocido');
  const n = new DataView(buf).getUint32(4, true);
  const pack = JSON.parse(texto.decode(u8.subarray(8, 8 + n))) as PackCrudo;
  const base = 8 + n + ((8 - ((8 + n) % 8)) % 8);
  for (const list of Object.values(pack.models ?? {})) {
    for (const m of list) { const [o, len] = m.v as Ref; m.v = new Uint8Array(buf, base + o, len); }
  }
  for (const list of Object.values(pack.animations ?? {})) {
    for (const a of list) { const [o, len] = a.d as Ref; a.d = new Int16Array(buf, base + o, len >> 1); }
  }
  return pack;
}

export async function leerPack(url: string): Promise<unknown> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url.split('/').pop()}: HTTP ${r.status}`);
  return decodificarPack(await r.arrayBuffer());
}

/** base64 → bytes (packs en JSON y animaciones sueltas de extras/animlab). */
export function bytesDeBase64(b64: string): Uint8Array {
  const bin = atob(b64), v = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) v[i] = bin.charCodeAt(i);
  return v;
}
