import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSheet } from '../lib/sheet';
import { enlaceCarpeta } from '../lib/driveCarpeta';
import { buscarLibros } from '../lib/emparejar';
import type { Libro } from '../data/libros';
import {
  cargarCatalogo, copiasGuardadas, descartar, desvincularCarpeta, limpiarError, quitarVinculo, sincronizar,
  useLibrosDrive, vincularAMano,
} from '../data/librosDrive';
import { CloseIcon } from './Icons';

const mb = (n: number) => `${(n / 1048576).toFixed(n >= 10 * 1048576 ? 0 : 1)} MB`;
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
function cuando(t: number) {
  const d = new Date(t), hoy = new Date();
  const hora = d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === hoy.toDateString()) return `hoy a las ${hora}`;
  return `${d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: d.getFullYear() === hoy.getFullYear() ? undefined : 'numeric' })}, ${hora}`;
}

/** Elegir a mano el libro de un PDF: los más parecidos a su nombre, o buscar por título o autor. */
function Elegir({ catalogo, archivo, onElegir, onCancelar }: {
  catalogo: Libro[]; archivo: string; onElegir: (libroId: string) => void; onCancelar: () => void;
}) {
  const [q, setQ] = useState('');
  const lista = useMemo(() => buscarLibros(catalogo, q, archivo), [catalogo, q, archivo]);
  return (
    <div className="ld-elegir">
      <input className="ss-q" type="search" placeholder="Busca el libro por título o autor" value={q} autoFocus
        onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" />
      {lista.length === 0 && <p className="muted ld-nada">{q.trim() ? `Ningún libro coincide con “${q.trim()}”` : 'Escribe para buscar el libro.'}</p>}
      {lista.map((b) => (
        <button key={b.id} type="button" className="ss-song ld-libro" onClick={() => onElegir(b.id)}>
          <span><b>{b.titulo}</b>{b.autor && <small>{b.autor}</small>}</span>
        </button>
      ))}
      <button type="button" className="ss-btn ss-ghost" onClick={onCancelar}>Cancelar</button>
    </div>
  );
}

