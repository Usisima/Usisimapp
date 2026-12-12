import { useSyncExternalStore } from 'react';
import { createStore } from '../profile';
import { esNoticia, type Noticia } from './tipos';

// Noticias guardadas (estrella): se guarda el artículo completo para verlo sin red. Del más
// reciente guardado al más antiguo.

const store = createStore<{ items: Noticia[] }>('usisima:noticias-guardadas', { items: [] });
{
  // Limpieza al arrancar: descarta lo que no tenga forma de noticia (dato dañado o viejo)
  const l = store.get().items;
  const limpio = l.filter(esNoticia);
  if (limpio.length !== l.length) store.set({ items: limpio });
}

const items = () => store.get().items;
export const useGuardados = () => useSyncExternalStore(store.subscribe, items);
export const esGuardada = (id: string, l = items()) => l.some((n) => n.id === id);

export function toggleGuardada(n: Noticia) {
  const l = items();
  store.set({ items: l.some((x) => x.id === n.id) ? l.filter((x) => x.id !== n.id) : [n, ...l] });
}
