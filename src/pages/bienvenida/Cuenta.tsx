import { CloseIcon } from '../../components/Icons';
import {
  arrancarSocial, entrarConGoogle, esCancelacion, faltaConfig, mensajeDeError, reintentarSocial, socialConfigurado,
  socialStore, useSocial, type Fase,
} from '../../data/social';
import { useSheet } from '../../lib/sheet';
import Entrar from '../social/Entrar';
import { AceptarTerminos } from '../social/Aceptacion';

// Cuenta desde la bienvenida. Este módulo trae Firebase: la bienvenida lo importa con import() solo
// cuando se toca «Con correo» o «Con Google», nunca al arrancar. El flujo (entrar, crear cuenta,
// aceptar las normas) es el mismo de Amigos: se reutilizan Entrar y AceptarTerminos.

/** Lo que la tarjeta de la bienvenida necesita saber de la sesión. */
export interface ResumenCuenta { fase: Fase; nombre: string | null }

const resumen = (): ResumenCuenta => {
  const s = socialStore.get();
  return { fase: s.fase, nombre: s.yo?.nombre || s.correo };
};

/** Sigue la sesión (llama a cb al momento y en cada cambio). Devuelve la función para dejar de seguirla. */
export function escucharCuenta(cb: (r: ResumenCuenta) => void): () => void {
  arrancarSocial();
  cb(resumen());
  return socialStore.subscribe(() => cb(resumen()));
}

/** Entrar con Google. Devuelve el error para mostrar, o null si salió bien o se canceló. */
export async function conGoogle(): Promise<string | null> {
  arrancarSocial();
  if (!socialConfigurado()) return 'Las cuentas aún no están disponibles en esta versión de la app. Todo lo demás funciona igual.';
  if (faltaConfig().includes('VITE_GOOGLE_WEB_CLIENT_ID')) return 'Entrar con Google aún no está disponible en esta versión de la app. Usa tu correo.';
  try {
    await entrarConGoogle();
    return null;
  } catch (err) {
    return esCancelacion(err) ? null : mensajeDeError(err);
  }
}

/** Hoja con el flujo de la cuenta según la fase de la sesión. Se pinta dentro de .bv (sin portal). */
export default function HojaCuenta({ onClose }: { onClose: () => void }) {
  const hoja = useSheet(onClose);
  const s = useSocial();
  return (
    <div ref={hoja.sheetRef} className={`${hoja.className} bv-hoja`} role="dialog" aria-label="Cuenta">
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">Tu cuenta</b>
      </div>
      <div className="ss-body bv-hoja-body">
        {s.fase === 'sin-config' && (
          <p className="muted bv-hoja-msg" role="status">
            Las cuentas aún no están disponibles en esta versión de la app. Todo lo demás funciona igual.
          </p>
        )}
        {(s.fase === 'apagado' || s.fase === 'cargando' || s.fase === 'creando') && !s.error && (
          <p className="muted sc-cargando bv-hoja-msg"><span className="ss-spin" aria-hidden />
            {s.fase === 'creando' ? 'Preparando tu cuenta…' : s.sinRed ? 'Sin conexión: se cargará en cuanto vuelva la red.' : 'Cargando…'}
          </p>
        )}
        {s.error && s.fase !== 'dentro' && s.fase !== 'aceptar' && (
          <div className="bv-hoja-msg">
            <p className="sc-error" role="alert">{s.error}</p>
            <button type="button" className="ss-btn" onClick={() => (s.fase === 'error' ? arrancarSocial() : reintentarSocial())}>Reintentar</button>
          </div>
        )}
        {s.fase === 'fuera' && <Entrar />}
        {s.fase === 'aceptar' && (
          <AceptarTerminos key={s.yo?.aceptado?.version ?? 'nueva'} edadInicial={s.yo?.aceptado?.edad} renovar={!!s.yo} />
        )}
        {s.fase === 'dentro' && (
          <div className="bv-hoja-listo" role="status">
            <b>Listo: entraste{s.yo?.nombre ? ` como ${s.yo.nombre}` : ''}</b>
            <p className="muted">Tus amigos y chats están en el menú, en Amigos.</p>
            <button type="button" className="ss-btn ss-primary" onClick={hoja.close}>Seguir</button>
          </div>
        )}
      </div>
    </div>
  );
}
