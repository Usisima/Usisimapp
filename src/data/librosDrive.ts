import { useSyncExternalStore } from 'react';
import { libro, type Libro } from './libros';
import { LIBROS_EXTRA } from './libros/extra';
import { portadaPdf, type PdfFuente } from '../lib/pdf';
import { borrarDescargado, pesoDescargado, vinculadosAhora, vincularPdf } from '../lib/pdfStore';
import { CarpetaError, idDeCarpeta, leerCarpeta, type AvanceLectura, type PdfEnCarpeta } from '../lib/driveCarpeta';
import { emparejar } from '../lib/emparejar';

// «Libros de Drive»: cada persona vincula en su teléfono la carpeta pública de Drive que le
// compartieron, y sus PDF se emparejan con los libros de la bibliografía. La app no trae ningún
// enlace ni PDF de serie. Aquí se guarda la carpeta, los vínculos (libro → archivo de Drive) y la
// fecha de la última sincronización. Los PDF se bajan la primera vez que se abren y se guardan en
// IndexedDB con la clave drive:<id> (pdfStore): si un archivo ya estaba descargado (por ejemplo, de
// una versión anterior de la app con los PDF de serie), se reutiliza sin volver a bajarlo.

export interface Vinculo { drive: string; nombre: string; manual?: true }
export interface EstadoDrive {
  carpeta: { id: string; titulo: string } | null;
  /** libro → su PDF en la carpeta */
  libros: Record<string, Vinculo>;
  /** todos los PDF encontrados en la última sincronización */
  archivos: PdfEnCarpeta[];
  /** archivo de Drive → libro sugerido (coincidencias dudosas o segundo PDF de un libro) */
  sugeridos: Record<string, string>;
  /** archivos que se dejaron sin vincular a propósito (no se vuelven a emparejar solos) */
  descartados: string[];
  sync: number;
  /** la última lectura no fue completa (subcarpetas que fallaron, límites) */
  aviso: string | null;
}

const KEY = 'usisima:libros-drive';
const VACIO: EstadoDrive = { carpeta: null, libros: {}, archivos: [], sugeridos: {}, descartados: [], sync: 0, aviso: null };

