import { useSyncExternalStore } from 'react';
import type { DocumentData, QuerySnapshot, Unsubscribe } from 'firebase/firestore';
import { createStore, profileStore } from '../profile';
import { cargarFirebase, socialConfigurado, type Fb } from './firebase';
import { mensajeDeError } from './errores';
import { fotoReducida, fotoValida, leerPerfil, leerVisible } from './perfil';
import {
  CODIGO_ABC, CODIGO_LARGO, LIM, VERSION_TERMINOS, VISIBLE_INICIAL, faltaAceptar, otroDelChat, type Edad,
  type Amigo, type Bloqueado, type ChatResumen, type PerfilPublico, type Solicitud, type Usuario,
} from './modelo';

// Sesión y datos en vivo de la parte social. Al entrar en lo social (arrancarSocial) se carga
// Firebase, se recuerda la sesión y, con la cuenta abierta, se escuchan en tiempo real: tu usuario,
// tus amigos (y sus perfiles), las solicitudes, los bloqueos y la lista de chats. Todo queda en un
// almacén en memoria que la interfaz lee con useSocial(); la caché de Firestore se encarga de que
// sin conexión se vea lo último cargado.

// apagado: aún no se entra en lo social · sin-config: faltan las variables de Firebase
// cargando: bajando el SDK o esperando la sesión · fuera: sin cuenta abierta
// aceptar: falta aceptar los textos vigentes: primera vez sin aceptación en este teléfono (la cuenta
// se creó en otro; yo es null) o textos nuevos desde la última aceptación (yo ya existe)
// creando: primera vez con esta cuenta (se crea el usuario y su código) · dentro: listo
// error: no se pudo cargar (sin conexión la primera vez, configuración mala…)
export type Fase = 'apagado' | 'sin-config' | 'cargando' | 'fuera' | 'aceptar' | 'creando' | 'dentro' | 'error';

export interface EstadoSocial {
  fase: Fase;
  error: string | null;
  uid: string | null;
  correo: string | null;
  /** Cómo entró: con correo y contraseña o con Google (para confirmar al borrar la cuenta). */
  metodo: 'correo' | 'google' | null;
  yo: Usuario | null;
  amigos: Amigo[]; // por nombre
  perfiles: Record<string, PerfilPublico>; // de tus amigos, por uid
  recibidas: Solicitud[];
  enviadas: Solicitud[];
  bloqueados: Bloqueado[];
  chats: ChatResumen[]; // del más reciente al más antiguo, solo con amigos
  cargado: boolean; // ya llegaron amigos y chats (aunque sea de la caché)
  sinRed: boolean;
}

const VACIO: Omit<EstadoSocial, 'fase' | 'sinRed'> = {
  error: null, uid: null, correo: null, metodo: null, yo: null, amigos: [], perfiles: {}, recibidas: [], enviadas: [], bloqueados: [], chats: [], cargado: false,
};
const sinInternet = () => typeof navigator !== 'undefined' && navigator.onLine === false;
export const socialStore = createStore<EstadoSocial>(null, { ...VACIO, fase: 'apagado', sinRed: sinInternet() });
const set = socialStore.set;
const get = socialStore.get;

export const useSocial = () => useSyncExternalStore(socialStore.subscribe, socialStore.get);
/** Mensajes sin leer en todos tus chats (0 mientras no se ha entrado en lo social: no carga Firebase). */
export const useNoLeidos = () => useSyncExternalStore(socialStore.subscribe, () => (get().fase === 'dentro' ? get().chats.reduce((n, c) => n + c.noLeidos, 0) : 0));

// ---------- Conexión ----------
// Sin red: el sistema dice que no hay internet, o Firestore lleva un rato respondiendo desde la caché
let desdeCache = false;
let timerCache: ReturnType<typeof setTimeout> | undefined;
const actualizarRed = () => { if (get().sinRed !== (sinInternet() || desdeCache)) set({ sinRed: sinInternet() || desdeCache }); };
function marcarCache(cache: boolean) {
  clearTimeout(timerCache);
  if (!cache) { desdeCache = false; actualizarRed(); return; }
  // Al arrancar, el primer resultado siempre viene de la caché: solo se avisa si sigue así
  timerCache = setTimeout(() => { desdeCache = true; actualizarRed(); }, 3000);
}
// Al volver la red o la app a primer plano (Android corta las conexiones en segundo plano): si lo
// social se quedó en error, se reintenta solo. Las escuchas abiertas se reconectan por su cuenta.
let ultimoAuto = 0;
function reintentoAutomatico() {
  if (sinInternet() || Date.now() - ultimoAuto < 4000) return;
  const { fase, error } = get();
  if (fase === 'error' || (error && (fase === 'dentro' || fase === 'cargando'))) {
    ultimoAuto = Date.now();
    reintentarSocial();
  }
}
if (typeof window !== 'undefined') {
  addEventListener('online', () => { actualizarRed(); reintentoAutomatico(); });
  addEventListener('offline', actualizarRed);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    actualizarRed();
    reintentoAutomatico();
  });
}

