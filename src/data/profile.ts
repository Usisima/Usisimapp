import { useSyncExternalStore } from 'react';

// Almacenes pequeños guardados en el teléfono (localStorage) y compartidos por toda la app

export function createStore<T extends object>(key: string | null, initial: T) {
  let value: T = initial;
  try {
    const raw = key && localStorage.getItem(key);
    if (raw) value = { ...initial, ...JSON.parse(raw) };
    else if (key) localStorage.setItem(key, JSON.stringify(value)); // fija 'since' la primera vez
  } catch { /* se usan los valores iniciales */ }
  const subs = new Set<() => void>();
  return {
    get: () => value,
    set(patch: Partial<T>) {
      value = { ...value, ...patch };
      try { if (key) localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin espacio: queda en memoria */ }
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
