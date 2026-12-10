// Capa social: lo único que la interfaz importa para hablar con el servidor. Ningún archivo fuera de
// src/data/social conoce a Firebase; si algún día cambia el proveedor, solo cambia esta carpeta.
// El modelo de datos está explicado en modelo.ts y las reglas en firestore.rules.

export * from './modelo';
export { socialConfigurado, faltaConfig } from './firebase';
export { SocialError, mensajeDeError, esCancelacion } from './errores';
export {
  useSocial, useNoLeidos, arrancarSocial, reintentarSocial, esperarSesion, huboSesion, socialStore, nombreLocal, aceptarTerminos,
  type EstadoSocial, type Fase,
} from './sesion';
export { entrar, entrarConGoogle, fotoDeGoogle, completarAlta, crearCuenta, recuperarClave, salir, borrarCuenta } from './cuenta';
export {
  buscarCodigo, limpiarCodigo, codigoValido, enviarSolicitud, aceptar, descartar, quitarAmigo, bloquear, desbloquear,
  publicarPerfil, cambiarVisible,
} from './amigos';
export { escucharChat, enviarMensaje, marcarLeido, resumenDe, NOMBRE_TIPO, type EscuchaChat } from './chats';
export { useDatosLocales, type DatosLocales } from './perfil';
export { tarjetaDe, claveCancion, type Compartible } from './tarjetas';
export { compartirCodigo, copiar, puedeCompartir, textoInvitacion, type ResultadoCompartir } from './compartir';
export {
  abrirEnlace, baseEnlace, codigoDeTexto, enlaceDe, escucharEnlaces, tomarCodigoPendiente, useCodigoPendiente,
} from './enlaces';
