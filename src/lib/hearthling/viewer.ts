import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as H from './core';

// Visor 3D de un personaje para su página biográfica: gira con el dedo (solo en horizontal, así
// el arrastre vertical sigue desplazando la página), respira en reposo y de vez en cuando hace un
// gesto, con fundido entre animaciones. Devuelve la función que lo desmonta.

/** Por qué no se pudo mostrar el modelo: sin WebGL en el dispositivo o sin el pack de modelos
 *  (red, archivo dañado). Solo el segundo tiene sentido reintentarlo. */
export type ViewerFailure = 'webgl' | 'pack';
export class ViewerError extends Error {
  constructor(readonly kind: ViewerFailure, message: string) { super(message); this.name = 'ViewerError'; }
}

// Repertorio elegido: reposo, andar, emociones y conversación. Respiran en reposo (idle_breathe) y
// cada 4–8 s hacen una al azar.
const GESTURES = [
  'happy_idle_breathe', 'happy_idle_breathe_simple', 'idle_count', 'idle_look_around', 'idle_sway', 'idle_warm_hands', 'yawn',
  'happy_patrol_walk', 'happy_run', 'patrol_walk', 'run', 'undead_walk', 'walk',
  'emote_applaud', 'emote_applaud_upward', 'emote_browwipe', 'emote_complete', 'emote_concerned', 'emote_count',
  'emote_dance_shuffle', 'emote_dance_handsup', 'emote_dance_themonkey', 'emote_fistpump',
  'emote_proud', 'emote_relieved', 'emote_toolinspection', 'emote_shout', 'emote_watch', 'emote_watch_upward', 'emote_wave', 'promote',
  'talk_consideration', 'talk_exclamation', 'talk_generic', 'talk_idontknow', 'talk_listen', 'talk_no_quick',
  'talk_no_think', 'talk_question', 'talk_yes_quick', 'talk_yes_think',
];
// Reacciones al tocarlo (cualquier toque, no arrastre): una al azar
const TAP = ['goto_knockout_extended', 'goto_knockout', 'combat_goto_knockout', 'combat_2h_attack', 'combat_1h_shield_block',
  'combat_1h_parry', 'combat_1h_forehand', 'combat_1h_backhand', 'talk_exclamation_irritated', 'talk_no', 'emote_roar',
  'emote_reservation', 'emote_laugh', 'emote_foottap', 'emote_cry'];
const LAUGH = 0.3; // probabilidad de la risa al tocarlo
const FADE = 0.35; // s
// No hay animación de levantarse: tras caer se queda tirado un momento (knockout) y se levanta con
// la misma caída al revés
const KO = new Set(['goto_knockout_extended', 'goto_knockout', 'combat_goto_knockout']);
const LIE = [1.2, 2.2]; // s tirado en el suelo
const GETUP_RATE = 1.6; // levantarse va más rápido que la caída
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Anim { duration: number; name: string }
/** rev: al revés (levantarse es caerse rebobinado); hold: cuánto dura un bucle dentro de una secuencia;
 *  rate: velocidad; off: desplazamiento del modelo en el suelo */
interface Clip { A: Anim; t: number; loop: boolean; rev?: boolean; hold?: number; rate?: number; off?: THREE.Vector3 }

// Un solo visor para toda la app: el renderizador (contexto WebGL y shaders compilados), la escena,
// la cámara y los controles se crean una vez y el lienzo se mueve a la página que lo muestra.
// Al cambiar de matemático solo se cambia el personaje.
interface Stage {
  r: THREE.WebGLRenderer;
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  oc: OrbitControls;
  /** Android puede quitarle el contexto WebGL a la app (p. ej. tras mucho rato en segundo plano) */
  lost: boolean;
}
let stage: Stage | null = null;
let requests = 0; // cada petición de visor deja sin efecto a las que aún estaban cargando
let active: (() => void) | null = null; // suelta el personaje que se está mostrando

