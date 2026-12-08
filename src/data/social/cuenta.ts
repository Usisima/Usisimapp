import { profileStore } from '../profile';
import { SocialError } from './errores';
import { aceptarTerminos, fb, miUid, pararEscuchas, reintentarSocial, socialStore } from './sesion';
import { chatIdCon, type Edad } from './modelo';

// Cuenta con correo y contraseña: entrar, crearla, recuperar la contraseña, salir y borrarla.
// Los errores llegan tal cual de Firebase: la pantalla los traduce con mensajeDeError.

const limpio = (correo: string) => correo.trim().toLowerCase();

export async function entrar(correo: string, clave: string) {
  const { auth, A } = await fb();
  await A.signInWithEmailAndPassword(auth, limpio(correo), clave);
}

/**
 * Crea la cuenta. `edad` es lo que declaró al aceptar los términos (se guarda con la versión y la
 * fecha en usuarios/{uid}.aceptado). `nombre`, si se da, pasa a ser también el del perfil del teléfono.
 */
export async function crearCuenta(correo: string, clave: string, edad: Edad, nombre?: string) {
  aceptarTerminos(edad);
  const n = nombre?.trim();
  if (n) profileStore.set({ name: n.slice(0, 40) });
  const { auth, A } = await fb();
  await A.createUserWithEmailAndPassword(auth, limpio(correo), clave);
}

export async function recuperarClave(correo: string) {
  const { auth, A } = await fb();
  await A.sendPasswordResetEmail(auth, limpio(correo));
}

/** Cierra la sesión y borra del teléfono la copia local de lo social (caché de Firestore). */
export async function salir() {
  const { auth, A } = await fb();
  await A.signOut(auth);
  await limpiarCache();
}

// Caché de Firestore: guarda perfiles de amigos y mensajes. Al salir o borrar la cuenta se vacía y
// se recarga la app (Firestore no se puede volver a abrir en la misma carga tras vaciarla).
async function limpiarCache() {
  try {
    const { db, F } = await fb();
    await F.terminate(db);
    await F.clearIndexedDbPersistence(db);
  } catch (e) {
    console.warn('Social: no se pudo vaciar la caché', e);
  }
  location.reload();
}

/**
 * Borra la cuenta y sus documentos: tus mensajes y chats, amistades (en los dos lados), solicitudes,
 * bloqueos, perfil, código y usuario; al final, la cuenta de acceso. Pide la contraseña porque
 * Firebase exige haber entrado hace poco para borrar una cuenta. Necesita conexión.
 */
export async function borrarCuenta(clave: string) {
  const { auth, A } = await fb();
  const user = auth.currentUser;
  const uid = miUid();
  if (!user || !user.email || user.uid !== uid) throw new SocialError('Tu sesión terminó. Vuelve a entrar.');
  if (navigator.onLine === false) throw new SocialError('Para borrar tu cuenta necesitas conexión a internet.');
  await A.reauthenticateWithCredential(user, A.EmailAuthProvider.credential(user.email, clave));
  const codigo = socialStore.get().yo?.codigo;
  // Sin escuchas mientras se borra: al desaparecer tu usuario se volvería a crear
  pararEscuchas();
  try {
    await borrarDocumentos(uid, codigo);
  } catch (e) {
    reintentarSocial(); // quedó a medias: se vuelve a mostrar lo que haya
    throw e;
  }
  try { localStorage.removeItem(`usisima:social:publicado:${uid}`); } catch { /* sin almacenamiento */ }
  await A.deleteUser(user);
  await limpiarCache();
}

async function borrarDocumentos(uid: string, codigo: string | undefined) {
  const { db, F } = await fb();
  const { doc, collection, collectionGroup, query, where, getDocs, writeBatch, limit } = F;

  // Borrados en tandas (un lote admite 500 escrituras)
  let lote = writeBatch(db), n = 0;
  const borrar = async (ruta: string, ...seg: string[]) => {
    lote.delete(doc(db, ruta, ...seg));
    if (++n >= 450) { await lote.commit(); lote = writeBatch(db); n = 0; }
  };

  // Tus mensajes de todos los chats, con una consulta de grupo: sirve aunque el chat ya no exista o
  // ya no sean amigos (las reglas te dejan leer y borrar los tuyos siempre). Se borran por su ruta.
  for (;;) {
    const mios = await getDocs(query(collectionGroup(db, 'mensajes'), where('de', '==', uid), limit(400)));
    for (const m of mios.docs) { lote.delete(m.ref); if (++n >= 450) { await lote.commit(); lote = writeBatch(db); n = 0; } }
    await lote.commit(); lote = writeBatch(db); n = 0;
    if (mios.size < 400) break;
  }
  // Documentos de chat: los que aparecen en la lista y, por id (sin leerlos), los que tendrías con
  // tus amigos y bloqueados. Los mensajes del otro quedan inaccesibles: sin amistad nadie los lee.
  const chatIds = new Set<string>();
  const chats = await getDocs(query(collection(db, 'chats'), where('miembros', 'array-contains', uid)));
  chats.docs.forEach((c) => chatIds.add(c.id));
  const amigos = await getDocs(collection(db, 'usuarios', uid, 'amigos'));
  const bloqueados = await getDocs(collection(db, 'usuarios', uid, 'bloqueados'));
  [...amigos.docs, ...bloqueados.docs].forEach((d) => chatIds.add(chatIdCon(uid, d.id)));
  for (const id of chatIds) await borrar('chats', id);
  // Amistades (tu copia y la del otro), bloqueos y solicitudes
  for (const a of amigos.docs) { await borrar('usuarios', uid, 'amigos', a.id); await borrar('usuarios', a.id, 'amigos', uid); }
  for (const b of bloqueados.docs) await borrar('usuarios', uid, 'bloqueados', b.id);
  for (const campo of ['de', 'para']) {
    const sols = await getDocs(query(collection(db, 'solicitudes'), where(campo, '==', uid)));
    for (const s of sols.docs) await borrar('solicitudes', s.id);
  }
  // Perfil, código y usuario
  await borrar('perfiles', uid);
  if (codigo) await borrar('codigos', codigo);
  await borrar('usuarios', uid);
  await lote.commit();
}
