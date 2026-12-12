import { useState, type ReactNode } from 'react';
import { Md } from '../../components/MateriaContenido';
import type { Figura } from '../../data/libros/index';
import { urlContenido } from '../../lib/remoto';

// Explicación de un capítulo, tema o subtema del libro: texto (markdown con fórmulas) y figuras.
// Una línea sola «[[figura:<id>]]» coloca esa figura ahí; las figuras que el texto no cita van al
// final. Solo explicación del tema (nada de clase simulada).

type Pag = (n?: number) => ReactNode;

const MARCA = /^[ \t]*\[\[figura:([^\]\s]+)\]\][ \t]*$/;

// La clave vieja del selector «Texto | Diapositivas» (ya no existe): se borra una vez
try { localStorage.removeItem('lb-modo'); } catch { /* sin almacenamiento */ }

/** src relativo («libros/shively/c1-f1.svg») → URL en el servidor de contenido (las figuras ya no
 *  van en el paquete de la app; el generador de `nucleo` las publica con la misma ruta). */
const url = (src: string) => /^(https?:|data:|blob:|\/)/.test(src) ? src : urlContenido(src);

function FiguraLb({ f, pag }: { f: Figura; pag: Pag }) {
  const [rota, setRota] = useState(false);
  if (rota) return null; // si la imagen no carga, la figura no se muestra
  const p = pag(f.pagina);
  return (
    <figure className="lb-figura" data-tipo={f.tipo}>
      <img className="lb-figura-img" src={url(f.src)} alt={f.alt} decoding="async" fetchPriority="high" onError={() => setRota(true)} />
      {(f.pie || p) && (
        <figcaption className="lb-figura-pie">{f.pie}{f.pie && p ? ' ' : null}{p}</figcaption>
      )}
    </figure>
  );
}

type Trozo = { md: string } | { fig: Figura };

/** Parte el texto en trozos de markdown y figuras citadas; las no citadas van al final. */
function trozos(texto: string, figuras: Figura[]): Trozo[] {
  const porId = new Map(figuras.map((f) => [f.id, f]));
  const usadas = new Set<string>();
  const out: Trozo[] = [];
  let md: string[] = [];
  const cerrar = () => { const t = md.join('\n'); if (t.trim()) out.push({ md: t }); md = []; };
  for (const l of texto.replace(/\r/g, '').split('\n')) {
    const m = MARCA.exec(l);
    const f = m ? porId.get(m[1]) : undefined;
    if (!m) { md.push(l); continue; }
    cerrar();
    if (f && !usadas.has(f.id)) { usadas.add(f.id); out.push({ fig: f }); }
    // Una marca de figura que no existe se omite (no se muestra el marcador)
  }
  cerrar();
  for (const f of figuras) if (!usadas.has(f.id)) out.push({ fig: f });
  return out;
}

export function Explicacion({ texto, figuras, pag }: { texto?: string; figuras?: Figura[]; pag: Pag }) {
  if (!texto && !figuras?.length) return null;
  if (!figuras?.length && !texto!.includes('[[figura:')) return <Md className="lb-texto" text={texto!} />;
  return (
    <div className="lb-explicacion">
      {trozos(texto ?? '', figuras ?? []).map((t, i) => 'md' in t
        ? <Md key={i} className="lb-texto" text={t.md} />
        : <FiguraLb key={`f-${t.fig.id}`} f={t.fig} pag={pag} />)}
    </div>
  );
}
