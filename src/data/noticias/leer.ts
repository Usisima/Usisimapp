import type { FuenteDivulgacion, Noticia } from './tipos';

// Lectura de los XML: Atom de la API de arXiv y RSS 2.0 de las revistas de divulgación.

const RESUMEN_MAX = 700;

const espacios = (t: string) => t.replace(/\s+/g, ' ').trim();

/** Recorta en una palabra sin dejar una fórmula $…$ abierta. */
export function recortar(t: string, max = RESUMEN_MAX): string {
  if (t.length <= max) return t;
  let r = t.slice(0, max);
  const corte = r.lastIndexOf(' ');
  if (corte > max * 0.6) r = r.slice(0, corte);
  if ((r.match(/\$/g)?.length ?? 0) % 2) r = r.slice(0, r.lastIndexOf('$'));
  return r.trimEnd() + '…';
}

function xml(texto: string): Document {
  const doc = new DOMParser().parseFromString(texto, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('XML dañado');
  return doc;
}

const hijo = (el: Element, tag: string) => el.getElementsByTagName(tag)[0] as Element | undefined;
const texto = (el: Element, tag: string) => hijo(el, tag)?.textContent ?? '';

// ── arXiv ─────────────────────────────────────────────────────────────────────

/** «http://arxiv.org/abs/2412.01234v1» → «2412.01234v1» (también los viejos «math/0601001v2») */
export const idArxiv = (url: string) => url.trim().replace(/^https?:\/\/(export\.)?arxiv\.org\/abs\//, '');

export function leerArxiv(contenido: string): Noticia[] {
  const doc = xml(contenido);
  const out: Noticia[] = [];
  for (const e of Array.from(doc.getElementsByTagName('entry'))) {
    const arxivId = idArxiv(texto(e, 'id'));
    const titulo = espacios(texto(e, 'title'));
    if (!arxivId || !titulo) continue;
    const primaria = hijo(e, 'arxiv:primary_category')?.getAttribute('term');
    const cats = Array.from(e.getElementsByTagName('category')).map((c) => c.getAttribute('term') ?? '').filter(Boolean);
    // La principal primero, sin repetir
    const categorias = [...new Set(primaria ? [primaria, ...cats] : cats)];
    out.push({
      id: `arxiv:${arxivId.replace(/v\d+$/, '')}`,
      fuente: 'arxiv',
      titulo,
      resumen: recortar(espacios(texto(e, 'summary'))),
      enlace: `https://arxiv.org/abs/${arxivId}`,
      fecha: Date.parse(texto(e, 'published') || texto(e, 'updated')) || Date.now(),
      autores: Array.from(e.getElementsByTagName('author')).map((a) => espacios(texto(a, 'name'))).filter(Boolean),
      categorias,
      arxivId,
    });
  }
  return out;
}

// ── RSS de divulgación ───────────────────────────────────────────────────────

/** HTML (de description o content:encoded) → documento para sacar el texto o la primera imagen */
const html = (t: string) => new DOMParser().parseFromString(t, 'text/html');

function absoluta(src: string | null | undefined, base: string): string | undefined {
  if (!src || src.startsWith('data:')) return undefined;
  try {
    const u = new URL(src, base);
    if (u.protocol === 'http:') u.protocol = 'https:';
    return u.protocol === 'https:' ? u.href : undefined;
  } catch { return undefined; }
}

function imagenDe(item: Element, cuerpo: Document | null, base: string): string | undefined {
  for (const tag of ['media:content', 'media:thumbnail', 'enclosure']) {
    for (const m of Array.from(item.getElementsByTagName(tag))) {
      const tipo = m.getAttribute('type') ?? '';
      const medio = m.getAttribute('medium') ?? '';
      const url = m.getAttribute('url');
      if (tag === 'enclosure' && !tipo.startsWith('image')) continue;
      if (tag === 'media:content' && tipo && !tipo.startsWith('image') && medio !== 'image') continue;
      const a = absoluta(url, base);
      if (a) return a;
    }
  }
  const img = cuerpo?.querySelector('img[src]');
  return absoluta(img?.getAttribute('src'), base);
}

export function leerRss(contenido: string, fuente: FuenteDivulgacion, base: string): Noticia[] {
  const doc = xml(contenido);
  const out: Noticia[] = [];
  for (const it of Array.from(doc.getElementsByTagName('item'))) {
    const titulo = espacios(html(texto(it, 'title')).body.textContent ?? '');
    const enlace = absoluta(texto(it, 'link').trim(), base);
    if (!titulo || !enlace) continue;
    const desc = texto(it, 'description');
    const completo = texto(it, 'content:encoded');
    const dDesc = desc ? html(desc) : null;
    const dCompleto = completo ? html(completo) : null;
    // Quita lo que no es texto (scripts, estilos, pies de «leer más»)
    for (const d of [dDesc, dCompleto]) d?.querySelectorAll('script, style, figcaption').forEach((x) => x.remove());
    const resumen = espacios(dDesc?.body.textContent || dCompleto?.body.textContent || '')
      .replace(/\s*(The post|La entrada) .+ (appeared first on|se publicó primero en) .+$/i, '');
    out.push({
      id: `${fuente}:${enlace}`,
      fuente,
      titulo,
      resumen: recortar(resumen, 400),
      enlace,
      fecha: Date.parse(texto(it, 'pubDate') || texto(it, 'dc:date')) || Date.now(),
      imagen: imagenDe(it, dCompleto ?? dDesc, base),
    });
  }
  return out;
}
