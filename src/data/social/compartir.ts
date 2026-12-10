import { Capacitor, registerPlugin } from '@capacitor/core';
import { enlaceDe } from './enlaces';

// Compartir tu código para que te agreguen. Orden de preferencia:
// 1. La hoja nativa de Android, si el APK trae el plugin Share de Capacitor (@capacitor/share; se
//    usa por su nombre, sin importar el paquete, así funciona en cuanto se instale).
// 2. navigator.share (Chrome en el teléfono; el WebView de Android no lo tiene).
// 3. Copiar al portapapeles.
// Si la página de invitación está publicada (enlaces.ts), la invitación lleva además un enlace que
// abre la app con el código ya puesto.

interface SharePlugin { share(o: { title?: string; text?: string; url?: string; dialogTitle?: string }): Promise<unknown> }
const Share = registerPlugin<SharePlugin>('Share');

export type ResultadoCompartir = 'compartido' | 'copiado' | 'cancelado' | 'error';

export function textoInvitacion(codigo: string): string {
  const enlace = enlaceDe(codigo);
  return enlace
    ? `¡Agrégame en UsisiMath! Toca este enlace: ${enlace}
O abre «Amigos» y escribe mi código: ${codigo}`
    : `¡Agrégame en UsisiMath! Abre «Amigos», toca «Agregar» y escribe mi código: ${codigo}`;
}

const cancelado = (e: unknown) => /cancel|abort/i.test(e instanceof Error ? `${e.name} ${e.message}` : String(e));

/** ¿Hay hoja de compartir (nativa o del navegador)? Si no, «Compartir» copia la invitación. */
export const puedeCompartir = () =>
  (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Share')) || typeof navigator.share === 'function';

export async function compartirCodigo(codigo: string): Promise<ResultadoCompartir> {
  const text = textoInvitacion(codigo);
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Share')) {
    try { await Share.share({ title: 'UsisiMath', text, dialogTitle: 'Compartir tu código' }); return 'compartido'; } catch (e) { if (cancelado(e)) return 'cancelado'; }
  }
  if (typeof navigator.share === 'function') {
    try { await navigator.share({ title: 'UsisiMath', text }); return 'compartido'; } catch (e) { if (cancelado(e)) return 'cancelado'; }
  }
  return (await copiar(text)) ? 'copiado' : 'error';
}

export async function copiar(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Sin permiso de portapapeles: el método antiguo con un campo oculto
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* nada */ }
    ta.remove();
    return ok;
  }
}
