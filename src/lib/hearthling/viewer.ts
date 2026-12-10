import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as H from './core';
import type { Caracter, Temple } from '../../data/caracter';
import type { EventoMate } from './eventos';

// Visor 3D de un personaje para su página biográfica: gira con el dedo (solo en horizontal, así
// el arrastre vertical sigue desplazando la página) y se comporta según su carácter
// (src/data/caracter.ts): saluda al abrir, reposa con sus gestos favoritos, reacciona a los toques
// (simple, en la cabeza, repetidos, doble, mantenido), se marea si lo giran deprisa, se aburre o se
// duerme si nadie le hace caso y responde a lo que pasa en la página (favorito, teoremas).
// Todo con fundido entre animaciones. createViewer devuelve la función que lo desmonta, que además
// lleva reaccionar(evento).

/** Por qué no se pudo mostrar el modelo: sin WebGL en el dispositivo o sin el pack de modelos
 *  (red, archivo dañado). Solo el segundo tiene sentido reintentarlo. */
export type ViewerFailure = 'webgl' | 'pack';
export class ViewerError extends Error {
  constructor(readonly kind: ViewerFailure, message: string) { super(message); this.name = 'ViewerError'; }
}

/** Cómo saluda al abrir: normal, al volver a visitarlo, si es favorito o según la relación con el
 *  matemático de cuya página se viene (rival: desdén; maestro, alumno, colega, familia: cálido). */
export type Saludo = 'normal' | 'revisita' | 'favorito' | 'amigo' | 'rival';
export interface OpcionesVisor {
  caracter?: Caracter;
  saludo?: Saludo;
  /** Movimiento reducido: sin gestos automáticos, aburrimiento ni sueño (los toques sí responden) */
  quieto?: boolean;
}
/** Lo que devuelve createViewer: se llama para desmontarlo; reaccionar dispara una reacción. */
export interface Visor { (): void; reaccionar(e: EventoMate): void }

// ───────────── Repertorio según el temple ─────────────
// Cada opción es una secuencia: pasos separados por «+». Un paso es el nombre de una animación;
// «nombre*s» la repite en bucle s segundos (o «*inf», hasta que algo la corte) y «@v» cambia su
// velocidad. Las caídas (KO) se completan solas: caer → tirado → levantarse rebobinado.
type PorTemple = Record<Temple, string[]>;

/** Reposo de fondo */
const BASE: Record<Temple, string> = {
  alegre: 'happy_idle_breathe', apasionado: 'happy_idle_breathe_simple', excentrico: 'happy_idle_breathe_simple',
  serio: 'idle_breathe', grunon: 'idle_breathe', timido: 'idle_breathe',
};
/** Gestos ociosos coherentes con el temple (se mezclan con sus favoritos) */
const REPOSO: PorTemple = {
  alegre: ['idle_look_around', 'emote_laugh', 'emote_applaud', 'talk_generic', 'emote_watch_upward', 'happy_idle_breathe_simple'],
  serio: ['idle_look_around', 'idle_count', 'talk_consideration', 'emote_count', 'talk_no_think', 'emote_watch'],
  timido: ['idle_look_around', 'idle_warm_hands', 'idle_sway', 'emote_reservation', 'talk_consideration'],
  excentrico: ['idle_count', 'emote_toolinspection', 'emote_watch_upward', 'emote_dance_themonkey', 'talk_exclamation', 'idle_sway'],
  grunon: ['emote_foottap', 'emote_watch', 'talk_no_think', 'idle_warm_hands', 'idle_count'],
  apasionado: ['talk_exclamation', 'emote_fistpump', 'talk_generic', 'idle_look_around', 'emote_count'],
};
/** Gestos de explicar: salen más en quien disfruta enseñando */
const EXPLICAR = ['talk_generic', 'emote_count', 'idle_count', 'talk_exclamation'];

