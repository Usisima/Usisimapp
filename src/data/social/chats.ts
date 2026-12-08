import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { SocialError } from './errores';
import { fb, miUid, socialStore } from './sesion';
import { LIM, chatIdCon, type Mensaje, type Tarjeta, type TipoTarjeta } from './modelo';

// Chats uno a uno. Un chat abierto escucha en vivo sus últimos 30 mensajes; los anteriores se piden
// de 30 en 30 al subir. Enviar escribe el mensaje y el resumen del chat en un mismo lote: sin
// conexión queda en la caché como pendiente y sale solo al volver la red.

const POR_PAGINA = 30;
const TIPOS: TipoTarjeta[] = ['letra', 'cancion', 'pelicula', 'materia', 'mate'];
export const NOMBRE_TIPO: Record<TipoTarjeta, string> = { letra: 'una letra', cancion: 'una canción', pelicula: 'una película', materia: 'una materia', mate: 'un matemático' };

const txt = (x: unknown, n: number) => (typeof x === 'string' ? x.slice(0, n) : '');

function leerTarjeta(x: unknown): Tarjeta | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const t = x as Record<string, unknown>;
  if (!TIPOS.includes(t.tipo as TipoTarjeta)) return undefined;
  const r: Tarjeta = { tipo: t.tipo as TipoTarjeta, id: txt(t.id, LIM.tarjetaTexto), titulo: txt(t.titulo, LIM.tarjetaTexto), subtitulo: txt(t.subtitulo, LIM.tarjetaTexto) };
  const img = txt(t.imagen, LIM.imagen);
  if (/^https:\/\//.test(img)) r.imagen = img;
  if (t.extracto) r.extracto = txt(t.extracto, LIM.extracto);
  if (/^#[0-9a-f]{6}$/i.test(txt(t.color, 7))) r.color = txt(t.color, 7);
  return r;
}

function leerMensaje(d: QueryDocumentSnapshot<DocumentData>): Mensaje {
  const x = d.data({ serverTimestamps: 'estimate' });
  const en = x.en && typeof x.en.toMillis === 'function' ? x.en.toMillis() : Date.now();
  const m: Mensaje = { id: d.id, de: txt(x.de, 64), texto: txt(x.texto, LIM.texto), en, pendiente: d.metadata.hasPendingWrites };
  const t = leerTarjeta(x.tarjeta);
  if (t) m.tarjeta = t;
  return m;
}

export interface EscuchaChat {
  /** Pide los 30 anteriores al más antiguo cargado. Devuelve false si ya no hay más. */
  anteriores(): Promise<boolean>;
  parar(): void;
}

/**
 * Escucha los mensajes del chat con `otro`. `alCambiar` recibe la lista completa (del más antiguo al
 * más nuevo) cada vez que llega, sale o se confirma un mensaje; `alFallar`, el error de la escucha.
 */
export function escucharChat(otro: string, alCambiar: (m: Mensaje[], hayMas: boolean) => void, alFallar: (e: unknown) => void): EscuchaChat {
  const chatId = chatIdCon(miUid(), otro);
  const vistos = new Map<string, Mensaje>(); // todos los cargados (los que salen de la ventana en vivo se quedan)
  let masViejo: QueryDocumentSnapshot<DocumentData> | null = null;
  let hayMas = true;
  let paginado = false;
  let parado = false;
  let parar = () => { parado = true; };
  const avisar = () => { if (!parado) alCambiar([...vistos.values()].sort((a, b) => a.en - b.en), hayMas); };
  const anotarViejo = (d: QueryDocumentSnapshot<DocumentData>) => {
    const en = d.get('en');
    const viejo = masViejo?.get('en');
    if (!en) return; // aún sin hora del servidor: es de los nuevos
    if (!masViejo || !viejo || en.toMillis() < viejo.toMillis()) masViejo = d;
  };

  fb().then(({ db, F }) => {
    if (parado) return;
    const { collection, query, orderBy, limit, onSnapshot } = F;
    const col = collection(db, 'chats', chatId, 'mensajes');
    parar = onSnapshot(query(col, orderBy('en', 'desc'), limit(POR_PAGINA)), { includeMetadataChanges: true }, (snap) => {
      for (const ch of snap.docChanges({ includeMetadataChanges: true })) {
        // «removed» es que salió de la ventana de los 30 más nuevos: se queda en la lista
        if (ch.type === 'removed') continue;
        vistos.set(ch.doc.id, leerMensaje(ch.doc));
        anotarViejo(ch.doc);
      }
      // Menos de 30 en el servidor y sin páginas pedidas: no hay anteriores
      if (!snap.metadata.fromCache && snap.size < POR_PAGINA && !paginado) hayMas = false;
      avisar();
    }, alFallar);
    if (parado) parar();
  }).catch(alFallar);

  return {
    async anteriores() {
      if (!hayMas) return false;
      if (!masViejo) { hayMas = false; avisar(); return false; } // no hay ninguno con hora del servidor
      paginado = true;
      const { db, F } = await fb();
      const { collection, query, orderBy, limit, startAfter, getDocs } = F;
      const snap = await getDocs(query(collection(db, 'chats', chatId, 'mensajes'), orderBy('en', 'desc'), startAfter(masViejo), limit(POR_PAGINA)));
      snap.docs.forEach((d) => { if (!vistos.has(d.id)) vistos.set(d.id, leerMensaje(d)); anotarViejo(d); });
      if (snap.size < POR_PAGINA) hayMas = false;
      avisar();
      return hayMas;
    },
    parar: () => parar(),
  };
}

/** Texto corto para la lista de chats. */
export function resumenDe(texto: string, tarjeta?: Tarjeta) {
  const t = tarjeta ? `Compartió ${NOMBRE_TIPO[tarjeta.tipo]}: ${tarjeta.titulo}` : texto.replace(/\s+/g, ' ').trim();
  return t.length > LIM.resumen ? `${t.slice(0, LIM.resumen - 1)}…` : t;
}

/**
 * Envía un mensaje (texto, tarjeta o los dos) a un amigo. No espera al servidor: el mensaje aparece
 * ya como pendiente. Si el servidor lo rechaza después (dejaron de ser amigos), avisa con `alFallar`.
 */
export async function enviarMensaje(otro: string, contenido: { texto?: string; tarjeta?: Tarjeta }, alFallar?: (e: unknown) => void) {
  const yo = miUid();
  const texto = (contenido.texto ?? '').trim().slice(0, LIM.texto);
  const tarjeta = contenido.tarjeta;
  if (!texto && !tarjeta) return;
  if (!socialStore.get().amigos.some((a) => a.uid === otro)) throw new SocialError('Solo puedes escribirles a tus amigos.');
  const { db, F } = await fb();
  const { doc, collection, writeBatch, serverTimestamp, increment } = F;
  const chatId = chatIdCon(yo, otro);
  const chat = doc(db, 'chats', chatId);
  const msg = doc(collection(chat, 'mensajes'));
  const b = writeBatch(db);
  const datos: Record<string, unknown> = { de: yo, texto, en: serverTimestamp() };
  if (tarjeta) datos.tarjeta = limpiarTarjeta(tarjeta);
  b.set(msg, datos);
  // merge: crea el chat con el primer mensaje o pone al día su resumen y los no leídos del otro
  b.set(chat, {
    miembros: chatId.split('_'),
    ultimo: { de: yo, texto: resumenDe(texto, tarjeta), en: serverTimestamp() },
    ultimoEn: serverTimestamp(),
    noLeidos: { [otro]: increment(1), [yo]: 0 },
  }, { merge: true });
  b.commit().catch((e) => { console.warn('Social: mensaje', e); alFallar?.(e); });
}

// Solo los campos que admiten las reglas, recortados a sus límites
function limpiarTarjeta(t: Tarjeta): Tarjeta {
  const r: Tarjeta = { tipo: t.tipo, id: t.id.slice(0, LIM.tarjetaTexto), titulo: t.titulo.slice(0, LIM.tarjetaTexto), subtitulo: t.subtitulo.slice(0, LIM.tarjetaTexto) };
  if (t.imagen && /^https:\/\//.test(t.imagen) && t.imagen.length <= LIM.imagen) r.imagen = t.imagen;
  if (t.extracto) r.extracto = t.extracto.slice(0, LIM.extracto);
  if (t.color && /^#[0-9a-f]{6}$/i.test(t.color)) r.color = t.color;
  return r;
}

/** Pone en 0 tus no leídos de ese chat (solo si había: no gasta escrituras). */
export async function marcarLeido(otro: string) {
  const yo = miUid();
  const chatId = chatIdCon(yo, otro);
  const c = socialStore.get().chats.find((x) => x.id === chatId);
  if (!c || !c.noLeidos) return;
  const { db, F } = await fb();
  F.updateDoc(F.doc(db, 'chats', chatId), { [`noLeidos.${yo}`]: 0 }).catch((e) => console.warn('Social: leído', e));
}
