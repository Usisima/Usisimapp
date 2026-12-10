import { useState, type FormEvent } from 'react';
import { GoogleIcon } from '../../components/social/iconos';
import { crearCuenta, entrar, entrarConGoogle, esCancelacion, faltaConfig, mensajeDeError, recuperarClave } from '../../data/social';
import { useProfile } from '../../data/profile';
import { CamposAceptacion, errorAceptacion, MENSAJE_MENOR_13, type EdadElegida } from './Aceptacion';

type Modo = 'entrar' | 'crear' | 'recuperar';
const SIN_NOMBRE = 'Usuario'; // el nombre que trae el perfil mientras no se pone uno
// APK compilado sin el ID de cliente web: Google no puede funcionar, se dice en vez de fallar al tocar
const sinGoogle = () => faltaConfig().includes('VITE_GOOGLE_WEB_CLIENT_ID');

// Entrar o crear la cuenta (correo y contraseña, o con Google) y recuperar la contraseña. La cuenta
// solo sirve para lo social: lo demás de UsisiMath sigue guardado en el teléfono. Con Google, si la
// cuenta es nueva, el nombre y la aceptación se piden después (AceptarTerminos).
export default function Entrar() {
  const { name } = useProfile();
  const [modo, setModo] = useState<Modo>('entrar');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [nombre, setNombre] = useState(name === SIN_NOMBRE ? '' : name);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [edad, setEdad] = useState<EdadElegida>(null);
  const [acepto, setAcepto] = useState(false);

  const cambiar = (m: Modo) => { setModo(m); setError(null); setAviso(null); };
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    setError(null); setAviso(null);
    if (!correo.trim()) { setError('Escribe tu correo.'); return; }
    if (modo !== 'recuperar' && !clave) { setError('Escribe tu contraseña.'); return; }
    if (modo === 'crear' && !nombre.trim()) { setError('Escribe tu nombre: así te verán tus amigos.'); return; }
    if (modo === 'crear' && clave.length < 6) { setError('La contraseña es muy corta: usa al menos 6 caracteres.'); return; }
    if (modo === 'crear') { const e = errorAceptacion(edad, acepto); if (e) { setError(e); return; } }
    setOcupado(true);
    try {
      if (modo === 'entrar') await entrar(correo, clave);
      else if (modo === 'crear') await crearCuenta(correo, clave, edad === 'menor-con-permiso' ? 'menor-con-permiso' : 'adulto', nombre);
      else { await recuperarClave(correo); setAviso('Listo: revisa tu correo (y la carpeta de spam) para cambiar tu contraseña.'); }
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setOcupado(false);
    }
  };

  const conGoogle = async () => {
    if (ocupado) return;
    setError(null); setAviso(null);
    setOcupado(true);
    try {
      await entrarConGoogle();
    } catch (err) {
      if (!esCancelacion(err)) setError(mensajeDeError(err));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="sc-entrar">
      <p className="muted sc-intro">
        Con una cuenta tus amigos te encuentran por tu código, ven lo que decidas mostrar y pueden escribirte.
        Lo demás de UsisiMath sigue guardado solo en tu teléfono.
      </p>
      {modo !== 'recuperar' && (
        <div className="chips sc-modos" role="tablist">
          <button type="button" role="tab" aria-selected={modo === 'entrar'} className={modo === 'entrar' ? 'chip active' : 'chip'} onClick={() => cambiar('entrar')}>Ya tengo cuenta</button>
          <button type="button" role="tab" aria-selected={modo === 'crear'} className={modo === 'crear' ? 'chip active' : 'chip'} onClick={() => cambiar('crear')}>Crear cuenta</button>
        </div>
      )}
      <form className="sc-form" onSubmit={enviar} noValidate>
        {modo === 'recuperar' && <h2 className="sc-form-t">Recuperar contraseña</h2>}
        {modo === 'crear' && (
          <label>
            <span>Tu nombre</span>
            <input className="ss-q" value={nombre} maxLength={40} autoComplete="name" autoCapitalize="words" placeholder="¿Cómo te llamas?"
              onChange={(e) => setNombre(e.target.value)} />
          </label>
        )}
        <label>
          <span>Correo</span>
          <input className="ss-q" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false}
            value={correo} placeholder="tucorreo@ejemplo.com" onChange={(e) => setCorreo(e.target.value)} />
        </label>
        {modo !== 'recuperar' && (
          <label>
            <span>Contraseña</span>
            <input className="ss-q" type="password" autoComplete={modo === 'crear' ? 'new-password' : 'current-password'}
              value={clave} placeholder={modo === 'crear' ? 'Al menos 6 caracteres' : ''} onChange={(e) => setClave(e.target.value)} />
          </label>
        )}
        {modo === 'crear' && (
          <CamposAceptacion edad={edad} setEdad={(v) => { setEdad(v); setError(null); }} acepto={acepto} setAcepto={(v) => { setAcepto(v); setError(null); }} />
        )}
        {error && error !== MENSAJE_MENOR_13 && <p className="sc-error" role="alert">{error}</p>}
        {aviso && <p className="sc-ok" role="status">{aviso}</p>}
        <button type="submit" className="ss-btn ss-primary sc-submit" disabled={ocupado || (modo === 'crear' && (edad === 'menor-13' || !edad || !acepto))}>
          {ocupado ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : modo === 'crear' ? 'Crear cuenta' : 'Enviar correo'}
        </button>
        {modo === 'entrar' && <button type="button" className="link sc-olvide" onClick={() => cambiar('recuperar')}>Olvidé mi contraseña</button>}
        {modo !== 'recuperar' && (<>
          <p className="sc-o" aria-hidden><span>o</span></p>
          <button type="button" className="ss-btn sc-google" disabled={ocupado || sinGoogle()} onClick={conGoogle}>
            <GoogleIcon /> Continuar con Google
          </button>
          <p className="muted sc-google-nota">{sinGoogle()
            ? 'Entrar con Google aún no está disponible en esta versión de la app (falta VITE_GOOGLE_WEB_CLIENT_ID). Usa tu correo.'
            : 'De Google solo tomamos tu foto de perfil; tu nombre lo eliges tú.'}</p>
        </>)}
        {modo === 'recuperar' && <button type="button" className="link sc-olvide" onClick={() => cambiar('entrar')}>‹ Volver a entrar</button>}
      </form>
    </div>
  );
}