// Hoja «Libros de Drive»: pegar el enlace de la carpeta que te compartieron, leerla, ver qué libros
// se vincularon solos, emparejar a mano los demás, volver a sincronizar y desvincularla.
export default function LibrosDriveSheet({ onClose }: { onClose: () => void }) {
  const { close, sheetRef, headRef, className } = useSheet(onClose);
  const { estado, lectura } = useLibrosDrive();
  const [enlace, setEnlace] = useState('');
  const [catalogo, setCatalogo] = useState<Libro[]>([]);
  const [eligiendo, setEligiendo] = useState<string | null>(null);
  const [verDescartados, setVerDescartados] = useState(false);
  const [verVinculados, setVerVinculados] = useState(false);
  const [quitar, setQuitar] = useState<{ n: number; bytes: number } | 'calculando' | null>(null);

  useEffect(() => { cargarCatalogo().then(setCatalogo, () => {}); }, []);
  useEffect(() => () => limpiarError(), []); // el error no se queda para la próxima vez

  const porId = useMemo(() => new Map(catalogo.map((b) => [b.id, b])), [catalogo]);
  const titulo = (id: string) => porId.get(id)?.titulo ?? id;
  const leyendo = !!lectura.avance;
  const { carpeta, libros, archivos, sugeridos, descartados } = estado;

  const usados = new Set(Object.values(libros).map((v) => v.drive));
  const sueltos = archivos.filter((a) => !usados.has(a.id));
  const pendientes = sueltos.filter((a) => !descartados.includes(a.id))
    .sort((a, b) => Number(!!sugeridos[b.id]) - Number(!!sugeridos[a.id]) || a.nombre.localeCompare(b.nombre, 'es'));
  const apartados = sueltos.filter((a) => descartados.includes(a.id));
  const vinculados = Object.entries(libros).sort(([a], [b]) => titulo(a).localeCompare(titulo(b), 'es'));
  // Nombres repetidos en la carpeta: se muestra la subcarpeta para distinguirlos
  const repetidos = new Set(archivos.map((a) => a.nombre).filter((n, i, xs) => xs.indexOf(n) !== i));

  const pedirQuitar = async () => {
    setQuitar('calculando');
    setQuitar(await copiasGuardadas().catch(() => ({ n: 0, bytes: 0 })));
  };
  const confirmarQuitar = async (borrar: boolean) => {
    await desvincularCarpeta(borrar);
    setQuitar(null); setEnlace('');
  };

  const nombreArchivo = (a: { nombre: string; ruta: string }) => (
    <span><b>{a.nombre}</b>{(a.ruta || repetidos.has(a.nombre)) && <small>{a.ruta ? `en ${a.ruta}` : 'en la carpeta principal'}</small>}</span>
  );

  return createPortal(
    <div ref={sheetRef} className={`${className} ld-sheet`}>
      <div ref={headRef} className="ss-head">
        <button className="ss-btn ss-close" type="button" aria-label="Cerrar" onClick={close}><CloseIcon /></button>
        <b className="ss-title">Libros de Drive</b>
      </div>
      <div className="ss-body">
        {!carpeta && (
          <form className="ld-vincular" onSubmit={(e) => { e.preventDefault(); if (enlace.trim()) sincronizar(enlace); }}>
            <p className="ld-intro">Vincula la carpeta de Google Drive donde se comparten los libros: sus PDF se emparejan solos con la bibliografía de tus materias.</p>
            <input className="ss-q" type="url" inputMode="url" placeholder="https://drive.google.com/drive/folders/…" value={enlace}
              onChange={(e) => { setEnlace(e.target.value); limpiarError(); }} autoComplete="off" enterKeyHint="go" disabled={leyendo} />
            <p className="ld-ayuda">Pide el enlace de la carpeta a quien comparte los libros. Se guarda solo en este teléfono.</p>
            <button type="submit" className="ss-btn ss-primary" disabled={!enlace.trim() || leyendo}>{leyendo ? 'Leyendo…' : 'Vincular'}</button>
          </form>
        )}

        {carpeta && (
          <section className="ld-card glass">
            <b className="ld-carpeta">{carpeta.titulo || 'Carpeta de Drive'}</b>
            <span className="ld-resumen">
              {plural(vinculados.length, 'libro vinculado', 'libros vinculados')}
              {pendientes.length > 0 && ` · ${pendientes.length} sin emparejar`}
            </span>
            {estado.sync > 0 && <small className="muted">Última sincronización: {cuando(estado.sync)} · {plural(archivos.length, 'PDF', 'PDF')} en la carpeta</small>}
            {estado.aviso && <p className="ld-aviso">{estado.aviso}</p>}
            <div className="ld-acts">
              <button type="button" className="ss-btn ss-primary" disabled={leyendo} onClick={() => sincronizar()}>{leyendo ? 'Leyendo…' : 'Sincronizar'}</button>
              <a className="ss-btn" href={enlaceCarpeta(carpeta.id)} target="_blank" rel="noopener noreferrer">Abrir en Drive</a>
              <button type="button" className="ss-btn ld-peligro" disabled={leyendo || !!quitar} onClick={pedirQuitar}>Desvincular</button>
            </div>
          </section>
        )}

        {lectura.avance && (
          <div className="ld-progreso" role="status">
            <span className="ld-barra" aria-hidden><i /></span>
            <small>
              Leyendo la carpeta… {plural(lectura.avance.carpetas, 'carpeta', 'carpetas')} · {plural(lectura.avance.pdfs, 'PDF', 'PDF')}
              {lectura.avance.ruta && <> · {lectura.avance.ruta}</>}
            </small>
          </div>
        )}
        {lectura.error && <p className="av-warn" role="alert">{lectura.error}</p>}

        {quitar && (
          <section className="ld-card ld-confirma glass" role="alertdialog" aria-label="Desvincular la carpeta">
            <b>¿Desvincular la carpeta?</b>
            {quitar === 'calculando' ? <small className="muted">Revisando las copias guardadas…</small> : (
              <>
                <small className="muted">
                  Se quitan sus {plural(vinculados.length, 'vínculo', 'vínculos')}.
                  {quitar.n > 0 && ` Hay ${plural(quitar.n, 'PDF descargado', 'PDF descargados')} en el teléfono (${mb(quitar.bytes)}): puedes borrarlos o conservarlos para cuando vuelvas a vincular la carpeta.`}
                </small>
                <div className="ld-acts">
                  {quitar.n > 0 && <button type="button" className="ss-btn ld-peligro" onClick={() => confirmarQuitar(true)}>Borrar copias ({mb(quitar.bytes)})</button>}
                  <button type="button" className="ss-btn" onClick={() => confirmarQuitar(false)}>{quitar.n > 0 ? 'Conservar copias' : 'Desvincular'}</button>
                  <button type="button" className="ss-btn" onClick={() => setQuitar(null)}>Cancelar</button>
                </div>
              </>
            )}
          </section>
        )}

        {carpeta && pendientes.length > 0 && (
          <section className="ld-lista">
            <h3>Sin emparejar <small>{pendientes.length}</small></h3>
            <p className="ld-ayuda">Elige a qué libro corresponde cada PDF o déjalo sin vincular. Lo que elijas se respeta al sincronizar.</p>
            {pendientes.map((a) => {
              const s = sugeridos[a.id];
              const ocupado = s ? libros[s] : undefined; // el libro sugerido ya tiene otro PDF: este es alternativa
              return (
                <div key={a.id} className="ld-item">
                  {nombreArchivo(a)}
                  {eligiendo === a.id ? (
                    <Elegir catalogo={catalogo} archivo={a.nombre} onCancelar={() => setEligiendo(null)}
                      onElegir={(b) => { vincularAMano(a.id, b); setEligiendo(null); }} />
                  ) : (
                    <>
                      {s && <small className="ld-sug">{ocupado ? `Otro PDF de «${titulo(s)}», que ya tiene uno` : `¿Es «${titulo(s)}»?`}</small>}
                      <div className="ld-acts">
                        {s && <button type="button" className="ss-btn ss-primary" onClick={() => vincularAMano(a.id, s)}>{ocupado ? 'Usar este' : 'Sí, vincular'}</button>}
                        <button type="button" className="ss-btn" disabled={!catalogo.length} onClick={() => setEligiendo(a.id)}>{s ? 'Otro libro' : 'Elegir libro'}</button>
                        <button type="button" className="ss-btn" onClick={() => descartar(a.id)}>Sin vincular</button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {vinculados.length > 0 && (
          <section className="ld-lista">
            <button type="button" className="ld-plegar" aria-expanded={verVinculados} onClick={() => setVerVinculados(!verVinculados)}>
              <h3>Vinculados <small>{vinculados.length}</small></h3>
            </button>
            {verVinculados && vinculados.map(([b, v]) => (
              <div key={b} className="ld-item ld-fila">
                <span><b>{titulo(b)}</b><small>{v.nombre}{v.manual ? ' · elegido a mano' : ''}</small></span>
                <button type="button" className="ss-btn" onClick={() => quitarVinculo(b)}>Quitar</button>
              </div>
            ))}
          </section>
        )}

        {apartados.length > 0 && (
          <section className="ld-lista">
            <button type="button" className="ld-plegar" aria-expanded={verDescartados} onClick={() => setVerDescartados(!verDescartados)}>
              <h3>Sin vincular <small>{apartados.length}</small></h3>
            </button>
            {verDescartados && apartados.map((a) => (
              <div key={a.id} className="ld-item ld-fila">
                {nombreArchivo(a)}
                <button type="button" className="ss-btn" onClick={() => descartar(a.id, false)}>Emparejar</button>
              </div>
            ))}
          </section>
        )}

        {carpeta && !archivos.length && !leyendo && estado.sync > 0 && (
          <p className="muted ld-nada">No se encontró ningún PDF en la carpeta ni en sus subcarpetas.</p>
        )}
      </div>
    </div>,
    document.querySelector('.app') ?? document.body,
  );
}

/** Fila para Configuración (clases .set-row de perfil.css): abre la hoja «Libros de Drive». */
export function LibrosDriveRow() {
  const [abierta, setAbierta] = useState(false);
  const { estado } = useLibrosDrive();
  const n = Object.keys(estado.libros).length;
  return (
    <>
      <button className="set-row" onClick={() => setAbierta(true)}>
        <span>
          <strong>Libros de Drive</strong>
          <small>{estado.carpeta ? `${estado.carpeta.titulo || 'Carpeta vinculada'} · ${plural(n, 'libro', 'libros')}` : 'Vincula la carpeta de libros que te compartieron'}</small>
        </span>
      </button>
      {abierta && <LibrosDriveSheet onClose={() => setAbierta(false)} />}
    </>
  );
}
