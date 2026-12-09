// Lector mínimo de NBT (formato binario de Minecraft) para schematics .schem (Sponge, gzip).
import zlib from "node:zlib";

export function readNBT(buf) {
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf);
  let o = 0;
  const u8 = () => buf[o++], i16 = () => { const v = buf.readInt16BE(o); o += 2; return v; };
  const i32 = () => { const v = buf.readInt32BE(o); o += 4; return v; };
  const i64 = () => { const v = buf.readBigInt64BE(o); o += 8; return v; };
  const str = () => { const n = buf.readUInt16BE(o); o += 2; const s = buf.toString("utf8", o, o + n); o += n; return s; };
  function payload(t) {
    switch (t) {
      case 1: { const v = buf.readInt8(o); o += 1; return v; }
      case 2: return i16();
      case 3: return i32();
      case 4: return i64();
      case 5: { const v = buf.readFloatBE(o); o += 4; return v; }
      case 6: { const v = buf.readDoubleBE(o); o += 8; return v; }
      case 7: { const n = i32(); const v = buf.subarray(o, o + n); o += n; return v; }        // byte array
      case 8: return str();
      case 9: { const et = u8(), n = i32(), a = []; for (let k = 0; k < n; k++) a.push(payload(et)); return a; }
      case 10: { const obj = {}; for (;;) { const tt = u8(); if (tt === 0) break; const name = str(); obj[name] = payload(tt); } return obj; }
      case 11: { const n = i32(), a = new Int32Array(n); for (let k = 0; k < n; k++) a[k] = i32(); return a; }
      case 12: { const n = i32(), a = []; for (let k = 0; k < n; k++) a.push(i64()); return a; }
      default: throw new Error("etiqueta NBT desconocida " + t);
    }
  }
  const t = u8(); const name = str();
  return { name, value: payload(t) };
}

// Índices de bloque guardados como varints (BlockData de Sponge v2/v3)
export function readVarints(bytes, count) {
  const out = new Int32Array(count);
  let o = 0;
  for (let k = 0; k < count; k++) {
    let v = 0, shift = 0, b;
    do { b = bytes[o++] & 0xff; v |= (b & 0x7f) << shift; shift += 7; } while (b & 0x80);
    out[k] = v;
  }
  return out;
}
