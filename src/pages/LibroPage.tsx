import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { BackIcon } from '../components/Icons';
import BookCover from '../components/BookCover';
import LibrosDriveSheet from '../components/LibrosDriveSheet';
import { Md } from '../components/MateriaContenido';
import { goBack } from '../lib/back';
import { fuenteKey, guardarPagina } from '../lib/pdf';
import { leerLibro } from '../lib/librosRecientes';
import { borrarDescargado, desvincularPdf, pesoDescargado, useVinculados } from '../lib/pdfStore';
import type { LibroAbierto } from '../lib/libroPagina';
import { libro as parsearLibro, verEnDrive, type Libro } from '../data/libros';
import { fuenteLibro, useLibrosDrive, vincularPdfLibro } from '../data/librosDrive';
import { materiaById, materiaColor, useMaterias } from '../data/materias';
import type { Materia } from '../data/plan';
import { cargarContenido, contenidoListo, versionLista, type Capitulo, type LibroContenido } from '../data/libros/index';
import { refrescarIndice, useIndice } from '../lib/remoto';
import { libroExtra, materiasExtra } from '../data/libros/extra';
import { Explicacion } from './libro/Explicacion';

// Página de un libro de la bibliografía: portada, datos, su PDF (verlo, vincular uno del teléfono o
// la carpeta de Drive) y la explicación de todo el libro por capítulo → tema → subtema.

const mb = (n: number) => `${(n / 1048576).toFixed(n >= 10 * 1048576 ? 0 : 1)} MB`;

// «#rrggbb» o «#rgb» → «r, g, b» (para rgba(var(--c-rgb), α)); otro formato: gris neutro
const rgb = (hex: string) => {
  const h = /^#[0-9a-f]{3}$/i.test(hex) ? hex.replace(/[0-9a-f]/gi, (x) => x + x) : hex;
  if (!/^#[0-9a-f]{6}$/i.test(h)) return '85, 85, 102';
  const n = parseInt(h.slice(1), 16);
  return `${n >> 16}, ${(n >> 8) & 255}, ${n & 255}`;
};

type Tipo = 'basica' | 'complementaria';
interface Ficha { b: Libro; materias: { m: Materia; tipo: Tipo }[]; caps: string[] }

// Datos del libro desde la bibliografía de todas las materias (el temario se carga aparte; casi
// siempre ya llegó al abrir la materia) más los libros que añadimos nosotros (LIBROS_EXTRA): el
// libro, las materias que lo citan (con su tipo) y los capítulos que cubre en la materia de origen.
const fichas = new Map<string, Ficha | null>();
let temarios: Promise<typeof import('../data/temario')> | null = null;
let temarioListo: typeof import('../data/temario') | null = null; // para nombrar las unidades sin esperar
function cargarFicha(libroId: string, materiaId?: string): Promise<Ficha | null> {
  const k = `${libroId}|${materiaId ?? ''}`;
  if (fichas.has(k)) return Promise.resolve(fichas.get(k)!);
  temarios ??= import('../data/temario').catch((e: unknown) => { temarios = null; throw e; });
  return temarios.then((mod) => {
    temarioListo = mod;
    const { TEMARIOS } = mod;
    let b: Libro | null = null;
    const materias: { m: Materia; tipo: Tipo }[] = [];
    const sumar = (mid: string, tipo: Tipo) => {
      const m = materiaById(mid);
      if (m && !materias.some((x) => x.m === m)) materias.push({ m, tipo });
    };
    let caps: string[] = [];
    for (const [mid, t] of Object.entries(TEMARIOS)) {
      const refs = [
        ...(t.b ?? []).map((x) => ({ ...x, tipo: 'basica' as Tipo })),
        ...(t.c ?? []).map((r) => ({ r, c: undefined, tipo: 'complementaria' as Tipo })),
      ];
      for (const x of refs) {
        const l = parsearLibro(x.r);
        if (l.id !== libroId) continue;
        b ??= l;
        sumar(mid, x.tipo);
        if (mid === materiaId && x.c) caps = x.c;
      }
    }
    // Los añadidos por nosotros: el libro (si no está en el temario) y las materias donde lo sumamos
    b ??= libroExtra(libroId);
    for (const x of materiasExtra(libroId)) sumar(x.materiaId, x.tipo);
    // La materia de la que se viene va primero
    materias.sort((a, z) => Number(z.m.id === materiaId) - Number(a.m.id === materiaId));
    const f = b ? { b, materias, caps } : null;
    fichas.set(k, f);
    return f;
  });
}

function useFicha(l: LibroAbierto | null) {
  const k = l ? `${l.libroId}|${l.materiaId ?? ''}` : '';
  const [, tick] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!l || fichas.has(k)) return;
    let dead = false;
    setError(false);
    cargarFicha(l.libroId, l.materiaId).then(() => { if (!dead) tick((n) => n + 1); }, () => { if (!dead) setError(true); });
    return () => { dead = true; };
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ficha: l ? fichas.get(k) : undefined, error };
}