function getStage(): Stage {
  // Contexto perdido y no recuperado: se descarta el visor entero y se crea otro
  if (stage?.lost) {
    stage.r.setAnimationLoop(null);
    stage.oc.dispose();
    stage.r.dispose();
    stage.r.domElement.remove();
    stage = null;
  }
  if (stage) return stage;
  let r: THREE.WebGLRenderer;
  try {
    r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    throw new ViewerError('webgl', `Sin WebGL: ${e instanceof Error ? e.message : e}`);
  }
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.domElement.className = 'mate-canvas';
  r.domElement.style.touchAction = 'pan-y';
  r.domElement.addEventListener('webglcontextlost', () => { if (stage?.r === r) stage.lost = true; });
  r.domElement.addEventListener('webglcontextrestored', () => { if (stage?.r === r) stage.lost = false; });

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 2.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(-30, 60, -40);
  scene.add(sun);

  const cam = new THREE.PerspectiveCamera(30, 1, 1, 1000);
  cam.position.set(-24, 24, -84);
  const oc = new OrbitControls(cam, r.domElement);
  oc.target.set(0, 15, 0);
  oc.enablePan = false; oc.enableZoom = false; oc.enableDamping = true; oc.dampingFactor = 0.08;
  oc.minPolarAngle = oc.maxPolarAngle = oc.getPolarAngle(); // solo gira alrededor
  cam.zoom = 0.9; // el modelo se ve un 10 % más pequeño; su caja no cambia
  oc.update();
  oc.saveState(); // cada personaje nuevo empieza de frente (oc.reset)
  return (stage = { r, scene, cam, oc, lost: false });
}

const idle = () => new Promise<void>((res) =>
  'requestIdleCallback' in window ? requestIdleCallback(() => res(), { timeout: 3000 }) : setTimeout(res, 200));

/** Deja todo listo antes de abrir la primera página: pack, animaciones decodificadas, contexto
 *  WebGL y shaders compilados con un personaje de muestra. Se llama en segundo plano al arrancar. */
let warming: Promise<void> | null = null;
export function warmViewer(sample: unknown) {
  warming ??= (async () => {
    await H.loadPack();
    if (!H.pack) return;
    for (const sex of Object.keys((H.pack as unknown as { animations: object }).animations)) {
      await idle();
      for (const n of ['idle_breathe', ...GESTURES, ...TAP]) H.getAnim(sex, n);
    }
    await idle();
    const { r, scene, cam } = getStage();
    const m = H.buildCharacter(sample);
    scene.add(m);
    r.compile(scene, cam);
    scene.remove(m);
    H.disposeCharacter(m);
  })().catch((e) => { warming = null; console.warn('Precarga del visor:', e); });
  return warming;
}

/** Monta el personaje en host. Con signal, si la página se va mientras carga no se llega a montar
 *  nada. Falla con ViewerError si no hay WebGL o no se pudo cargar el pack. */
