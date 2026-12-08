/// <reference types="vite/client" />

// Variables de entorno de la parte social (Firebase). Van en .env.local (ver .env.example); si
// faltan, la sección social se muestra como «aún no configurada» y el resto de la app funciona igual.
interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
}
