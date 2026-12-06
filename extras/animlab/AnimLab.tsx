import { useEffect, useRef, useState } from 'react';
import { BackIcon } from '../components/Icons';
import { goBack } from '../lib/back';
import type { AnimEntry, Lab, Sex } from '../lib/hearthling/lab';

// Grupos como en el editor de Ukishima99
const GROUPS: [string, RegExp][] = [
  ['Reposo', /idle|breathe|sway|look_around|yawn|whistle|pose|sleeping_while/],
  ['Moverse', /walk|run|climb|swim/],
  ['Emociones', /^emote_|despair|cry|wave|promote/],
  ['Hablar', /^talk_/],
  ['Combate', /combat|archer|hit|knockout|cower|panic|power_spike/],
  ['Cargar', /carry|carried/],
  ['Sentarse y dormir', /sit|sleep|chair|eat|drink|roast/],
  ['Trabajo', /work|chop|saw|hoe|chisel|wrench|fiddle|herbalist|geomancer|fire|trash|count|hand_rub/],
];
const SPEEDS = [0.25, 0.5, 1, 2];

function grouped(list: AnimEntry[]) {
  const map = new Map<string, AnimEntry[]>();
  for (const e of list) {
    const g = GROUPS.find(([, re]) => re.test(e.name))?.[0] || 'Otras';
    if (!map.has(g)) map.set(g, []);
    map.get(g)!.push(e);
  }
  return [...GROUPS.map(([g]) => g), 'Otras'].filter((g) => map.has(g)).map((g) => [g, map.get(g)!] as const);
}

// Laboratorio de animaciones: el modelo base y todas las animaciones que trae el pack
export default function AnimLab() {
  const stageRef = useRef<HTMLDivElement>(null);
  const lab = useRef<Lab | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [index, setIndex] = useState<Record<Sex, AnimEntry[]> | null>(null);
  const [sex, setSex] = useState<Sex>('male');
  const [cur, setCur] = useState<string | null>(null);
  const [playing, setPlaying] = useState(true);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    let dead = false;
    import('../lib/hearthling/lab').then(async ({ createLab, animIndex }) => {
      const [l, idx] = await Promise.all([createLab(stageRef.current!, 'male'), animIndex()]);
      if (dead) { l.dispose(); return; }
      lab.current = l; setIndex(idx); setStatus('ready');
    }).catch((e) => { console.error('Laboratorio 3D:', e); if (!dead) setStatus('error'); });
    return () => { dead = true; lab.current?.dispose(); lab.current = null; };
  }, []);

  const pick = (e: AnimEntry | null) => { setCur(e?.name ?? null); lab.current?.play(e); };
  const changeSex = (s: Sex) => {
    setSex(s);
    lab.current?.setSex(s);
    if (cur && index && !index[s].some((x) => x.name === cur)) setCur(null);
  };
  const list = index?.[sex] ?? [];

  return (
    <div className="page lab-page">
      <div className="sub-header">
        <button className="icon-btn" aria-label="Regresar" onClick={goBack}><BackIcon /></button>
        <h1 className="page-title">Animaciones</h1>
      </div>

      <div className="lab-sticky">
        <div ref={stageRef} className={`mate-stage lab-stage ${status}`} />
        <p className="lab-now">{cur ? cur.replace(/_/g, ' ') : 'Quieto'}</p>
        <div className="lab-controls">
          <button className={sex === 'male' ? 'chip active' : 'chip'} onClick={() => changeSex('male')}>Hombre</button>
          <button className={sex === 'female' ? 'chip active' : 'chip'} onClick={() => changeSex('female')}>Mujer</button>
          <span className="lab-sep" />
          <button className="chip" onClick={() => { setPlaying(!playing); lab.current?.set({ playing: !playing }); }}>{playing ? '⏸' : '▶'}</button>
          <button className={loop ? 'chip active' : 'chip'} onClick={() => { setLoop(!loop); lab.current?.set({ loop: !loop }); }}>🔁</button>
          <button className="chip" onClick={() => lab.current?.restart()}>⏮</button>
          {SPEEDS.map((v) => (
            <button key={v} className={speed === v ? 'chip active' : 'chip'} onClick={() => { setSpeed(v); lab.current?.set({ speed: v }); }}>×{v}</button>
          ))}
        </div>
      </div>

      {status === 'error' && <p className="empty">No se pudo cargar el visor 3D.</p>}
      {index && (
        <>
          <p className="muted lab-count">{list.length} animaciones</p>
          <section className="lab-group">
            <h2>Pose</h2>
            <div className="lab-list">
              <button className={cur === null ? 'chip active' : 'chip'} onClick={() => pick(null)}>quieto</button>
            </div>
          </section>
          {grouped(list).map(([g, items]) => (
            <section key={g} className="lab-group">
              <h2>{g}</h2>
              <div className="lab-list">
                {items.map((e) => (
                  <button key={e.name} className={cur === e.name ? 'chip active' : 'chip'} onClick={() => pick(e)}>
                    {e.name.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
