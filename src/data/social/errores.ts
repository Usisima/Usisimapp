// Errores de Firebase (y los propios de la capa social) traducidos a un mensaje para la pantalla

/** Error con un mensaje ya listo para mostrar. */
export class SocialError extends Error {}

const MENSAJES: Record<string, string> = {
  // Cuenta
  'auth/invalid-email': 'Ese correo no es válido.',
  'auth/missing-email': 'Escribe tu correo.',
  'auth/missing-password': 'Escribe tu contraseña.',
  'auth/user-not-found': 'No hay ninguna cuenta con ese correo.',
  'auth/wrong-password': 'La contraseña no es correcta.',
  'auth/invalid-credential': 'El correo o la contraseña no son correctos.',
  'auth/invalid-login-credentials': 'El correo o la contraseña no son correctos.',
  'auth/email-already-in-use': 'Ya hay una cuenta con ese correo. Prueba a entrar.',
  'auth/weak-password': 'La contraseña es muy corta: usa al menos 6 caracteres.',
  'auth/password-does-not-meet-requirements': 'La contraseña no cumple los requisitos: usa al menos 6 caracteres.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  'auth/user-disabled': 'Esta cuenta está desactivada.',
  'auth/network-request-failed': 'Sin conexión a internet. Revisa tu red y vuelve a intentarlo.',
  'auth/requires-recent-login': 'Por seguridad, vuelve a escribir tu contraseña.',
  'auth/user-mismatch': 'Esa contraseña es de otra cuenta.',
  'auth/operation-not-allowed': 'El acceso con correo no está activado en Firebase (consola → Authentication).',
  'auth/invalid-api-key': 'La configuración de Firebase no es válida (revisa .env.local).',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'La configuración de Firebase no es válida (revisa .env.local).',
  'auth/internal-error': 'Algo falló en el servidor. Vuelve a intentarlo.',
  // Base de datos
  'permission-denied': 'No tienes permiso para eso (¿siguen siendo amigos? ¿están publicadas las reglas?).',
  'unavailable': 'Sin conexión con el servidor. Se reintentará al volver la red.',
  'failed-precondition': 'Falta configurar la base de datos (índices o caché). Revisa la consola de Firebase.',
  'resource-exhausted': 'Se alcanzó el límite gratuito de hoy. Vuelve a intentarlo mañana.',
  'deadline-exceeded': 'El servidor tardó demasiado. Vuelve a intentarlo.',
  'not-found': 'Ya no existe.',
  'aborted': 'Hubo un cruce con otro cambio. Vuelve a intentarlo.',
  'unauthenticated': 'Tu sesión terminó. Vuelve a entrar.',
};

export function mensajeDeError(e: unknown): string {
  if (e instanceof SocialError) return e.message;
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
  if (code && MENSAJES[code]) return MENSAJES[code];
  const msg = e instanceof Error ? e.message : '';
  if (/offline/i.test(msg) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return 'Sin conexión a internet. Vuelve a intentarlo cuando tengas red.';
  }
  if (msg === 'sin-config') return 'La parte social aún no está configurada.';
  if (/chunk|dynamically imported|import/i.test(msg)) return 'No se pudo cargar la parte social. Revisa tu conexión.';
  return 'Algo salió mal. Vuelve a intentarlo.';
}
