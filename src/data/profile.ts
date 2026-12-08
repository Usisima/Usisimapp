import { useSyncExternalStore } from 'react';

// Almacenes pequeños guardados en el teléfono (localStorage) y compartidos por toda la app

// ¿El valor guardado tiene la misma forma que el inicial? (lista con lista, objeto con objeto,
// texto con texto...). Un inicial null acepta cualquier valor.
function sameShape(init: unknown, v: unknown) {
  if (init === null) return v !== undefined;
  if (Array.isArray(init)) return Array.isArray(v);
  if (typeof init === 'object') return typeof v === 'object' && v !== null && !Array.isArray(v);
  return typeof v === typeof init;
}

// Lo guardado sobre los valores iniciales. Un campo con otra forma (dato dañado o de una versión
// vieja) vuelve a su valor inicial en lugar de romper la pantalla que lo lee; los campos que ya no
// existen se conservan tal cual. fixed: faltaba algún campo o se corrigió, hay que guardarlo.
function merge<T extends object>(initial: T, saved: unknown): { value: T; fixed: boolean } {
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return { value: initial, fixed: true };
  const value = { ...saved } as Record<string, unknown>;
  let fixed = false;
  for (const [k, init] of Object.entries(initial)) {
    if (!sameShape(init, value[k])) { value[k] = init; fixed = true; }
  }
  return { value: value as T, fixed };
}

export function createStore<T extends object>(key: string | null, initial: T) {
  let value: T = initial;
  const save = () => {
    try { if (key) localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin espacio: queda en memoria */ }
  };
  if (key) {
    let saved: unknown = undefined;
    try { saved = JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { /* texto dañado: valores iniciales */ }
    const r = merge(initial, saved);
    value = r.value;
    if (r.fixed) save(); // fija 'since' la primera vez (y los campos nuevos o corregidos)
  }
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(patch: Partial<T>) {
      value = { ...value, ...patch };
      save();
      subs.forEach((f) => f());
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => { subs.delete(f); };
    },
  };
}

export interface Profile { name: string; photo: string | null; since: number }
export interface Settings { animatedBg: boolean; tabAnim: boolean }

export const profileStore = createStore<Profile>('usisima:perfil', { name: 'Usuario', photo: null, since: Date.now() });
export const settingsStore = createStore<Settings>('usisima:ajustes', { animatedBg: true, tabAnim: true });
export const menuStore = createStore<{ open: boolean }>(null, { open: false }); // no se guarda

// Matemáticos abiertos hace poco, del más reciente al más antiguo (para «Recientes» en Inicio)
export const recentStore = createStore<{ ids: string[] }>('usisima:recientes', { ids: [] });
export const useRecent = () => useSyncExternalStore(recentStore.subscribe, recentStore.get).ids;
export function pushRecent(id: string) {
  const ids = recentStore.get().ids;
  if (ids[0] === id) return;
  recentStore.set({ ids: [id, ...ids.filter((x) => x !== id)].slice(0, 15) });
}

export const useProfile = () => useSyncExternalStore(profileStore.subscribe, profileStore.get);
export const useSettings = () => useSyncExternalStore(settingsStore.subscribe, settingsStore.get);
export const useMenu = () => useSyncExternalStore(menuStore.subscribe, menuStore.get).open;
export const openMenu = () => menuStore.set({ open: true });
export const closeMenu = () => menuStore.set({ open: false });

// Foto elegida → cuadrado de 320 px recortado al centro, en JPEG (cabe de sobra en localStorage)
export function photoFromFile(file: File): Promise<string> {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height), size = 320;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('imagen')); };
    img.src = url;
  });
}