const SALUDO: Record<Saludo, PorTemple> = {
  normal: {
    alegre: ['emote_wave'], serio: ['talk_yes_quick', 'emote_wave'], timido: ['talk_yes_quick', 'idle_look_around'],
    excentrico: ['emote_wave+talk_exclamation'], grunon: ['talk_yes_quick', 'emote_watch'], apasionado: ['emote_wave+emote_fistpump'],
  },
  revisita: {
    alegre: ['emote_wave+emote_laugh', 'emote_wave+emote_applaud'], serio: ['emote_wave+talk_yes_quick'], timido: ['emote_wave'],
    excentrico: ['emote_wave+emote_dance_themonkey'], grunon: ['emote_wave'], apasionado: ['emote_wave+emote_fistpump+talk_exclamation'],
  },
  favorito: {
    alegre: ['emote_wave+emote_delighted'], serio: ['emote_wave+emote_proud'], timido: ['emote_wave+emote_relieved'],
    excentrico: ['emote_delighted+emote_dance_themonkey'], grunon: ['emote_wave+emote_proud'],
    apasionado: ['emote_wave+promote', 'emote_wave+emote_delighted'],
  },
  amigo: {
    alegre: ['emote_wave+emote_applaud'], serio: ['emote_wave+talk_yes_think'], timido: ['emote_wave+emote_relieved'],
    excentrico: ['emote_wave+emote_laugh'], grunon: ['emote_wave+talk_yes_quick'], apasionado: ['emote_wave+emote_applaud_upward'],
  },
  rival: {
    alegre: ['talk_no_think', 'emote_reservation'], serio: ['talk_no', 'emote_reservation'], timido: ['emote_concerned', 'emote_reservation'],
    excentrico: ['talk_no_quick+emote_laugh'], grunon: ['talk_exclamation_irritated', 'emote_roar'],
    apasionado: ['emote_shout', 'talk_exclamation_irritated'],
  },
};

