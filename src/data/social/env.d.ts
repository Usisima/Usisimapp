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
  // «ID de cliente web» de Authentication → Método de acceso → Google en la consola de Firebase
  // (termina en .apps.googleusercontent.com). Solo lo usa el APK para entrar con Google.
  readonly VITE_GOOGLE_WEB_CLIENT_ID?: string;
  // Dirección de la página de invitación publicada con Firebase Hosting (carpeta hosting/), p. ej.
  // https://usisima-99092.web.app. Sin ella las invitaciones llevan solo el código, sin enlace.
  readonly VITE_SOCIAL_ENLACE_BASE?: string;
}