// ---------- Arranque ----------
let arrancado = false;

// Marca en el teléfono de que hubo sesión abierta: así el menú lateral sabe sin cargar Firebase si
// vale la pena arrancar lo social para mostrar los chats o basta con invitar a entrar.
const MARCA_SESION = 'usisima.social.sesion';
function anotarSesion(hay: boolean) {
  try { if (hay) localStorage.setItem(MARCA_SESION, '1'); else localStorage.removeItem(MARCA_SESION); } catch { /* sin almacenamiento */ }
}
/** ¿Hubo sesión abierta en este teléfono la última vez? (sin cargar Firebase). */
export function huboSesion(): boolean {
  try { return localStorage.getItem(MARCA_SESION) === '1'; } catch { return false; }
}
let fbActual: Fb | null = null;

/** Entra en lo social: carga Firebase (una vez) y sigue la sesión. Se puede llamar las veces que sea. */
export function arrancarSocial() {
  if (arrancado) return;
  if (!socialConfigurado()) { set({ fase: 'sin-config' }); return; }
  arrancado = true;
  set({ fase: 'cargando', error: null });
  cargarFirebase().then((fb) => {
    fbActual = fb;
    fb.A.onAuthStateChanged(fb.auth, (u) => {
      pararEscuchas();
      anotarSesion(!!u);
      if (!u) { set({ ...VACIO, fase: 'fuera' }); return; }
      const proveedores = u.providerData.map((p) => p.providerId);
      const metodo = proveedores.includes('password') || !proveedores.includes('google.com') ? 'correo' : 'google';
      set({ ...VACIO, uid: u.uid, correo: u.email, metodo, fase: 'cargando' });
      escuchar(fb, u.uid);
    });
  }).catch((e) => {
    arrancado = false; // «Reintentar» vuelve a probar
    set({ fase: 'error', error: mensajeDeError(e) });
  });
}

/** Uid con sesión abierta, o error si no hay. */
export function miUid(): string {
  const uid = get().uid;
  if (!uid) throw new Error('unauthenticated');
  return uid;
}
export async function fb(): Promise<Fb> {
  return fbActual ?? cargarFirebase();
}

// ---------- Escuchas en vivo ----------
let escuchas: Unsubscribe[] = [];
const escuchasPerfil = new Map<string, Unsubscribe>();
let amigosCrudos: { uid: string; desde: number }[] = [];
let chatsCrudos: ChatResumen[] = [];
let listos = { amigos: false, chats: false };

/** Corta las escuchas (al borrar la cuenta: que no se vuelva a crear el usuario al desaparecer). */
export function pararEscuchas() {
  escuchas.forEach((f) => f());
  escuchas = [];
  escuchasPerfil.forEach((f) => f());
  escuchasPerfil.clear();
  amigosCrudos = [];
  chatsCrudos = [];
  listos = { amigos: false, chats: false };
  creando = false;
  marcarCache(false);
}

const ms = (x: unknown) => (x && typeof x === 'object' && 'toMillis' in x ? (x as { toMillis: () => number }).toMillis() : 0);
const txt = (x: unknown, n = LIM.nombre) => (typeof x === 'string' ? x.slice(0, n) : '');

// Amigos con su nombre y foto (del perfil que publican); los bloqueados no aparecen
function recalcular() {
  const { perfiles, bloqueados, uid } = get();
  const fuera = new Set(bloqueados.map((b) => b.uid));
  const amigos = amigosCrudos.filter((a) => !fuera.has(a.uid)).map((a) => ({
    uid: a.uid, desde: a.desde, nombre: perfiles[a.uid]?.nombre ?? 'Cargando…', foto: perfiles[a.uid]?.foto ?? null,
  })).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
  const deAmigos = new Set(amigos.map((a) => a.uid));
  const chats = uid ? chatsCrudos.filter((c) => deAmigos.has(c.otro)) : [];
  set({ amigos, chats, cargado: listos.amigos && listos.chats });
}

