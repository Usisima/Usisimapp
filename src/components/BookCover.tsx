import { useEffect, useState } from 'react';
import { apellidos, type Libro } from '../data/libros';
import { portadaPdf, type PdfFuente } from '../lib/pdf';
import { useVinculados } from '../lib/pdfStore';

// Portada tipográfica (como las de Ukishima): tapa del color de la materia con lomo a la izquierda,
// luz en diagonal, marco fino, el título entre dos filetes y los autores abajo.
// Con PDF, la portada es su primera página (como las miniaturas de NotePlayer) y lleva la marca «PDF».
export default function BookCover({ b, pdf, big }: { b: Libro; pdf?: PdfFuente | null; big?: boolean }) {
  const { version } = useVinculados();
  const [img, setImg] = useState<string | null>(null);
  useEffect(() => {
    setImg(null);
    if (!pdf) return;
    let u: string | null = null, dead = false;
    portadaPdf(b.id, pdf).then((bl) => { if (bl && !dead) { u = URL.createObjectURL(bl); setImg(u); } });
    return () => { dead = true; if (u) URL.revokeObjectURL(u); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.id, !!pdf, version]);

  return (
    <span className={`bk-cover${big ? ' big' : ''}${pdf ? ' pdf' : ''}`}>
      <span className="bk-tapa">
        <span className="bk-rule" />
        <b className="bk-title">{b.titulo}</b>
        <span className="bk-rule" />
        {b.autor && <span className="bk-author">{apellidos(b.autor)}</span>}
      </span>
      {img && <img src={img} alt="" decoding="async" />}
      {pdf && <i className="bk-tag">PDF</i>}
    </span>
  );
}
