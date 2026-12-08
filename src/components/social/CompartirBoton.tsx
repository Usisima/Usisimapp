import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, CloseIcon } from '../Icons';
import FotoPersona from './FotoPersona';
import { SendIcon } from './iconos';
import { TarjetaVista } from './TarjetaChat';
import {
  arrancarSocial, enviarMensaje, mensajeDeError, tarjetaDe, useSocial, LIM, type Compartible,
} from '../../data/social';
import { useSheet } from '../../lib/sheet';

// «Enviar a un amigo»: botón listo para colocar junto a una letra, canción, película, materia o
// matemático. Abre una hoja con la tarjeta, un mensaje opcional y tus amigos; tocar a uno se la
// envía (se puede enviar a varios). La primera vez carga la parte social.
//
//   <CompartirBoton item={{ tipo: 'letra', cancion: song }} />
//   <CompartirBoton item={{ tipo: 'pelicula', pelicula: movie }} className="chip" />
//   <CompartirBoton item={{ tipo: 'mate', mate }} soloIcono />
export default function CompartirBoton({ item, className, etiqueta = 'Enviar a un amigo', soloIcono = false, onAbrirSocial }: {
  item: Compartible;
  /** Clases del botón (por defecto «chip sc-share»). */
  className?: string;
  etiqueta?: string;
  /** Solo el ícono (con aria-label), para barras de botones. */
  soloIcono?: boolean;
  /** Si no hay sesión, se ofrece ir a Amigos para entrar (p. ej. () => onNavigate('social')). */
  onAbrirSocial?: () => void;
}) {
  const [abierta, setAbierta] = useState(false);
  const abrir = () => { arrancarSocial(); setAbierta(true); };
  return (
    <>
      <button type="button" className={className ?? (soloIcono ? 'icon-btn sc-share' : 'chip sc-share')} aria-label={soloIcono ? etiqueta : undefined}
        onClick={(e) => { e.stopPropagation(); abrir(); }}>
        <SendIcon />{!soloIcono && <span>{etiqueta}</span>}
      </button>
      {abierta && <HojaCompartir item={item} onClose={() => setAbierta(false)} onAbrirSocial={onAbrirSocial} />}
    </>
  );
}

function HojaCompartir({ item, onClose, onAbrirSocial }: { item: Compartible; onClose: () => void; onAbrirSocial?: () => void }) {
  const hoja = useSheet(onClose);
  const s = useSocial();
  const tarjeta = useMemo(() => tarjetaDe(item), [item]);
  const [nota, setNota] = useState('');
  const [enviados, setEnviados] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');

  const enviar = async (uid: string) => {
    if (enviados.has(uid)) return;
    setError(null);
    try {
      await enviarMensaje(uid, { texto: nota, tarjeta }, (e) => setError(mensajeDeError(e)));
      setEnviados((x) => new Set(x).add(uid));
    } catch (e) {
      setError(mensajeDeError(e));
    }
  };

  const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  const amigos = q.trim() ? s.amigos.filter((a) => fold(a.nombre).includes(fold(q.trim()))) : s.amigos;

  let cuerpo;
  if (s.fase === 'sin-config') cuerpo = <p className="muted">La parte social aún no está configurada.</p>;
  else if (s.error && s.fase !== 'dentro') cuerpo = <p className="sc-error">{s.error}</p>;
  else if (s.fase === 'fuera') cuerpo = (
    <div className="sc-vacio">
      <p className="muted">Para enviar cosas a tus amigos, entra a tu cuenta en «Amigos».</p>
      {onAbrirSocial && <button type="button" className="ss-btn ss-primary" onClick={() => { hoja.close(); onAbrirSocial(); }}>Ir a Amigos</button>}
    </div>
  );
  else if (s.fase === 'aceptar') cuerpo = (
    <div className="sc-vacio">
      <p className="muted">Para enviar cosas a tus amigos, acepta antes las condiciones en «Amigos».</p>
      {onAbrirSocial && <button type="button" className="ss-btn ss-primary" onClick={() => { hoja.close(); onAbrirSocial(); }}>Ir a Amigos</button>}
    </div>
  );
  else if (s.fase !== 'dentro' || !s.cargado) cuerpo = <p className="muted sc-cargando"><span className="ss-spin" aria-hidden />Cargando tus amigos…</p>;
  else cuerpo = (
    <>
      <input className="ss-q" value={nota} maxLength={LIM.texto} placeholder="Añade un mensaje (opcional)" aria-label="Mensaje"
        autoCapitalize="sentences" onChange={(e) => setNota(e.target.value)} />
      {s.sinRed && <p className="muted">Sin conexión: se enviará al volver la red.</p>}
      {error && <p className="sc-error" role="alert">{error}</p>}
      {s.amigos.length > 8 && (
        <input className="ss-q" value={q} placeholder="Buscar amigo" aria-label="Buscar amigo" onChange={(e) => setQ(e.target.value)} />
      )}
      {s.amigos.length === 0 ? (
        <div className="sc-vacio">
          <p className="muted">Aún no tienes amigos en Usisima. Agrégalos con su código en «Amigos».</p>
          {onAbrirSocial && <button type="button" className="ss-btn" onClick={() => { hoja.close(); onAbrirSocial(); }}>Ir a Amigos</button>}
        </div>
      ) : (
        <div className="sc-lista">
          {amigos.map((a) => {
            const ya = enviados.has(a.uid);
            return (
              <button key={a.uid} type="button" className={ya ? 'sc-fila sc-elegir hecho' : 'sc-fila sc-elegir'} onClick={() => enviar(a.uid)} disabled={ya}>
                <FotoPersona nombre={a.nombre} foto={a.foto} />
                <span className="sc-fila-txt"><b>{a.nombre}</b></span>
                <span className={ya ? 'chip active' : 'chip'}>{ya ? <><CheckIcon /> Enviado</> : 'Enviar'}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="sc-holgura" aria-hidden />
    </>
  );

  return createPortal(
    // El clic no debe llegar a lo que hay debajo (la vista ampliada de una letra se cerraría)
    <div ref={hoja.sheetRef} className={`${hoja.className} sc-hoja sc-hoja-compartir`}
      onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">Enviar a un amigo</b>
        {enviados.size > 0 && <button type="button" className="ss-btn ss-primary" onClick={hoja.close}>Listo</button>}
      </div>
      <div className="ss-body">
        <div className="sc-preview"><TarjetaVista t={tarjeta} /></div>
        {cuerpo}
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
