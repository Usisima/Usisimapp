import { useSyncExternalStore } from 'react';
import { materiaById } from './materias';

// Calendario del semestre: fechas de inicio y fin, tareas y exámenes pendientes (ligados o no a
// una materia) y el horario semanal de clases. Todo en localStorage; los datos viejos o dañados se
// limpian al leer (se completan campos y se descartan solo las entradas inservibles).

export type TipoPendiente = 'tarea' | 'examen';
export interface Pendiente {
  id: string; tipo: TipoPendiente; titulo: string;
  fecha?: string; // AAAA-MM-DD
  hora?: string;  // HH:MM
  materiaId?: string; nota?: string; hecha: boolean;
  lugar?: string; // aula o lugar (sobre todo de los exámenes)
}
/** Clase del horario. dia: 0 = lunes … 6 = domingo. */
export interface Clase { id: string; materiaId?: string; nombre?: string; dia: number; inicio: string; fin: string; lugar?: string }
export interface SemestreFechas { inicio: string; fin: string }
export interface Calendario { semestre: SemestreFechas; pendientes: Pendiente[]; clases: Clase[] }

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'] as const;
export const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const;

// ── Fechas como texto AAAA-MM-DD (hora local, sin husos) ──
const p2 = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hoyIso = () => iso(new Date());
export function deIso(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
const esFecha = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(deIso(x).getTime());
const esHora = (x: unknown): x is string => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const DIA_MS = 86400000;
/** Días de a hasta b (fechas AAAA-MM-DD): positivo si b es después. */
export const diasEntre = (a: string, b: string) => Math.round((deIso(b).getTime() - deIso(a).getTime()) / DIA_MS);
/** «8 de diciembre» / «lunes 8 de diciembre». */
export const fechaLarga = (s: string, conDia = false) => {
  const d = deIso(s);
  const dia = conDia ? `${DIAS[(d.getDay() + 6) % 7].toLowerCase()} ` : '';
  return `${dia}${d.getDate()} de ${MESES[d.getMonth()]}`;
};
export const fechaCorta = (s: string) => { const d = deIso(s); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };

/** Semestre que se propone sin datos: enero–junio o agosto–diciembre, el que va o el siguiente. */
function semestrePorDefecto(hoy = new Date()): SemestreFechas {
  const y = hoy.getFullYear();
  return hoy.getMonth() <= 5 ? { inicio: `${y}-01-26`, fin: `${y}-06-05` } : { inicio: `${y}-08-10`, fin: `${y}-12-11` };
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ── Lectura tolerante ──
type Crudo = Record<string, unknown>;
const esObj = (x: unknown): x is Crudo => !!x && typeof x === 'object' && !Array.isArray(x);
const lista = (x: unknown): Crudo[] => (Array.isArray(x) ? x.filter(esObj) : []);
const txt = (x: unknown) => (typeof x === 'string' ? x : '');
const idDe = (x: Crudo) => (typeof x.id === 'string' && x.id ? x.id : uid());
const materia = (x: unknown): { materiaId?: string } => (typeof x === 'string' && materiaById(x) ? { materiaId: x } : {});
const opt = <K extends string>(k: K, v: string) => (v ? { [k]: v } as Record<K, string> : {});

function normalizar(raw: unknown): Calendario {
  const r = esObj(raw) ? raw : {};
  const s = esObj(r.semestre) ? r.semestre : {};
  const def = semestrePorDefecto();
  let semestre: SemestreFechas = { inicio: esFecha(s.inicio) ? s.inicio : def.inicio, fin: esFecha(s.fin) ? s.fin : def.fin };
  if (diasEntre(semestre.inicio, semestre.fin) < 1) semestre = def;
  return {
    semestre,
    pendientes: lista(r.pendientes).filter((p) => txt(p.titulo).trim()).map((p) => ({
      id: idDe(p), tipo: p.tipo === 'examen' ? 'examen' as const : 'tarea' as const, titulo: txt(p.titulo),
      ...(esFecha(p.fecha) ? { fecha: p.fecha } : {}),
      ...(esHora(p.hora) ? { hora: p.hora } : {}),
      ...materia(p.materiaId), ...opt('nota', txt(p.nota)), ...opt('lugar', txt(p.lugar).trim().slice(0, 60)),
      hecha: !!p.hecha,
    })),
    clases: lista(r.clases).flatMap((c) => {
      const dia = Number(c.dia);
      if (!Number.isInteger(dia) || dia < 0 || dia > 6 || !esHora(c.inicio) || !esHora(c.fin)) return [];
      const m = materia(c.materiaId), nombre = txt(c.nombre).trim();
      if (!m.materiaId && !nombre) return [];
      return [{ id: idDe(c), dia, inicio: c.inicio, fin: c.fin, ...m, ...opt('nombre', nombre), ...opt('lugar', txt(c.lugar).trim()) }];
    }),
  };
}

const KEY = 'usisima:calendario';
let valor: Calendario = (() => {
  try { return normalizar(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return normalizar(null); }
})();
const subs = new Set<() => void>();
function set(v: Calendario) {
  valor = v;
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin espacio: queda en memoria */ }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export const calendarioActual = () => valor;
export const useCalendario = () => useSyncExternalStore(subscribe, calendarioActual);

export function setSemestre(s: SemestreFechas) {
  if (!esFecha(s.inicio) || !esFecha(s.fin) || diasEntre(s.inicio, s.fin) < 1) return false;
  set({ ...valor, semestre: s });
  return true;
}

/** Guarda una tarea o examen (nuevo si su id no está). */
export function guardarPendiente(p: Pendiente) {
  const limpio = normalizar({ pendientes: [p] }).pendientes[0];
  if (!limpio) return;
  const i = valor.pendientes.findIndex((x) => x.id === p.id);
  const pendientes = i < 0 ? [...valor.pendientes, limpio] : valor.pendientes.map((x, k) => (k === i ? limpio : x));
  set({ ...valor, pendientes });
}
export const togglePendiente = (id: string) =>
  set({ ...valor, pendientes: valor.pendientes.map((p) => (p.id === id ? { ...p, hecha: !p.hecha } : p)) });
export const borrarPendiente = (id: string) => set({ ...valor, pendientes: valor.pendientes.filter((p) => p.id !== id) });

export function guardarClase(c: Clase) {
  const limpia = normalizar({ clases: [c] }).clases[0];
  if (!limpia) return;
  const i = valor.clases.findIndex((x) => x.id === c.id);
  set({ ...valor, clases: i < 0 ? [...valor.clases, limpia] : valor.clases.map((x, k) => (k === i ? limpia : x)) });
}
export const borrarClase = (id: string) => set({ ...valor, clases: valor.clases.filter((c) => c.id !== id) });

/** Pendientes ordenados: primero los que tienen fecha (la más cercana primero, con hora), luego los sin fecha. */
export function ordenarPendientes(l: Pendiente[]) {
  const k = (p: Pendiente) => (p.fecha ? `${p.fecha} ${p.hora ?? '99:99'}` : '9999');
  return [...l].sort((a, b) => k(a).localeCompare(k(b)));
}

/** Avance del semestre hoy: porcentaje transcurrido (0–100), días que faltan y si ya empezó o terminó. */
export function avanceSemestre(s: SemestreFechas, hoy = hoyIso()) {
  const total = Math.max(1, diasEntre(s.inicio, s.fin));
  const pasados = diasEntre(s.inicio, hoy);
  const restantes = Math.max(0, diasEntre(hoy, s.fin));
  return {
    pct: Math.min(100, Math.max(0, Math.round((pasados / total) * 100))),
    restantes, total, antes: pasados < 0, falta: Math.max(0, -pasados), termino: diasEntre(hoy, s.fin) < 0,
  };
}

/** Nombre que se muestra de una clase: el de su materia o el que se escribió. */
export const nombreClase = (c: Clase) => (c.materiaId && materiaById(c.materiaId)?.name) || c.nombre || 'Clase';