/** Explicación del libro (se baja del servidor de contenido y queda guardada para leerla sin red):
 *  undefined mientras carga, null si aún no hay. error: no se pudo bajar y no hay nada guardado. */
function useContenido(libroId: string | undefined) {
  const idx = useIndice(); // se repinta si llega un índice nuevo (explicación nueva o corregida)
  const v = libroId ? idx?.libros[libroId]?.v : undefined;
  const [, tick] = useState(0);
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    if (!libroId) return;
    // Ya está la versión que dice el índice: nada que bajar
    if (contenidoListo(libroId) && (v == null || versionLista(libroId) === v)) return;
    // Con índice y sin el libro en él: aún no hay explicación (no se pide nada)
    if (idx && !v) return;
    let dead = false;
    setError(false);
    cargarContenido(libroId).then(() => { if (!dead) tick((n) => n + 1); }, () => { if (!dead) setError(true); });
    return () => { dead = true; };
  }, [libroId, v, !!idx, intento]); // eslint-disable-line react-hooks/exhaustive-deps
  const listo = libroId ? contenidoListo(libroId) : undefined;
  const c: LibroContenido | null | undefined = !libroId ? undefined
    : listo ?? (idx && !v ? null : undefined);
  return {
    contenido: c,
    error: error && !listo,
    reintentar: () => { setError(false); refrescarIndice().catch(() => null).finally(() => setIntento((n) => n + 1)); },
  };
}

