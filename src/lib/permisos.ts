import { Capacitor, registerPlugin } from '@capacitor/core';

// Permisos de Android que se piden al usarlos (no al abrir la app).
//
// Fotos: las pantallas que eligen una foto (perfil, portadas, avance, cuenta) usan
// <input type="file" accept="image/*">. En el APK, Capacitor lo abre con el selector del sistema:
// en Android 13+ es el selector de fotos, que no necesita ningún permiso (la app solo recibe la foto
// que eliges). En Android 12 o anterior el selector de documentos tampoco lo necesita, pero algunas
// galerías de fabricante sí piden READ_EXTERNAL_STORAGE: por eso va declarado en el manifiesto
// (solo hasta la API 32) y se pide aquí antes de abrir el selector.
//
// La petición en tiempo de uso necesita un plugin nativo; se usa el de la cámara (@capacitor/camera,
// alias de permiso «photos»). Se registra por nombre, sin importarlo: si el APK aún no lo trae, no
// se pide nada y el selector se abre igual (no es imprescindible).

type Estado = 'granted' | 'denied' | 'prompt' | 'prompt-with-rationale' | 'limited';
interface CamaraPermisos {
  checkPermissions(): Promise<{ photos?: Estado }>;
  requestPermissions(o: { permissions: ('photos' | 'camera')[] }): Promise<{ photos?: Estado }>;
}
const Camara = registerPlugin<CamaraPermisos>('Camera');

/** Versión de Android (0 si no es Android o no se sabe). */
function versionAndroid(): number {
  const m = /Android (\d+)/.exec(navigator.userAgent);
  return m ? Number(m[1]) : 0;
}

const concedido = (e?: Estado) => e === 'granted' || e === 'limited';

// true cuando no hace falta preguntar (navegador, Android 13+, sin plugin) o ya se concedió: las
// llamadas siguientes resuelven al instante, sin ir al lado nativo
let yaConcedido = Capacitor.getPlatform() !== 'android' || versionAndroid() >= 13 || !Capacitor.isPluginAvailable('Camera');

/**
 * Antes de abrir el selector de fotos. Devuelve false solo si la persona negó el permiso en un
 * Android que lo necesita; en ese caso conviene avisar («Permite el acceso a fotos en Ajustes»).
 * En el navegador, en Android 13+ o sin el plugin nativo, devuelve true sin preguntar.
 */
export function pedirPermisoFotos(): Promise<boolean> {
  if (yaConcedido) return Promise.resolve(true);
  return (async () => {
    try {
      const actual = await Camara.checkPermissions();
      if (concedido(actual.photos)) return (yaConcedido = true);
      const r = await Camara.requestPermissions({ permissions: ['photos'] });
      return (yaConcedido = concedido(r.photos));
    } catch {
      return true; // si el plugin falla, que el selector lo intente igual
    }
  })();
}