function escuchar(fb: Fb, uid: string) {
  const { db, F } = fb;
  const { doc, collection, query, where, orderBy, limit, onSnapshot } = F;
  const fallo = (e: unknown) => {
    console.warn('Social:', e);
    set({ error: mensajeDeError(e) });
  };

  // Tu usuario: si aún no existe en el servidor (primera vez), se crea con su código
  escuchas.push(onSnapshot(doc(db, 'usuarios', uid), (snap) => {
    if (!snap.exists()) {
      if (snap.metadata.fromCache) return;
      if (aceptacion) crearUsuario(fb, uid);
      else set({ fase: 'aceptar' });
      return;
    }
    const d = snap.data();
    const a = d.aceptado && typeof d.aceptado === 'object' ? d.aceptado : null;
    const yo: Usuario = {
      uid, nombre: txt(d.nombre) || 'Usuario', foto: fotoValida(d.foto), codigo: txt(d.codigo, 12), visible: leerVisible(d.visible),
      aceptado: a && typeof a.version === 'string' ? { version: a.version, edad: a.edad === 'menor-con-permiso' ? 'menor-con-permiso' : 'adulto' } : null,
    };
    // Textos nuevos (o cuenta anterior a la aceptación): hasta aceptarlos no se usan amigos ni chats
    set({ yo, fase: faltaAceptar(yo) ? 'aceptar' : 'dentro', error: null });
  }, fallo));

  // Amigos (una copia en cada lado) y el perfil que publica cada uno
  escuchas.push(onSnapshot(collection(db, 'usuarios', uid, 'amigos'), (snap) => {
    amigosCrudos = snap.docs.map((d) => ({ uid: d.id, desde: ms(d.get('desde')) }));
    listos.amigos = true;
    const ahora = new Set(amigosCrudos.map((a) => a.uid));
    escuchasPerfil.forEach((parar, otro) => {
      if (ahora.has(otro)) return;
      parar();
      escuchasPerfil.delete(otro);
      const { [otro]: _, ...resto } = get().perfiles;
      set({ perfiles: resto });
    });
    ahora.forEach((otro) => {
      if (escuchasPerfil.has(otro)) return;
      escuchasPerfil.set(otro, onSnapshot(doc(db, 'perfiles', otro), (p) => {
        if (!p.exists()) return;
        set({ perfiles: { ...get().perfiles, [otro]: leerPerfil(otro, p.data()) } });
        recalcular();
      }, () => { /* sin permiso: la amistad acaba de terminar o borró su cuenta */ }));
    });
    recalcular();
  }, fallo));

  const solicitudes = (snap: QuerySnapshot<DocumentData>): Solicitud[] => snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      de: { uid: txt(x.de, 64), nombre: txt(x.deNombre) || 'Alguien', foto: fotoValida(x.deFoto) },
      para: { uid: txt(x.para, 64), nombre: txt(x.paraNombre) || 'Alguien', foto: fotoValida(x.paraFoto) },
      en: ms(x.en) || Date.now(),
    };
  }).sort((a, b) => b.en - a.en);
  const sols = collection(db, 'solicitudes');
  escuchas.push(onSnapshot(query(sols, where('para', '==', uid)), (s) => set({ recibidas: solicitudes(s) }), fallo));
  escuchas.push(onSnapshot(query(sols, where('de', '==', uid)), (s) => set({ enviadas: solicitudes(s) }), fallo));

  escuchas.push(onSnapshot(collection(db, 'usuarios', uid, 'bloqueados'), (snap) => {
    set({ bloqueados: snap.docs.map((d) => ({ uid: d.id, nombre: txt(d.get('nombre')) || 'Alguien', en: ms(d.get('en')) })) });
    recalcular();
  }, fallo));

  // Lista de chats: solo los documentos de chat (con el resumen del último mensaje), sin leer mensajes
  escuchas.push(onSnapshot(
    query(collection(db, 'chats'), where('miembros', 'array-contains', uid), orderBy('ultimoEn', 'desc'), limit(50)),
    { includeMetadataChanges: true },
    (snap) => {
      marcarCache(snap.metadata.fromCache);
      chatsCrudos = snap.docs.map((d) => {
        const x = d.data({ serverTimestamps: 'estimate' });
        const u = x.ultimo && typeof x.ultimo === 'object' ? x.ultimo : null;
        const nl = x.noLeidos && typeof x.noLeidos === 'object' ? Number(x.noLeidos[uid]) || 0 : 0;
        return {
          id: d.id, otro: otroDelChat(d.id, uid),
          ultimo: u ? { de: txt(u.de, 64), texto: txt(u.texto, LIM.resumen), en: ms(u.en) } : null,
          ultimoEn: ms(x.ultimoEn), noLeidos: Math.max(0, nl),
        };
      });
      listos.chats = true;
      recalcular();
    },
    fallo,
  ));
}

// ---------- Primera vez: usuario, código y perfil ----------
let creando = false;