export default function LibroPage({ libro, active }: { libro: LibroAbierto | null; active: boolean }) {
  useMaterias(); // repinta si cambia el color de la materia
  const { ficha, error: errorFicha } = useFicha(libro);
  const { contenido, error: errorContenido, reintentar } = useContenido(libro?.libroId);
  const { vinculados, version } = useVinculados();
  const { estado: carpeta } = useLibrosDrive();
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());
  const [hojaDrive, setHojaDrive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [aviso, setAviso] = useState('');
  const [peso, setPeso] = useState(0); // del PDF de Drive guardado en el teléfono
  const input = useRef<HTMLInputElement>(null);

  const id = libro?.libroId ?? '';
  const pdf = id ? fuenteLibro(id, vinculados) : null;
  const propio = !!id && vinculados.includes(id);
  const drive = pdf && 'drive' in pdf ? pdf.drive : null;
  const vinculo = id ? carpeta.libros[id] : undefined;

  // Otro libro: se pliega todo y se limpian los avisos
  useEffect(() => { setAbiertos(new Set()); setAviso(''); setHojaDrive(false); }, [id]);
  useEffect(() => { if (!active) setHojaDrive(false); }, [active]);
  useEffect(() => {
    if (!drive) { setPeso(0); return; }
    let dead = false;
    pesoDescargado(drive).then((n) => { if (!dead) setPeso(n); });
    return () => { dead = true; };
  }, [drive, version]);

  if (!libro) return null;
  const b = ficha?.b ?? null;
  const m = libro.materiaId ? materiaById(libro.materiaId) : undefined;
  const c = m ? materiaColor(m) : '';
  const estilo = (c ? { '--c': c, '--c-rgb': rgb(c) } : {}) as CSSProperties;

  // Abre el PDF (en una página, si se da: el visor abre donde quedó la última vez)
  const ver = (pagina?: number) => {
    if (!pdf || !b) return;
    if (pagina) guardarPagina(fuenteKey(pdf), pagina);
    leerLibro(pdf, b, libro.materiaId);
  };
  const vincular = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true); setAviso('');
    try { await vincularPdfLibro(id, f); } catch (e) { setAviso(e instanceof Error ? e.message : 'No se pudo guardar el PDF.'); } finally { setBusy(false); }
  };
  const quitar = async (pregunta: string, f: () => Promise<unknown>) => {
    if (!confirm(pregunta)) return;
    setBusy(true); setAviso('');
    try { await f(); } catch { setAviso('No se pudo borrar. Inténtalo de nuevo.'); } finally { setBusy(false); }
  };
  const alternar = (capId: string) => setAbiertos((s) => {
    const n = new Set(s);
    if (n.has(capId)) n.delete(capId); else n.add(capId);
    return n;
  });
  // Página del PDF donde empieza algo: se toca para abrir el visor ahí (si hay PDF)
  const pag = (n?: number) => n == null ? null : pdf
    ? <button type="button" className="lb-pag" aria-label={`Ver en el PDF, página ${n}`} onClick={(e) => { e.stopPropagation(); ver(n); }}>Pág. {n}</button>
    : <span className="lb-pag">Pág. {n}</span>;

  return (
    <div className="page lb-libro" style={estilo}>
      <div className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
      </div>

      {!b ? (
        <p className="lb-vacio">{errorFicha ? 'No se pudieron cargar los datos del libro. Revisa tu conexión.' : ficha === null ? 'No encontramos este libro en la bibliografía.' : 'Cargando…'}</p>
      ) : (
        <>
          <header className="lb-head">
            <div className="lb-cover"><BookCover b={b} pdf={pdf} big /></div>
            <h1 className="lb-titulo">{b.titulo}</h1>
            {b.autor && <p className="lb-autor">{b.autor}{b.resto ? <small> · {b.resto}</small> : null}</p>}
            {ficha!.materias.length > 0 && (
              <div className="lb-materias" aria-label="Materias que lo usan">
                {ficha!.materias.map(({ m: x, tipo }) => (
                  <span key={x.id} className={`chip sm lb-materia${x.id === libro.materiaId ? ' active' : ''}`} data-tipo={tipo}
                    title={tipo === 'basica' ? 'Bibliografía básica' : 'Bibliografía complementaria'}>
                    {x.name}{tipo === 'complementaria' && <small className="lb-materia-tipo"> · compl.</small>}
                  </span>
                ))}
              </div>
            )}
          </header>

          <div className="lb-acciones">
            {pdf ? (
              <button type="button" className="lb-btn lb-btn--pri" onClick={() => ver()}>Ver PDF</button>
            ) : (
              <button type="button" className="lb-btn lb-btn--pri" disabled={busy} onClick={() => input.current?.click()}>
                {busy ? 'Guardando…' : 'Vincular PDF'}
              </button>
            )}
            {pdf && !propio && (
              <button type="button" className="lb-btn" disabled={busy} onClick={() => input.current?.click()}>
                {busy ? 'Guardando…' : 'Usar mi PDF'}
              </button>
            )}
            {propio && (
              <button type="button" className="lb-btn" disabled={busy} onClick={() => quitar('¿Quitar el PDF de este libro del teléfono?', () => desvincularPdf(id))}>
                Quitar PDF
              </button>
            )}
            <button type="button" className="lb-btn" onClick={() => setHojaDrive(true)}>
              {carpeta.carpeta ? 'Carpeta de Drive' : 'Vincular carpeta de Drive'}
            </button>
          </div>

          {/* De dónde sale el PDF y si ya está guardado en el teléfono */}
          <div className="lb-estado" data-ok={pdf ? 'true' : 'false'}>
            {propio ? (
              <span>PDF elegido desde este teléfono.</span>
            ) : vinculo ? (
              <span>
                De la carpeta de Drive{carpeta.carpeta?.titulo ? ` «${carpeta.carpeta.titulo}»` : ''}
                {vinculo.nombre && <small> · {vinculo.nombre}{vinculo.manual ? ' (elegido a mano)' : ''}</small>}
              </span>
            ) : (
              <span>Sin PDF. Elige el de este libro desde tu teléfono (se guarda una copia para leerlo sin conexión) o vincula la carpeta de Drive que te compartieron.</span>
            )}
            {drive && (
              <>
                <small>{peso ? `Guardado en el teléfono · ${mb(peso)}. Se lee sin conexión.` : 'Se descarga de Google Drive la primera vez que lo abras; después se lee sin conexión.'}</small>
                <a href={verEnDrive(drive)} target="_blank" rel="noopener noreferrer">Abrir en Drive</a>
                {peso > 0 && (
                  <button type="button" disabled={busy} onClick={() => quitar('¿Borrar la descarga de este libro? Podrás volver a descargarlo.', () => borrarDescargado(drive))}>
                    Borrar descarga
                  </button>
                )}
              </>
            )}
          </div>
          {aviso && <p className="av-warn">{aviso}</p>}

          <section className="lb-indice" aria-label="Explicación del libro">
            <h2>Explicación</h2>
            {contenido === undefined ? (
              errorContenido ? (
                <div className="lb-vacio lb-sinred">
                  <b>Sin conexión</b>
                  <p>La explicación de este libro aún no se ha descargado. Conéctate a internet y vuelve a intentarlo; después se podrá leer sin conexión.</p>
                  <button type="button" className="lb-btn" onClick={reintentar}>Reintentar</button>
                </div>
              ) : <p className="lb-vacio">Cargando…</p>
            ) : contenido === null || !contenido.capitulos.length ? (
              <div className="lb-vacio">
                <b>Aún no hay explicación de este libro</b>
                <p>Pronto estará aquí, capítulo por capítulo.{pdf ? ' Mientras, puedes leer el PDF.' : ''}</p>
                {ficha!.caps.length > 0 && (
                  <p>En {m?.name ?? 'esta materia'} se usa para: {ficha!.caps.join(', ')}.</p>
                )}
              </div>
            ) : (
              <>
                {contenido.nota && <Md className="lb-texto" text={contenido.nota} />}
                {contenido.capitulos.map((cap, i) => (
                  <CapituloLb key={cap.id} cap={cap} n={cap.num ?? String(i + 1)} abierto={abiertos.has(cap.id)}
                    onAlternar={() => alternar(cap.id)} pag={pag} materiaId={libro.materiaId} />
                ))}
              </>
            )}
          </section>
        </>
      )}

      <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { vincular(e.target.files?.[0]); e.target.value = ''; }} />
      {hojaDrive && <LibrosDriveSheet onClose={() => setHojaDrive(false)} />}
    </div>
  );
}

