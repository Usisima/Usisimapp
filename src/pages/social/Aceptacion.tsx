import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons';
import FotoPersona from '../../components/social/FotoPersona';
import { photoFromFile, profileStore } from '../../data/profile';
import { LIM, aceptarTerminos, completarAlta, fotoDeGoogle, salir, type Edad } from '../../data/social';
import { useSheet } from '../../lib/sheet';
import { abrirGaleria } from './galeria';
import { DocumentoLegal, type DocLegal } from '../legal/Legal';

// Aceptación al crear la cuenta: edad declarada y casilla de Términos, Aviso de privacidad y Normas
// de la comunidad (cada nombre abre el documento en una hoja). Con menos de 13 años no se crea cuenta.

export type EdadElegida = Edad | 'menor-13' | null;

const EDADES: { id: Exclude<EdadElegida, null>; label: string }[] = [
  { id: 'adulto', label: '18 o más' },
  { id: 'menor-con-permiso', label: 'Menor de 18 con permiso' },
  { id: 'menor-13', label: 'Menor de 13' },
];

export const MENSAJE_MENOR_13 = 'Lo sentimos: para tener cuenta necesitas 13 años o más. Todo lo demás de UsisiMath (materias, letras, películas, matemáticos) funciona igual sin cuenta.';

/** ¿Se puede crear la cuenta con lo elegido? Devuelve el error para mostrar, o null. */
export function errorAceptacion(edad: EdadElegida, acepto: boolean): string | null {
  if (!edad) return 'Elige tu edad.';
  if (edad === 'menor-13') return MENSAJE_MENOR_13;
  if (!acepto) return 'Para crear la cuenta tienes que aceptar los Términos, el Aviso de privacidad y las Normas de la comunidad.';
  return null;
}

export function CamposAceptacion({ edad, setEdad, acepto, setAcepto }: {
  edad: EdadElegida; setEdad: (e: EdadElegida) => void; acepto: boolean; setAcepto: (v: boolean) => void;
}) {
  const [doc, setDoc] = useState<DocLegal | null>(null);
  const enlace = (id: DocLegal, texto: string) => (
    <button type="button" className="link sc-legal-link" onClick={(e) => { e.preventDefault(); setDoc(id); }}>{texto}</button>
  );
  return (
    <div className="sc-acepta">
      <span className="sc-acepta-t">Tu edad</span>
      <div className="chips sc-edades" role="radiogroup" aria-label="Tu edad">
        {EDADES.map((e) => (
          <button key={e.id} type="button" role="radio" aria-checked={edad === e.id}
            className={edad === e.id ? 'chip active' : 'chip'} onClick={() => setEdad(e.id)}>{e.label}</button>
        ))}
      </div>
      {edad === 'menor-13' ? (
        <p className="sc-aviso" role="status">{MENSAJE_MENOR_13}</p>
      ) : (
        <label className="sc-casilla">
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
          <span>
            Tengo 18 años o más, o cuento con el consentimiento de mi madre, padre o tutor, y acepto
            los {enlace('terminos', 'Términos')}, el {enlace('privacidad', 'Aviso de privacidad')} y
            las {enlace('comunidad', 'Normas de la comunidad')}.
          </span>
        </label>
      )}
      {doc && <HojaLegal id={doc} onClose={() => setDoc(null)} />}
    </div>
  );
}

