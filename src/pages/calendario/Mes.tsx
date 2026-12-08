import { BackIcon, ChevronIcon } from '../../components/Icons';
import { DIAS_CORTOS, MESES, iso, type Pendiente, type SemestreFechas } from '../../data/calendario';

// Vista de mes (empieza en lunes): hoy con aro, el día elegido relleno, los días del semestre con
// un tinte y bajo cada día un punto por tarea (o examen, en otro color) sin hacer.
export default function Mes({ mes, hoy, sel, semestre, pendientes, onMes, onSel }: {
  mes: Date; hoy: string; sel: string; semestre: SemestreFechas; pendientes: Pendiente[];
  onMes: (d: Date) => void; onSel: (fecha: string) => void;
}) {
  const y = mes.getFullYear(), m = mes.getMonth();
  const offset = (new Date(y, m, 1).getDay() + 6) % 7; // huecos antes del día 1
  const dias = new Date(y, m + 1, 0).getDate();
  const celdas: (string | null)[] = [...Array(offset).fill(null), ...Array.from({ length: dias }, (_, i) => iso(new Date(y, m, i + 1)))];
  const porDia = new Map<string, Pendiente[]>();
  for (const p of pendientes) if (p.fecha && !p.hecha) porDia.set(p.fecha, [...(porDia.get(p.fecha) ?? []), p]);
  const esHoyMes = hoy.slice(0, 7) === iso(mes).slice(0, 7);

  return (
    <section className="cal-mes glass" aria-label={`${MESES[m]} de ${y}`}>
      <header>
        <button type="button" className="icon-btn" aria-label="Mes anterior" onClick={() => onMes(new Date(y, m - 1, 1))}><BackIcon /></button>
        <b>{MESES[m][0].toUpperCase() + MESES[m].slice(1)} {y}</b>
        {!esHoyMes && <button type="button" className="chip cal-hoy-btn" onClick={() => { onMes(new Date()); onSel(hoy); }}>Hoy</button>}
        <button type="button" className="icon-btn cal-next" aria-label="Mes siguiente" onClick={() => onMes(new Date(y, m + 1, 1))}><ChevronIcon /></button>
      </header>
      <div className="cal-grid" role="grid">
        {DIAS_CORTOS.map((d) => <span key={d} className="cal-dow" aria-hidden>{d}</span>)}
        {celdas.map((f, i) => {
          if (!f) return <span key={`v${i}`} />;
          const ps = porDia.get(f) ?? [];
          const cls = ['cal-day', f === hoy && 'hoy', f === sel && 'sel', f >= semestre.inicio && f <= semestre.fin && 'sem',
            (f === semestre.inicio || f === semestre.fin) && 'borde'].filter(Boolean).join(' ');
          return (
            <button key={f} type="button" className={cls} aria-pressed={f === sel}
              aria-label={`${Number(f.slice(8))}${ps.length ? `, ${ps.length} pendiente${ps.length > 1 ? 's' : ''}` : ''}`}
              onClick={() => onSel(f)}>
              {Number(f.slice(8))}
              {ps.length > 0 && (
                <i className="cal-dots" aria-hidden>
                  {ps.slice(0, 3).map((p) => <i key={p.id} className={p.tipo === 'examen' ? 'ex' : ''} />)}
                </i>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
