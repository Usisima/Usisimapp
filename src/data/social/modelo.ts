// Modelo de datos de la parte social (Firestore, proyecto usisima-99092, plan Spark).
// Las reglas que lo protegen están en firestore.rules, en la raíz del proyecto: si cambias un campo
// o un límite aquí, cámbialo también allí.
//
//   usuarios/{uid}                     privado: solo lo lee y escribe su dueño
//     nombre      texto (1–40)
//     foto        data URL JPEG de ~256 px (≤ LIM.foto caracteres) o null
//     codigo      código para que te agreguen (7 caracteres de CODIGO_ABC); no cambia
//     creado      fecha del servidor
//     visible     { materias, letras, canciones, peliculas, favoritos }: qué ven tus amigos
//                 (por defecto todo apagado: solo se comparten nombre y foto)
//     aceptado    { version: 'AAAA-MM-DD', en, edad: 'adulto' | 'menor-con-permiso' }: aceptación de
//                 Términos, Aviso de privacidad y Normas al crear la cuenta (menores de 13 no pueden)
//   usuarios/{uid}/amigos/{otro}       { desde } — una copia en cada lado de la amistad
//   usuarios/{uid}/bloqueados/{otro}   { en, nombre } — a quién bloqueaste (solo lo ves tú)
//
//   codigos/{codigo}                   { uid, nombre, foto } — tarjeta de visita: quien conoce el
//                                      código la lee (get), pero nadie puede listar los códigos
//
//   perfiles/{uid}                     lo que ven tus amigos: nombre, foto, actualizado y solo las
//                                      partes encendidas en `visible` (materias, letras, canciones,
//                                      peliculas, favoritos). Lo publica tu teléfono al abrir lo
//                                      social o al cambiar la privacidad, no en cada cambio local.
//
//   solicitudes/{de}_{para}            { de, para, en, deNombre, deFoto, paraNombre, paraFoto }
//                                      Nombre y foto van copiados: quien la recibe aún no es tu
//                                      amigo y no puede leer tu perfil.
//
//   chats/{a}_{b}                      a < b (uids ordenados). Se crea con el primer mensaje.
//     miembros    [a, b]
//     ultimo      { de, texto, en } — resumen del último mensaje: la lista de chats no lee mensajes
//     ultimoEn    fecha del servidor (la lista se ordena por aquí)
//     noLeidos    { [uid]: número } — sin leer de cada miembro
//   chats/{a}_{b}/mensajes/{id}        { de, texto, en, tarjeta? } — no se editan
//     tarjeta     { tipo, id, titulo, subtitulo, imagen?, extracto?, color? }: una letra, canción,
//                 película, materia o matemático compartido. imagen es una URL https que ya existía
//                 (portada de iTunes, póster de IMDb), nunca un archivo subido.
//
// Lecturas (lo que cuesta en Spark): la lista de chats lee solo los documentos de chat; un chat abre
// los últimos 30 mensajes en vivo y el resto se pide de 30 en 30 al subir. La caché persistente de
// Firestore deja ver lo último cargado sin conexión y guarda los envíos hasta que vuelva la red.

export type Parte = 'materias' | 'letras' | 'canciones' | 'peliculas' | 'favoritos';
export type Visible = Record<Parte, boolean>;
export const PARTES: { id: Parte; label: string; detalle: string }[] = [
  { id: 'materias', label: 'Materias', detalle: 'Tus optativas y materias favoritas' },
  { id: 'letras', label: 'Letras', detalle: 'Tu muro de letras' },
  { id: 'canciones', label: 'Música favorita', detalle: 'Canciones y artistas favoritos' },
  { id: 'peliculas', label: 'Películas', detalle: 'Vistas, con tus estrellas, y por ver' },
  { id: 'favoritos', label: 'Favoritos', detalle: 'Matemáticos y temas favoritos' },
];
export const VISIBLE_INICIAL: Visible = { materias: false, letras: false, canciones: false, peliculas: false, favoritos: false };