/** Un documento legal en una hoja (los enlaces entre documentos se siguen dentro). */
export function HojaLegal({ id, onClose }: { id: DocLegal; onClose: () => void }) {
  const hoja = useSheet(onClose);
  const [actual, setActual] = useState<DocLegal>(id);
  return createPortal(
    <div ref={hoja.sheetRef} className={`${hoja.className} sc-hoja`}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">UsisiMath</b>
      </div>
      <div className="ss-body sc-legal"><DocumentoLegal id={actual} onAbrirDoc={setActual} /></div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}

const SIN_NOMBRE = 'Usuario'; // el nombre que trae el perfil mientras no se pone uno

/**
 * Pantalla para una cuenta que entra por primera vez sin haber aceptado en este teléfono (la de
 * Google recién creada, o la de correo abierta en otro teléfono) o cuando cambian los textos. Si aún
 * no tiene perfil, aquí también se eligen el nombre y la foto: la de Google viene puesta (si la
 * hay) y se puede cambiar o quitar.
 */
export function AceptarTerminos({ edadInicial, renovar = false, onCuenta }: {
  /** Edad que declaró la vez anterior (la casilla, en cambio, empieza sin marcar). */
  edadInicial?: Edad;
  /** Ya tenía cuenta y cambiaron los textos. */
  renovar?: boolean;
  /** Abrir «Privacidad y cuenta» (para borrar la cuenta sin aceptar). */
  onCuenta?: () => void;
}) {
  const [edad, setEdad] = useState<EdadElegida>(edadInicial ?? null);
  const [acepto, setAcepto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alta = !renovar;
  const local = profileStore.get();
  const [nombre, setNombre] = useState(local.name === SIN_NOMBRE ? '' : local.name);
  const [foto, setFoto] = useState<string | null>(local.photo);
  const [buscandoFoto, setBuscandoFoto] = useState(alta);
  const tocada = useRef(false); // ya la cambió o la quitó: la de Google no la pisa
  const archivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!alta) return;
    let vivo = true;
    fotoDeGoogle().then((f) => {
      if (!vivo) return;
      if (f && !tocada.current) setFoto(f);
      setBuscandoFoto(false);
    });
    return () => { vivo = false; };
  }, [alta]);

  const elegirFoto = async (f: File | undefined) => {
    if (!f) return;
    try { tocada.current = true; setFoto(await photoFromFile(f)); } catch { setError('No se pudo abrir esa imagen.'); }
  };
  const seguir = () => {
    if (alta && !nombre.trim()) { setError('Escribe tu nombre: así te verán tus amigos.'); return; }
    const e = errorAceptacion(edad, acepto);
    if (e) { setError(e); return; }
    if (alta) completarAlta(edad as Edad, nombre, foto);
    else aceptarTerminos(edad as Edad);
  };
  return (
    <div className="sc-entrar">
      <p className="muted sc-intro">{renovar
        ? 'Actualizamos los Términos, el Aviso de privacidad o las Normas de la comunidad. Léelos y acéptalos para seguir usando Amigos y los chats.'
        : 'Para terminar de crear tu perfil en Amigos, elige cómo te verán, confirma tu edad y acepta las condiciones.'}</p>
      {alta && (
        <div className="sc-alta">
          <div className="sc-alta-foto">
            <FotoPersona nombre={nombre || '?'} foto={foto} size={72} />
            <span className="sc-alta-btns">
              <button type="button" className="chip" onClick={async () => { if (!(await abrirGaleria(archivo.current))) setError('Toca otra vez «Poner foto» para abrir tu galería.'); }}>{foto ? 'Cambiar foto' : 'Poner foto'}</button>
              {foto && <button type="button" className="chip" onClick={() => { tocada.current = true; setFoto(null); }}>Quitar</button>}
              {buscandoFoto && !foto && <small className="muted">Buscando tu foto…</small>}
            </span>
            <input ref={archivo} type="file" accept="image/*" hidden onChange={(e) => { elegirFoto(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
          <label className="sc-alta-nombre">
            <span>Tu nombre</span>
            <input className="ss-q" value={nombre} maxLength={LIM.nombre} autoComplete="name" autoCapitalize="words" placeholder="¿Cómo te llamas?"
              onChange={(e) => { setNombre(e.target.value); setError(null); }} />
          </label>
        </div>
      )}
      <CamposAceptacion edad={edad} setEdad={(v) => { setEdad(v); setError(null); }} acepto={acepto} setAcepto={(v) => { setAcepto(v); setError(null); }} />
      {error && edad !== 'menor-13' && <p className="sc-error" role="alert">{error}</p>}
      <button type="button" className="ss-btn ss-primary sc-submit sc-ancho" disabled={edad === 'menor-13'} onClick={seguir}>Continuar</button>
      <button type="button" className="link sc-olvide" onClick={() => { salir().catch(() => {}); }}>Cerrar sesión</button>
      {onCuenta && <button type="button" className="link sc-olvide sc-peligro" onClick={onCuenta}>Borrar mi cuenta</button>}
    </div>
  );
}
