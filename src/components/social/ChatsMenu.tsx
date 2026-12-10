import { useEffect } from 'react';
import { arrancarSocial, huboSesion, resumenDe, socialConfigurado, useSocial } from '../../data/social';
import { horaCorta } from '../../pages/social/formato';
import FotoPersona from './FotoPersona';

// Sección «Chats» del menú lateral: los chats más recientes con amigos. No abre escuchas propias:
// lee el almacén de la sesión social (la lista de chats ya se escucha en vivo ahí, la misma que usa
// Amigos) y deja de leerlo al desmontarse, cuando se cierra el menú. Solo arranca Firebase si en
// este teléfono hubo sesión abierta; si no, invita a entrar sin cargar nada.
export default function ChatsMenu({ onAbrirChat, onAbrirSocial, max = 4 }: {
  onAbrirChat: (uid: string) => void;
  onAbrirSocial: () => void;
  max?: number;
}) {
  const s = useSocial();
  const configurado = socialConfigurado();
  // Aún no se entra en lo social: se arranca solo si vale la pena (hubo sesión la última vez)
  const arrancar = configurado && s.fase === 'apagado' && huboSesion();
  useEffect(() => { if (arrancar) arrancarSocial(); }, [arrancar]);

  const invitar = (texto: string, boton: string) => (
    <p className="smc-vacio">
      {texto}
      <button type="button" className="ss-btn" onClick={onAbrirSocial}>{boton}</button>
    </p>
  );

  if (!configurado || s.fase === 'sin-config') return invitar('Inicia sesión para chatear con tus amigos', 'Entrar');
  if (s.fase === 'fuera' || (s.fase === 'apagado' && !arrancar)) return invitar('Inicia sesión para chatear con tus amigos', 'Entrar');
  if (s.fase === 'aceptar') return invitar('Abre Amigos para seguir chateando', 'Abrir Amigos');
  if (s.fase === 'error' || (s.error && s.fase !== 'dentro')) return invitar('No se pudieron cargar tus chats', 'Abrir Amigos');

  const chats = s.fase === 'dentro' ? s.chats : [];
  // Cargando: Firebase, la sesión o la primera lista (de la caché o del servidor)
  if (s.fase !== 'dentro' || (!s.cargado && !chats.length)) {
    return (
      <ul className="smc-lista" aria-busy="true" aria-label="Cargando chats">
        {[0, 1, 2].map((i) => <li key={i} className="smc-skel" aria-hidden="true" />)}
      </ul>
    );
  }
  if (!chats.length) return invitar('Aún no tienes chats', 'Agregar amigos');

  // La lista ya viene del más reciente al más antiguo y solo con amigos
  const amigos = new Map(s.amigos.map((a) => [a.uid, a]));
  return (
    <ul className="smc-lista">
      {chats.slice(0, max).map((c) => {
        const p = amigos.get(c.otro);
        if (!p) return null;
        const mio = c.ultimo?.de === s.uid;
        const resumen = c.ultimo ? resumenDe(`${mio ? 'Tú: ' : ''}${c.ultimo.texto}`) : 'Sin mensajes';
        return (
          <li key={c.id}>
            <button type="button" className={c.noLeidos ? 'smc-fila nuevo' : 'smc-fila'} onClick={() => onAbrirChat(c.otro)}
              aria-label={`Chat con ${p.nombre}${c.noLeidos ? `, ${c.noLeidos} sin leer` : ''}`}>
              <FotoPersona nombre={p.nombre} foto={p.foto} size={36} />
              <span className="smc-txt"><b>{p.nombre}</b><small>{resumen}</small></span>
              <span className="smc-hora">{horaCorta(c.ultimoEn)}</span>
              {c.noLeidos > 0 && <span className="sc-badge" aria-hidden="true">{c.noLeidos > 99 ? '99+' : c.noLeidos}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
