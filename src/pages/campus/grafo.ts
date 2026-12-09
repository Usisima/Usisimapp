// Grafo social del campus: cuánto se quieren (o se soportan) cada par de matemáticos.
// Sale de las `relaciones` de mates.ts (solo las que tienen id; las de solo nombre se ignoran) y se
// hace simétrico: si A lista a B como «maestro», B ve a A como «alumno»; «rival» y «colega» valen
// para los dos. A eso se suma una afinidad suave por áreas compartidas y épocas cercanas.
// Se calcula una vez al montar el campus (≈ 113² pares, unos milisegundos) y luego solo se consulta.
import type { Mate, TipoRelacion } from '../../data/mates';

/** Peso de cada tipo de relación en la afinidad (se suman y se acota a −1 … +1). */
const PESO: Record<TipoRelacion, number> = {
  familia: 1, colega: 0.7, maestro: 0.6, alumno: 0.6, influencia: 0.3, legado: 0.3, rival: -1.4,
};
const RIVAL_TOPE = -0.5;                     // afinidad máxima de un par de rivales
const AREA_PASO = 0.07, AREA_MAX = 0.21;      // por cada palabra de área compartida (sin relación directa)
const EPOCA_CERCA = 60, EPOCA_LEJOS = 160;    // años entre sus vidas para sumar afinidad de época
const EPOCA_CERCA_PESO = 0.12, EPOCA_LEJOS_PESO = 0.05;
const PALABRAS_VACIAS = new Set(['teoria', 'matematica', 'matematicas', 'otras', 'sobre', 'entre']);

/** Lazo dominante de un par (para elegir actividades y describirlas). */
export const Lazo = { Ninguno: 0, Afin: 1, Influencia: 2, Colega: 3, Ensena: 4, Aprende: 5, Familia: 6, Rival: 7 } as const;
export type Lazo = (typeof Lazo)[keyof typeof Lazo];

export interface Grafo {
  n: number;
  /** Índice de un matemático por id (−1 si no está). */
  idx(id: string): number;
  /** Afinidad del par (simétrica), −1 … +1. */
  afin(i: number, j: number): number;
  /** Lazo dominante visto desde i (Ensena: i le enseña a j). */
  lazo(i: number, j: number): Lazo;
  /** Índices con afinidad ≥ umbral (o ≤ umbral si es negativo), del más cercano al menos. */
  cercanos(i: number, umbral: number): number[];
}

const fold = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Año central de su vida («1777 – 1855», «c. 287 – 212 a. C.»); NaN si no se puede leer. */
export function anioMedio(vida: string): number {
  const [a = '', b = ''] = vida.split('–');
  const na = Number(a.match(/\d+/)?.[0]), nb = Number(b.match(/\d+/)?.[0]);
  const bcB = /a\. C\./.test(b), bcA = /a\. C\./.test(a) || bcB;
  const ya = na ? (bcA ? -na : na) : NaN, yb = nb ? (bcB ? -nb : nb) : NaN;
  if (Number.isFinite(ya) && Number.isFinite(yb)) return (ya + yb) / 2;
  return Number.isFinite(ya) ? ya : yb;
}
const palabrasArea = (area: string) =>
  new Set(fold(area).split(/[^a-zñ]+/).filter((w) => w.length >= 5 && !PALABRAS_VACIAS.has(w)));

