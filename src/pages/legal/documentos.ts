// Los textos legales de la app. La fuente es docs/legal/<id>.md (la misma que la versión pública
// de public/legal/): se carga aparte, solo cuando se abre, para no pesar en el arranque.

export type DocLegal = 'privacidad' | 'terminos' | 'comunidad' | 'terceros' | 'eliminar-cuenta';

export const DOCUMENTOS: { id: DocLegal; titulo: string; detalle: string }[] = [
  { id: 'privacidad', titulo: 'Aviso de privacidad', detalle: 'Qué datos se guardan, dónde y tus derechos' },
  { id: 'terminos', titulo: 'Términos y condiciones', detalle: 'Las reglas para usar UsisiMath' },
  { id: 'comunidad', titulo: 'Normas de la comunidad', detalle: 'Amigos y chats: qué está permitido' },
  { id: 'terceros', titulo: 'Contenido de terceros', detalle: 'Derechos de autor, créditos y retiradas' },
  { id: 'eliminar-cuenta', titulo: 'Eliminar tu cuenta y tus datos', detalle: 'Desde la app o por correo' },
];

const FUENTES = import.meta.glob<string>('../../../docs/legal/*.md', { query: '?raw', import: 'default' });

/** El Markdown de un documento (rechaza si no se pudo cargar el fragmento). */
export function cargarDoc(id: DocLegal): Promise<string> {
  const f = FUENTES[`../../../docs/legal/${id}.md`];
  return f ? f() : Promise.reject(new Error(`sin documento ${id}`));
}

/** «terminos.md» o «./terminos.md#algo» → 'terminos' si es uno de los documentos. */
export function docDeEnlace(href: string): DocLegal | null {
  const m = /^(?:\.\/)?([\w-]+)\.(?:md|html)(?:#.*)?$/.exec(href);
  return m && DOCUMENTOS.some((d) => d.id === m[1]) ? (m[1] as DocLegal) : null;
}
