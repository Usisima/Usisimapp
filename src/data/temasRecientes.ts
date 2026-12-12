import { useSyncExternalStore } from 'react';
import { createStore } from './profile';

// Temas de materias leídos hace poco (el más reciente primero), para «Seguir leyendo» en Inicio.
// Tocar uno abre la página de su materia en ese tema. temaId puede ser un resultado de Avance, un
// tema del temario («3», «3.2») o una pieza de la pestaña Clase («c:<id>»). «titulo» y «tipo» son
// los que tenía al leerlo (tipo es la etiqueta visible: «Demostración», «Ejercicio», «Tema»…);
// Inicio prefiere el nombre actual cuando puede leerlo (resultados y piezas de Clase cargadas).
// Las entradas viejas pueden no traer titulo.
export interface TemaReciente { materiaId: string; temaId: string; titulo?: string; tipo?: string }

const MAX = 12; // los que se guardan; Inicio muestra los primeros
const store = createStore<{ list: TemaReciente[] }>('usisima:temas-recientes', { list: [] });
export const useTemasRecientes = () => useSyncExternalStore(store.subscribe, store.get).list;
export function pushTemaReciente(t: TemaReciente) {
  const l = store.get().list;
  const mismo = (x: TemaReciente) => x.materiaId === t.materiaId && x.temaId === t.temaId;
  // Si esta vez no llega título o tipo, se conservan los que ya tenía guardados
  const previo = l.find(mismo);
  const nuevo: TemaReciente = { materiaId: t.materiaId, temaId: t.temaId };
  const titulo = t.titulo || previo?.titulo, tipo = t.tipo || previo?.tipo;
  if (titulo) nuevo.titulo = titulo;
  if (tipo) nuevo.tipo = tipo;
  const p = l[0];
  // Ya es el primero y no cambió nada: no se reescribe
  if (p && mismo(p) && p.titulo === nuevo.titulo && p.tipo === nuevo.tipo) return;
  store.set({ list: [nuevo, ...l.filter((x) => !mismo(x))].slice(0, MAX) });
}
