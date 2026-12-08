import { useEffect, useState } from 'react';
import { apellidos, miniaturaDrive, type Libro } from '../data/libros';
import { portadaPdf, type PdfFuente } from '../lib/pdf';
import { useVinculados } from '../lib/pdfStore';

// Portada tipográfica (como las de Ukishima): tapa del color de la materia con lomo a la izquierda,
// luz en diagonal, marco fino, el título entre dos filetes y los autores abajo.
// Con PDF, la portada es su primera página (como las miniaturas de NotePlayer) y lleva la marca «PDF»:
// la miniatura de Drive, o la primera página dibujada aquí si es un PDF vinculado desde el teléfono.
// Si la miniatura no carga (sin conexión), queda la tipográfica debajo.
export default function BookCover({ b, pdf, big }: { b: Libro; pdf?: PdfFuente | null; big?: boolean }) {
  const { version } = useVinculados();
  const [img, setImg] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);
  const [lista, setLista] = useState(false); // miniatura ya cargada: hasta entonces se ve la tipográfica
  const drive = pdf && 'drive' in pdf ? pdf.drive : null;
  useEffect(() => {
    setImg(null); setFallo(false); setLista(false);
    if (!pdf || drive) return;
    let u: string | null = null, dead = false;
    portadaPdf(b.id, pdf).then((bl) => { if (bl && !dead) { u = URL.createObjectURL(bl); setImg(u); } });
    return () => { dead = true; if (u) URL.revokeObjectURL(u); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.id, !!pdf, drive, version]);

  return (
    <span className={`bk-cover${big ? ' big' : ''}${pdf ? ' pdf' : ''}`}>
      <span className="bk-tapa">
        <span className="bk-rule" />
        <b className="bk-title">{b.titulo}</b>
        <span className="bk-rule" />
        {b.autor && <span className="bk-author">{apellidos(b.autor)}</span>}
      </span>
      {drive && !fallo && <img src={miniaturaDrive(drive)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
        className={lista ? 'ok' : ''} onLoad={() => setLista(true)} onError={() => setFallo(true)} />}
      {img && <img src={img} alt="" decoding="async" className="ok" />}
      {pdf && <i className="bk-tag">PDF</i>}
    </span>
  );
}
