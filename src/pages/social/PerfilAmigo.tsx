import { useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../components/Icons';
import Masonry from '../../components/Masonry';
import MoviePoster from '../../components/MoviePoster';
import FotoPersona from '../../components/social/FotoPersona';
import { ChatIcon } from '../../components/social/iconos';
import { materiaById, materiaColor, materiaImg } from '../../data/materias';
import { mateById, mateImg } from '../../data/mates';
import type { Movie } from '../../data/peliculas';
import type { Song } from '../../data/songs';
import { bloquear, mensajeDeError, quitarAmigo, useSocial } from '../../data/social';
import { useSheet } from '../../lib/sheet';
import { desde } from './formato';
import type { SocialProps } from './Social';
import { abrirChat } from './vista';
import Denunciar from './Denunciar';
import type { Persona } from '../../data/social';

// «#rrggbb» o «#rgb» → «r, g, b» (para rgba(var(--c-rgb), α) del tinte del disco); otro formato: gris
const rgb = (hex: string) => {
  const h = /^#[0-9a-f]{3}$/i.test(hex) ? hex.replace(/[0-9a-f]/gi, (x) => x + x) : hex;
  if (!/^#[0-9a-f]{6}$/i.test(h)) return '85, 85, 102';
  const n = parseInt(h.slice(1), 16);
  return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
};

// Perfil de un amigo, de solo lectura: lo que esa persona decidió mostrar (materias, letras, música,
// películas, favoritos). Desde aquí se abre su chat, se quita la amistad o se bloquea.
export default function PerfilAmigo({ uid, onClose, onOpenMate, onOpenMateria }: SocialProps & { uid: string; onClose: () => void }) {
  const hoja = useSheet(onClose);
  const s = useSocial();
  const amigo = s.amigos.find((a) => a.uid === uid);
  const p = s.perfiles[uid];
  const [pregunta, setPregunta] = useState<'quitar' | 'bloquear' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [denunciando, setDenunciando] = useState<Persona | null>(null); // se guarda: al bloquear deja de ser amigo

  const nombre = amigo?.nombre ?? p?.nombre ?? '';
  const hacer = async (f: () => Promise<unknown>) => {
    setError(null);
    try { await f(); hoja.close(); } catch (e) { setError(mensajeDeError(e)); }
  };

  // Ya no es tu amigo (lo quitó desde su teléfono o desde aquí)
  let cuerpo;
  if (!amigo) {
    cuerpo = <p className="empty">Ya no están conectados.</p>;
  } else {
    const letras: Song[] = (p?.letras ?? []).map((l, i) => ({
      id: `l${i}`, title: l.titulo, artist: l.artista, album: '', cover: l.portada, color: l.color, lines: l.versos, added: 0,
    }));
    const pelis: Movie[] = (p?.peliculas ?? []).map((m) => ({
      id: m.id, title: m.titulo, year: m.año, cast: '', poster: m.poster, stars: m.estrellas, added: 0, status: m.vista ? 'vista' : 'porver',
    }));
    const optativas = (p?.materias?.optativas ?? []).map(materiaById).filter((m) => !!m);
    const matFav = (p?.materias?.favoritas ?? []).map(materiaById).filter((m) => !!m);
    const mates = (p?.favoritos?.mates ?? []).map(mateById).filter((m) => !!m);
    const nada = !p || (!p.materias && !p.letras && !p.canciones && !p.peliculas && !p.favoritos);
    cuerpo = (
      <>
        <div className="sc-hero">
          <FotoPersona nombre={nombre} foto={amigo.foto} size={104} />
          <h2 className="pf-name">{nombre}</h2>
          <small className="muted">{desde(amigo.desde)}</small>
          <button type="button" className="ss-btn ss-primary sc-msg-btn" onClick={() => abrirChat(uid)}><ChatIcon /> Mensaje</button>
        </div>

        {nada && <p className="empty">{nombre} aún no comparte nada más que su nombre y su foto.</p>}

        {(optativas.length > 0 || matFav.length > 0) && (
          <section>
            <h3 className="sc-h3">Materias</h3>
            {matFav.length > 0 && (
              <div className="sc-mats">
                {matFav.map((m) => (
                  <button key={m.id} type="button" className="sc-mat" onClick={() => onOpenMateria(m)}
                    style={{ '--c-rgb': rgb(materiaColor(m)) } as CSSProperties}>
                    <span className="disco-tinte"><img src={materiaImg(m)} alt="" loading="lazy" /></span><span>{m.name}</span><small>Favorita</small>
                  </button>
                ))}
              </div>
            )}
            {optativas.length > 0 && (
              <>
                <small className="muted sc-sub">Optativas que lleva</small>
                <div className="sc-chips">{optativas.map((m) => <button key={m.id} type="button" className="chip" onClick={() => onOpenMateria(m)}>{m.name}</button>)}</div>
              </>
            )}
          </section>
        )}

        {letras.length > 0 && (
          <section>
            <h3 className="sc-h3">Letras</h3>
            <Masonry songs={letras} onCard={() => {}} />
          </section>
        )}

        {p?.canciones && (p.canciones.canciones.length > 0 || p.canciones.artistas.length > 0) && (
          <section>
            <h3 className="sc-h3">Música favorita</h3>
            {p.canciones.artistas.length > 0 && (
              <div className="sc-artistas">
                {p.canciones.artistas.map((a, i) => (
                  <span key={i} className="sc-artista">
                    {a.imagen ? <img src={a.imagen} alt="" loading="lazy" /> : <i className="ph-cover" />}<small>{a.nombre}</small>
                  </span>
                ))}
              </div>
            )}
            <div className="sc-lista">
              {p.canciones.canciones.map((c, i) => (
                <div key={i} className="ss-song sc-cancion">
                  {c.portada ? <img src={c.portada} alt="" loading="lazy" /> : <i className="ph-cover" />}
                  <span><b>{c.titulo}</b><small>{c.artista}</small></span>
                </div>
              ))}
            </div>
          </section>
        )}

        {pelis.length > 0 && (
          <section>
            <h3 className="sc-h3">Películas</h3>
            {pelis.some((m) => m.status === 'vista') && <div className="mv-row">{pelis.filter((m) => m.status === 'vista').map((m) => <MoviePoster key={m.id} movie={m} />)}</div>}
            {pelis.some((m) => m.status === 'porver') && (
              <>
                <small className="muted sc-sub">Por ver</small>
                <div className="mv-row mv-porver">{pelis.filter((m) => m.status === 'porver').map((m) => <MoviePoster key={m.id} movie={m} />)}</div>
              </>
            )}
          </section>
        )}

        {p?.favoritos && (mates.length > 0 || p.favoritos.temas.length > 0) && (
          <section>
            <h3 className="sc-h3">Favoritos</h3>
            {mates.length > 0 && (
              <div className="sc-mates">
                {mates.map((m) => (
                  <button key={m.id} type="button" className="sc-mate" onClick={() => onOpenMate(m)}>
                    <span className="face" style={{ '--c': m.color } as CSSProperties}><img src={mateImg(m)} alt="" loading="lazy" /></span>
                    <small>{m.name}</small>
                  </button>
                ))}
              </div>
            )}
            {p.favoritos.temas.length > 0 && (
              <div className="sc-lista">
                {p.favoritos.temas.map((t, i) => {
                  const mat = t.materiaId ? materiaById(t.materiaId) : undefined;
                  const mate = t.mateId ? mateById(t.mateId) : undefined;
                  const abrir = mat ? () => onOpenMateria(mat) : mate ? () => onOpenMate(mate) : undefined;
                  return (
                    <button key={i} type="button" className="sc-fila sc-tema" disabled={!abrir} onClick={abrir}>
                      <span className="sc-fila-txt"><b>{t.titulo}</b><small>{t.sub ?? mat?.name ?? mate?.name ?? ''}</small></span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <div className="sc-acciones">
          {pregunta ? (
            <>
              <p className="muted">{pregunta === 'quitar'
                ? `¿Quitar a ${nombre} de tus amigos? Su chat dejará de estar disponible para los dos.`
                : `¿Bloquear a ${nombre}? Dejarán de ser amigos y no podrá agregarte ni escribirte.`}</p>
              <span className="sc-btns">
                <button type="button" className="chip" onClick={() => setPregunta(null)}>Cancelar</button>
                <button type="button" className="chip danger" onClick={() => hacer(() => (pregunta === 'quitar' ? quitarAmigo(uid) : bloquear({ uid, nombre, foto: amigo.foto })))}>
                  {pregunta === 'quitar' ? 'Quitar' : 'Bloquear'}
                </button>
              </span>
            </>
          ) : (
            <span className="sc-btns">
              <button type="button" className="chip" onClick={() => setPregunta('quitar')}>Quitar amigo</button>
              <button type="button" className="chip" onClick={() => setPregunta('bloquear')}>Bloquear</button>
              <button type="button" className="chip" onClick={() => setDenunciando({ uid, nombre, foto: amigo.foto })}>Denunciar</button>
            </span>
          )}
          {error && <p className="sc-error">{error}</p>}
        </div>
      </>
    );
  }

  return createPortal(
    <div ref={hoja.sheetRef} className={`${hoja.className} sc-hoja`}>
      <div ref={hoja.headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={hoja.close}><CloseIcon /></button>
        <b className="ss-title">{nombre || 'Perfil'}</b>
      </div>
      <div className="ss-body sc-perfil">{cuerpo}</div>
      {denunciando && <Denunciar persona={denunciando} onClose={() => setDenunciando(null)} />}
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}