// Sin 0/O ni 1/I/L: se dicta y se copia sin confusiones
export const CODIGO_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODIGO_LARGO = 7;

// Límites (los mismos que en firestore.rules)
export const LIM = {
  nombre: 40,
  foto: 110_000, // caracteres del data URL (~80 KB); la foto reducida ocupa 20–30 KB
  texto: 2000, // caracteres de un mensaje
  resumen: 120, // texto del último mensaje guardado en el chat
  tarjetaTexto: 200,
  extracto: 600,
  imagen: 1000, // largo de la URL de la imagen de una tarjeta
  letras: 24,
  versos: 4,
  canciones: 30,
  artistas: 20,
  peliculas: 60,
  lista: 60, // materias, favoritos
};

// Versión vigente de los Términos, el Aviso de privacidad y las Normas de la comunidad. Cámbiala
// junto con la fecha de los textos de docs/legal/: quien aceptó una versión anterior tendrá que
// volver a aceptar al entrar en Amigos (se comparan como texto AAAA-MM-DD).
export const VERSION_TERMINOS = '2026-12-08';
export type Edad = 'adulto' | 'menor-con-permiso';

export interface Usuario {
  uid: string;
  nombre: string;
  foto: string | null;
  codigo: string;
  visible: Visible;
  /** Lo último que aceptó (null en cuentas creadas antes de pedir la aceptación). */
  aceptado: { version: string; edad: Edad } | null;
}

/** ¿Tiene que (volver a) aceptar los textos? */
export const faltaAceptar = (u: Usuario) => !u.aceptado || u.aceptado.version < VERSION_TERMINOS;

/** Otra persona tal como la ve la app: amigo, solicitud o resultado de buscar un código. */
export interface Persona { uid: string; nombre: string; foto: string | null }

export interface Amigo extends Persona { desde: number }

export interface Solicitud {
  id: string;
  de: Persona;
  para: Persona;
  en: number;
}

export interface Bloqueado { uid: string; nombre: string; en: number }

export type TipoTarjeta = 'letra' | 'cancion' | 'pelicula' | 'materia' | 'mate';
export interface Tarjeta {
  tipo: TipoTarjeta;
  id: string;
  titulo: string;
  subtitulo: string;
  imagen?: string;
  extracto?: string;
  color?: string;
}

export interface ChatResumen {
  id: string;
  otro: string; // uid del otro miembro
  ultimo: { de: string; texto: string; en: number } | null;
  ultimoEn: number;
  noLeidos: number; // los tuyos
}

export interface Mensaje {
  id: string;
  de: string;
  texto: string;
  en: number; // con la hora estimada mientras el servidor no la confirma
  tarjeta?: Tarjeta;
  pendiente: boolean; // aún no llega al servidor (sin conexión o enviándose)
}

// Lo que publica cada quien en perfiles/{uid}. Las partes que no comparte no vienen.
export interface PerfilLetra { titulo: string; artista: string; portada: string; color: string; versos: string[] }
export interface PerfilCancion { titulo: string; artista: string; portada: string }
export interface PerfilArtista { nombre: string; imagen: string }
export interface PerfilPelicula { id: string; titulo: string; año: number | null; poster: string | null; estrellas: number; vista: boolean }
export interface PerfilTema { titulo: string; sub?: string; materiaId?: string; mateId?: string }
export interface PerfilPublico extends Persona {
  actualizado: number;
  materias?: { optativas: string[]; favoritas: string[] };
  letras?: PerfilLetra[];
  canciones?: { canciones: PerfilCancion[]; artistas: PerfilArtista[] };
  peliculas?: PerfilPelicula[];
  favoritos?: { mates: string[]; temas: PerfilTema[] };
}

/** Id del chat entre dos personas: los dos uid ordenados, unidos con «_». */
export const chatIdCon = (yo: string, otro: string) => (yo < otro ? `${yo}_${otro}` : `${otro}_${yo}`);
export const otroDelChat = (chatId: string, yo: string) => chatId.split('_').find((u) => u !== yo) ?? '';
