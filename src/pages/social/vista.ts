import { useSyncExternalStore } from 'react';
import { createStore } from '../../data/profile';

// Qué capas de lo social están abiertas (perfil de un amigo, chat, privacidad). Vive fuera de la
// página: al abrir un matemático o una materia desde un chat y regresar, el chat sigue abierto.
interface Vista { amigo: string | null; chat: string | null; privacidad: boolean }

export const vistaSocial = createStore<Vista>(null, { amigo: null, chat: null, privacidad: false });
export const useVista = () => useSyncExternalStore(vistaSocial.subscribe, vistaSocial.get);

export const abrirAmigo = (uid: string) => vistaSocial.set({ amigo: uid });
export const abrirChat = (uid: string) => vistaSocial.set({ chat: uid });
export const abrirPrivacidad = () => vistaSocial.set({ privacidad: true });
export const cerrarAmigo = () => vistaSocial.set({ amigo: null });
export const cerrarChat = () => vistaSocial.set({ chat: null });
export const cerrarPrivacidad = () => vistaSocial.set({ privacidad: false });
/** Al salir de la cuenta: nada abierto. */
export const cerrarTodo = () => vistaSocial.set({ amigo: null, chat: null, privacidad: false });
