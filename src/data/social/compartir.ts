import { Capacitor, registerPlugin } from '@capacitor/core';

// Compartir tu código para que te agreguen. Orden de preferencia:
// 1. La hoja nativa de Android, si el APK trae el plugin Share de Capacitor (@capacitor/share; se
//    usa por su nombre, sin importar el paquete, así funciona en cuanto se instale).
// 2. navigator.share (Chrome en el teléfono; el WebView de Android no lo tiene).
// 3. Copiar al portapapeles.

interface SharePlugin { share(o: { title?: string; text?: string; dialogTitle?: string }): Promise<unknown> }
const Share = registerPlugin<SharePlugin>('Share');

export type ResultadoCompartir = 'compartido' | 'copiado' | 'cancelado' | 'error';

export const textoInvitacion = (codigo: string) =>
  `¡Agrégame en Usisima! Abre «Amigos», toca «Agregar» y escribe mi código: ${codigo}`;

const cancelado = (e: unknown) => /cancel|abort/i.test(e instanceof Error ? `${e.name} ${e.message}` : String(e));

export async function compartirCodigo(codigo: string): Promise<ResultadoCompartir> {
  const text = textoInvitacion(codigo);
  if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Share')) {
    try { await Share.share({ title: 'Usisima', text, dialogTitle: 'Compartir tu código' }); return 'compartido'; } catch (e) { if (cancelado(e)) return 'cancelado'; }
  }
  if (typeof navigator.share === 'function') {
    try { await navigator.share({ title: 'Usisima', text }); return 'compartido'; } catch (e) { if (cancelado(e)) return 'cancelado'; }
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
