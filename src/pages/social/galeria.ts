// Elegir una foto de la galería con un <input type="file" accept="image/*">. En el APK, el WebView
// de Capacitor abre el selector del sistema (en Android 13+ el selector de fotos, que no pide
// permiso). Si núcleo trae src/lib/permisos.ts con pedirPermisoFotos(), se pide antes por si el
// teléfono lo necesita; si el archivo no existe, se abre directo (import.meta.glob no falla).

const permisos = import.meta.glob<{ pedirPermisoFotos?: () => Promise<unknown> }>('../../lib/permisos.ts');

/**
 * Abre la galería. Devuelve false si el sistema ya no deja abrirla (el permiso tardó y se perdió el
 * «toque» que la autoriza): la pantalla pide tocar otra vez.
 */
export async function abrirGaleria(input: HTMLInputElement | null): Promise<boolean> {
  if (!input) return false;
  const cargar = Object.values(permisos)[0];
  if (cargar) {
    try { await (await cargar()).pedirPermisoFotos?.(); } catch { /* sin permiso: el selector del sistema igual puede abrir */ }
  }
  const act = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
  if (act && !act.isActive) return false;
  input.click();
  return true;
}
