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

export interface Fb {
  auth: Auth;
  db: Firestore;
  /** Módulo firebase/auth (funciones sueltas: signInWithEmailAndPassword…) */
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
    // Android no hay popups y getAuth() cargaría código e iframes que no se usan.
    let auth: Auth;
    try {
      auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
    } catch {
      auth = A.getAuth(app); // ya inicializado (recarga en caliente de Vite)
    }
    auth.languageCode = 'es';
    // Caché persistente: lo último cargado se ve sin conexión y los envíos esperan a que vuelva la
    // red. Con varias pestañas (navegador) se comparte; si IndexedDB no está, queda en memoria.
    let db: Firestore;
    try {
      db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
    } catch {
      try { db = F.initializeFirestore(app, { localCache: F.memoryLocalCache() }); } catch { db = F.getFirestore(app); }
    }
    return { auth, db, A, F };
  })();
  // Si falló la descarga del chunk (sin conexión la primera vez), se podrá reintentar
  carga.catch(() => { carga = null; });
  return carga;
}
