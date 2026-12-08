import { useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons';
import {
  PARTES, borrarCuenta, cambiarVisible, desbloquear, esCancelacion, mensajeDeError, salir, useDatosLocales, useSocial, type Parte,
} from '../../data/social';
import { useSheet } from '../../lib/sheet';
import type { Tab } from '../../components/BottomNav';

// Privacidad y cuenta: qué partes de tu perfil ven tus amigos (por defecto solo nombre y foto),
// a quién bloqueaste, cerrar sesión y borrar la cuenta.
export default function Privacidad({ onClose, onNavigate, soloCuenta = false }: {
  onClose: () => void;
  onNavigate: (t: Tab) => void;
  /** Sin aceptar los textos vigentes: solo los textos, cerrar sesión y borrar la cuenta. */
  soloCuenta?: boolean;
}) {
  const hoja = useSheet(onClose);
  const s = useSocial();
  const datos = useDatosLocales();
  const [error, setError] = useState<string | null>(null);
  const [borrando, setBorrando] = useState<'no' | 'preguntar' | 'borrando'>('no');
  const [clave, setClave] = useState('');
  const yo = s.yo;
  const google = s.metodo === 'google'; // se confirma volviendo a elegir la cuenta de Google
  if (!yo) return null;

  const alternar = (k: Parte) => {
    setError(null);
    cambiarVisible({ ...yo.visible, [k]: !yo.visible[k] }, datos).catch((e) => setError(mensajeDeError(e)));
  };
  const cerrarSesion = async () => {
    try { await salir(); } catch (e) { setError(mensajeDeError(e)); }
  };
  const borrar = async () => {
    if (!google && !clave) { setError('Escribe tu contraseña para confirmar.'); return; }
    setError(null);
    setBorrando('borrando');
    try {
      await borrarCuenta(clave);
      // Al borrarse la cuenta, la sesión se cierra sola y la página vuelve a «Entrar»
    } catch (e) {
      setError(esCancelacion(e) ? null : mensajeDeError(e));
      setBorrando('preguntar');
    }
  };

  return createPortal(
    <div ref={hoja.sheetRef} className={`${hoja.className} sc-hoja`}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">Privacidad y cuenta</b>
      </div>
      <div className="ss-body sc-privacidad">
        {!soloCuenta && (<>
        <h3 className="sc-h3">Qué ven tus amigos</h3>
        <p className="muted">Tu nombre, tu foto y tu código siempre. Lo demás, solo lo que enciendas aquí.</p>
        <div className="sc-ajustes glass">
          {PARTES.map((p) => (
            <button key={p.id} type="button" className="sc-ajuste" role="switch" aria-checked={yo.visible[p.id]} onClick={() => alternar(p.id)}>
              <span><b>{p.label}</b><small>{p.detalle}</small></span>
              <i className={yo.visible[p.id] ? 'switch on' : 'switch'} aria-hidden />
            </button>
          ))}
        </div>
        <p className="muted sc-nota">Tus amigos ven una copia que se pone al día cada vez que abres Amigos o cambias esto.</p>

        <h3 className="sc-h3">Bloqueados</h3>
        {s.bloqueados.length ? (
          <div className="sc-lista">
            {s.bloqueados.map((b) => (
              <div key={b.uid} className="sc-fila">
                <span className="sc-fila-txt"><b>{b.nombre}</b><small>No puede agregarte ni escribirte</small></span>
                <button type="button" className="chip" onClick={() => desbloquear(b.uid).catch((e) => setError(mensajeDeError(e)))}>Desbloquear</button>
              </div>
            ))}
          </div>
        ) : <p className="muted">No has bloqueado a nadie.</p>}
        </>)}

        <button type="button" className="link sc-legal-ir" onClick={() => onNavigate('legal')}>Privacidad y términos ›</button>

        <h3 className="sc-h3">Cuenta</h3>
        {s.correo && <p className="muted">Entraste {google ? 'con Google ' : ''}como <b className="sc-correo">{s.correo}</b></p>}
        {error && <p className="sc-error" role="alert">{error}</p>}
        <button type="button" className="ss-btn ss-ghost" onClick={cerrarSesion}>Cerrar sesión</button>
        {borrando === 'no' ? (
          <button type="button" className="ss-btn ss-ghost sc-peligro" onClick={() => setBorrando('preguntar')}>Borrar mi cuenta</button>
        ) : (
          <div className="sc-borrar glass">
            <b>¿Borrar tu cuenta?</b>
            <p className="muted">Se borran tu perfil, tu código, tus amistades, tus solicitudes y los mensajes que enviaste. Lo que tienes guardado en el teléfono (materias, letras, películas…) no se toca. No se puede deshacer.</p>
            {google ? (
              <p className="muted">Para confirmar, vuelve a elegir tu cuenta de Google.</p>
            ) : (
              <input className="ss-q" type="password" autoComplete="current-password" placeholder="Tu contraseña" value={clave}
                aria-label="Tu contraseña" onChange={(e) => setClave(e.target.value)} />
            )}
            <span className="sc-btns">
              <button type="button" className="chip" disabled={borrando === 'borrando'} onClick={() => { setBorrando('no'); setClave(''); setError(null); }}>Cancelar</button>
              <button type="button" className="chip danger" disabled={borrando === 'borrando'} onClick={borrar}>
                {borrando === 'borrando' ? 'Borrando…' : 'Borrar para siempre'}
              </button>
            </span>
          </div>
        )}
        <div className="sc-holgura" aria-hidden />
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