export async function createViewer(host: HTMLElement, state: unknown, signal?: AbortSignal): Promise<() => void> {
  const req = ++requests;
  await H.loadPack();
  if (signal?.aborted || req !== requests) return () => {}; // la página se fue u otra pidió el visor mientras cargaba
  if (!H.pack) throw new ViewerError('pack', 'Sin pack de modelos');
  const { r, scene, cam, oc } = getStage();
  active?.(); // por si la página anterior aún no se desmontó: nunca dos personajes a la vez
  oc.reset();
  host.appendChild(r.domElement); // si estaba en otra página, se mueve

  const model = H.buildCharacter(state);
  scene.add(model);
  const sex = model.userData.sex;
  const idleA: Anim = H.getAnim(sex, 'idle_breathe');
  const gestures: Anim[] = GESTURES.map((n) => H.getAnim(sex, n)).filter(Boolean);

  let cur: Clip = { A: H.getAnim(sex, 'emote_wave') || idleA, t: 0, loop: false }; // saluda al abrir
  let prev: Clip | null = null, fade = 1, nextGesture = rnd(4, 7);
  let queue: Clip[] = []; // lo que sigue tras la animación actual (caer → tirado → levantarse)
  const start = (c: Clip) => { prev = cur; fade = 0; cur = c; };
  const play = (A: Anim, loop: boolean) => { queue = []; start({ A, t: 0, loop }); };
  const lying: Anim | undefined = H.getAnim(sex, 'knockout');

  // Toque (no arrastre): poco movimiento y poco tiempo entre bajar y subir el dedo
  // La risa sale más que cualquier otra: 30 % de las veces; el resto se reparte por igual (~5 % cada una)
  const laugh: Anim | undefined = H.getAnim(sex, 'emote_laugh');
  const taps: Anim[] = TAP.filter((n) => n !== 'emote_laugh').map((n) => H.getAnim(sex, n)).filter(Boolean);
  const pickTap = () => (laugh && (Math.random() < LAUGH || !taps.length) ? laugh : taps[Math.floor(Math.random() * taps.length)]);
  let down: { x: number; y: number; t: number } | null = null;
  let tapping = false; // mientras dura una reacción no se acepta otro toque
  const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const onUp = (e: PointerEvent) => {
    const d = down; down = null;
    if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10 || performance.now() - d.t > 400 || (!taps.length && !laugh) || tapping) return;
    tapping = true;
    const A = pickTap();
    play(A, false);
    // El bucle de tirado está centrado y la caída termina más atrás: se desplaza el modelo para que
    // siga donde cayó (se mide con la pelvis, solo en el plano del suelo)
    const off = () => {
      const a = H.pivotAt(new THREE.Vector3(), sex, 'pelvis', A, A.duration);
      const b = H.pivotAt(new THREE.Vector3(), sex, 'pelvis', lying, 0);
      return a.sub(b).setY(0);
    };
    if (KO.has(A.name)) queue = [
      ...(lying ? [{ A: lying, t: 0, loop: true, hold: rnd(LIE[0], LIE[1]), off: off() }] : []),
      { A, t: 0, loop: false, rev: true, rate: GETUP_RATE },
    ];
  };
  r.domElement.addEventListener('pointerdown', onDown);
  r.domElement.addEventListener('pointerup', onUp);

  // El lienzo sube por detrás de la barra de arriba (--head-room en el CSS) para que lo que se salga
  // de la caja al animarse no se corte; la cámara se desplaza para que el modelo quede en su sitio.
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const extra = parseFloat(getComputedStyle(host).getPropertyValue('--head-room')) || 0;
    r.setSize(w, h + extra, false);
    cam.aspect = w / h;
    cam.setViewOffset(w, h, 0, -extra, w, h + extra);
    cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // Fuera de la vista (se bajó a leer la biografía) no se anima ni se dibuja: ahorra batería
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(host);

  const tt = (c: Clip) => {
    const t = Math.max(0, c.loop ? c.t % c.A.duration : Math.min(c.t, c.A.duration));
    return c.rev ? c.A.duration - t : t;
  };
  const ZERO = new THREE.Vector3();
  const frame = () => {
    const o = cur.off ?? ZERO;
    if (prev && fade < 1) model.position.lerpVectors(prev.off ?? ZERO, o, fade); else model.position.copy(o);
    if (prev && fade < 1) H.poseCharacterBlend(model, prev.A, tt(prev), cur.A, tt(cur), fade);
    else H.poseCharacter(model, cur.A, tt(cur));
    oc.update();
    r.render(scene, cam);
  };
  frame(); // primer cuadro ya con este personaje: nunca se ve el anterior

  let last = performance.now();
  r.setAnimationLoop((now: number) => {
    // El tiempo del cuadro puede ser anterior al performance.now() inicial: nunca negativo
    // (con tiempos negativos las piezas salían disparadas al abrir)
    const dt = Math.min(Math.max(0, (now - last) / 1000), 0.1);
    last = now;
    // Oculta, fuera de la vista o su página saliendo con la transición: se queda el último cuadro
    if (!visible || document.hidden || host.closest('.page-anim.leave')) return;
    cur.t += dt * (cur.rate ?? 1);
    if (prev) prev.t += dt * (prev.rate ?? 1);
    if (fade < 1) fade = Math.min(1, fade + dt / FADE);
    const ended = cur.loop ? cur.hold !== undefined && cur.t >= cur.hold : cur.t >= cur.A.duration - FADE;
    if (ended && queue.length) start(queue.shift()!);
    else if (ended) { play(idleA, true); nextGesture = rnd(4, 8); tapping = false; }
    else if (cur.loop && (nextGesture -= dt) <= 0 && gestures.length) play(gestures[Math.floor(Math.random() * gestures.length)], false);
    frame();
  });

  // Suelta el personaje y detiene el bucle; el renderizador se conserva para la próxima página
  let done = false;
  const detach = () => {
    if (done) return;
    done = true;
    r.domElement.removeEventListener('pointerdown', onDown);
    r.domElement.removeEventListener('pointerup', onUp);
    ro.disconnect();
    io.disconnect();
    scene.remove(model);
    H.disposeCharacter(model);
    if (active !== detach) return; // el lienzo ya lo usa otra página
    active = null;
    r.setAnimationLoop(null);
    if (r.domElement.parentNode === host) r.domElement.remove();
  };
  active = detach;
  return detach;
}