// Aceptación de los términos al crear la cuenta: se guarda en usuarios/{uid}.aceptado
let aceptacion: Edad | null = null;
/** Anota la aceptación (antes de crear la cuenta de acceso, o en la fase «aceptar»). */
export function aceptarTerminos(edad: Edad) {
  aceptacion = edad;
  const { uid, yo, fase } = get();
  if (fase !== 'aceptar' || !uid || !fbActual) return;
  if (!yo) { crearUsuario(fbActual, uid); return; }
  // Ya tenía usuario: se renueva la aceptación con la versión vigente. La escucha de tu usuario ve
  // el cambio (aunque sea sin conexión, con la copia local) y pasa a «dentro».
  const { db, F } = fbActual;
  F.updateDoc(F.doc(db, 'usuarios', uid), { aceptado: { version: VERSION_TERMINOS, en: F.serverTimestamp(), edad } })
    .catch((e) => { console.warn('Social: aceptación', e); set({ error: mensajeDeError(e) }); });
}

/** Descarta una aceptación anotada que no llegó a usarse (p. ej. al cambiar a entrar con Google). */
export function olvidarAceptacion() {
  if (get().fase !== 'aceptar') aceptacion = null;
}

export const nombreLocal = () => profileStore.get().name.trim().slice(0, LIM.nombre) || 'Usuario';

function nuevoCodigo() {
  const r = crypto.getRandomValues(new Uint32Array(CODIGO_LARGO));
  return Array.from(r, (n) => CODIGO_ABC[n % CODIGO_ABC.length]).join('');
}

async function crearUsuario(fb: Fb, uid: string) {
  if (creando) return;
  creando = true;
  set({ fase: 'creando' });
  const { db, F } = fb;
  const { doc, runTransaction, serverTimestamp } = F;
  const edad = aceptacion;
  if (!edad) { creando = false; set({ fase: 'aceptar' }); return; }
  try {
    const nombre = nombreLocal();
    const foto = await fotoReducida(profileStore.get().photo);
    // El código se elige al azar y se reserva en la misma transacción que crea el usuario: si ya
    // era de otra persona (muy raro), se prueba con otro
    for (let i = 0; i < 6; i++) {
      const codigo = nuevoCodigo();
      const hecho = await runTransaction(db, async (tx) => {
        const yaUsuario = await tx.get(doc(db, 'usuarios', uid));
        if (yaUsuario.exists()) return true;
        const ocupado = await tx.get(doc(db, 'codigos', codigo));
        if (ocupado.exists()) return false;
        tx.set(doc(db, 'codigos', codigo), { uid, nombre, foto });
        tx.set(doc(db, 'usuarios', uid), {
          nombre, foto, codigo, creado: serverTimestamp(), visible: VISIBLE_INICIAL,
          aceptado: { version: VERSION_TERMINOS, en: serverTimestamp(), edad },
        });
        tx.set(doc(db, 'perfiles', uid), { nombre, foto, actualizado: serverTimestamp() });
        return true;
      });
      if (hecho) return; // la escucha de tu usuario pasa a «dentro»
    }
    throw new Error('codigo');
  } catch (e) {
    console.warn('Social: no se pudo crear el usuario', e);
    set({ fase: 'error', error: mensajeDeError(e) });
  } finally {
    creando = false;
  }
}

/** Reintenta tras un error: vuelve a cargar Firebase o a crear tu usuario. */
export function reintentarSocial() {
  const { uid } = get();
  if (uid && fbActual) {
    // Con sesión: se vuelven a abrir las escuchas (si tu usuario aún no existe, se crea)
    pararEscuchas();
    set({ ...VACIO, uid, correo: get().correo, metodo: get().metodo, fase: 'cargando' });
    escuchar(fbActual, uid);
    return;
  }
  arrancarSocial();
}

/**
 * Arranca lo social y espera a saber si hay sesión (hasta `ms` milisegundos). Devuelve el estado:
 * fase 'dentro' con tu usuario, 'fuera', 'sin-config', 'error'… o la que haya al agotarse el tiempo.
 */
export function esperarSesion(ms = 8000): Promise<EstadoSocial> {
  arrancarSocial();
  const listo = (e: EstadoSocial) => e.fase === 'dentro' ? !!e.yo : e.fase !== 'cargando' && e.fase !== 'creando' && e.fase !== 'apagado';
  if (listo(get())) return Promise.resolve(get());
  return new Promise((ok) => {
    const t = setTimeout(() => { quitar(); ok(get()); }, ms);
    const quitar = socialStore.subscribe(() => {
      if (!listo(get()) && !get().error) return;
      clearTimeout(t); quitar(); ok(get());
    });
  });
}
