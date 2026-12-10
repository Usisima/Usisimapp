import { useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons';
import { bloquear, mensajeDeError, type Persona } from '../../data/social';
import { useSheet } from '../../lib/sheet';

// Denunciar a alguien: se explica qué pasó y se abre un correo ya escrito al responsable de UsisiMath
// con el uid denunciado y, si viene del chat, el id del chat. Después se ofrece bloquear.
const CORREO = 'gmz_crz@outlook.com';

export default function Denunciar({ persona, chatId, onClose, onBloqueado }: {
  persona: Persona;
  chatId?: string;
  onClose: () => void;
  /** Tras bloquear (p. ej. cerrar el chat o el perfil). */
  onBloqueado?: () => void;
}) {
  const hoja = useSheet(onClose);
  const [texto, setTexto] = useState('');
  const [enviada, setEnviada] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bloqueado, setBloqueado] = useState(false);

  const denunciar = () => {
    const cuerpo = [
      `Denuncio a: ${persona.nombre}`,
      `Usuario (uid): ${persona.uid}`,
      chatId ? `Chat: ${chatId}` : null,
      '',
      'Qué pasó:',
      texto.trim() || '(sin explicación)',
    ].filter((l) => l !== null).join('\n');
    location.href = `mailto:${CORREO}?subject=${encodeURIComponent('Denuncia en UsisiMath')}&body=${encodeURIComponent(cuerpo)}`;
    setEnviada(true);
  };
  const bloquearla = async () => {
    setError(null);
    try { await bloquear(persona); setBloqueado(true); onBloqueado?.(); } catch (e) { setError(mensajeDeError(e)); }
  };

  return createPortal(
    <div ref={hoja.sheetRef} className={`${hoja.className} sc-hoja`}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">Denunciar a {persona.nombre}</b>
      </div>
      <div className="ss-body sc-denuncia">
        {!enviada ? (
          <>
            <p className="muted">
              Cuéntanos qué pasó (acoso, contenido ofensivo, suplantación, spam…). Se abrirá tu app de correo con
              la denuncia lista para enviar a {CORREO}; incluye los datos necesarios para revisar el caso.
            </p>
            <textarea className="ss-own sc-denuncia-txt" rows={5} maxLength={2000} value={texto} placeholder="Explica lo que pasó"
              aria-label="Qué pasó" onChange={(e) => setTexto(e.target.value)} />
            <button type="button" className="ss-btn ss-primary sc-submit" onClick={denunciar}>Escribir la denuncia</button>
          </>
        ) : (
          <>
            <p className="muted">Si no se abrió tu correo, escribe a <b className="sc-correo">{CORREO}</b> con el asunto «Denuncia en UsisiMath» y este dato: {persona.uid}{chatId ? ` (chat ${chatId})` : ''}.</p>
            {bloqueado ? (
              <p className="sc-ok">Bloqueaste a {persona.nombre}: ya no son amigos y no podrá escribirte ni agregarte.</p>
            ) : (
              <>
                <p>¿Quieres bloquear también a {persona.nombre}? Dejarán de ser amigos y no podrá escribirte ni agregarte.</p>
                <span className="sc-btns">
                  <button type="button" className="chip" onClick={hoja.close}>Ahora no</button>
                  <button type="button" className="chip danger" onClick={bloquearla}>Bloquear</button>
                </span>
              </>
            )}
            {bloqueado && <button type="button" className="ss-btn" onClick={hoja.close}>Listo</button>}
          </>
        )}
        {error && <p className="sc-error" role="alert">{error}</p>}
        <div className="sc-holgura" aria-hidden />
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