/** Primer toque en el cuerpo */
const TOQUE_CUERPO: PorTemple = {
  alegre: ['emote_laugh', 'talk_question+emote_laugh'], serio: ['talk_question', 'talk_no_quick'],
  timido: ['talk_surprise', 'emote_reservation'], excentrico: ['talk_exclamation', 'emote_dance_themonkey', 'emote_laugh'],
  grunon: ['talk_no', 'talk_no_quick'], apasionado: ['talk_exclamation', 'emote_fistpump'],
};
/** Primer toque en la cabeza (antes, un respingo: SOBRESALTO) */
const TOQUE_CABEZA: PorTemple = {
  alegre: ['emote_laugh'], serio: ['emote_concerned', 'talk_no_quick'], timido: ['cower*1.2+talk_idontknow'],
  excentrico: ['talk_surprise', 'emote_laugh'], grunon: ['talk_exclamation_irritated'], apasionado: ['emote_shout', 'talk_no'],
};
const SOBRESALTO = 'on_hit';
/** Toque fuera del modelo: mira a ver quién anda ahí (sin molestarse) */
const TOQUE_FUERA: PorTemple = {
  alegre: ['idle_look_around', 'talk_question'], serio: ['idle_look_around'], timido: ['idle_look_around'],
  excentrico: ['talk_question'], grunon: ['talk_no_quick'], apasionado: ['talk_question'],
};
/** Toques repetidos: nivel 2 (le hace menos gracia), 3 (se enfada) y 4 (cae o se protege) */
const ESCALADA: Record<2 | 3 | 4, PorTemple> = {
  2: {
    alegre: ['emote_laugh', 'talk_no_quick'], serio: ['talk_no', 'emote_foottap'], timido: ['emote_reservation', 'talk_idontknow'],
    excentrico: ['emote_laugh', 'talk_no_quick'], grunon: ['emote_foottap', 'talk_no'], apasionado: ['talk_no', 'emote_foottap'],
  },
  3: {
    alegre: ['talk_exclamation_irritated'], serio: ['talk_exclamation_irritated'], timido: ['cower*1.6'],
    excentrico: ['emote_roar', 'emote_shout'], grunon: ['emote_roar', 'emote_shout'], apasionado: ['emote_roar', 'emote_shout'],
  },
  4: {
    alegre: ['goto_knockout+emote_browwipe', 'combat_1h_parry+emote_laugh'],
    serio: ['combat_1h_shield_block+talk_no', 'combat_1h_parry'],
    timido: ['goto_knockout_extended+emote_relieved', 'cower*2.5+talk_idontknow'],
    excentrico: ['goto_knockout_extended', 'combat_goto_knockout+emote_laugh'],
    grunon: ['combat_1h_backhand+talk_exclamation_irritated', 'combat_1h_shield_block+emote_roar'],
    apasionado: ['combat_goto_knockout+emote_shout', 'combat_1h_parry+emote_fistpump'],
  },
};
/** Cuánto le molesta cada toque (un gruñón se harta antes que un alegre) */
const GANANCIA: Record<Temple, number> = { alegre: 0.75, serio: 1, timido: 1, excentrico: 0.9, grunon: 1.5, apasionado: 1.25 };
/** Doble toque: algo festivo */
const DOBLE: PorTemple = {
  alegre: ['emote_dance_handsup', 'emote_dance_shuffle', 'emote_applaud'], serio: ['emote_applaud', 'emote_fistpump'],
  timido: ['emote_applaud', 'emote_relieved'], excentrico: ['emote_dance_themonkey', 'emote_dance_shuffle', 'emote_delighted'],
  grunon: ['emote_fistpump', 'emote_applaud'], apasionado: ['emote_fistpump+emote_dance_handsup', 'emote_dance_shuffle', 'emote_applaud_upward'],
};
/** Mantener pulsado: escucha (los curiosos preguntan antes) y al soltar responde */
const ESCUCHA = 'talk_listen*inf';
const CURIOSOS = new Set<Temple>(['alegre', 'excentrico', 'apasionado']);
const RESPUESTA: PorTemple = {
  alegre: ['talk_yes_quick', 'talk_yes_think'], serio: ['talk_consideration', 'talk_yes_think', 'talk_no_think'],
  timido: ['talk_idontknow', 'talk_yes_quick'], excentrico: ['talk_exclamation', 'talk_idontknow', 'emote_laugh'],
  grunon: ['talk_no_think', 'talk_no'], apasionado: ['talk_exclamation', 'talk_yes_quick+emote_fistpump'],
};
/** Tras girarlo deprisa: se tambalea (MAREO) y luego se queja a su manera */
const MAREO = 'idle_sway*2.6@1.6';
const TRAS_MAREO: PorTemple = {
  alegre: ['emote_laugh'], serio: ['emote_browwipe'], timido: ['emote_concerned', 'emote_relieved'],
  excentrico: ['emote_laugh', 'emote_dance_themonkey'], grunon: ['talk_exclamation_irritated'], apasionado: ['emote_shout', 'emote_browwipe'],
};
/** Sin interacción un rato */
const ABURRIDO: PorTemple = {
  alegre: ['idle_look_around', 'emote_watch_upward', 'yawn'], serio: ['emote_watch', 'yawn'],
  timido: ['idle_look_around', 'idle_warm_hands', 'yawn'], excentrico: ['emote_watch_upward', 'idle_count', 'yawn'],
  grunon: ['emote_foottap', 'emote_watch'], apasionado: ['emote_foottap', 'emote_watch', 'yawn'],
};
const BOSTEZO = 'yawn';
const DORMIRSE = 'goto_sleep_from_standing+sleeping_while_standing*inf';
/** Al despertarlo: sobresalto y luego según el temple */
const DESPERTAR: PorTemple = {
  alegre: ['talk_surprise+emote_laugh'], serio: ['talk_surprise+talk_idontknow'], timido: ['talk_surprise+emote_relieved'],
  excentrico: ['talk_surprise+emote_laugh'], grunon: ['talk_surprise+talk_exclamation_irritated'], apasionado: ['talk_surprise+emote_shout'],
};
/** Eventos de la página */
const EVENTOS: Record<EventoMate, PorTemple> = {
  favorito: {
    alegre: ['emote_delighted', 'emote_dance_handsup'], serio: ['emote_proud'], timido: ['emote_relieved', 'emote_applaud'],
    excentrico: ['emote_delighted', 'emote_dance_themonkey'], grunon: ['emote_proud'], apasionado: ['emote_fistpump+emote_dance_shuffle', 'emote_delighted'],
  },
  'favorito-quitado': {
    alegre: ['emote_concerned'], serio: ['emote_concerned', 'talk_idontknow'], timido: ['despair', 'emote_cry'],
    excentrico: ['despair'], grunon: ['talk_no_think', 'emote_reservation'], apasionado: ['despair', 'emote_cry'],
  },
  teoremas: {
    alegre: ['talk_exclamation', 'emote_proud'], serio: ['emote_proud', 'talk_consideration'], timido: ['talk_consideration'],
    excentrico: ['talk_exclamation', 'emote_complete'], grunon: ['emote_proud'], apasionado: ['promote', 'talk_exclamation'],
  },
  'teorema-favorito': {
    alegre: ['emote_applaud_upward', 'emote_complete'], serio: ['emote_complete', 'talk_yes_think'], timido: ['emote_relieved'],
    excentrico: ['emote_complete'], grunon: ['emote_proud', 'talk_yes_quick'], apasionado: ['emote_fistpump', 'promote'],
  },
};
/** En los teoremas, quien disfruta enseñando a veces se pone a explicar */
const EXPLICAR_TEOREMA = ['talk_generic', 'emote_count+talk_exclamation'];
const ENSENAR_MIN = 0.7;

