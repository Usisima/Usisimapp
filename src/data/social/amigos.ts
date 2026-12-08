import { profileStore } from '../profile';
import { SocialError } from './errores';
import { armarPartes, fotoReducida, fotoValida, type DatosLocales } from './perfil';
import { fb, miUid, nombreLocal, socialStore } from './sesion';
import { CODIGO_ABC, CODIGO_LARGO, LIM, chatIdCon, type Persona, type Solicitud, type Visible } from './modelo';

// Amigos: buscar por código, solicitudes (enviar, aceptar, rechazar, cancelar), quitar, bloquear,
// y publicar tu perfil y tu privacidad.

/** Lo escrito por el usuario → código limpio (mayúsculas, sin espacios ni guiones). */
export const limpiarCodigo = (t: string) => t.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const codigoValido = (c: string) => c.length === CODIGO_LARGO && [...c].every((ch) => CODIGO_ABC.includes(ch));

/** Busca a alguien por su código. null si no existe. Necesita conexión. */
export async function buscarCodigo(texto: string): Promise<Persona | null> {
  const codigo = limpiarCodigo(texto);
  if (!codigoValido(codigo)) throw new SocialError(`Un código tiene ${CODIGO_LARGO} letras y números (sin 0, 1, I, L ni O).`);
  const { db, F } = await fb();
  const snap = await F.getDoc(F.doc(db, 'codigos', codigo));
  if (!snap.exists()) return null;
  const d = snap.data();
  const uid = typeof d.uid === 'string' ? d.uid : '';
  if (!uid) return null;
  return { uid, nombre: typeof d.nombre === 'string' ? d.nombre.slice(0, LIM.nombre) : 'Sin nombre', foto: fotoValida(d.foto) };
}

/** Envía una solicitud (si esa persona ya te había mandado una, se acepta la suya). */
export async function enviarSolicitud(p: Persona) {
  const yo = miUid();
  const s = socialStore.get();
  if (p.uid === yo) throw new SocialError('Ese es tu propio código.');
  if (s.amigos.some((a) => a.uid === p.uid)) throw new SocialError(`${p.nombre} ya es tu amigo.`);
  if (s.bloqueados.some((b) => b.uid === p.uid)) throw new SocialError(`Bloqueaste a ${p.nombre}. Desbloquéalo en Privacidad para agregarlo.`);
  if (s.enviadas.some((x) => x.para.uid === p.uid)) throw new SocialError(`Ya le enviaste una solicitud a ${p.nombre}.`);
  const suya = s.recibidas.find((x) => x.de.uid === p.uid);
  if (suya) return aceptar(suya);
  const { db, F } = await fb();
  const foto = await fotoReducida(profileStore.get().photo);
  // No se espera la confirmación del servidor: sin conexión queda pendiente y sale al volver la red
  F.setDoc(F.doc(db, 'solicitudes', `${yo}_${p.uid}`), {
    de: yo, para: p.uid, en: F.serverTimestamp(),
    deNombre: nombreLocal(), deFoto: foto, paraNombre: p.nombre.slice(0, LIM.nombre), paraFoto: p.foto,
  }).catch((e) => console.warn('Social: solicitud', e));
}

/** Acepta: cada quien queda en la lista de amigos del otro y la solicitud desaparece. */
export async function aceptar(s: Solicitud) {
  const yo = miUid();
  const { db, F } = await fb();
  const { doc, writeBatch, serverTimestamp } = F;
  const b = writeBatch(db);
  b.set(doc(db, 'usuarios', yo, 'amigos', s.de.uid), { desde: serverTimestamp() });
  b.set(doc(db, 'usuarios', s.de.uid, 'amigos', yo), { desde: serverTimestamp() });
  b.delete(doc(db, 'solicitudes', s.id));
  await b.commit();
}

/** Rechaza una solicitud recibida o cancela una enviada. */
export async function descartar(s: Solicitud) {
  const { db, F } = await fb();
  await F.deleteDoc(F.doc(db, 'solicitudes', s.id));
}

/**
 * Deja de ser amigos: se borra la amistad en los dos lados y el documento del chat (con el resumen
 * del último mensaje), en el mismo lote: las reglas aún los ven como amigos al evaluarlo. Los mensajes
 * quedan sin acceso (cada quien solo puede leer los suyos, para borrarlos con su cuenta).
 */