export function construirGrafo(mates: Mate[]): Grafo {
  const n = mates.length;
  const porId = new Map(mates.map((m, i) => [m.id, i]));
  const suma = new Float32Array(n * n), conRel = new Uint8Array(n * n), lazo = new Uint8Array(n * n);
  const marcar = (i: number, j: number, l: Lazo) => {
    // prioridad: rival > familia > enseñanza > colega > influencia
    const k = i * n + j, cur = lazo[k] as Lazo;
    const rango = (x: Lazo) => (x === Lazo.Rival ? 9 : x === Lazo.Familia ? 8 : x === Lazo.Ensena || x === Lazo.Aprende ? 7 : x);
    if (rango(l) > rango(cur)) lazo[k] = l;
  };
  for (let i = 0; i < n; i++) {
    const vistos = new Set<number>();
    for (const r of mates[i].relaciones ?? []) {
      const j = r.id ? porId.get(r.id) : undefined;
      if (j === undefined || j === i || vistos.has(j)) continue; // sin id (solo nombre) o repetida: se ignora
      vistos.add(j);
      let w = 0;
      for (const t of r.tipos) w += PESO[t] ?? 0;
      if (r.tipos.includes('rival')) w = Math.min(w, RIVAL_TOPE); // la rivalidad manda (aunque sean hermanos)
      // la misma relación vista desde los dos lados no cuenta doble: se queda la más fuerte en valor absoluto
      for (const [a, b] of [[i, j], [j, i]]) {
        const k = a * n + b;
        if (!conRel[k] || Math.abs(w) > Math.abs(suma[k])) suma[k] = w;
        conRel[k] = 1;
      }
      for (const t of r.tipos) {
        if (t === 'rival') { marcar(i, j, Lazo.Rival); marcar(j, i, Lazo.Rival); }
        else if (t === 'familia') { marcar(i, j, Lazo.Familia); marcar(j, i, Lazo.Familia); }
        else if (t === 'colega') { marcar(i, j, Lazo.Colega); marcar(j, i, Lazo.Colega); }
        else if (t === 'maestro') { marcar(j, i, Lazo.Ensena); marcar(i, j, Lazo.Aprende); }  // j fue maestro de i
        else if (t === 'alumno') { marcar(i, j, Lazo.Ensena); marcar(j, i, Lazo.Aprende); }   // j fue alumno de i
        else { marcar(i, j, Lazo.Influencia); marcar(j, i, Lazo.Influencia); }
      }
    }
  }
  // Afinidad suave: áreas compartidas y época cercana (solo para pares sin relación escrita)
  const areas = mates.map((m) => palabrasArea(m.area || ''));
  const anios = mates.map((m) => anioMedio(m.vida || ''));
  const afin = new Float32Array(n * n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const k = i * n + j, k2 = j * n + i;
    let v: number;
    if (conRel[k]) v = Math.max(-1, Math.min(1, suma[k]));
    else {
      let comun = 0;
      for (const w of areas[i]) if (areas[j].has(w)) comun++;
      v = Math.min(AREA_MAX, comun * AREA_PASO);
      const d = Math.abs(anios[i] - anios[j]);
      if (d <= EPOCA_CERCA) v += EPOCA_CERCA_PESO; else if (d <= EPOCA_LEJOS) v += EPOCA_LEJOS_PESO;
      if (v > 0.12) { if (!lazo[k]) lazo[k] = Lazo.Afin; if (!lazo[k2]) lazo[k2] = Lazo.Afin; }
    }
    afin[k] = afin[k2] = v;
  }
  const cache = new Map<string, number[]>();
  return {
    n,
    idx: (id) => porId.get(id) ?? -1,
    afin: (i, j) => (i < 0 || j < 0 ? 0 : afin[i * n + j]),
    lazo: (i, j) => (i < 0 || j < 0 ? Lazo.Ninguno : (lazo[i * n + j] as Lazo)),
    cercanos(i, umbral) {
      const key = `${i}:${umbral}`;
      let r = cache.get(key);
      if (!r) {
        r = [];
        for (let j = 0; j < n; j++) if (j !== i && (umbral >= 0 ? afin[i * n + j] >= umbral : afin[i * n + j] <= umbral)) r.push(j);
        r.sort((a, b) => (umbral >= 0 ? afin[i * n + b] - afin[i * n + a] : afin[i * n + a] - afin[i * n + b]));
        cache.set(key, r);
      }
      return r;
    },
  };
}