// ───────────── Tiempos y umbrales ─────────────
const FADE = 0.35; // s de fundido entre animaciones
const GESTO_MIN_S = 5, GESTO_MAX_S = 13; // entre gestos ociosos: de muy enérgico a muy tranquilo
const PROB_FAVORITO = 0.55; // un gesto ocioso sale de sus favoritos (si no, del repertorio del temple)
const PROB_SALUDAR = 0.12; // × sociable: a veces te saluda sin más
const PROB_EXPLICAR = 0.3; // × enseñar
const PROB_BOSTEZO_NOCHE = 0.25;
const TOQUE_PX = 10, TOQUE_MS = 400; // poco movimiento y poco tiempo: toque, no arrastre
const DOBLE_MS = 280; // espera a un segundo toque antes de decidir
const MANTENER_MS = 450; // pulsación larga: escucha
const MOLESTIA_DECAE_S = 3; // la molestia baja un punto cada tantos segundos
const NIVEL_2 = 2, NIVEL_3 = 4, NIVEL_4 = 6; // molestia para cada nivel de la escalada
const MOLESTIA_DOBLE = 3; // con esta molestia, un doble toque ya no es fiesta: es más fastidio
const MOLESTIA_TRAS_FINAL = 1; // tras caer o protegerse queda algo receloso
const GIRO_RAPIDO = 4; // rad/s: girando deprisa
const GIRO_QUIETO = 0.6; // rad/s: ya casi parado
const MAREO_GIRO = 3 * Math.PI; // vueltas rápidas acumuladas (1,5) para marearse
const ABURRE_S = 30, ABURRE_NOCHE_S = 18; // sin interacción (con el modelo a la vista)
const ABURRE_REPITE_S: [number, number] = [14, 20];
const BOSTEZOS_PARA_DORMIR = 2; // de noche, tras tantos bostezos se duerme de pie
const NOCHE_DESDE = 23, NOCHE_HASTA = 6; // hora local
const CABEZA = new Set(['head', 'eyeL', 'eyeR', 'eyeBrowL', 'eyeBrowR', 'ATTOVERCOG']);
// No hay animación de levantarse: tras caer se queda tirado un momento (knockout) y se levanta con
// la misma caída al revés
const KO = new Set(['goto_knockout_extended', 'goto_knockout', 'combat_goto_knockout']);
const LIE = [1.2, 2.2]; // s tirado en el suelo
const GETUP_RATE = 1.6; // levantarse va más rápido que la caída

const CARACTER_POR_DEFECTO: Caracter = { temple: 'serio', energia: 0.5, sociable: 0.5, ensenar: 0.5, gestos: [] };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
const esNoche = () => { const h = new Date().getHours(); return h >= NOCHE_DESDE || h < NOCHE_HASTA; };

interface Anim { duration: number; name: string }
/** Qué es lo que suena: reposo, gesto automático, reacción a la persona, caída, sueño o escucha.
 *  Los automáticos solo empiezan desde el reposo y nunca cortan nada; lo de la persona sí corta
 *  (con fundido), salvo una caída en curso. */
type Tipo = 'base' | 'auto' | 'usuario' | 'ko' | 'sueno' | 'escucha';
/** rev: al revés (levantarse es caerse rebobinado); hold: cuánto dura un bucle dentro de una secuencia;
 *  rate: velocidad; off: desplazamiento del modelo en el suelo; nivel: de la escalada de toques */
interface Clip { A: Anim; t: number; loop: boolean; tipo: Tipo; rev?: boolean; hold?: number; rate?: number; off?: THREE.Vector3; nivel?: number }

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
  // Mantener pulsado es «escuchar»: sin menú contextual del sistema
  r.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

  const scene = new THREE.Scene();
  H.addLights(scene);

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

