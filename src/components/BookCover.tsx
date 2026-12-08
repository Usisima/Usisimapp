import { useEffect, useState } from 'react';
import { apellidos, miniaturaDrive, type Libro } from '../data/libros';
import { portadaPdf, type PdfFuente } from '../lib/pdf';
import { useVinculados } from '../lib/pdfStore';

// Portada tipográfica (como las de Ukishima): tapa del color de la materia con lomo a la izquierda,
// luz en diagonal, marco fino, el título entre dos filetes y los autores abajo.
// Con PDF, la portada es su primera página (como las miniaturas de NotePlayer) y lleva la marca «PDF»:
// la miniatura de Drive, o la primera página dibujada aquí si es un PDF vinculado desde el teléfono.
// Si la miniatura no carga (sin conexión), queda la tipográfica debajo.
// Lo ya leído se recuerda mientras la app está abierta: al volver a la pestaña o abrir la ficha, la
// portada sale al instante en vez de pasar por la tipográfica (sin parpadeo).
const portadas = new Map<string, { url: string; size: number }>(); // libro → primera página dibujada
const miniaturasListas = new Set<string>(); // miniaturas de Drive que ya cargaron una vez

export default function BookCover({ b, pdf, big }: { b: Libro; pdf?: PdfFuente | null; big?: boolean }) {
  const { version } = useVinculados();
  const drive = pdf && 'drive' in pdf ? pdf.drive : null;
  const propio = !!pdf && !drive;
  const [img, setImg] = useState<string | null>(() => (propio ? portadas.get(b.id)?.url ?? null : null));
  const [fallo, setFallo] = useState(false);
  const [lista, setLista] = useState(() => !!drive && miniaturasListas.has(drive)); // hasta entonces se ve la tipográfica
  useEffect(() => {
    setFallo(false);
    setLista(!!drive && miniaturasListas.has(drive));
    if (!propio) { setImg(null); return; }
    setImg(portadas.get(b.id)?.url ?? null);
    // Se vuelve a leer (cambió una portada o una descarga): la anterior se queda hasta que llega la nueva
    let dead = false;
    portadaPdf(b.id, pdf!).then((bl) => {
      if (!bl || dead) return;
      const ya = portadas.get(b.id);
      if (ya && ya.size === bl.size) { setImg(ya.url); return; }
      const url = URL.createObjectURL(bl); // no se revoca: otra portada del mismo libro puede estar usándola
      portadas.set(b.id, { url, size: bl.size });
      setImg(url);
    });
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.id, propio, drive, version]);

  return (
    <span className={`bk-cover${big ? ' big' : ''}${pdf ? ' pdf' : ''}`}>
      <span className="bk-tapa">
        <span className="bk-rule" />
        <b className="bk-title">{b.titulo}</b>
        <span className="bk-rule" />
        {b.autor && <span className="bk-author">{apellidos(b.autor)}</span>}
      </span>
      {drive && !fallo && <img src={miniaturaDrive(drive)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
        className={lista ? 'ok' : ''} onLoad={() => { miniaturasListas.add(drive); setLista(true); }} onError={() => setFallo(true)} />}
      {propio && img && <img src={img} alt="" decoding="async" className="ok" />}
      {pdf && <i className="bk-tag">PDF</i>}
    </span>
  );
}
