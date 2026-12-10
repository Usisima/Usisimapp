import { Fragment, useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from 'react';
import type { Tab } from '../../components/BottomNav';
import { BackIcon } from '../../components/Icons';
import FotoPersona from '../../components/social/FotoPersona';
import { ChatIcon, CopyIcon, LockIcon, OfflineIcon, ShareIcon } from '../../components/social/iconos';
import type { Materia } from '../../data/materias';
import type { Mate } from '../../data/mates';
import {
  aceptar, arrancarSocial, bloquear, buscarCodigo, codigoDeTexto, limpiarCodigo, compartirCodigo, copiar, descartar, enviarSolicitud,
  faltaConfig, mensajeDeError, publicarPerfil, puedeCompartir, reintentarSocial, tomarCodigoPendiente, useCodigoPendiente,
  useDatosLocales, useSocial, CODIGO_LARGO,
  type Persona, type Solicitud,
} from '../../data/social';
import { goBack } from '../../lib/back';
import Chat from './Chat';
import Entrar from './Entrar';
import { AceptarTerminos } from './Aceptacion';
import { desde, horaCorta } from './formato';
import PerfilAmigo from './PerfilAmigo';
import Privacidad from './Privacidad';
import { abrirAmigo, abrirChat, abrirPrivacidad, cerrarAmigo, cerrarChat, cerrarPrivacidad, cerrarTodo, useVista, vistaSocial } from './vista';

export interface SocialProps {
  /** Abrir la página de un matemático (tarjeta de un chat o favorito de un amigo). */
  onOpenMate: (m: Mate) => void;
  /** Abrir la página de una materia. */
  onOpenMateria: (m: Materia) => void;
  /** Ir a otra pantalla (p. ej. 'lyrics' desde una letra compartida). */
  onNavigate: (t: Tab) => void;
  /** false mientras la página sale deslizándose: sus capas (chat, perfil) no se dibujan encima. */
  active?: boolean;
  /** Uid de un amigo: al montarse o cuando cambia, abre directo su chat (p. ej. desde el menú lateral). */
  abrirChat?: string | null;
  /** Avisa que ya se atendió `abrirChat` (se haya abierto o no): App limpia el valor. */
  onChatAbierto?: () => void;
}

// Amigos: tu código para compartir, agregar por código, solicitudes, chats y amigos. Encima se
// abren el perfil de un amigo, el chat y la privacidad (hojas, se cierran con «atrás»).
export default function Social(props: SocialProps) {
  const { active = true } = props;
  const s = useSocial();
  const v = useVista();
  const datos = useDatosLocales();

  useEffect(() => { arrancarSocial(); }, []);
  // Al abrir lo social se publica tu perfil (solo si cambió algo desde la última vez)
  const publicado = useRef(false);
  useEffect(() => {
    if (s.fase !== 'dentro' || publicado.current) return;
    publicado.current = true;
    publicarPerfil(datos).catch((e) => console.warn('Social: perfil', e));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.fase]);
  useEffect(() => { if (s.fase === 'fuera') cerrarTodo(); }, [s.fase]);

  // Chat pedido desde fuera: se espera a tener amigos (aunque sea de la caché) y se abre como si se
  // tocara en la lista, así «atrás» vuelve aquí. Si no es amigo o no hay sesión, se queda en Amigos.
  const pedido = props.abrirChat ?? null;
  useEffect(() => {
    if (!pedido) return;
    const esperando = s.fase === 'apagado' || s.fase === 'cargando' || s.fase === 'creando' || (s.fase === 'dentro' && !s.cargado);
    if (esperando && !s.error) return;
    if (s.fase === 'dentro' && s.amigos.some((a) => a.uid === pedido)) {
      vistaSocial.set({ amigo: null, privacidad: false, chat: pedido });
    }
    props.onChatAbierto?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, s.fase, s.cargado, s.amigos, s.error]);

  const dentro = s.fase === 'dentro' && !!s.yo;
  return (
    <div className="page social-page">
      <header className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Amigos</h1>
        {dentro && <button className="icon-btn sc-head-btn" aria-label="Privacidad y cuenta" onClick={abrirPrivacidad}><LockIcon /></button>}
      </header>

      {s.fase === 'sin-config' && <SinConfig />}
      {s.fase !== 'dentro' && s.fase !== 'sin-config' && <CodigoEsperando />}
      {(s.fase === 'apagado' || s.fase === 'cargando' || s.fase === 'creando') && !s.error && (
        <>
          <p className="muted sc-cargando"><span className="ss-spin" aria-hidden />{s.fase === 'creando' ? 'Preparando tu cuenta…' : 'Cargando…'}</p>
          {s.sinRed && <p className="sc-aviso" role="status"><OfflineIcon /> Sin conexión. Se cargará solo en cuanto vuelva la red.</p>}
        </>
      )}
      {s.error && !dentro && (
        <div className="sc-vacio glass">
          <b>No se pudo cargar</b>
          <p className="muted">{s.error}</p>
          <button type="button" className="ss-btn" onClick={reintentarSocial}>Reintentar</button>
        </div>
      )}
      {s.fase === 'fuera' && <Entrar />}
      {s.fase === 'aceptar' && (!s.error || s.yo) && (
        <AceptarTerminos key={s.yo?.aceptado?.version ?? 'nueva'} edadInicial={s.yo?.aceptado?.edad} renovar={!!s.yo} onCuenta={s.yo ? abrirPrivacidad : undefined} />
      )}
      {s.fase === 'aceptar' && s.yo && s.error && <p className="sc-error" role="alert">{s.error}</p>}
      {dentro && <Principal />}

      {dentro && active && v.amigo && <PerfilAmigo key={v.amigo} uid={v.amigo} onClose={cerrarAmigo} {...props} />}
      {dentro && active && v.chat && <Chat key={v.chat} otro={v.chat} onClose={cerrarChat} {...props} />}
      {dentro && active && v.privacidad && <Privacidad onClose={cerrarPrivacidad} onNavigate={props.onNavigate} />}
      {/* Sin aceptar los textos nuevos: solo la cuenta (cerrar sesión, borrarla) y los textos */}
      {s.fase === 'aceptar' && s.yo && active && v.privacidad && <Privacidad soloCuenta onClose={cerrarPrivacidad} onNavigate={props.onNavigate} />}
    </div>
  );
}

// Esta compilación no trae la configuración del servidor (falta .env.local en la web o los
// secretos del repositorio en el APK de GitHub Actions). Se dicen las variables, no sus valores.
function SinConfig() {
  const faltan = faltaConfig();
  return (
    <div className="sc-vacio glass" role="status">
      <b>La parte social aún no está configurada</b>
      <p className="muted">
        Esta versión de la app se compiló sin la conexión a su servidor, así que Amigos y los chats no están disponibles.
        Todo lo demás funciona igual.
      </p>
      {faltan.length > 0 && (
        <p className="muted sc-faltan">
          Falta: {faltan.map((f, i) => <Fragment key={f}>{i > 0 && ', '}<code>{f}</code></Fragment>)}. En el APK de GitHub Actions
          van como secretos del repositorio (Settings → Secrets and variables → Actions); en la web, en <code>.env.local</code>.
        </p>
      )}
    </div>
  );
}

// Llegó un código por un enlace pero aún no hay sesión: se avisa que se agregará al entrar
function CodigoEsperando() {
  const codigo = useCodigoPendiente();
  if (!codigo) return null;
  return <p className="sc-aviso" role="status">Entra a tu cuenta para agregar a quien te invitó (código {codigo}).</p>;
}

function Principal() {
  const s = useSocial();
  const yo = s.yo!;
  return (
    <>
      {s.sinRed && (
        <p className="sc-aviso" role="status"><OfflineIcon /> Sin conexión: ves lo último que se cargó. Lo que envíes saldrá al volver la red.</p>
      )}
      {s.error && <p className="sc-aviso err" role="alert">{s.error} <button type="button" className="link" onClick={reintentarSocial}>Reintentar</button></p>}

      <MiCodigo nombre={yo.nombre} foto={yo.foto} codigo={yo.codigo} />
      <Agregar />

      {s.recibidas.length > 0 && (
        <>
          <h2 className="sc-h2">Solicitudes <span className="sc-badge">{s.recibidas.length}</span></h2>
          <div className="sc-lista">{s.recibidas.map((x) => <Recibida key={x.id} s={x} />)}</div>
        </>
      )}
      {s.enviadas.length > 0 && (
        <>
          <h3 className="sc-h3">Enviadas</h3>
          <div className="sc-lista">
            {s.enviadas.map((x) => (
              <div key={x.id} className="sc-fila">
                <FotoPersona nombre={x.para.nombre} foto={x.para.foto} />
                <span className="sc-fila-txt"><b>{x.para.nombre}</b><small>Esperando respuesta</small></span>
                <button type="button" className="chip" onClick={() => descartar(x).catch(() => {})}>Cancelar</button>
              </div>
            ))}
          </div>
        </>
      )}

      {s.chats.length > 0 && (
        <>
          <h2 className="sc-h2">Chats</h2>
          <div className="sc-lista">
            {s.chats.map((c) => {
              const p = s.amigos.find((a) => a.uid === c.otro);
              if (!p) return null;
              const mio = c.ultimo?.de === s.uid;
              return (
                <button key={c.id} type="button" className={c.noLeidos ? 'sc-fila sc-chat-fila nuevo' : 'sc-fila sc-chat-fila'} onClick={() => abrirChat(c.otro)}>
                  <FotoPersona nombre={p.nombre} foto={p.foto} size={48} />
                  <span className="sc-fila-txt">
                    <b>{p.nombre}</b>
                    <small>{c.ultimo ? `${mio ? 'Tú: ' : ''}${c.ultimo.texto}` : 'Sin mensajes'}</small>
                  </span>
                  <span className="sc-fila-fin">
                    <small>{horaCorta(c.ultimoEn)}</small>
                    {c.noLeidos > 0 && <span className="sc-badge" aria-label={`${c.noLeidos} sin leer`}>{c.noLeidos > 99 ? '99+' : c.noLeidos}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <h2 className="sc-h2">Tus amigos{s.amigos.length ? ` · ${s.amigos.length}` : ''}</h2>
      {!s.cargado && !s.amigos.length ? (
        <p className="muted sc-cargando"><span className="ss-spin" aria-hidden />Cargando…</p>
      ) : s.amigos.length ? (
        <div className="sc-lista">
          {s.amigos.map((a) => (
            <div key={a.uid} className="sc-fila">
              <button type="button" className="sc-fila-main" onClick={() => abrirAmigo(a.uid)}>
                <FotoPersona nombre={a.nombre} foto={a.foto} size={48} />
                <span className="sc-fila-txt"><b>{a.nombre}</b><small>{desde(a.desde)}</small></span>
              </button>
              <button type="button" className="icon-btn" aria-label={`Escribirle a ${a.nombre}`} onClick={() => abrirChat(a.uid)}><ChatIcon /></button>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty sc-empty">Aún no tienes amigos aquí. Comparte tu código o escribe el de alguien arriba.</p>
      )}
    </>
  );
}

// Tu tarjeta: foto, nombre y código, con «Compartir perfil» y copiar el código
function MiCodigo({ nombre, foto, codigo }: { nombre: string; foto: string | null; codigo: string }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const avisar = (t: string) => { setAviso(t); clearTimeout(timer.current); timer.current = setTimeout(() => setAviso(null), 2500); };
  const compartir = async () => {
    const r = await compartirCodigo(codigo);
    if (r === 'copiado') avisar('Invitación copiada: pégala en un mensaje.');
    else if (r === 'error') avisar('No se pudo compartir. Dicta tu código.');
  };
  const copiarCodigo = async () => avisar((await copiar(codigo)) ? 'Código copiado.' : 'No se pudo copiar.');
  return (
    <section className="sc-yo glass">
      <div className="sc-yo-top">
        <FotoPersona nombre={nombre} foto={foto} size={56} />
        <span className="sc-yo-txt">
          <b>{nombre}</b>
          <small>Tu código para que te agreguen</small>
          <button type="button" className="sc-codigo" onClick={copiarCodigo} aria-label={`Tu código: ${codigo.split('').join(' ')}. Tocar para copiar`}>
            {codigo}<CopyIcon />
          </button>
        </span>
      </div>
      <button type="button" className="ss-btn ss-primary sc-compartir" onClick={compartir}>{puedeCompartir() ? <><ShareIcon /> Compartir perfil</> : <><CopyIcon /> Copiar invitación</>}</button>
      {aviso && <p className="sc-ok" role="status">{aviso}</p>}
    </section>
  );
}

// Agregar por código: se busca, se muestra quién es y se envía la solicitud
// También acepta pegar la invitación entera o el enlace (se queda solo con el código), y el código
// que llegó por un enlace se pone y se busca solo.
function Agregar() {
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState<'idle' | 'buscando' | 'enviando'>('idle');
  const [encontrado, setEncontrado] = useState<Persona | null>(null);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const pendiente = useCodigoPendiente();
  const yoUid = useSocial().uid;

  const buscarCon = async (texto: string) => {
    if (estado !== 'idle') return;
    setMsg(null); setEncontrado(null);
    setEstado('buscando');
    try {
      const p = await buscarCodigo(texto);
      if (!p) setMsg({ t: 'No hay nadie con ese código. Revisa que esté bien escrito.' });
      else if (p.uid === yoUid) setMsg({ t: 'Ese es tu propio código.' });
      else setEncontrado(p);
    } catch (err) {
      setMsg({ t: mensajeDeError(err) });
    } finally {
      setEstado('idle');
    }
  };
  const buscar = (e: FormEvent) => { e.preventDefault(); buscarCon(q); };

  // Código que llegó por un enlace: se pone en el campo y se busca
  useEffect(() => {
    if (!pendiente || estado !== 'idle') return;
    const c = tomarCodigoPendiente();
    if (!c) return;
    setQ(c);
    buscarCon(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendiente]);

  // Pegar la invitación o el enlace: queda solo el código
  const alPegar = (e: ClipboardEvent<HTMLInputElement>) => {
    const t = e.clipboardData.getData('text');
    const c = codigoDeTexto(t);
    if (!c && t.length <= CODIGO_LARGO + 4) return; // un código a medias: se pega tal cual
    e.preventDefault();
    if (c) { setQ(c); setMsg(null); setEncontrado(null); buscarCon(c); }
    else setMsg({ t: 'Lo que pegaste no trae un código de UsisiMath.' });
  };
  // Botón «Pegar»: lee el portapapeles si el sistema lo deja (en el APK casi nunca); si no, enseña
  // cómo pegar a mano
  const pegar = async () => {
    let t = '';
    try { t = await navigator.clipboard.readText(); } catch { /* sin permiso */ }
    const c = codigoDeTexto(t);
    if (c) { setQ(c); setMsg(null); setEncontrado(null); buscarCon(c); return; }
    campo.current?.focus();
    setMsg({ t: t ? 'Lo que copiaste no trae un código de UsisiMath.' : 'Mantén presionado el campo y elige «Pegar».' });
  };
  const enviar = async (p: Persona) => {
    setEstado('enviando');
    try {
      await enviarSolicitud(p);
      setMsg({ t: `Solicitud enviada a ${p.nombre}.`, ok: true });
      setEncontrado(null); setQ('');
    } catch (err) {
      setMsg({ t: mensajeDeError(err) });
    } finally {
      setEstado('idle');
    }
  };
  const limpio = limpiarCodigo(q);
  return (
    <section className="sc-agregar">
      <h2 className="sc-h2">Agregar</h2>
      <form className="sc-buscar" onSubmit={buscar}>
        <input ref={campo} className="ss-q sc-q-codigo" value={q} placeholder="Código de tu amigo"
          aria-label="Código de tu amigo" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
          onPaste={alPegar}
          onChange={(e) => {
            // Sin maxLength: el teclado puede pegar la invitación entera sin evento «paste» (sugerencia
            // del portapapeles de Gboard). Si es larga, se queda solo con el código.
            const t = e.target.value;
            setMsg(null); setEncontrado(null);
            if (t.length <= CODIGO_LARGO + 4) { setQ(t.toUpperCase()); return; }
            const c = codigoDeTexto(t);
            setQ(c ?? '');
            if (c) buscarCon(c); else setMsg({ t: 'Lo que pegaste no trae un código de UsisiMath.' });
          }} />
        {!q && <button type="button" className="ss-btn sc-pegar" onClick={pegar}>Pegar</button>}
        <button type="submit" className="ss-btn ss-primary" disabled={limpio.length !== CODIGO_LARGO || estado !== 'idle'}>
          {estado === 'buscando' ? 'Buscando…' : 'Buscar'}
        </button>
      </form>
      {encontrado && (
        <div className="sc-fila sc-encontrado glass">
          <FotoPersona nombre={encontrado.nombre} foto={encontrado.foto} size={48} />
          <span className="sc-fila-txt"><b>{encontrado.nombre}</b><small>¿Enviarle una solicitud?</small></span>
          <button type="button" className="ss-btn ss-primary" disabled={estado !== 'idle'} onClick={() => enviar(encontrado)}>Agregar</button>
        </div>
      )}
      {msg && <p className={msg.ok ? 'sc-ok' : 'sc-error'} role="status">{msg.t}</p>}
    </section>
  );
}

// Solicitud recibida: aceptar, rechazar o (con confirmación) bloquear
function Recibida({ s }: { s: Solicitud }) {
  const [preguntar, setPreguntar] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hacer = (f: () => Promise<unknown>) => { setError(null); f().catch((e) => setError(mensajeDeError(e))); };
  return (
    <div className="sc-fila sc-recibida">
      <FotoPersona nombre={s.de.nombre} foto={s.de.foto} size={48} />
      <span className="sc-fila-txt">
        <b>{s.de.nombre}</b>
        <small>{preguntar ? '¿Bloquear? No podrá agregarte ni escribirte.' : 'Quiere ser tu amigo'}</small>
        {error && <small className="sc-error">{error}</small>}
      </span>
      {preguntar ? (
        <span className="sc-btns">
          <button type="button" className="chip" onClick={() => setPreguntar(false)}>No</button>
          <button type="button" className="chip danger" onClick={() => hacer(() => bloquear(s.de))}>Bloquear</button>
        </span>
      ) : (
        <span className="sc-btns">
          <button type="button" className="chip active" onClick={() => hacer(() => aceptar(s))}>Aceptar</button>
          <button type="button" className="chip" onClick={() => hacer(() => descartar(s))}>Rechazar</button>
          <button type="button" className="chip sc-mas" aria-label={`Bloquear a ${s.de.nombre}`} onClick={() => setPreguntar(true)}>⋯</button>
        </span>
      )}
    </div>
  );
}
