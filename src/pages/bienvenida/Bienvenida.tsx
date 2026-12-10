import { lazy, Suspense, useEffect, useRef, useState, type JSX } from 'react';
import Avatar from '../../components/Avatar';
import { CameraIcon } from '../../components/Icons';
import { GoogleIcon } from '../../components/social/iconos';
import { marcarBienvenidaVista } from '../../data/bienvenida';
import { photoFromFile, profileStore, useProfile } from '../../data/profile';
import { useBackHandler } from '../../lib/back';
import { pedirPermisoFotos } from '../../lib/permisos';
import Mapa from './Mapa';
import type { ResumenCuenta } from './Cuenta';

// Bienvenida: solo la primera vez que se abre la app. Pantalla 1, perfil (nombre y foto) y cuenta
// opcional; pantalla 2, el mapa curricular. Todo es opcional y se puede cambiar después.
// Ligereza: no importa Inicio ni Firebase. La cuenta (./Cuenta, que trae Firebase) se carga con
// import() solo al tocar «Con correo» o «Con Google». El paso entre pantallas es solo una clase en
// .bv (la animación es transform/opacity en CSS) y la pantalla 2 se monta antes, en un rato libre.

const HojaCuenta = lazy(() => import('./Cuenta'));
const cargarCuenta = () => import('./Cuenta');

const SIN_NOMBRE = 'Usuario'; // el nombre que trae el perfil mientras no se pone uno

/** Cuando el navegador esté libre (o en un momento, si no tiene requestIdleCallback). */
function enRatoLibre(fn: () => void): () => void {
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) { const id = w.requestIdleCallback(fn, { timeout: 1500 }); return () => w.cancelIdleCallback?.(id); }
  const t = setTimeout(fn, 400);
  return () => clearTimeout(t);
}

export default function Bienvenida({ onTerminar, onPaso }: {
  onTerminar: () => void;
  onPaso?: (paso: 1 | 2) => void;
}): JSX.Element {
  const [paso, setPaso] = useState<1 | 2>(1);
  const [mapaListo, setMapaListo] = useState(false); // la pantalla 2 ya está montada (oculta)
  const [hoja, setHoja] = useState(false);
  const pasoAvisado = useRef(0);

  useEffect(() => {
    if (pasoAvisado.current === paso) return;
    pasoAvisado.current = paso;
    onPaso?.(paso);
  }, [paso, onPaso]);

  useEffect(() => enRatoLibre(() => setMapaListo(true)), []);

  const irAlMapa = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (mapaListo) { setPaso(2); return; }
    // Aún no estaba montada: se monta y se cambia de pantalla un cuadro después, para que la
    // transición parta de la posición inicial
    setMapaListo(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setPaso(2)));
  };
  const terminar = () => { marcarBienvenidaVista(); onTerminar(); };

  useBackHandler(paso === 2 && !hoja, () => setPaso(1));

  return (
    <div className={`bv paso-${paso}`}>
      <section className="bv-pantalla bv-p1" aria-hidden={paso !== 1} inert={paso !== 1}>
        <Perfil onSeguir={irAlMapa} onOmitir={irAlMapa} onAbrirCuenta={() => setHoja(true)} />
      </section>
      <section className="bv-pantalla bv-p2" aria-hidden={paso !== 2} inert={paso !== 2}>
        {mapaListo && <Mapa onAtras={() => setPaso(1)} onTerminar={terminar} />}
      </section>
      {hoja && (
        <Suspense fallback={null}>
          <HojaCuenta onClose={() => setHoja(false)} />
        </Suspense>
      )}
    </div>
  );
}