// ── Lectura validada: datos viejos o dañados se descartan pieza a pieza ──
const esTexto = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? x as Record<string, unknown> : {});
function leer(): EstadoDrive {
  try {
    const v = obj(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
    const c = obj(v.carpeta);
    if (!esTexto(c.id)) return VACIO;
    const libros: Record<string, Vinculo> = {};
    for (const [k, x] of Object.entries(obj(v.libros))) {
      const l = obj(x);
      if (esTexto(l.drive)) libros[k] = { drive: l.drive, nombre: typeof l.nombre === 'string' ? l.nombre : '', ...(l.manual === true ? { manual: true as const } : {}) };
    }
    const archivos = (Array.isArray(v.archivos) ? v.archivos : []).map(obj)
      .filter((a) => esTexto(a.id) && typeof a.nombre === 'string')
      .map((a) => ({ id: a.id as string, nombre: a.nombre as string, ruta: typeof a.ruta === 'string' ? a.ruta : '' }));
    const sugeridos: Record<string, string> = {};
    for (const [k, x] of Object.entries(obj(v.sugeridos))) if (esTexto(x)) sugeridos[k] = x;
    return {
      carpeta: { id: c.id, titulo: typeof c.titulo === 'string' ? c.titulo : '' },
      libros, archivos, sugeridos,
      descartados: Array.isArray(v.descartados) ? v.descartados.filter(esTexto) : [],
      sync: typeof v.sync === 'number' && Number.isFinite(v.sync) ? v.sync : 0,
      aviso: typeof v.aviso === 'string' ? v.aviso : null,
    };
  } catch { return VACIO; }
}

// ── Almacén: lo guardado más el estado de la lectura en curso (este no se guarda) ──
export interface Lectura { avance: AvanceLectura | null; error: string | null }
let estado = leer();
let lectura: Lectura = { avance: null, error: null };
const subs = new Set<() => void>();
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
let snap = { estado, lectura };
const getSnap = () => (snap.estado === estado && snap.lectura === lectura ? snap : (snap = { estado, lectura }));
const emit = () => subs.forEach((f) => f());

function guardar(e: EstadoDrive) {
  estado = e;
  try {
    if (e.carpeta) localStorage.setItem(KEY, JSON.stringify(e)); else localStorage.removeItem(KEY);
  } catch { /* sin espacio: queda en memoria */ }
  emit();
}
const setLectura = (l: Partial<Lectura>) => { lectura = { ...lectura, ...l }; emit(); };

/** Carpeta, vínculos y lectura en curso. */
export const useLibrosDrive = () => useSyncExternalStore(subscribe, getSnap);
export const estadoDrive = () => estado;

/** PDF de Drive de un libro (si la carpeta vinculada tiene uno para él). */
export const fuenteDrive = (libroId: string): PdfFuente | null => {
  const v = estado.libros[libroId];
  return v ? { drive: v.drive } : null;
};

/** PDF de un libro: el vinculado desde el teléfono tiene prioridad sobre el de la carpeta de Drive.
 *  propios: lista de libros con PDF propio (la de useVinculados() para repintar al cambiar). */
export const fuenteLibro = (libroId: string, propios: readonly string[] = vinculadosAhora()): PdfFuente | null =>
  propios.includes(libroId) ? { libro: libroId } : fuenteDrive(libroId);

/** Vincula a un libro un PDF elegido desde el teléfono (copia en IndexedDB y su portada).
 *  Si falla, lanza un Error con el mensaje listo para mostrar. */
export async function vincularPdfLibro(libroId: string, f: File): Promise<void> {
  if (f.type && f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) throw new Error('Elige un archivo PDF.');
  try {
    await vincularPdf(libroId, f);
    await portadaPdf(libroId, { libro: libroId });
  } catch {
    throw new Error('No se pudo guardar el PDF (¿falta espacio?).');
  }
}

// ── Catálogo: todos los libros de la bibliografía de todas las materias, sin repetir ──
let catalogo: Promise<Libro[]> | null = null;
export function cargarCatalogo() {
  return (catalogo ??= import('./temario').then(({ TEMARIOS }) => {
    const m = new Map<string, Libro>();
    for (const t of Object.values(TEMARIOS)) {
      for (const r of [...(t.b ?? []).map((x) => x.r), ...(t.c ?? [])]) {
        const b = libro(r);
        if (!m.has(b.id)) m.set(b.id, b);
      }
    }
    // Más los libros añadidos aparte del temario oficial (src/data/libros/extra.ts)
    for (const x of LIBROS_EXTRA) {
      const b = libro(x.r);
      if (!m.has(b.id)) m.set(b.id, b);
    }
    return [...m.values()].sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
  }).catch((e: unknown) => { catalogo = null; throw e; }));
}

// ── Sincronizar ──
let enCurso: Promise<void> | null = null;

/** Vincula la carpeta del enlace (o vuelve a leer la ya vinculada) y empareja sus PDF.
 *  Si falla (sin conexión, carpeta privada…), no cambia nada de lo vinculado y deja el error. */
export function sincronizar(enlace?: string): Promise<void> {
  if (enCurso) return enCurso;
  const id = enlace !== undefined ? idDeCarpeta(enlace) : estado.carpeta?.id ?? null;
  if (!id) { setLectura({ error: new CarpetaError('enlace').message }); return Promise.resolve(); }
  setLectura({ avance: { carpetas: 0, pdfs: 0, ruta: '' }, error: null });
  enCurso = (async () => {
    try {
      const [l, cat] = await Promise.all([leerCarpeta(id, (avance) => setLectura({ avance })), cargarCatalogo()]);
      guardar(combinar(estado.carpeta?.id === id ? estado : VACIO, id, l.titulo, l.pdfs, cat, l.incompleta));
      setLectura({ avance: null, error: null });
    } catch (e) {
      setLectura({ avance: null, error: e instanceof CarpetaError ? e.message : 'No se pudo leer la carpeta. Inténtalo de nuevo.' });
    } finally { enCurso = null; }
  })();
  return enCurso;
}

/** Junta lo leído con lo que ya había: respeta los vínculos a mano y los descartes; si la lectura
 *  fue incompleta, no quita nada de lo que no apareció. */
function combinar(prev: EstadoDrive, id: string, titulo: string, pdfs: PdfEnCarpeta[], cat: Libro[], incompleta: string | null): EstadoDrive {
  const hay = new Set(pdfs.map((p) => p.id));
  const sigue = (drive: string) => !!incompleta || hay.has(drive);
  const nombre = new Map(pdfs.map((p) => [p.id, p.nombre]));
  const enCatalogo = new Set(cat.map((b) => b.id));
  const descartados = prev.descartados.filter(sigue);
  const libros: Record<string, Vinculo> = {};
  // 1. Los hechos a mano, si su archivo sigue en la carpeta
  for (const [b, v] of Object.entries(prev.libros)) {
    if (v.manual && sigue(v.drive)) libros[b] = { ...v, nombre: nombre.get(v.drive) ?? v.nombre };
  }
  const usados = () => new Set(Object.values(libros).map((v) => v.drive));
  // 2. Los automáticos de esta lectura (sin pisar los a mano ni los descartados)
  const r = emparejar(pdfs.filter((p) => !descartados.includes(p.id)), cat);
  let u = usados();
  for (const [b, { archivo }] of r.auto) {
    if (libros[b] || u.has(archivo.id)) { if (!u.has(archivo.id)) r.sugeridos.set(archivo.id, b); continue; }
    libros[b] = { drive: archivo.id, nombre: archivo.nombre };
    u.add(archivo.id);
  }
  // 3. Los automáticos de antes que esta vez no salieron, si su archivo sigue ahí (estabilidad)
  u = usados();
  for (const [b, v] of Object.entries(prev.libros)) {
    if (!libros[b] && !v.manual && sigue(v.drive) && !u.has(v.drive) && !descartados.includes(v.drive) && enCatalogo.has(b)) {
      libros[b] = { ...v, nombre: nombre.get(v.drive) ?? v.nombre };
      u.add(v.drive);
    }
  }
  // Sugerencias solo para los archivos que quedaron sueltos
  const sugeridos: Record<string, string> = {};
  for (const [d, b] of r.sugeridos) if (!u.has(d)) sugeridos[d] = b;
  // Si la lectura fue incompleta, los archivos de antes que no aparecieron se conservan en la lista
  const archivos = incompleta ? [...pdfs, ...prev.archivos.filter((a) => !hay.has(a.id))] : pdfs;
  return { carpeta: { id, titulo: titulo || prev.carpeta?.titulo || '' }, libros, archivos, sugeridos, descartados, sync: Date.now(), aviso: incompleta };
}

// ── Emparejar a mano ──
/** Vincula un archivo de la carpeta a un libro (se respeta en las siguientes sincronizaciones).
 *  Si el libro ya tenía otro archivo, ese queda suelto. */
export function vincularAMano(driveId: string, libroId: string) {
  const a = estado.archivos.find((x) => x.id === driveId);
  const libros = Object.fromEntries(Object.entries(estado.libros).filter(([, v]) => v.drive !== driveId));
  libros[libroId] = { drive: driveId, nombre: a?.nombre ?? '', manual: true };
  const sugeridos = { ...estado.sugeridos };
  delete sugeridos[driveId];
  guardar({ ...estado, libros, sugeridos, descartados: estado.descartados.filter((d) => d !== driveId) });
}

/** Quita el vínculo de un libro: su archivo queda sin vincular (y no se vuelve a emparejar solo). */
export function quitarVinculo(libroId: string) {
  const v = estado.libros[libroId];
  if (!v) return;
  const libros = { ...estado.libros };
  delete libros[libroId];
  guardar({ ...estado, libros, descartados: [...estado.descartados.filter((d) => d !== v.drive), v.drive] });
}

/** Deja un archivo sin vincular a propósito (o lo devuelve a la lista para emparejar). */
export function descartar(driveId: string, si = true) {
  const descartados = estado.descartados.filter((d) => d !== driveId);
  guardar({ ...estado, descartados: si ? [...descartados, driveId] : descartados });
}

// ── Desvincular la carpeta ──
const idsCarpeta = () => [...new Set([...estado.archivos.map((a) => a.id), ...Object.values(estado.libros).map((v) => v.drive)])];

/** Copias de los PDF de la carpeta guardadas en el teléfono: cuántas y cuántos bytes. */
export async function copiasGuardadas() {
  const pesos = await Promise.all(idsCarpeta().map((d) => pesoDescargado(d)));
  return { n: pesos.filter((p) => p > 0).length, bytes: pesos.reduce((s, p) => s + p, 0) };
}

/** Quita la carpeta y sus vínculos; con borrarCopias, también los PDF descargados. */
export async function desvincularCarpeta(borrarCopias: boolean) {
  const ids = idsCarpeta();
  if (borrarCopias) await Promise.all(ids.map((d) => borrarDescargado(d).catch(() => {})));
  guardar(VACIO);
  setLectura({ avance: null, error: null });
}

export const limpiarError = () => { if (lectura.error) setLectura({ error: null }); };
