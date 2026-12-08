import { Fragment, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons';
import MovieDetail from '../../components/MovieDetail';
import FotoPersona from '../../components/social/FotoPersona';
import { ClockIcon, OfflineIcon, SendIcon } from '../../components/social/iconos';
import { TarjetaDetalle, TarjetaVista } from '../../components/social/TarjetaChat';
import { materiaById } from '../../data/materias';
import { mateById } from '../../data/mates';
import { moviesStore } from '../../data/peliculas';
import {
  chatIdCon, enviarMensaje, escucharChat, marcarLeido, mensajeDeError, useSocial, LIM,
  type EscuchaChat, type Mensaje, type Tarjeta,
} from '../../data/social';
import { useBackHandler } from '../../lib/back';
import { useSheet } from '../../lib/sheet';
import { diaLargo, mismoDia } from './formato';
import type { SocialProps } from './Social';
import { useTeclado } from './teclado';
import { abrirAmigo } from './vista';
import Denunciar from './Denunciar';
import type { Persona } from '../../data/social';

// Chat uno a uno: burbujas (las tuyas a la derecha), separadores por día, tarjetas compartidas que
// se tocan para abrir lo que son, y la caja de texto abajo, que sube con el teclado. Los mensajes
// sin confirmar se ven con un reloj; sin conexión se avisa y salen solos al volver la red.
export default function Chat({ otro, onClose, onOpenMate, onOpenMateria, onNavigate }: SocialProps & { otro: string; onClose: () => void }) {
  const hoja = useSheet(onClose);
  const s = useSocial();
  const amigo = s.amigos.find((a) => a.uid === otro);
  const chatId = s.uid ? chatIdCon(s.uid, otro) : '';
  const resumen = s.chats.find((c) => c.id === chatId);
  const [mensajes, setMensajes] = useState<Mensaje[] | null>(null);
  const [hayMas, setHayMas] = useState(false);
  const [cargandoViejos, setCargandoViejos] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [detalle, setDetalle] = useState<Tarjeta | null>(null);
  const [pelicula, setPelicula] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [denunciando, setDenunciando] = useState<Persona | null>(null); // se guarda: al bloquear deja de ser amigo
  const escucha = useRef<EscuchaChat | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const teclado = useTeclado();
  // «Atrás» con el menú ⋯ abierto lo cierra a él, no al chat
  useBackHandler(menu, () => setMenu(false));

  // Escucha en vivo de los últimos 30; se corta al cerrar
  useEffect(() => {
    if (!amigo) return;
    const e = escucharChat(otro, (m, mas) => { setMensajes(m); setHayMas(mas); }, (err) => setError(mensajeDeError(err)));
    escucha.current = e;
    return () => { e.parar(); escucha.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otro, !!amigo]);

  // Abierto: lo que llegue se da por leído
  useEffect(() => { if (resumen?.noLeidos) marcarLeido(otro); }, [resumen?.noLeidos, otro]);

  // Desplazamiento: al abrir y con cada mensaje nuevo se baja al final (si ya estabas abajo);
  // al cargar anteriores, se conserva lo que estabas viendo
  const abajo = useRef(true);
  const altoAntes = useRef<number | null>(null);
  const ultimoId = useRef<string | null>(null);
  useLayoutEffect(() => {
    const el = listaRef.current;
    if (!el || !mensajes) return;
    if (altoAntes.current !== null) {
      el.scrollTop += el.scrollHeight - altoAntes.current;
      altoAntes.current = null;
      return;
    }
    const ult = mensajes[mensajes.length - 1];
    const nuevoMio = ult && ult.id !== ultimoId.current && ult.de === s.uid;
    ultimoId.current = ult?.id ?? null;
    if (abajo.current || nuevoMio) el.scrollTop = el.scrollHeight;
  }, [mensajes, s.uid]);
  // El teclado encoge la lista: si estabas abajo, sigues viendo el último mensaje
  useLayoutEffect(() => {
    const el = listaRef.current;
    if (el && abajo.current) el.scrollTop = el.scrollHeight;
  }, [teclado]);

  const anteriores = async () => {
    const el = listaRef.current;
    if (!escucha.current || cargandoViejos || !hayMas || !el) return;
    setCargandoViejos(true);
    altoAntes.current = el.scrollHeight;
    try { await escucha.current.anteriores(); } catch (e) { altoAntes.current = null; setError(mensajeDeError(e)); } finally { setCargandoViejos(false); }
  };
  const alDesplazar = () => {
    const el = listaRef.current;
    if (!el) return;
    abajo.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    if (el.scrollTop < 120) anteriores();
  };

  const enviar = async () => {
    const t = texto.trim();
    if (!t) return;
    setTexto('');
    if (campoRef.current) campoRef.current.style.height = '';
    setError(null);
    abajo.current = true;
    try {
      await enviarMensaje(otro, { texto: t }, (e) => setError(`No se envió un mensaje: ${mensajeDeError(e)}`));
    } catch (e) {
      setTexto(t);
      setError(mensajeDeError(e));
    }
    campoRef.current?.focus();
  };
  // Enter envía en teclados físicos; en el teléfono, Enter es salto de línea y se usa el botón
  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer: fine)').matches) { e.preventDefault(); enviar(); }
  };

  // Tocar una tarjeta: materia y matemático abren su página; una película de tu muro, su ficha;
  // lo demás muestra sus datos
  const abrir = (t: Tarjeta) => {
    if (t.tipo === 'mate') { const m = mateById(t.id); if (m) return onOpenMate(m); }
    if (t.tipo === 'materia') { const m = materiaById(t.id); if (m) return onOpenMateria(m); }
    if (t.tipo === 'pelicula' && moviesStore.get().list.some((m) => m.id === t.id)) return setPelicula(t.id);
    setDetalle(t);
  };

  const nombre = amigo?.nombre ?? 'Chat';
  return createPortal(
    <div ref={hoja.sheetRef} className={`${hoja.className} sc-hoja sc-chat`}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <button type="button" className="sc-chat-quien" onClick={() => abrirAmigo(otro)} disabled={!amigo}>
          {amigo && <FotoPersona nombre={amigo.nombre} foto={amigo.foto} size={34} />}
          <b className="ss-title">{nombre}</b>
        </button>
        {amigo && <button type="button" className="ss-btn ss-close sc-chat-menu-btn" aria-label="Más opciones" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>⋯</button>}
        {menu && amigo && (
          <div className="sc-chat-menu glass" role="menu">
            <button type="button" role="menuitem" onClick={() => { setMenu(false); abrirAmigo(otro); }}>Ver perfil</button>
            <button type="button" role="menuitem" onClick={() => { setMenu(false); setDenunciando(amigo); }}>Denunciar o bloquear</button>
          </div>
        )}
      </div>
      {s.sinRed && <p className="sc-aviso sc-chat-aviso" role="status"><OfflineIcon /> Sin conexión. Tus mensajes se enviarán al volver la red.</p>}

      <div ref={listaRef} className="sc-msgs" onScroll={alDesplazar}>
        {!amigo ? (
          <p className="empty">Ya no son amigos: este chat ya no está disponible.</p>
        ) : mensajes === null ? (
          <p className="muted sc-cargando"><span className="ss-spin" aria-hidden />Cargando mensajes…</p>
        ) : (
          <>
            {hayMas && <p className="muted sc-mas-viejos">{cargandoViejos ? 'Cargando anteriores…' : <button type="button" className="link" onClick={anteriores}>Ver anteriores</button>}</p>}
            {!mensajes.length && <p className="empty sc-empty">Escríbele algo a {nombre}, o comparte una letra, una canción o una película desde su ficha.</p>}
            {mensajes.map((m, i) => {
              const prev = mensajes[i - 1];
              const mio = m.de === s.uid;
              const seguido = prev && prev.de === m.de && mismoDia(prev.en, m.en) && m.en - prev.en < 5 * 60_000;
              return (
                <Fragment key={m.id}>
                  {(!prev || !mismoDia(prev.en, m.en)) && <p className="sc-dia">{diaLargo(m.en)}</p>}
                  <div className={`sc-burbuja${mio ? ' mia' : ''}${seguido ? ' seguida' : ''}${m.pendiente ? ' pendiente' : ''}`}>
                    {m.tarjeta && <TarjetaVista t={m.tarjeta} onOpen={() => abrir(m.tarjeta!)} />}
                    {m.texto && <p>{m.texto}</p>}
                    {m.pendiente && mio && <small className="sc-pendiente"><ClockIcon /> Pendiente</small>}
                  </div>
                </Fragment>
              );
            })}
          </>
        )}
      </div>

      {error && <p className="sc-error sc-chat-error" role="alert">{error}</p>}
      {amigo && (
        <form className="sc-composer" style={teclado ? { paddingBottom: teclado + 8 } : undefined}
          onSubmit={(e) => { e.preventDefault(); enviar(); }}>
          <textarea ref={campoRef} className="sc-campo" rows={1} value={texto} maxLength={LIM.texto} placeholder="Mensaje"
            aria-label={`Mensaje para ${nombre}`} enterKeyHint="enter" autoCapitalize="sentences"
            onChange={(e) => setTexto(e.target.value)} onKeyDown={alTeclear}
            onInput={(e) => { const el = e.currentTarget; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 132)}px`; }} />
          <button type="submit" className="sc-enviar" aria-label="Enviar" disabled={!texto.trim()}
            onPointerDown={(e) => e.preventDefault() /* no le quita el foco al campo: el teclado no se cierra */}
            onMouseDown={(e) => e.preventDefault()}>
            <SendIcon />
          </button>
        </form>
      )}

      {detalle && <TarjetaDetalle t={detalle} onClose={() => setDetalle(null)} onVerLetras={() => onNavigate('lyrics')} />}
      {pelicula && <MovieDetail id={pelicula} onClose={() => setPelicula(null)} />}
      {denunciando && <Denunciar persona={denunciando} chatId={chatId} onClose={() => setDenunciando(null)} />}
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