/** Unidad del temario que cubre un tema («materiaId:n»): su rótulo, con la materia si no es la de
 *  la que se viene. null si no se reconoce o el temario aún no llegó (llega con la ficha). */
function unidadDe(temarioId: string | undefined, materiaId: string | undefined) {
  if (!temarioId || !temarioListo) return null;
  const k = temarioId.lastIndexOf(':');
  const mid = temarioId.slice(0, k), n = temarioId.slice(k + 1);
  const u = temarioListo.TEMARIOS[mid]?.u.find((x) => x.n === n);
  const m = materiaById(mid);
  if (!u || !m) return null;
  const otra = mid !== materiaId;
  return { texto: `${otra ? `${m.name} · ` : ''}Unidad ${u.n}: ${u.t}`, otra, color: materiaColor(m) };
}

function UnidadChip({ temarioId, materiaId }: { temarioId?: string; materiaId?: string }) {
  const u = unidadDe(temarioId, materiaId);
  if (!u) return null;
  return (
    <span className="chip sm lb-unidad" data-otra={u.otra ? 'true' : 'false'}
      style={{ '--u-c': u.color } as CSSProperties} title="Unidad del temario que cubre">{u.texto}</span>
  );
}

function CapituloLb({ cap, n, abierto, onAlternar, pag, materiaId }: {
  cap: Capitulo; n: string; abierto: boolean; onAlternar: () => void; pag: (n?: number) => ReactNode; materiaId?: string;
}) {
  return (
    <article className="lb-cap" data-abierto={abierto ? 'true' : 'false'}>
      <button type="button" className="lb-cap-head" aria-expanded={abierto} onClick={onAlternar}>
        <span className="lb-cap-num">{n}</span>
        <span className="lb-cap-titulo">{cap.titulo}</span>
      </button>
      {/* Plegado: no se dibuja el contenido (fórmulas incluidas) hasta abrirlo */}
      {abierto && (
        <div>
          {cap.pagina != null && pag(cap.pagina)}
          <Explicacion texto={cap.explicacion} figuras={cap.figuras} pag={pag} />
          {cap.temas.map((t) => (
            <section key={t.id} className="lb-tema">
              <h3 className="lb-tema-titulo">{t.titulo}{pag(t.pagina)}</h3>
              <UnidadChip temarioId={t.temarioId} materiaId={materiaId} />
              <Explicacion texto={t.explicacion} figuras={t.figuras} pag={pag} />
              {t.subtemas?.map((s) => (
                <div key={s.id} className="lb-subtema">
                  <h4 className="lb-subtema-titulo">{s.titulo}{pag(s.pagina)}</h4>
                  <Explicacion texto={s.explicacion} figuras={s.figuras} pag={pag} />
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </article>
  );
}
