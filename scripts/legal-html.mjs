// Genera public/legal/*.html a partir de docs/legal/*.md con el mismo lector de la app.
// Uso: node scripts/legal-html.mjs .   (desde la raíz del proyecto, tras cambiar docs/legal/*.md)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.argv[2];
const { parse, plano } = await import(pathToFileURL(join(raiz, 'src/pages/legal/markdown.ts')).href);

const DOCS = [
  ['privacidad', 'Aviso de privacidad', 'Qué datos se guardan, dónde y tus derechos'],
  ['terminos', 'Términos y condiciones', 'Las reglas para usar UsisiMath'],
  ['comunidad', 'Normas de la comunidad', 'Amigos y chats: qué está permitido'],
  ['terceros', 'Contenido de terceros', 'Derechos de autor, créditos y retiradas'],
  ['eliminar-cuenta', 'Eliminar tu cuenta y tus datos', 'Desde la app o por correo'],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const href = (h) => h.replace(/^(?:\.\/)?([\w-]+)\.md(#.*)?$/, '$1.html$2');

const inl = (c) => c.map((x) => {
  if (x.t === 'text') return esc(x.v);
  if (x.t === 'code') return `<code>${esc(x.v)}</code>`;
  if (x.t === 'b') return `<strong>${inl(x.c)}</strong>`;
  const ext = /^https?:/.test(x.href) ? ' rel="noopener noreferrer"' : '';
  return `<a href="${esc(href(x.href))}"${ext}>${inl(x.c)}</a>`;
}).join('');

const blq = (bs) => bs.map((b) => {
  switch (b.t) {
    case 'h': return `<h${b.n}>${inl(b.c)}</h${b.n}>`;
    case 'p': return `<p>${inl(b.c)}</p>`;
    case 'ul': case 'ol': return `<${b.t}>${b.items.map((i) => `<li>${inl(i)}</li>`).join('')}</${b.t}>`;
    case 'quote': return `<aside class="resumen">${blq(b.blocks)}</aside>`;
    case 'hr': return '<hr>';
    case 'table': return `<div class="tabla"><table><thead><tr>${b.head.map((c) => `<th scope="col">${inl(c)}</th>`).join('')}</tr></thead><tbody>${
      b.rows.map((r) => `<tr>${r.map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  return '';
}).join('\n');

const CSS = `
:root{--bg:#000;--text:#fff;--muted:#b3b3b3;--accent:#1ed760;--glass:rgba(255,255,255,.07);--glass-strong:rgba(255,255,255,.12);--border:rgba(255,255,255,.14);--divider:rgba(255,255,255,.08);color-scheme:dark}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]){--bg:#fafafa;--text:#111;--muted:#555;--accent:#0a7d36;--glass:rgba(0,0,0,.035);--glass-strong:rgba(0,0,0,.06);--border:rgba(0,0,0,.12);--divider:rgba(0,0,0,.08);color-scheme:light}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-wrap:break-word}
main{max-width:760px;margin:0 auto;padding:24px 16px 64px}
nav{font-size:14px;margin-bottom:8px}
h1,h2{font-family:"Playfair Display",Georgia,"Times New Roman",serif;line-height:1.25}
h1{font-size:28px;margin:8px 0 4px}
h2{font-size:21px;margin:32px 0 10px}
h3{font-size:17px;margin:22px 0 8px}
h1+p{color:var(--muted);font-size:14px;margin-top:0}
a{color:var(--accent);text-underline-offset:2px}
ul,ol{padding-left:22px}li{margin-bottom:6px}
code{font-family:ui-monospace,"Courier New",monospace;font-size:14px;background:var(--glass);border-radius:4px;padding:1px 4px}
.resumen{background:var(--glass-strong);border:1px solid var(--border);border-radius:12px;padding:14px 18px 4px;margin:16px 0 24px}
.resumen p:first-child{margin:0 0 6px}
.tabla{overflow-x:auto;border:1px solid var(--border);border-radius:10px;background:var(--glass);margin:0 0 16px}
table{border-collapse:collapse;width:100%;min-width:480px;font-size:14px;line-height:1.45}
th,td{padding:9px 10px;text-align:left;vertical-align:top}
th{background:var(--glass-strong);color:var(--muted);font-size:13px}
tr+tr td{border-top:1px solid var(--divider)}
.lista{list-style:none;padding:0;border:1px solid var(--border);border-radius:14px;overflow:hidden;background:var(--glass)}
.lista li{margin:0}.lista li+li{border-top:1px solid var(--border)}
.lista a{display:block;padding:14px 16px;color:var(--text);text-decoration:none}
.lista strong{display:block}.lista small{color:var(--muted)}
footer{margin-top:40px;color:var(--muted);font-size:13px;border-top:1px solid var(--divider);padding-top:16px}
`;

const pagina = (titulo, desc, cuerpo, volver) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)} · UsisiMath</title>
<meta name="description" content="${esc(desc)}">
<style>${CSS}</style>
</head>
<body>
<main>
${volver ? '<nav><a href="index.html">← Textos legales de UsisiMath</a></nav>' : ''}
${cuerpo}
<footer>UsisiMath · Aram Gómez Cruz · Ciudad de México · <a href="mailto:gmz_crz@outlook.com">gmz_crz@outlook.com</a></footer>
</main>
</body>
</html>
`;

const salida = join(raiz, 'public/legal');
mkdirSync(salida, { recursive: true });
for (const [id, titulo, desc] of DOCS) {
  const bloques = parse(readFileSync(join(raiz, 'docs/legal', `${id}.md`), 'utf8'));
  const h1 = bloques.find((b) => b.t === 'h' && b.n === 1);
  writeFileSync(join(salida, `${id}.html`), pagina(h1 ? plano(h1.c) : titulo, desc, blq(bloques), true));
}
const indice = `<h1>Textos legales de UsisiMath</h1>
<p>UsisiMath es una app para estudiantes de la licenciatura en Matemáticas de la UNAM (proyecto independiente, no oficial).</p>
<ul class="lista">
${DOCS.map(([id, t, d]) => `<li><a href="${id}.html"><strong>${esc(t)}</strong><small>${esc(d)}</small></a></li>`).join('\n')}
</ul>`;
writeFileSync(join(salida, 'index.html'), pagina('Textos legales', 'Aviso de privacidad, términos, normas de la comunidad y eliminación de cuenta de UsisiMath.', indice, false));
console.log('listo:', DOCS.length + 1, 'páginas en', salida);
