import { useSyncExternalStore } from 'react';
import { createStore } from './profile';

// Temas de materias leídos hace poco (el más reciente primero), para la cuadrícula corta bajo el
// saludo en Inicio. Tocar uno abre la página de su materia en ese tema. Lo que cuenta son los ids:
// Inicio lee el nombre actual del resultado al pintar (si se renombra, se ve el nuevo); «titulo» es
// solo el que tenía al leerlo y ya no se muestra (se acepta por compatibilidad).
export interface TemaReciente { materiaId: string; temaId: string; titulo?: string }

const MAX = 12; // los que se guardan; Inicio muestra los primeros
const store = createStore<{ list: TemaReciente[] }>('usisima:temas-recientes', { list: [] });
export const useTemasRecientes = () => useSyncExternalStore(store.subscribe, store.get).list;
export function pushTemaReciente(t: TemaReciente) {
  const l = store.get().list;
  if (l[0]?.materiaId === t.materiaId && l[0]?.temaId === t.temaId) return;
  t = { materiaId: t.materiaId, temaId: t.temaId };
  store.set({ list: [t, ...l.filter((x) => !(x.materiaId === t.materiaId && x.temaId === t.temaId))].slice(0, MAX) });
}