/** Nombres de animación de una secuencia («a+b*2@1.5» → a, b) */
const nombres = (seq: string) => seq.split('+').map((p) => p.split(/[*@]/)[0]).filter(Boolean);
/** Todos los nombres que pueden sonar (para avisar en desarrollo si falta alguno en el pack) */
function nombresDelRepertorio(): Set<string> {
  const s = new Set<string>([...Object.values(BASE), ...EXPLICAR, ...EXPLICAR_TEOREMA.flatMap(nombres), SOBRESALTO, BOSTEZO,
    ...nombres(ESCUCHA), ...nombres(MAREO), ...nombres(DORMIRSE), 'knockout', 'talk_question']);
  const tablas: PorTemple[] = [REPOSO, TOQUE_CUERPO, TOQUE_CABEZA, TOQUE_FUERA, DOBLE, RESPUESTA, TRAS_MAREO, ABURRIDO, DESPERTAR,
    ...Object.values(SALUDO), ...Object.values(ESCALADA), ...Object.values(EVENTOS)];
  for (const t of tablas) for (const l of Object.values(t)) for (const seq of l) for (const n of nombres(seq)) s.add(n);
  return s;
}

/** Deja todo listo antes de abrir la primera página: pack, animaciones decodificadas (todas las del
 *  pack, que trae justo las del repertorio de arriba), contexto WebGL y shaders compilados con un
 *  personaje de muestra. Se llama en segundo plano al arrancar. */
let warming: Promise<void> | null = null;
export function warmViewer(sample: unknown) {
  warming ??= (async () => {
    await H.loadPack();
    if (!H.pack) return;
    for (const sex of Object.keys((H.pack as unknown as { animations: object }).animations)) {
      await idle();
      for (const a of H.animList(sex) as Anim[]) H.getAnim(sex, a.name);
      if (import.meta.env.DEV) {
        const faltan = [...nombresDelRepertorio()].filter((n) => !H.getAnim(sex, n));
        if (faltan.length) console.warn(`Visor: faltan en el pack (${sex}):`, faltan.join(' '));
      }
    }
    // Contexto WebGL, personaje de muestra y shaders, cada uno en su propio rato libre: juntos eran una
    // sola tarea de ~400 ms (con el procesador de un teléfono medio) unos segundos después de abrir la
    // app, que congelaba Inicio si se estaba usando
    await idle();
    const { r, scene, cam } = getStage();
    await idle();
    const m = H.buildCharacter(sample);
    await idle();
    scene.add(m);
    r.compile(scene, cam);
    scene.remove(m);
    H.disposeCharacter(m);
  })().catch((e) => { warming = null; console.warn('Precarga del visor:', e); });
  return warming;
}

/** Monta el personaje en host. Con signal, si la página se va mientras carga no se llega a montar
 *  nada. Falla con ViewerError si no hay WebGL o no se pudo cargar el pack. */