export async function quitarAmigo(uid: string) {
  const yo = miUid();
  const { db, F } = await fb();
  const b = F.writeBatch(db);
  b.delete(F.doc(db, 'chats', chatIdCon(yo, uid)));
  b.delete(F.doc(db, 'usuarios', yo, 'amigos', uid));
  b.delete(F.doc(db, 'usuarios', uid, 'amigos', yo));
  await b.commit();
}

/** Bloquea: quita la amistad (en los dos lados) y las solicitudes entre los dos; ya no podrá escribirte ni agregarte. */
export async function bloquear(p: Persona) {
  const yo = miUid();
  const s = socialStore.get();
  const { db, F } = await fb();
  const { doc, writeBatch, serverTimestamp } = F;
  const b = writeBatch(db);
  b.set(doc(db, 'usuarios', yo, 'bloqueados', p.uid), { en: serverTimestamp(), nombre: p.nombre.slice(0, LIM.nombre) });
  // La amistad se borra en los dos lados siempre (aunque aquí ya no se vea): sin ella las reglas
  // cierran el chat y el perfil, y el bloqueo impide volver a pedirla
  b.delete(doc(db, 'chats', chatIdCon(yo, p.uid))); // el resumen del último mensaje deja de existir
  b.delete(doc(db, 'usuarios', yo, 'amigos', p.uid));
  b.delete(doc(db, 'usuarios', p.uid, 'amigos', yo));
  [...s.recibidas, ...s.enviadas].filter((x) => x.de.uid === p.uid || x.para.uid === p.uid)
    .forEach((x) => b.delete(doc(db, 'solicitudes', x.id)));
  await b.commit();
}

export async function desbloquear(uid: string) {
  const yo = miUid();
  const { db, F } = await fb();
  await F.deleteDoc(F.doc(db, 'usuarios', yo, 'bloqueados', uid));
}

// ---------- Tu perfil público ----------

// Huella corta de un texto largo (la foto): para saber si cambió sin guardarla dos veces
function huella(t: string) {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
  return `${t.length}:${h}`;
}

/**
 * Publica en perfiles/{uid} lo que ven tus amigos (nombre, foto y las partes encendidas en tu
 * privacidad) y pone al día tu nombre y foto en tu usuario y tu código. Solo escribe si algo cambió
 * desde la última vez (se recuerda en el teléfono). Se llama al abrir lo social y al cambiar la
 * privacidad, no en cada cambio local.
 */
export async function publicarPerfil(datos: DatosLocales, forzar = false) {
  const s = socialStore.get();
  if (s.fase !== 'dentro' || !s.yo || !s.uid) return;
  const { yo, uid } = s;
  const nombre = nombreLocal();
  const fotoLocal = profileStore.get().photo;
  const partes = armarPartes(yo.visible, datos);
  const clave = `usisima:social:publicado:${uid}`;
  const firma = JSON.stringify({ nombre, foto: fotoLocal ? huella(fotoLocal) : null, partes });
  let antes: string | null = null;
  try { antes = localStorage.getItem(clave); } catch { /* sin almacenamiento: se publica */ }
  if (!forzar && antes === firma) return;

  const foto = fotoLocal ? await fotoReducida(fotoLocal) : null;
  const { db, F } = await fb();
  const { doc, writeBatch, serverTimestamp } = F;
  const b = writeBatch(db);
  // set sin merge: lo que se apagó en la privacidad desaparece del documento
  b.set(doc(db, 'perfiles', uid), { nombre, foto, actualizado: serverTimestamp(), ...partes });
  if (nombre !== yo.nombre || foto !== yo.foto) {
    b.update(doc(db, 'usuarios', uid), { nombre, foto });
    if (yo.codigo) b.update(doc(db, 'codigos', yo.codigo), { nombre, foto });
  }
  await b.commit();
  try { localStorage.setItem(clave, firma); } catch { /* sin espacio: se volverá a publicar */ }
}

/** Cambia qué partes ven tus amigos y vuelve a publicar tu perfil. */
export async function cambiarVisible(v: Visible, datos: DatosLocales) {
  const s = socialStore.get();
  if (!s.uid || !s.yo) return;
  const { db, F } = await fb();
  // Se refleja ya en la pantalla; la escucha de tu usuario lo confirma
  socialStore.set({ yo: { ...s.yo, visible: v } });
  F.updateDoc(F.doc(db, 'usuarios', s.uid), { visible: v }).catch((e) => console.warn('Social: privacidad', e));
  await publicarPerfil(datos, true);
}