/** Pantalla 1: tarjeta de perfil, cuenta opcional y «Omitir por ahora». */
function Perfil({ onSeguir, onOmitir, onAbrirCuenta }: { onSeguir: () => void; onOmitir: () => void; onAbrirCuenta: () => void }) {
  const { name, photo } = useProfile();
  const [nombre, setNombre] = useState(name === SIN_NOMBRE ? '' : name);
  const [errorFoto, setErrorFoto] = useState('');
  const archivo = useRef<HTMLInputElement>(null);

  const guardarNombre = () => { const n = nombre.trim(); if (n && n !== name) profileStore.set({ name: n }); };
  const abrirFotos = async () => {
    setErrorFoto('');
    if (!(await pedirPermisoFotos())) { setErrorFoto('Permite el acceso a tus fotos en los Ajustes del teléfono.'); return; }
    // Si el permiso tardó, el sistema ya no deja abrir el selector con ese toque: se pide otro
    const act = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
    if (act && !act.isActive) { setErrorFoto('Toca otra vez para abrir tus fotos.'); return; }
    archivo.current?.click();
  };
  const elegirFoto = async (f?: File) => {
    if (!f) return;
    try { profileStore.set({ photo: await photoFromFile(f) }); } catch { setErrorFoto('No se pudo abrir esa imagen.'); }
  };

  return (
    <>
      <div className="bv-scroll">
        <header className="bv-head">
          <p className="bv-paso">Paso 1 de 2</p>
          <h1 className="bv-titulo">Te damos la bienvenida a UsisiMath</h1>
          <p className="bv-sub muted">Cuéntanos cómo te llamas. Todo es opcional.</p>
        </header>

        <div className="bv-perfil glass">
          <button type="button" className="bv-foto" onClick={abrirFotos} aria-label={photo ? 'Cambiar foto de perfil' : 'Elegir foto de perfil'}>
            <Avatar size={64} onClick={null} />
            <i className="bv-foto-cam" aria-hidden><CameraIcon /></i>
          </button>
          <input ref={archivo} type="file" accept="image/*" hidden onChange={(e) => { elegirFoto(e.target.files?.[0]); e.target.value = ''; }} />
          <div className="bv-perfil-datos">
            <form onSubmit={(e) => { e.preventDefault(); guardarNombre(); (document.activeElement as HTMLElement | null)?.blur?.(); }}>
              <label className="bv-nombre">
                <span>Tu nombre</span>
                <input className="bv-nombre-in" value={nombre} maxLength={30} enterKeyHint="done" autoComplete="nickname"
                  autoCapitalize="words" placeholder="¿Cómo te llamas?" onChange={(e) => setNombre(e.target.value)} onBlur={guardarNombre} />
              </label>
            </form>
            <span className="bv-perfil-btns">
              <button type="button" className="chip" onClick={abrirFotos}>{photo ? 'Cambiar foto' : 'Elegir foto'}</button>
              {photo && <button type="button" className="chip" onClick={() => profileStore.set({ photo: null })}>Quitar</button>}
            </span>
            {errorFoto && <small className="bv-error" role="alert">{errorFoto}</small>}
          </div>
        </div>

        <CuentaTarjeta onAbrir={onAbrirCuenta} />
      </div>

      <footer className="bv-pie">
        <button type="button" className="ss-btn ss-primary bv-seguir" onClick={() => { guardarNombre(); onSeguir(); }}>Continuar</button>
        <button type="button" className="link bv-omitir" onClick={onOmitir}>Omitir por ahora</button>
        <p className="bv-nota muted">Puedes editar todos estos datos después, en Perfil y en Configuración.</p>
      </footer>
    </>
  );
}

/** Sección de la cuenta: opcional, para qué sirve y los botones de correo y Google. */
function CuentaTarjeta({ onAbrir }: { onAbrir: () => void }) {
  const [cuenta, setCuenta] = useState<ResumenCuenta | null>(null); // null: aún no se cargó Firebase
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dejar = useRef<(() => void) | null>(null);
  const ultimaFase = useRef<string | null>(null);

  useEffect(() => () => dejar.current?.(), []);

  // Carga el módulo de la cuenta (con Firebase) y empieza a seguir la sesión; solo la primera vez
  const preparar = async () => {
    const m = await cargarCuenta();
    if (!dejar.current) {
      dejar.current = m.escucharCuenta((r) => {
        setCuenta(r);
        // Cuenta nueva de Google: hay que terminar el alta (nombre, edad y normas) en la hoja
        if (r.fase === 'aceptar' && ultimaFase.current !== 'aceptar') onAbrir();
        ultimaFase.current = r.fase;
      });
    }
    return m;
  };

  const conCorreo = () => { setError(null); onAbrir(); preparar().catch(() => {}); };
  const conGoogle = async () => {
    if (ocupado) return;
    setError(null);
    setOcupado(true);
    try {
      const e = await (await preparar()).conGoogle();
      if (e) setError(e);
    } catch {
      setError('No se pudo cargar la cuenta. Revisa tu conexión e inténtalo otra vez.');
    } finally {
      setOcupado(false);
    }
  };

  const dentro = cuenta?.fase === 'dentro';
  return (
    <section className="bv-cuenta glass" aria-labelledby="bv-cuenta-t">
      <h2 id="bv-cuenta-t" className="bv-cuenta-t">Cuenta <span className="bv-opcional">Opcional</span></h2>
      <p className="bv-cuenta-txt">Inicia sesión solo si quieres usar lo social:</p>
      <ul className="bv-cuenta-usos">
        <li>Agregar amigos</li>
        <li>Compartir tu perfil</li>
        <li>Chatear</li>
        <li>Compartir letras, canciones y películas</li>
      </ul>
      <p className="bv-cuenta-nota muted">Sin cuenta todo lo demás funciona igual, y tus datos se quedan en tu teléfono.</p>
      {dentro ? (
        <p className="bv-cuenta-ok" role="status">Sesión iniciada{cuenta?.nombre ? ` · ${cuenta.nombre}` : ''}</p>
      ) : (
        <div className="bv-cuenta-btns">
          <button type="button" className="ss-btn bv-btn-correo" disabled={ocupado} onClick={conCorreo}>Con correo</button>
          <button type="button" className="ss-btn bv-btn-google" disabled={ocupado} onClick={conGoogle}>
            <GoogleIcon /> {ocupado ? 'Un momento…' : 'Con Google'}
          </button>
        </div>
      )}
      {error && <p className="sc-error bv-error" role="alert">{error}</p>}
    </section>
  );
}