export async function createViewer(host: HTMLElement, state: unknown, signal?: AbortSignal, opts: OpcionesVisor = {}): Promise<Visor> {
  const nada: Visor = Object.assign(() => {}, { reaccionar: () => {} });
  const req = ++requests;
  await H.loadPack();
  if (signal?.aborted || req !== requests) return nada; // la página se fue u otra pidió el visor mientras cargaba
  if (!H.pack) throw new ViewerError('pack', 'Sin pack de modelos');
  const { r, scene, cam, oc } = getStage();
  active?.(); // por si la página anterior aún no se desmontó: nunca dos personajes a la vez
  oc.reset();
  host.appendChild(r.domElement); // si estaba en otra página, se mueve

  const model = H.buildCharacter(state);
  scene.add(model);
  const sex = model.userData.sex;
  const car = opts.caracter ?? CARACTER_POR_DEFECTO;
  const temple = car.temple;
  const quieto = !!opts.quieto;
  const anim = (n: string): Anim | null => H.getAnim(sex, n);
  const baseA = (anim(BASE[temple]) || anim('idle_breathe')) as Anim;
  const lying: Anim | null = anim('knockout');
  const favoritos = car.gestos.filter((n) => anim(n));
  const reposo = REPOSO[temple].filter((n) => anim(n));
  const explicar = EXPLICAR.filter((n) => anim(n));

  // ── Reproducción: animación actual, la anterior (para el fundido) y lo que sigue en la cola ──
  let cur: Clip = { A: baseA, t: 0, loop: true, tipo: 'base' };
  let prev: Clip | null = null, fade = 1;
  let queue: Clip[] = [];
  const start = (c: Clip) => { prev = cur; fade = 0; cur = c; };
  const intervalo = () => (GESTO_MAX_S - (GESTO_MAX_S - GESTO_MIN_S) * car.energia) * rnd(0.7, 1.3);
  let nextGesture = intervalo();
  const volverABase = () => { queue = []; start({ A: baseA, t: 0, loop: true, tipo: 'base' }); nextGesture = intervalo(); };

  // El bucle de tirado está centrado y la caída termina más atrás: se desplaza el modelo para que
  // siga donde cayó (se mide con la pelvis, solo en el plano del suelo)
  const offKO = (A: Anim) => {
    const a = H.pivotAt(new THREE.Vector3(), sex, 'pelvis', A, A.duration);
    const b = H.pivotAt(new THREE.Vector3(), sex, 'pelvis', lying, 0);
    return a.sub(b).setY(0);
  };
  /** Convierte una secuencia en clips; las caídas se completan con tirado y levantarse */
  const clips = (seq: string, tipo: Tipo, extra: Partial<Clip> = {}, rate = 1): Clip[] => {
    const out: Clip[] = [];
    for (const paso of seq.split('+')) {
      const [nv, v] = paso.split('@');
      const [n, s] = nv.split('*');
      const A = anim(n);
      if (!A) continue;
      if (KO.has(n)) {
        out.push({ A, t: 0, loop: false, tipo: 'ko' });
        if (lying) out.push({ A: lying, t: 0, loop: true, tipo: 'ko', hold: rnd(LIE[0], LIE[1]), off: offKO(A) });
        out.push({ A, t: 0, loop: false, tipo: 'ko', rev: true, rate: GETUP_RATE });
        continue;
      }
      const hold = s === undefined ? undefined : s === 'inf' ? Infinity : parseFloat(s);
      out.push({ A, t: 0, loop: hold !== undefined, hold, tipo, rate: v ? parseFloat(v) : rate, ...extra });
    }
    return out;
  };
  /** Empieza una secuencia cortando lo que haya (con fundido). false si no tenía nada que sonar. */
  const reproducir = (seq: string, tipo: Tipo, extra?: Partial<Clip>, rate?: number) => {
    const l = clips(seq, tipo, extra, rate);
    if (!l.length) return false;
    start(l[0]);
    queue = l.slice(1);
    return true;
  };
  const elegir = (t: PorTemple) => pick(t[temple]);

  // ── Estado de ánimo ──
  let molestia = 0; // sube con los toques repetidos y baja con el tiempo
  let dormido = false;
  let calma = 0; // s sin interacción con el modelo a la vista
  let bostezos = 0;
  let giro = 0, lastAz = oc.getAzimuthalAngle();
  const interaccion = () => { calma = 0; bostezos = 0; };
  const enKO = () => cur.tipo === 'ko';

  /** Lo despierta si duerme: devuelve la secuencia del despertar para encadenar otra detrás */
  const despertar = () => { dormido = false; return elegir(DESPERTAR); };

  // Saludo al abrir (con movimiento reducido, solo su primer gesto)
  {
    let s = elegir(SALUDO[opts.saludo ?? 'normal']);
    if (quieto) s = s.split('+')[0];
    reproducir(s, 'usuario');
    fade = 1; prev = null; // el primer cuadro ya es el saludo, sin fundido desde el reposo
  }

  // ── Toques ──
  /** Zona tocada: rayo contra la malla (con la pose actual) y hueso del triángulo alcanzado */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const zonaDe = (x: number, y: number): 'cabeza' | 'cuerpo' | 'fuera' => {
    try {
      const rect = r.domElement.getBoundingClientRect();
      ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const mesh = model.userData.mesh as THREE.SkinnedMesh;
      model.updateMatrixWorld(true);
      mesh.computeBoundingSphere(); // con la pose actual (la de reposo no sirve al animar)
      const hit = ray.intersectObject(mesh, false)[0];
      if (!hit?.face) return 'fuera';
      const bi = mesh.geometry.getAttribute('skinIndex').getX(hit.face.a);
      return CABEZA.has(model.userData.bones[bi]?.name) ? 'cabeza' : 'cuerpo';
    } catch {
      return 'cuerpo';
    }
  };
  const nivelDe = (m: number) => (m >= NIVEL_4 ? 4 : m >= NIVEL_3 ? 3 : m >= NIVEL_2 ? 2 : 1);
  /** Uno o más toques que fastidian: sube la molestia y reacciona según el nivel. Si ya está
   *  reaccionando al mismo nivel o a uno mayor, no se corta: solo se acumula. */
  const molestar = (n: number, zona: 'cabeza' | 'cuerpo') => {
    molestia += n * GANANCIA[temple];
    const nivel = nivelDe(molestia);
    if (cur.tipo === 'usuario' && cur.nivel !== undefined && nivel <= cur.nivel) return;
    let seq: string;
    if (nivel === 1) seq = zona === 'cabeza' ? `${SOBRESALTO}+${elegir(TOQUE_CABEZA)}` : elegir(TOQUE_CUERPO);
    else seq = elegir(ESCALADA[nivel]);
    if (nivel === 4) molestia = MOLESTIA_TRAS_FINAL;
    reproducir(seq, 'usuario', { nivel });
  };
  let pendiente: { zona: 'cabeza' | 'cuerpo' | 'fuera'; timer: number } | null = null;
  const resolverSimple = (zona: 'cabeza' | 'cuerpo' | 'fuera') => {
    pendiente = null;
    if (zona === 'fuera') { if (cur.tipo === 'base' || cur.tipo === 'auto') reproducir(elegir(TOQUE_FUERA), 'usuario'); return; }
    molestar(1, zona);
  };
  const tocar = (x: number, y: number) => {
    interaccion();
    if (enKO()) return; // tirado no se entera
    if (dormido) { reproducir(despertar(), 'usuario'); return; }
    const zona = zonaDe(x, y);
    if (pendiente) {
      // Segundo toque seguido: fiesta, salvo que ya esté harto (entonces cuenta como más fastidio)
      clearTimeout(pendiente.timer);
      const z1 = pendiente.zona;
      pendiente = null;
      if (molestia >= MOLESTIA_DOBLE) molestar(2, zona === 'fuera' ? (z1 === 'fuera' ? 'cuerpo' : z1) : zona);
      else reproducir(elegir(DOBLE), 'usuario');
      return;
    }
    // Ya reaccionando a otro toque: es un toque repetido, sin esperar a ver si es doble
    if (cur.tipo === 'usuario' && cur.nivel !== undefined && zona !== 'fuera') { molestar(1, zona); return; }
    pendiente = { zona, timer: window.setTimeout(() => resolverSimple(zona), DOBLE_MS) };
  };

  // Pulsación: toque, doble toque, mantener (escuchar) o arrastre (lo gira OrbitControls)
  let down: { x: number; y: number; t: number; id: number } | null = null;
  let holdTimer = 0, escuchando = false;
  const dejarDeEscuchar = (responder: boolean) => {
    if (!escuchando) return;
    escuchando = false;
    if (responder) reproducir(elegir(RESPUESTA), 'usuario'); else if (cur.tipo === 'escucha') volverABase();
  };
  const onDown = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    interaccion();
    down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    clearTimeout(holdTimer);
    if (enKO() || dormido) return;
    holdTimer = window.setTimeout(() => {
      if (!down || enKO() || dormido) return;
      if (pendiente) { clearTimeout(pendiente.timer); pendiente = null; }
      escuchando = true;
      reproducir(CURIOSOS.has(temple) ? `talk_question+${ESCUCHA}` : ESCUCHA, 'escucha');
    }, MANTENER_MS);
  };
  const onMove = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id || Math.hypot(e.clientX - down.x, e.clientY - down.y) <= TOQUE_PX) return;
    clearTimeout(holdTimer); // es un arrastre
    dejarDeEscuchar(false);
  };
  const onUp = (e: PointerEvent) => {
    const d = down;
    if (!d || e.pointerId !== d.id) return;
    down = null;
    clearTimeout(holdTimer);
    if (escuchando) { dejarDeEscuchar(true); return; }
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > TOQUE_PX || performance.now() - d.t > TOQUE_MS) return;
    tocar(e.clientX, e.clientY);
  };
  const onCancel = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    down = null;
    clearTimeout(holdTimer);
    dejarDeEscuchar(false);
  };
  const el = r.domElement;
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  // Cualquier toque en la página cuenta como atención (no se aburre mientras lo usan)
  document.addEventListener('pointerdown', interaccion, { capture: true, passive: true });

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
  const pausado = () => !visible || document.hidden || !!host.closest('.page-anim.leave');
  // El bucle además se detiene mientras se desliza cualquier página (.switching en .app): dibujar y
  // posar el modelo cada cuadro le quitaba tiempo al deslizamiento. Se queda el último cuadro y sigue
  // al terminar (son ~0,45 s). Los eventos (reaccionar) siguen con la condición de arriba.
  const enPausa = () => pausado() || !!host.closest('.switching');

  // ── Eventos de la página ──
  const reaccionar = (ev: EventoMate) => {
    if (done || pausado() || enKO() || escuchando) return; // sin verlo no tiene gracia
    interaccion();
    let seq = elegir(EVENTOS[ev]);
    if (ev === 'teoremas' && car.ensenar >= ENSENAR_MIN && Math.random() < car.ensenar) seq = pick(EXPLICAR_TEOREMA);
    if (dormido) seq = `${despertar()}+${seq}`;
    reproducir(seq, 'usuario');
  };

  // ── Lo que hace solo ──
  const gestoOcioso = () => {
    if (Math.random() < PROB_SALUDAR * car.sociable) return 'emote_wave';
    if (esNoche() && Math.random() < PROB_BOSTEZO_NOCHE) return BOSTEZO;
    if (explicar.length && Math.random() < PROB_EXPLICAR * car.ensenar) return pick(explicar);
    const l = favoritos.length && Math.random() < PROB_FAVORITO ? favoritos : reposo;
    // Sin repetir el último gesto si hay otro
    const otros = l.filter((n) => n !== ultimoGesto);
    return (ultimoGesto = pick(otros.length ? otros : l.length ? l : [BASE[temple]]));
  };
  let ultimoGesto = '';
  const aburrirse = () => {
    const noche = esNoche();
    if (noche && bostezos >= BOSTEZOS_PARA_DORMIR) {
      if (reproducir(DORMIRSE, 'sueno')) dormido = true;
      return;
    }
    const seq = noche ? BOSTEZO : elegir(ABURRIDO);
    if (seq === BOSTEZO) bostezos++;
    reproducir(seq, 'auto');
    calma = (noche ? ABURRE_NOCHE_S : ABURRE_S) - rnd(ABURRE_REPITE_S[0], ABURRE_REPITE_S[1]);
  };
  const marearse = () => {
    if (enKO() || escuchando) return;
    molestia += GANANCIA[temple];
    const seq = `${MAREO}+${elegir(TRAS_MAREO)}`;
    reproducir(dormido ? `${despertar()}+${seq}` : seq, 'usuario');
  };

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
    if (enPausa()) { lastAz = oc.getAzimuthalAngle(); return; }
    cur.t += dt * (cur.rate ?? 1);
    if (prev) prev.t += dt * (prev.rate ?? 1);
    if (fade < 1) fade = Math.min(1, fade + dt / FADE);
    molestia = Math.max(0, molestia - dt / MOLESTIA_DECAE_S);

    // Giro con el dedo: vueltas rápidas acumuladas y, al parar, mareo
    const az = oc.getAzimuthalAngle();
    let dAz = az - lastAz;
    if (dAz > Math.PI) dAz -= 2 * Math.PI; else if (dAz < -Math.PI) dAz += 2 * Math.PI;
    lastAz = az;
    const vel = dt > 0 ? Math.abs(dAz) / dt : 0;
    if (vel > GIRO_QUIETO) interaccion();
    if (vel > GIRO_RAPIDO) giro += Math.abs(dAz);
    else if (vel < GIRO_QUIETO) { if (giro > MAREO_GIRO) marearse(); giro = 0; }

    const ended = cur.loop ? cur.hold !== undefined && cur.t >= cur.hold : cur.t >= cur.A.duration - FADE;
    if (ended && queue.length) start(queue.shift()!);
    else if (ended) volverABase();
    else if (cur.tipo === 'base' && !quieto && !down) {
      calma += dt;
      if (calma >= (esNoche() ? ABURRE_NOCHE_S : ABURRE_S)) aburrirse();
      else if ((nextGesture -= dt) <= 0) reproducir(gestoOcioso(), 'auto', undefined, 0.9 + 0.25 * car.energia);
    }
    frame();
  });

  // Suelta el personaje y detiene el bucle; el renderizador se conserva para la próxima página
  let done = false;
  const detach = () => {
    if (done) return;
    done = true;
    clearTimeout(holdTimer);
    if (pendiente) clearTimeout(pendiente.timer);
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onCancel);
    document.removeEventListener('pointerdown', interaccion, { capture: true });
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
  return Object.assign(detach, { reaccionar });
}
