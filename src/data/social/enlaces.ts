import { useSyncExternalStore } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { createStore } from '../profile';
import { CODIGO_ABC, CODIGO_LARGO } from './modelo';

// Enlaces para agregar a alguien. Formas que se reconocen:
//   https://<proyecto>.web.app/agregar/ABC2345   (página de Firebase Hosting, carpeta hosting/)
//   usisima://agregar/ABC2345                     (abre el APK directo; lo usa esa página)
//   un texto cualquiera que traiga el código (la invitación pegada entera)
// Abrir uno en el teléfono abre la app (intent-filter en AndroidManifest), que deja el código en
// `codigoPendiente`; Amigos lo pone en «Agregar» y lo busca en cuanto la sesión está lista.
// Este archivo no carga Firebase: se usa desde el arranque de la app.

const valido = (c: string) => c.length === CODIGO_LARGO && [...c].every((ch) => CODIGO_ABC.includes(ch));

/**
 * Dirección pública de la página de invitación (sin «/» final), o null si aún no se publicó. Se
 * activa con VITE_SOCIAL_ENLACE_BASE (p. ej. https://usisima-99092.web.app) después de
 * `firebase deploy --only hosting`: así nunca se comparte un enlace que aún no existe.
 */
export function baseEnlace(): string | null {
  const b = import.meta.env.VITE_SOCIAL_ENLACE_BASE?.trim().replace(/\/+$/, '');
  return b && /^https:\/\//.test(b) ? b : null;
}

/** Enlace para agregarte, o null sin página publicada (se comparte solo el código). */
export function enlaceDe(codigo: string): string | null {
  const b = baseEnlace();
  return b ? `${b}/agregar/${codigo}` : null;
}

/**
 * Saca un código de lo que haya: un enlace, la invitación pegada entera o el código suelto
 * (con espacios o guiones, en minúsculas…). null si no hay ninguno válido.
 */
export function codigoDeTexto(t: string): string | null {
  if (!t) return null;
  // 1. Un enlace (https o usisima://), o ?c=… / #c=…
  const m = t.match(/agregar\/([A-Za-z0-9]{7})(?![A-Za-z0-9])/) ?? t.match(/[?#&]c=([A-Za-z0-9]{7})(?![A-Za-z0-9])/);
  if (m && valido(m[1].toUpperCase())) return m[1].toUpperCase();
  // 2. Texto corto: el código tal cual, aunque venga en minúsculas o con separadores
  const limpio = t.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (t.trim().length <= CODIGO_LARGO + 4) return valido(limpio) ? limpio : null;
  // 3. Texto largo (la invitación): la última palabra de 7 en mayúsculas que sea un código. Las
  // palabras de la invitación van en minúsculas, así que no se confunden con él.
  const palabras = t.match(/(?<![A-Za-z0-9ÁÉÍÓÚÑáéíóúñ])[A-Z0-9]{7}(?![A-Za-z0-9ÁÉÍÓÚÑáéíóúñ])/g) ?? [];
  for (let i = palabras.length - 1; i >= 0; i--) if (valido(palabras[i])) return palabras[i];
  return null;
}

// ---------- Código pendiente (llegó por un enlace) ----------
export const enlaceStore = createStore<{ codigo: string | null }>(null, { codigo: null });
export const useCodigoPendiente = () => useSyncExternalStore(enlaceStore.subscribe, () => enlaceStore.get().codigo);
/** Lo toma quien lo vaya a usar (Amigos → «Agregar»): ya no queda pendiente. */
export function tomarCodigoPendiente(): string | null {
  const c = enlaceStore.get().codigo;
  if (c) enlaceStore.set({ codigo: null });
  return c;
}

/** ¿Es un enlace de agregar? Si lo es, deja su código pendiente y devuelve true. */
export function abrirEnlace(url: string | null | undefined): boolean {
  if (!url || !/agregar|[?#&]c=/.test(url)) return false;
  const codigo = codigoDeTexto(url);
  if (!codigo) return false;
  enlaceStore.set({ codigo });
  return true;
}

let escuchando = false;
/**
 * Escucha los enlaces que abren la app (en el APK: al arrancar con uno y con la app ya abierta; en
 * la web: el de la dirección actual). `alAbrir` se llama cuando llega un código válido, para llevar
 * a la persona a Amigos. Devuelve una función para dejar de escuchar.
 *
 *   useEffect(() => escucharEnlaces(() => changeTab('social')), []);
 */
export function escucharEnlaces(alAbrir: () => void): () => void {
  if (escuchando) return () => {};
  escuchando = true;
  let vivo = true;
  const ver = (url: string | null | undefined) => { if (vivo && abrirEnlace(url)) alAbrir(); };
  let quitar: (() => void) | null = null;
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('App')) {
    // Arranque en frío con un enlace, y enlaces que llegan con la app abierta (launchMode singleTask)
    CapApp.getLaunchUrl().then((r) => ver(r?.url)).catch(() => {});
    CapApp.addListener('appUrlOpen', (e) => ver(e.url))
      .then((h) => { if (vivo) quitar = () => { h.remove().catch(() => {}); }; else h.remove().catch(() => {}); })
      .catch(() => {});
  } else if (typeof location !== 'undefined') {
    ver(location.href);
  }
  return () => { vivo = false; escuchando = false; quitar?.(); };
}
