import { Capacitor } from '@capacitor/core';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

// Único punto de la app que carga Firebase. El SDK se pide con import() la primera vez que se entra
// en lo social (o se comparte algo con un amigo): así queda en su propio chunk y no pesa al arrancar.
// Nada fuera de src/data/social debe importar 'firebase/*'.

const env = import.meta.env;
const CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

/** ¿Hay configuración de Firebase? Sin ella la sección social avisa y el resto de la app sigue igual. */
export const socialConfigurado = () => !!(CONFIG.apiKey && CONFIG.authDomain && CONFIG.projectId && CONFIG.appId);

/**
 * Variables que faltan en esta compilación (solo sus nombres, para el aviso de la pantalla social).
 * Incluye VITE_GOOGLE_WEB_CLIENT_ID en el APK, donde hace falta para entrar con Google.
 */
export function faltaConfig(): string[] {
  const f: string[] = [];
  if (!CONFIG.apiKey) f.push('VITE_FIREBASE_API_KEY');
  if (!CONFIG.authDomain) f.push('VITE_FIREBASE_AUTH_DOMAIN');
  if (!CONFIG.projectId) f.push('VITE_FIREBASE_PROJECT_ID');
  if (!CONFIG.appId) f.push('VITE_FIREBASE_APP_ID');
  if (Capacitor.isNativePlatform() && !env.VITE_GOOGLE_WEB_CLIENT_ID) f.push('VITE_GOOGLE_WEB_CLIENT_ID');
  return f;
}

export interface Fb {
  auth: Auth;
  db: Firestore;
  /** Módulo firebase/auth (funciones sueltas: signInWithEmailAndPassword, signInWithPopup…) */
  A: typeof import('firebase/auth');
  /** Módulo firebase/firestore (doc, onSnapshot, writeBatch…) */
  F: typeof import('firebase/firestore');
}

let carga: Promise<Fb> | null = null;

export function cargarFirebase(): Promise<Fb> {
  if (!socialConfigurado()) return Promise.reject(new Error('sin-config'));
  carga ??= (async () => {
    const [appM, A, F] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
    const app = appM.getApps()[0] ?? appM.initializeApp(CONFIG);
    // initializeAuth con IndexedDB y sin el resolvedor de ventanas emergentes: en el WebView de
    // Android no hay popups y getAuth() cargaría código e iframes que no se usan. En la web, entrar
    // con Google le pasa el resolvedor a signInWithPopup solo en ese momento (cuenta.ts).
    // La sesión vive en el IndexedDB del WebView (origen https://localhost del APK): sobrevive a
    // cerrar la app y a reiniciar el teléfono; solo se pierde al borrar los datos de la app. Si
    // IndexedDB no se puede abrir, queda localStorage, que también persiste.
    let auth: Auth;
    try {
      auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
    } catch {
      auth = A.getAuth(app); // ya inicializado (recarga en caliente de Vite)
    }
    auth.languageCode = 'es';
    // Caché persistente: lo último cargado se ve sin conexión y los envíos esperan a que vuelva la
    // red. En el navegador se comparte entre pestañas; en el APK hay una sola «pestaña» y el gestor
    // simple evita el sondeo entre pestañas. Si IndexedDB no está, queda en memoria.
    // experimentalAutoDetectLongPolling: si el WebView o la red (proxy, datos móviles con filtros)
    // corta el canal en streaming, Firestore cambia solo a sondeo largo en vez de quedarse mudo.
    const tabManager = Capacitor.isNativePlatform() ? F.persistentSingleTabManager({ forceOwnership: true }) : F.persistentMultipleTabManager();
    let db: Firestore;
    try {
      db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager }), experimentalAutoDetectLongPolling: true });
    } catch {
      try {
        db = F.initializeFirestore(app, { localCache: F.memoryLocalCache(), experimentalAutoDetectLongPolling: true });
      } catch {
        db = F.getFirestore(app); // ya inicializado (recarga en caliente de Vite)
      }
    }
    return { auth, db, A, F };
  })();
  // Si falló la descarga del chunk (sin conexión la primera vez), se podrá reintentar
  carga.catch(() => { carga = null; });
  return carga;
}
