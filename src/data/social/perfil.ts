import { useMemo } from 'react';
import { useFavoritos } from '../favoritos';
import { useMaterias } from '../materias';
import { useMovies, isVista, type Movie } from '../peliculas';
import { loadSongs, type Song } from '../songs';
import {
  LIM, VISIBLE_INICIAL, type Parte, type PerfilPublico, type Visible,
} from './modelo';

// La parte compartible del perfil: se arma con los datos locales (letras, películas, favoritos,
// materias) según lo que el usuario decidió mostrar, y se lee (saneada) la de un amigo.

/**
 * Foto local (320 px) → JPEG de 256 px para el servidor (20–30 KB). null si no hay o no se puede.
 * También acepta una dirección web (la foto de Google): se pide con CORS y, si el servidor no lo
 * permite o tarda más de 10 s, se devuelve null.
 */
export function fotoReducida(src: string | null): Promise<string | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((ok) => {
    const img = new Image();
    if (/^https?:/i.test(src)) {
      img.crossOrigin = 'anonymous';
      setTimeout(() => { img.src = ''; ok(null); }, 10_000);
    }
    img.onload = () => {
      const s = Math.min(img.width, img.height), size = Math.min(256, s);
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx || !s) return ok(null);
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      try {
        let url = c.toDataURL('image/jpeg', 0.8);
        if (url.length > LIM.foto) url = c.toDataURL('image/jpeg', 0.55);
        ok(url.length <= LIM.foto ? url : null);
      } catch {
        ok(null); // lienzo «manchado» por una imagen sin permiso CORS
      }
    };
    img.onerror = () => ok(null);
    img.src = src;
  });
}

/** Datos locales que se pueden compartir (hook: se leen con los almacenes de cada sección). */
export interface DatosLocales {
  canciones: Song[];
  peliculas: Movie[];
  fav: ReturnType<typeof useFavoritos>;
  optativas: string[];
}
export function useDatosLocales(): DatosLocales {
  const fav = useFavoritos();
  const { added } = useMaterias();
  const peliculas = useMovies();
  // Las letras no tienen almacén reactivo: se leen al montar (la parte social se abre aparte)
  const canciones = useMemo(loadSongs, []);
  return { canciones, peliculas, fav, optativas: added.map((a) => a.id) };
}

const corta = (t: string, n = LIM.tarjetaTexto) => (t.length > n ? t.slice(0, n) : t);
const https = (u: string | null | undefined) => (u && /^https:\/\//.test(u) && u.length <= LIM.imagen ? u : '');

/** Las partes encendidas en `visible`, listas para guardar en perfiles/{uid} (sin nombre ni foto). */
export function armarPartes(v: Visible, d: DatosLocales): Partial<PerfilPublico> {
  const p: Partial<PerfilPublico> = {};
  if (v.materias) {
    p.materias = { optativas: d.optativas.slice(0, LIM.lista), favoritas: d.fav.materias.slice(0, LIM.lista) };
  }
  if (v.letras) {
    p.letras = d.canciones.slice(0, LIM.letras).map((s) => ({
      titulo: corta(s.title), artista: corta(s.artist), portada: https(s.cover), color: s.color,
      versos: s.lines.filter((l) => l.trim()).slice(0, LIM.versos).map((l) => corta(l)),
    }));
  }
  if (v.canciones) {
    p.canciones = {
      canciones: d.fav.canciones.slice(0, LIM.canciones).map((c) => ({ titulo: corta(c.title), artista: corta(c.artist), portada: https(c.cover) })),
      artistas: d.fav.artistas.slice(0, LIM.artistas).map((a) => ({ nombre: corta(a.name), imagen: https(a.image) })),
    };
  }
  if (v.peliculas) {
    p.peliculas = d.peliculas.slice(0, LIM.peliculas).map((m) => ({
      id: corta(m.id), titulo: corta(m.title), año: m.year, poster: https(m.poster) || null, estrellas: m.stars, vista: isVista(m),
    }));
  }
  if (v.favoritos) {
    p.favoritos = {
      mates: d.fav.mates.slice(0, LIM.lista),
      temas: d.fav.temas.slice(0, LIM.lista).map((t) => {
        const x: { titulo: string; sub?: string; materiaId?: string; mateId?: string } = { titulo: corta(t.titulo) };
        if (t.sub) x.sub = corta(t.sub);
        if (t.materiaId) x.materiaId = t.materiaId;
        if (t.mateId) x.mateId = t.mateId;
        return x;
      }),
    };
  }
  return p;
}

// ---------- Lectura saneada (el documento viene de otro teléfono: puede traer cualquier cosa) ----------

type Obj = Record<string, unknown>;
const esObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const txt = (x: unknown, n = LIM.tarjetaTexto) => (typeof x === 'string' ? x.slice(0, n) : '');
const lista = (x: unknown) => (Array.isArray(x) ? x : []);
const ids = (x: unknown) => lista(x).filter((s): s is string => typeof s === 'string');
const fecha = (x: unknown) => (esObj(x) && typeof x.toMillis === 'function' ? (x.toMillis as () => number)() : 0);

export function fotoValida(x: unknown): string | null {
  return typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(x) && x.length <= LIM.foto ? x : null;
}

export function leerVisible(x: unknown): Visible {
  const v = { ...VISIBLE_INICIAL };
  if (esObj(x)) (Object.keys(v) as Parte[]).forEach((k) => { v[k] = x[k] === true; });
  return v;
}

export function leerPerfil(uid: string, d: Obj): PerfilPublico {
  const p: PerfilPublico = { uid, nombre: txt(d.nombre, LIM.nombre) || 'Sin nombre', foto: fotoValida(d.foto), actualizado: fecha(d.actualizado) };
  if (esObj(d.materias)) p.materias = { optativas: ids(d.materias.optativas), favoritas: ids(d.materias.favoritas) };
  if (Array.isArray(d.letras)) {
    p.letras = d.letras.filter(esObj).map((l) => ({
      titulo: txt(l.titulo), artista: txt(l.artista), portada: https(txt(l.portada, LIM.imagen)),
      color: /^#[0-9a-f]{6}$/i.test(txt(l.color)) ? txt(l.color) : '#549aab', versos: ids(l.versos).slice(0, LIM.versos),
    }));
  }
  if (esObj(d.canciones)) {
    p.canciones = {
      canciones: lista(d.canciones.canciones).filter(esObj).map((c) => ({ titulo: txt(c.titulo), artista: txt(c.artista), portada: https(txt(c.portada, LIM.imagen)) })),
      artistas: lista(d.canciones.artistas).filter(esObj).map((a) => ({ nombre: txt(a.nombre), imagen: https(txt(a.imagen, LIM.imagen)) })),
    };
  }
  if (Array.isArray(d.peliculas)) {
    p.peliculas = d.peliculas.filter(esObj).map((m) => ({
      id: txt(m.id), titulo: txt(m.titulo), año: typeof m.año === 'number' ? m.año : null, poster: https(txt(m.poster, LIM.imagen)) || null,
      estrellas: typeof m.estrellas === 'number' ? Math.max(0, Math.min(5, Math.round(m.estrellas))) : 0, vista: m.vista !== false,
    }));
  }
  if (esObj(d.favoritos)) {
    p.favoritos = {
      mates: ids(d.favoritos.mates),
      temas: lista(d.favoritos.temas).filter(esObj).map((t) => ({
        titulo: txt(t.titulo), sub: txt(t.sub) || undefined, materiaId: txt(t.materiaId) || undefined, mateId: txt(t.mateId) || undefined,
      })),
    };
  }
  return p;
}
