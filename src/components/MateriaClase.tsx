import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { TemaPiezas, idItem, resumenPiezas } from './MateriaContenido';
import { tapProps } from '../lib/tap';
import { useContenidoEstado, type TemaContenido } from '../data/contenido';
import type { Temario } from '../data/temarioCarga';
import type { Materia } from '../data/plan';

const MAS = '__mas'; // «Más material»: temas de contenido sin unidad del temario

// Contenido de clase (demostraciones y ejercicios; se baja de Firebase Hosting y queda guardado para
// verse sin red; si nunca se bajó y no hay red, aviso con «Reintentar»), aparte del temario: se
// agrupa por la unidad del temario a la que pertenece cada tema (solo para darle nombre al grupo) y
// lo que no tiene unidad va en «Más material». Cada grupo se despliega como las unidades del temario.
// temaId: abre y lleva a una pieza («c:<id>»).
export default function MateriaClase({ m, t, temaId }: { m: Materia; t: Temario | null | undefined; temaId?: string }) {
  const { contenido: c, error, reintentar } = useContenidoEstado(m.id);
  const unidades = t?.u ?? [];
  const grupoDe = (tema: TemaContenido) => (tema.unidad && unidades.some((u) => u.n === tema.unidad) ? tema.unidad : MAS);
  const grupoDePieza = (id: string) => {
    const tema = c?.temas.find((x) => x.items.some((it) => idItem(it.id) === id));
    return tema ? grupoDe(tema) : null;
  };
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  // Grupos cuyo contenido ya se dibujó: cada uno se monta la primera vez que se abre (plegados no se
  // ven y dibujar de golpe todas las piezas con sus fórmulas trababa la entrada de la pestaña). Ya
  // montado se queda, para que plegar y desplegar después no rehaga nada.
  const [montados, setMontados] = useState<Set<string>>(() => new Set());
  const raf = useRef(new Set<number>()); // despliegues pendientes (uno por grupo tocado)
  useEffect(() => { const pend = raf.current; return () => pend.forEach(cancelAnimationFrame); }, []);
  const [flash, setFlash] = useState(temaId);
  const ref = useRef<HTMLDivElement>(null);

  // Llega a una pieza concreta: abre su grupo, espera al cambio de pantalla y la trae a la vista
  const listo = c !== undefined && t !== undefined;
  useEffect(() => {
    if (!temaId || !listo) return;
    const g = grupoDePieza(temaId);
    if (g) { setMontados((s) => (s.has(g) ? s : new Set(s).add(g))); setOpen((s) => new Set(s).add(g)); }
    setFlash(temaId);
    let raf = 0, espera = 0;
    const go = () => {
      if (document.querySelector('.app.switching')) { raf = requestAnimationFrame(go); return; }
      espera = window.setTimeout(() => {
        ref.current?.querySelector(`[data-tema="${CSS.escape(temaId)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 340);
    };
    raf = requestAnimationFrame(go);
    const off = setTimeout(() => setFlash(undefined), 2600);
    return () => { cancelAnimationFrame(raf); clearTimeout(espera); clearTimeout(off); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temaId, listo]);

  if (error) {
    return (
      <div className="empty mp-none mp-clase-error" role="alert">
        <p>No se pudo bajar el contenido de clase. Revisa tu conexión a internet; una vez descargado, queda guardado para verlo sin red.</p>
        <button type="button" className="ss-btn ss-primary mp-clase-reintentar" onClick={reintentar}>Reintentar</button>
      </div>
    );
  }
  if (c === undefined) {
    return (
      <div className="tm-temario mp-clase" aria-busy="true" aria-label="Cargando contenido de clase">
        {[0, 1, 2].map((i) => <div key={i} className="tm-skel" />)}
      </div>
    );
  }
  if (!c?.temas.length) return <p className="empty mp-none">Aún no hay demostraciones ni ejercicios de esta materia.</p>;

  // Grupos en el orden del temario; «Más material» al final
  const porGrupo = new Map<string, TemaContenido[]>();
  for (const tema of c.temas) {
    const k = grupoDe(tema);
    porGrupo.set(k, [...(porGrupo.get(k) ?? []), tema]);
  }
  const grupos = [
    ...unidades.filter((u) => porGrupo.has(u.n)).map((u) => ({ k: u.n, num: u.n, titulo: u.t })),
    ...(porGrupo.has(MAS) ? [{ k: MAS, num: '+', titulo: 'Más material' }] : []),
  ];
  const alternar = (k: string) => setOpen((s) => { const x = new Set(s); if (x.has(k)) x.delete(k); else x.add(k); return x; });
  // Primera vez: se monta el contenido (aún plegado) y se despliega dos fotogramas después, ya dibujado,
  // así el despliegue anima desde el principio (igual que la solución de cada pieza)
  const toggle = (k: string) => {
    if (montados.has(k)) { alternar(k); return; }
    setMontados((s) => new Set(s).add(k));
    const r = requestAnimationFrame(() => {
      const r2 = requestAnimationFrame(() => { raf.current.delete(r2); setOpen((s) => new Set(s).add(k)); });
      raf.current.delete(r); raf.current.add(r2);
    });
    raf.current.add(r);
  };

  return (
    <div className="tm-temario mp-clase" ref={ref}>
      {grupos.map(({ k, num, titulo }, gi) => {
        const on = open.has(k);
        const temas = porGrupo.get(k)!;
        return (
          <section key={k} className={`tm-unit mp-clase-grupo${k === MAS ? ' tm-mas' : ''}${on ? ' open' : ''}`}
            style={{ '--i': gi } as CSSProperties}>
            <div className="tm-unit-head" role="button" aria-expanded={on} {...tapProps(() => toggle(k))}>
              <span className="tm-num">{num}</span>
              <span className="tm-unit-title"><b>{titulo}</b><small>{resumenPiezas(temas)}</small></span>
              <span className="tm-chev" aria-hidden>›</span>
            </div>
            <div className="tm-body" inert={!on}>
              <div>
                {montados.has(k) && (
                  <div className="tm-piezas">
                    {temas.map((tema) => (
                      <TemaPiezas key={tema.id} m={m} tema={tema} foco={flash} conTitulo={temas.length > 1 || tema.titulo !== titulo} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      })}
      {c.fuente && <p className="tm-fuente">Material: {c.fuente}</p>}
    </div>
  );
}
