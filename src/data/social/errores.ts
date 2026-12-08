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
  'auth/operation-not-allowed': 'Ese método de acceso no está activado en Firebase (consola → Authentication).',
  'auth/invalid-api-key': 'La configuración de Firebase no es válida (revisa .env.local).',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'La configuración de Firebase no es válida (revisa .env.local).',
  'auth/internal-error': 'Algo falló en el servidor. Vuelve a intentarlo.',
  'auth/timeout': 'El servidor tardó demasiado. Revisa tu conexión y vuelve a intentarlo.',
  'auth/web-storage-unsupported': 'Este navegador no deja guardar la sesión. Desactiva el modo incógnito o prueba con otro.',
  'auth/app-not-authorized': 'Esta versión de la app no está autorizada en Firebase (revisa la clave de API y sus restricciones).',
  'auth/quota-exceeded': 'Se alcanzó el límite gratuito de hoy. Vuelve a intentarlo mañana.',
  // Google
  'auth/account-exists-with-different-credential': 'Ya hay una cuenta con ese correo creada con contraseña. Entra con tu correo y contraseña.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes y vuelve a intentarlo.',
  'auth/unauthorized-domain': 'Este sitio no está autorizado para entrar con Google (consola de Firebase → Authentication → Configuración → Dominios autorizados).',
  'auth/invalid-idp-response': 'Google no respondió bien. Vuelve a intentarlo.',
  // Base de datos
  'permission-denied': 'No tienes permiso para eso (¿siguen siendo amigos? ¿están publicadas las reglas?).',
  'unavailable': 'Sin conexión con el servidor. Revisa tu red y vuelve a intentarlo.',
  'failed-precondition': 'Falta configurar la base de datos (índices o caché). Revisa la consola de Firebase.',
  'resource-exhausted': 'Se alcanzó el límite gratuito de hoy. Vuelve a intentarlo mañana.',
  'deadline-exceeded': 'El servidor tardó demasiado. Vuelve a intentarlo.',
  'not-found': 'Ya no existe.',
  'aborted': 'Hubo un cruce con otro cambio. Vuelve a intentarlo.',
  'unauthenticated': 'Tu sesión terminó. Vuelve a entrar.',
};

/** ¿La persona cerró o canceló la ventana de Google? (no se muestra ningún error) */
export function esCancelacion(e: unknown): boolean {
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
  if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled', 'USER_CANCELLED'].includes(code)) return true;
  const msg = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  return /cancel/i.test(msg);
}

export function mensajeDeError(e: unknown): string {
  if (e instanceof SocialError) return e.message;
  const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : '';
  if (code && MENSAJES[code]) return MENSAJES[code];
  const msg = e instanceof Error ? e.message : '';
  if (/offline/i.test(msg) || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return 'Sin conexión a internet. Vuelve a intentarlo cuando tengas red.';
  }
  if (msg === 'sin-config') return 'La parte social aún no está configurada.';
  // Errores del inicio de sesión nativo de Google (Credential Manager, plugin social-login)
  if (/developer console|DEVELOPER_ERROR|10:|28444|not set up correctly/i.test(msg)) {
    return 'Entrar con Google no está listo en esta versión de la app (falta registrar su huella SHA-1 en Firebase). Mientras, entra con tu correo.';
  }
  if (/no credential|NoCredential|no google account/i.test(msg)) {
    return 'No hay cuentas de Google en este teléfono. Agrega una en Ajustes → Cuentas, o entra con tu correo.';
  }
  if (/network|failed to fetch|timeout|timed out/i.test(msg)) return 'Sin conexión a internet. Revisa tu red y vuelve a intentarlo.';
  if (/chunk|dynamically imported|import/i.test(msg)) return 'No se pudo cargar la parte social. Revisa tu conexión.';
  return 'Algo salió mal. Vuelve a intentarlo.';
}
