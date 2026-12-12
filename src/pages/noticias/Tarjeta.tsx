import { memo, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { BookIcon, ChevronIcon, StarIcon } from '../../components/Icons';
import { NOMBRE_CATEGORIA } from '../../data/noticias/categorias';
import { abrirFuera } from '../../data/noticias/red';
import { NOMBRE_FUENTE, type Noticia } from '../../data/noticias/tipos';
import { openPdf, verEnArxiv } from '../../lib/pdf';
import { rich } from '../../lib/rich';

// Tarjetas del muro de Noticias: divulgación (con imagen, toda la tarjeta abre el artículo) y arXiv
// (sobria: categoría, título, autores y resumen con LaTeX; botones «PDF» y «Abrir»).

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** «hace 3 h», «ayer», «12 dic» (con año si no es el actual) */
export function haceCuanto(t: number, ahora = Date.now()): string {
  const min = Math.round((ahora - t) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = new Date(t), hoy = new Date(ahora);
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
  if (d >= ayer) return 'ayer';
  const dias = Math.floor((ahora - t) / 86400000);
  if (dias < 7) return `hace ${dias} días`;
  return `${d.getDate()} ${MESES[d.getMonth()]}${d.getFullYear() !== hoy.getFullYear() ? ` ${d.getFullYear()}` : ''}`;
}

const sinBurbuja = (e: MouseEvent) => e.stopPropagation();

function Guardar({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={on ? 'nt-guardar on' : 'nt-guardar'} aria-pressed={on}
      aria-label={on ? 'Quitar de guardados' : 'Guardar'} onClick={(e) => { e.stopPropagation(); onToggle(); }}>
      <StarIcon filled={on} />
    </button>
  );
}

function autoresCortos(l: string[] = []) {
  if (l.length <= 4) return l.join(', ');
  return `${l.slice(0, 3).join(', ')} y ${l.length - 3} más`;
}

interface Props { n: Noticia; guardada: boolean; onGuardar: (n: Noticia) => void }

function Divulgacion({ n, guardada, onGuardar }: Props) {
  const [sinImg, setSinImg] = useState(false);
  const abrir = () => abrirFuera(n.enlace);
  const tecla = (e: KeyboardEvent) => { if (e.key === 'Enter' && e.target === e.currentTarget) abrir(); };
  return (
    <article className="nt-card glass divulgacion" role="link" tabIndex={0} onClick={abrir} onKeyDown={tecla}>
      {n.imagen && !sinImg && (
        <img className="nt-img" src={n.imagen} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setSinImg(true)} />
      )}
      <div className="nt-meta">
        <span className="nt-fuente">{NOMBRE_FUENTE[n.fuente]}</span>
        <span className="nt-fecha">{haceCuanto(n.fecha)}</span>
      </div>
      <h3 className="nt-card-titulo">{n.titulo}</h3>
      {n.resumen && <p className="nt-resumen">{n.resumen}</p>}
      <div className="nt-acciones">
        <a className="nt-btn" href={n.enlace} target="_blank" rel="noopener noreferrer" onClick={sinBurbuja}>
          Abrir <ChevronIcon />
        </a>
        <Guardar on={guardada} onToggle={() => onGuardar(n)} />
      </div>
    </article>
  );
}

function Arxiv({ n, guardada, onGuardar }: Props) {
  const cat = n.categorias?.[0];
  return (
    <article className="nt-card glass arxiv">
      <div className="nt-meta">
        {cat && <span className="nt-cat" title={NOMBRE_CATEGORIA[cat]}>{cat}</span>}
        <span className="nt-fecha">{haceCuanto(n.fecha)}</span>
      </div>
      <h3 className="nt-card-titulo">{rich(n.titulo)}</h3>
      {!!n.autores?.length && <p className="nt-autores">{autoresCortos(n.autores)}</p>}
      {n.resumen && <p className="nt-resumen">{rich(n.resumen)}</p>}
      <div className="nt-acciones">
        {n.arxivId && (
          <button type="button" className="nt-btn" onClick={() => openPdf({ arxiv: n.arxivId! })}>
            <BookIcon /> PDF
          </button>
        )}
        <a className="nt-btn" href={n.arxivId ? verEnArxiv(n.arxivId) : n.enlace} target="_blank" rel="noopener noreferrer">
          Abrir <ChevronIcon />
        </a>
        <Guardar on={guardada} onToggle={() => onGuardar(n)} />
      </div>
    </article>
  );
}

/** Tarjeta de una noticia (la de su tipo) */
export const Tarjeta = memo(function Tarjeta(p: Props) {
  return p.n.fuente === 'arxiv' ? <Arxiv {...p} /> : <Divulgacion {...p} />;
});

/** Tarjeta esqueleto mientras carga */
export const Esqueleto = () => <div className="nt-card nt-skel" aria-hidden="true" />;

// Ícono de «Actualizar» (flechas en círculo), con el mismo trazo que los de Icons.tsx. Provisional:
// pedido a diseno como RefreshIcon en Icons.tsx; cuando exista, se usa ese.
export const ActualizarIcon = () => (
  <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8" /><path d="M4 3v5h5" />
    <path d="M4 13a8 8 0 0 0 14.6 4.5L20 16" /><path d="M20 21v-5h-5" />
  </svg>
);
