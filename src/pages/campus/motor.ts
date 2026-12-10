// @ts-nocheck
// Motor del campus 3D (traído de Ukishima99: create() de www/js/campus.js y www/js/recorrido.js).
// La Casa de la Unión con los matemáticos de UsisiMath como residentes que pasean, se sientan y conversan.
// · Vista: órbita alrededor de la casa (1 dedo gira; 2 dedos desplazan o acercan), corte por pisos,
//   tocar a un residente lo selecciona y la cámara lo sigue.
// · Desde un residente: primera persona (detrás de su cabeza, se mira arrastrando) y, al alejar,
//   tercera persona con la casa cortada en su piso.
// · Recorrido libre: un personaje al azar en primera o tercera persona, con joystick, salto y vuelo.
// La parte de React (Campus.tsx) dibuja los botones y la ficha; esto solo maneja la escena.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as H from "./hearthling";
import { makeTerrain, makePathfinder, loadHouse, buildHouseMeshes, makeGrass, B, NONE } from "./terreno";
import { Walker, AnimPlayer, crowd, pickOne, CHAR_SCALE } from "./personajes";
import { Sociedad } from "./social";
import { Lazo } from "./grafo";
import { cargarDetallesMates, type Mate } from "../../data/mates";

const CAM_FOV = 40;           // campo de visión vertical de la cámara del campus (grados)
const FPV_FOV = 90;           // primera persona: amplio, se ve más lejos y a los lados
const FPV_PITCH_DOWN = -0.85; // límite al mirar abajo en primera persona (≈49°: no se ve el cuello)

// Recorrido libre
const WALK = 2.4, RUN = 5.4, FLY = 10;      // velocidades (unidades por segundo)
const GRAV = 24, JUMP_V = 7.6;               // gravedad y salto (≈0.9 bloques de alto)
const STEP = B * 1.05;                       // escalón que se sube solo al caminar (un bloque, como las escaleras)
const STEP_AIR = B * 0.4;                    // en el aire solo se "agarra" a lo que queda casi a la altura de los pies
const BODY_R = 0.3;                          // radio del cuerpo para no meterse en los muros
const ROAM = 420;                            // hasta dónde se puede alejar de la casa por el pasto
const TPS_DIST = 4.2;
const PITCH_UP = 1.2;
const PLAYER_MATE_CHANCE = 0.6;              // en el recorrido, probabilidad de llevar a un matemático (y no a un visitante)

/** Un residente tal como lo ve la interfaz */
export interface Residente { mate: Mate }
export type Modo = null | "fpv" | "tps" | "recorrido";
export interface EstadoCampus {
  /** null: vista libre; fpv/tps: desde un residente; recorrido: paseo libre */
  modo: Modo;
  /** piso cortado (0 = casa completa) y cuántos hay */
  piso: number;
  pisos: number;
  /** en el recorrido: cámara y vuelo */
  camara: "fpv" | "tps";
  volando: boolean;
}
export interface Eventos {
  onEstado(e: EstadoCampus): void;
  /** Tocar a un residente (o null: tocar el vacío) */
  onToque(r: Residente | null): void;
  onAviso(texto: string): void;
  /** Android le quitó el contexto WebGL a la app: hay que volver a montar el campus */
  onPerdido(): void;
}
export interface Motor {
  residentes: Residente[];
  pause(): void;
  resume(): void;
  dispose(): void;
  /** Selección (anillo a los pies y la cámara lo sigue); null la quita */
  seleccionar(r: Residente | null): void;
  /** Lleva la cámara hasta él (buscador): se acerca y, si está dentro, corta la casa en su piso */
  enfocar(r: Residente): void;
  siguientePiso(): string;
  nombrePiso(k: number): string;
  /** Primera persona desde un residente (o salir de ella con null) */
  seguir(r: Residente | null): void;
  /** Dónde está ahora (habitación · piso) */
  lugar(r: Residente): string;
  /** Foto de la casa detrás de él, sin personajes (fondo de su ficha) */
  foto(r: Residente): string;
  recorrido(on: boolean): void;
  dado(): void;
  cambiarCamara(): void;
  volar(): void;
  /** Botones que se mantienen apretados en el recorrido */
  boton(k: "jump" | "down", on: boolean): void;
  /** Qué está haciendo ahora («Dando clase a Gauss y Dirichlet») */
  actividad(r: Residente): string;
  /** Reúne a sus amigos (o a sus alumnos, para una clase) a su alrededor; devuelve el aviso */
  reunir(r: Residente, tipo: "tertulia" | "clase"): string;
  /** ¿Le gusta enseñar? (para ofrecer «Dar una clase» en la ficha) */
  ensena(r: Residente): boolean;
}
export class CampusError extends Error {
  constructor(readonly kind: "webgl" | "pack" | "casa", message: string) { super(message); this.name = "CampusError"; }
}

const tick = () => new Promise((r) => setTimeout(r, 0));

export async function crearCampus(
  host: HTMLElement,
  mates: Mate[],
  ev: Eventos,
  ui: { joy: HTMLElement; knob: HTMLElement },
  signal: AbortSignal,
  progreso: (p: number) => void,
): Promise<Motor> {
  const abort = () => { if (signal.aborted) throw new DOMException("Cancelado", "AbortError"); };
  const houseP = loadHouse(signal); // la casa se descomprime y arma en otro hilo mientras carga el pack
  houseP.catch(() => {});
  // las relaciones (amigos, rivales…) vienen con los detalles de los matemáticos; sin ellas, el campus
  // funciona igual pero solo con la afinidad por área y época
  const detallesP = cargarDetallesMates().catch(() => {});
  const pack = await H.loadPack();
  abort();
  if (!pack) throw new CampusError("pack", "No se pudieron cargar los personajes.");
  progreso(0.35);
  let house;
  try { house = await houseP; } catch (e) { abort(); throw new CampusError("casa", "No se pudo cargar la casa."); }
  abort();
  progreso(0.5);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { throw new CampusError("webgl", "Este dispositivo no puede mostrar el campus en 3D."); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const cv = renderer.domElement;
  cv.className = "campus-canvas";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  renderer.localClippingEnabled = true;
  const camera = new THREE.PerspectiveCamera(CAM_FOV, 1, 0.8, 3000);
  const controls = new OrbitControls(camera, cv);
  controls.enableDamping = true;
  controls.maxPolarAngle = 1.38; controls.minDistance = 6; controls.maxDistance = 700;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.4;
  const stopAuto = () => { controls.autoRotate = false; };
  controls.addEventListener("start", stopAuto);
  // Dedos que maneja OrbitControls: en la vista libre ninguno (los gestos son propios, ver «Gestos»);
  // siguiendo a un residente, 1 dedo gira alrededor de él.
  const toques = () => {
    controls.touches = { ONE: followMode ? THREE.TOUCH.ROTATE : -1, TWO: -1 };
    // ratón: en la vista libre, izquierdo arrastra el suelo, derecho gira e inclina, rueda acerca hacia el cursor
    controls.mouseButtons = followMode
      ? { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
      : { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    controls.screenSpacePanning = false;
    controls.zoomToCursor = !followMode;
  };
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 2.2));
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.6);
  sun.position.set(-20, 40, 15);
  scene.add(sun);

  const world = makeTerrain(house.meta, house.floor, house.roof, house.zone);
  // Vista entre muros: un plano horizontal corta la casa poco más de un bloque sobre el suelo del piso elegido
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);
  const houseGroup = buildHouseMeshes(house, world, clip);
  scene.add(houseGroup);
  house = null;
  const grass = makeGrass(world);
  scene.add(grass);
  {
    const [x0, z0] = world.center, y0 = 1.5;
    controls.target.set(x0, y0, z0);
    camera.position.set(x0 + 110, y0 + 190, z0 + 230); // desde fuera: la casa completa se ve entera
  }

  // ── Estado que ve la interfaz ──
  let cutLevel = 0, cutWanted = 0, followMode: Modo = null, follow = null;
  let rView = "fpv", flying = false;
  const emit = () => ev.onEstado({ modo: followMode, piso: cutLevel, pisos: world.floors.length, camara: rView, volando: flying });
  const setCutLevel = (k, remember = true) => {
    if (remember) cutWanted = k;
    cutLevel = k;
    clip.constant = k ? world.cutY(k - 1) : 1e5;
    emit();
  };
  const levelOf = (w) => Math.max(1, world.floorOfY(w.root.position.y) + 1); // piso donde está un residente

  // ── Residentes: de uno en uno cediendo el hilo entre cada uno (la página no se bloquea) ──
  const pf = makePathfinder(world);
  const walkers = [];
  crowd.budget = 0; crowd.social = null;
  const disposeAll = () => {
    for (const w of walkers) w.dispose();
    houseGroup.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    for (const m of Object.values(houseGroup.userData.mats)) m.dispose();
    grass.geometry.dispose(); grass.material.dispose();
    controls.dispose();
    renderer.dispose();
  };
  try {
    for (let i = 0; i < mates.length; i++) {
      walkers.push(new Walker(scene, world, pf, walkers, mates[i]));
      if (i % 4 === 3) { await tick(); abort(); progreso(0.5 + 0.45 * (i / mates.length)); }
    }
  } catch (e) { disposeAll(); throw e; }
  await detallesP;
  if (signal.aborted) { disposeAll(); abort(); }
  const soc = new Sociedad(walkers, mates, world); // vida social: grafo, director y reacciones
  const byWalker = new Map(walkers.map((w) => [w, { mate: w.spec }]));
  const walkerOf = new Map([...byWalker].map(([w, r]) => [r, w]));
  const residentes = [...byWalker.values()];

  // ── Selección: anillo a los pies; la cámara lo sigue con suavidad ──
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.02, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
  let sel = null, zoomTo = null, seguirSel = true; // seguirSel: la cámara acompaña al seleccionado hasta que la mueves

  // ── Foto de la casa desde delante de un residente: casa completa, sin personajes y desde una
  //    dirección despejada (sin muros ni bloques pegados entre él y la cámara) ──
  const snapCam = new THREE.PerspectiveCamera(45, 1, 0.05, 600);
  const UP = new THREE.Vector3(0, 1, 0);
  const clearDir = (w) => {
    const p = w.root.position, base = new THREE.Vector3(-26, 0, -78).normalize().applyAxisAngle(UP, w.heading);
    const h0 = world.hn(w.node);
    for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1, 2.6, -2.6, Math.PI]) {
      const d = base.clone().applyAxisAngle(UP, a);
      let ok = true;
      for (let st = 0.6; st <= 9 && ok; st += 0.35) if (world.near(world.toI(p.x + d.x * st), world.toJ(p.z + d.z * st), h0, world.q) < 0) ok = false;
      if (ok) return d;
    }
    return base;
  };
  const snapshot = (w) => {
    const p = w.root.position, d = clearDir(w).multiplyScalar(7);
    snapCam.position.set(p.x + d.x, p.y + 2.4, p.z + d.z);
    snapCam.lookAt(p.x, p.y + 1.7, p.z);
    snapCam.aspect = cv.width / cv.height || 1; snapCam.updateProjectionMatrix();
    const cut = clip.constant, ringOn = !!ring.parent;
    for (const o of walkers) o.root.visible = false;
    if (player) player.root.visible = false;
    clip.constant = 1e5;
    renderer.render(scene, snapCam);
    const url = cv.toDataURL("image/jpeg", 0.82);
    for (const o of walkers) o.root.visible = true;
    if (player) player.root.visible = true;
    if (ringOn && !ring.parent) sel?.root.add(ring);
    clip.constant = cut;
    renderer.render(scene, camera);
    return url;
  };
  const whereIs = (w) => {
    const z = w.seat && w.mode === "seated" ? world.zones[w.seat.zone] || world.zoneOf(w.node) : world.zoneOf(w.node), piso = z && world.floors[z.floor]?.name;
    const lugar = z ? (piso ? `${z.name} · ${piso}` : z.name) : world.indoorN(w.node) ? "Dentro de la casa" : "Jardín";
    return w.mode === "seated" ? `${lugar} · en un asiento` : lugar;
  };

  // ── Cabeza de un personaje: su centro, para poner ahí la cámara y encogerla en primera persona ──
  const headLocal = (model) => {
    const ud = model.userData;
    if (!ud.headLocal) {
      const hi = ud.bones.findIndex((b) => b.name === "head");
      const g = ud.mesh.geometry, si = g.attributes.skinIndex, pos = g.attributes.position, c = new THREE.Vector3();
      let n = 0;
      for (let k = 0; k < si.count; k++) if (si.getX(k) === hi) { c.x += pos.getX(k); c.y += pos.getY(k); c.z += pos.getZ(k); n++; }
      ud.headLocal = n ? c.divideScalar(n) : new THREE.Vector3(0, 28, 0);
      ud.headBone = ud.bones[hi];
    }
    return ud.headLocal;
  };
  const headWorld = (root, model, out) => {
    const hl = headLocal(model), ud = model.userData;
    root.updateMatrixWorld(true);
    out.copy(hl);
    if (ud.headBone) out.applyMatrix4(ud.headBone.matrix);
    return out.applyMatrix4(ud.mesh.matrixWorld);
  };
  // Encoge la cabeza alrededor de su centro (se aplica sobre la pose de cada fotograma)
  const HEAD_BONES = /^(head|hat|eyeL|eyeR|eyeBrowL|eyeBrowR|ATTOVERCOG)$/, shrink = new THREE.Matrix4(), tmpM = new THREE.Matrix4();
  const hideHead = (model) => {
    const hl = headLocal(model);
    shrink.makeTranslation(hl.x, hl.y, hl.z).multiply(tmpM.makeScale(1e-4, 1e-4, 1e-4)).multiply(tmpM.makeTranslation(-hl.x, -hl.y, -hl.z));
    for (const b of model.userData.bones) if (HEAD_BONES.test(b.name)) { b.matrix.multiply(shrink); b.matrixWorldNeedsUpdate = true; }
  };

  // ── Vistas desde un residente ──
  let lookYaw = 0, lookPitch = -0.22, fpvHeading = null;
  const camPos = new THREE.Vector3(NaN, 0, 0), headW = new THREE.Vector3(), lookV = new THREE.Vector3(), fwdV = new THREE.Vector3();
  const setFollow = (w, mode = "fpv") => {
    const prev = follow;
    follow = w || null; followMode = w ? mode : null;
    for (const o of walkers) if (o.tag) o.tag.visible = true; // los nombres de los demás se ven también en primera persona
    if (follow?.tag) follow.tag.visible = false;
    controls.enabled = followMode !== "fpv";
    toques();
    camera.fov = followMode === "fpv" ? FPV_FOV : CAM_FOV;
    camera.near = followMode === "fpv" ? 0.05 : 0.8; camera.updateProjectionMatrix();
    controls.autoRotate = false;
    if (followMode === "fpv") { setCutLevel(0, false); lookYaw = 0; lookPitch = -0.12; fpvHeading = null; camPos.set(NaN, 0, 0); }
    else if (followMode === "tps") {
      setCutLevel(levelOf(follow)); // en tercera persona, casa cortada en su piso
      const p = follow.root.position;
      fwdV.set(-Math.sin(follow.heading + lookYaw), 0, -Math.cos(follow.heading + lookYaw));
      controls.minDistance = 4;
      controls.target.set(p.x, p.y + 1.5, p.z);
      camera.position.set(p.x - fwdV.x * 8, p.y + 8, p.z - fwdV.z * 8);
    } else {
      controls.minDistance = 6;
      setCutLevel(cutWanted, false);
      if (prev) { const p = prev.root.position; controls.target.set(p.x, p.y + 1.5, p.z); camera.position.set(p.x + 18, p.y + 26, p.z + 26); }
    }
    emit();
  };

  // ── Recorrido libre: personaje al azar ──
  const columnTop = (x, z, maxY) => {
    const i = world.toI(x), j = world.toJ(z);
    if (!world.inside(i, j)) return maxY >= -1e-4 ? 0 : -Infinity; // pasto alrededor de la casa
    let best = -Infinity;
    const base = (j * world.W + i) * world.NL;
    for (let l = 0; l < world.NL; l++) {
      const v = world.hn(base + l);
      if (v === NONE) continue;
      const y = (v - world.ground) * world.unit;
      if (y <= maxY + 1e-4 && y > best) best = y;
    }
    return best;
  };
  // Suelo bajo el cuerpo (centro y cuatro bordes); -Infinity si algún borde choca con un muro
  const groundAt = (x, z, maxY) => {
    let g = -Infinity;
    for (const [a, b] of [[0, 0], [BODY_R, 0], [-BODY_R, 0], [0, BODY_R], [0, -BODY_R]]) {
      const y = columnTop(x + a, z + b, maxY);
      if (y === -Infinity) return -Infinity;
      if (y > g) g = y;
    }
    return g;
  };
  let player = null; // { root, model, anim, shadow, sex, walkA, runA, baseA }
  const P = new THREE.Vector3();
  let vy = 0, grounded = true, dispY = 0, yaw = 0, pitch = -0.05, heading = 0, camDist = TPS_DIST, frame = 0;
  const input = { jx: 0, jy: 0, run: false, jump: false, down: false };
  const keys = new Set();
  // Personaje del jugador: a veces un matemático (desaparece del campus mientras lo llevas y sus
  // amigos y rivales te reconocen), a veces un visitante al azar. Devuelve su nombre (o null)
  const newCharacter = () => {
    if (player.model) { H.disposeCharacter(player.model); player.root.remove(player.model); }
    if (player.mate) { soc.mostrar(player.mate, null); player.mate = null; } // vuelve a donde estaba
    const libres = walkers.filter((w) => !w.oculto && !w.sentado);
    const mate = libres.length && Math.random() < PLAYER_MATE_CHANCE ? pickOne(libres) : null;
    if (mate) { soc.ocultar(mate); player.mate = mate; }
    const state = mate ? JSON.parse(JSON.stringify(mate.spec.state)) : H.randomState({ hatChance: 0.25 });
    const model = H.buildCharacter(state);
    model.scale.setScalar(CHAR_SCALE);
    player.root.add(model);
    const sex = state.sex, walkA = H.getAnim(sex, "walk");
    Object.assign(player, { model, sex, walkA, runA: H.getAnim(sex, "run") || walkA, baseA: H.getAnim(sex, "idle_breathe") });
    player.anim = new AnimPlayer(model, player.baseA);
    player.anim.force(player.baseA);
    if (rView === "tps") player.anim.play(H.getAnim(sex, "emote_wave"));
    soc.setJugador({
      idx: mate ? mate.idx : -1,
      // gestos del personaje del jugador cuando «habla» con alguien (moverse los corta)
      gesto: (names) => { const A = H.getAnim(player.sex, pickOne(names)); if (A) player.anim.play(A); },
    });
    return mate ? mate.name : null;
  };
  const startRecorrido = () => {
    if (follow) setFollow(null);
    seleccionar(null);
    const spawnN = world.outside.length ? pickOne(world.outside) : world.rooms.length ? pickOne(world.rooms) : -1;
    if (spawnN >= 0) P.set(world.nx(spawnN), world.ny(spawnN), world.nz(spawnN)); else P.set(0, 0, 0);
    vy = 0; grounded = true; dispY = P.y; flying = false; rView = "fpv"; camDist = TPS_DIST;
    yaw = Math.atan2(-(world.center[0] - P.x), -(world.center[1] - P.z)); pitch = -0.05; heading = yaw; // mirando hacia la casa
    const root = new THREE.Group();
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(root); scene.add(shadow);
    player = { root, shadow, model: null, mate: null };
    const quien = newCharacter();
    followMode = "recorrido";
    controls.enabled = false;
    controls.autoRotate = false;
    setCutLevel(0, false);
    camera.fov = FPV_FOV; camera.near = 0.05; camera.updateProjectionMatrix();
    const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
    const ayuda = touch ? "Joystick a la izquierda para caminar · arrastra a la derecha para mirar" : "WASD para caminar · clic y ratón para mirar · Espacio salta · F vuela";
    ev.onAviso(quien ? `Eres ${quien} · ${ayuda}` : ayuda);
    emit();
  };
  const endRecorrido = () => {
    if (!player) return;
    if (document.pointerLockElement === cv) document.exitPointerLock?.();
    endJoy();
    soc.setJugador(null);
    if (player.mate) soc.mostrar(player.mate, P); // el matemático se queda donde lo dejaste
    H.disposeCharacter(player.model);
    scene.remove(player.root); scene.remove(player.shadow);
    player.shadow.geometry.dispose(); player.shadow.material.dispose();
    player = null;
    keys.clear(); input.jump = input.down = false;
    followMode = null; flying = false;
    controls.enabled = true; toques();
    camera.fov = CAM_FOV; camera.near = 0.8; camera.updateProjectionMatrix();
    controls.target.set(P.x, Math.max(1.5, P.y + 1.5), P.z);
    camera.position.set(P.x + 18, P.y + 26, P.z + 26);
    setCutLevel(cutWanted, false);
  };
  const toggleView = () => {
    if (!player) return;
    rView = rView === "fpv" ? "tps" : "fpv";
    if (rView === "fpv") heading = yaw;
    camDist = 0.5;
    emit();
  };
  const toggleFly = () => {
    if (!player) return;
    flying = !flying; vy = 0;
    ev.onAviso(flying ? "Volando: sube y baja con los botones" : "Caminando");
    emit();
  };
  const tryMove = (nx, nz, maxY) => {
    if (groundAt(nx, nz, maxY) > -Infinity) { P.x = nx; P.z = nz; return true; }
    return false;
  };
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), dir = new THREE.Vector3(), tgt = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  function updatePlayer(dt) {
    // Dirección deseada (joystick o teclado), relativa a hacia dónde se mira
    let mx = input.jx, mz = input.jy, run = input.run;
    if (keys.has("KeyW") || keys.has("ArrowUp")) mz += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) mz -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
    const kb = mx !== input.jx || mz !== input.jy;
    if (kb) run = !(keys.has("ShiftLeft") || keys.has("ShiftRight"));
    const mag = Math.min(1, Math.hypot(mx, mz));
    if (mag > 0) { const k = mag / Math.hypot(mx, mz); mx *= k; mz *= k; }
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const vx = fwd.x * mz + right.x * mx, vz = fwd.z * mz + right.z * mx;
    const up = input.jump || keys.has("Space"), down = input.down || keys.has("KeyC") || keys.has("ControlLeft");

    if (flying) {
      const s = FLY * (run || kb ? 1 : 0.6);
      P.x += vx * s * dt; P.z += vz * s * dt;
      P.y = Math.max(-0.5, P.y + ((up ? 1 : 0) - (down ? 1 : 0)) * FLY * 0.7 * dt);
      grounded = false; dispY = P.y;
    } else {
      const speed = run ? RUN : WALK;
      const maxY = P.y + (grounded ? STEP : STEP_AIR);
      const stuck = groundAt(P.x, P.z, maxY) === -Infinity; // atrapado (p. ej. al dejar de volar dentro de un muro): se puede salir
      if (mag > 0) {
        const nx = P.x + vx * speed * dt, nz = P.z + vz * speed * dt;
        if (stuck) { P.x = nx; P.z = nz; }
        else if (!tryMove(nx, nz, maxY) && !tryMove(nx, P.z, maxY)) tryMove(P.x, nz, maxY); // se desliza junto a los muros
      }
      if (up && grounded) { vy = JUMP_V; grounded = false; }
      let g = groundAt(P.x, P.z, P.y + (grounded ? STEP : STEP_AIR));
      if (g === -Infinity) g = columnTop(P.x, P.z, P.y + STEP);
      if (g === -Infinity) g = P.y;
      if (grounded && g >= P.y - STEP && vy <= 0) { P.y = g; vy = 0; }   // pegado al suelo al subir y bajar escalones
      else {
        vy -= GRAV * dt; P.y += vy * dt; grounded = false;
        if (P.y <= g) { P.y = g; vy = 0; grounded = true; }
      }
      dispY = grounded ? dispY + (P.y - dispY) * Math.min(1, dt * 16) : P.y; // escalones suaves a la vista
    }
    // No alejarse demasiado de la casa
    const ox = P.x - world.center[0], oz = P.z - world.center[1], od = Math.hypot(ox, oz), lim = ROAM + world.halfX;
    if (od > lim) { P.x = world.center[0] + ox * lim / od; P.z = world.center[1] + oz * lim / od; }

    // Cuerpo: en primera persona mira hacia donde mira la cámara; en tercera, hacia donde camina
    const moving = mag > 0.05, pl = player;
    if (rView === "fpv") heading = yaw;
    else if (moving) {
      let d = Math.atan2(-vx, -vz) - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      heading += d * Math.min(1, dt * 10);
    } else {
      // en tercera persona y quieto, se gira hacia quien le está hablando
      const cw = soc.conJugador;
      if (cw) {
        let d = Math.atan2(-(cw.root.position.x - P.x), -(cw.root.position.z - P.z)) - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
        heading += d * Math.min(1, dt * 4);
      }
    }
    soc.jugador(dt, P, moving || !grounded);
    pl.root.position.set(P.x, dispY, P.z);
    pl.root.rotation.y = heading;
    const want = moving ? (run ? pl.runA : pl.walkA) : pl.baseA;
    const loco = [pl.walkA, pl.runA, pl.baseA];
    if (pl.anim.cur?.A !== want && (loco.includes(pl.anim.cur?.A) || moving)) pl.anim.force(want);
    pl.anim.update(dt);
    pl.anim.pose();

    const sg = columnTop(P.x, P.z, P.y + 0.05);
    pl.shadow.visible = sg > -Infinity && P.y - sg < 6;
    if (pl.shadow.visible) pl.shadow.position.set(P.x, sg + 0.03, P.z);

    // Cámara
    dir.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    if (rView === "fpv") {
      hideHead(pl.model);                  // la cabeza se encoge: al mirar abajo se ven el cuerpo y los brazos
      headWorld(pl.root, pl.model, headW);
      camera.position.copy(headW).addScaledVector(fwd, -0.2); camera.position.y += 0.08;
      camera.lookAt(tgt.copy(camera.position).add(dir));
    } else {
      tgt.set(P.x, dispY + 2.0, P.z);
      if (frame % 2 === 0) {               // que la cámara no atraviese los muros
        ray.set(tgt, dir.clone().negate()); ray.far = TPS_DIST;
        const hit = ray.intersectObjects(houseGroup.children, false)[0];
        const free = hit ? Math.max(0.6, hit.distance - 0.35) : TPS_DIST;
        camDist = free < camDist ? free : camDist + (free - camDist) * Math.min(1, dt * 4);
      }
      camera.position.copy(tgt).addScaledVector(dir, -camDist);
      camera.lookAt(tgt);
    }
    frame++;
  }

  // ── Gestos ── Como Google Earth. Vista libre:
  //   1 dedo: agarra el suelo y lo arrastra (el punto bajo el dedo se queda bajo el dedo); al soltar sigue con inercia.
  //   2 dedos: pellizcar acerca hacia el punto entre los dedos, girar los dedos gira el mapa y moverlos lo desplaza,
  //            todo a la vez; deslizar los dos dedos hacia arriba o abajo inclina la vista.
  //   Doble toque: acerca hacia ese punto.
  // Siguiendo a un residente: 1 dedo gira alrededor de él (OrbitControls); 2 dedos acercan, giran e inclinan.
  // Ratón (vista libre): izquierdo arrastra, derecho gira e inclina, rueda acerca hacia el cursor.
  // Recorrido: joystick con el pulgar izquierdo, arrastrar a la derecha para mirar (ratón: capturar el puntero).
  toques();
  const pts = new Map();
  let g2 = null, lookDrag = null, tap = null;
  let agarre = null, inercia = null, irA = null, ultToque = null;
  let joyId = null, joyO = null, lookId = null, lookLast = null;
  const JR = 50;
  const read2 = () => {
    const [a, b] = [...pts.values()];
    return { d: Math.hypot(b.x - a.x, b.y - a.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, p: [{ ...a }, { ...b }] };
  };
  const difAng = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const _ejeY = new THREE.Vector3(0, 1, 0);
  // Punto del suelo (plano horizontal a la altura de la mira) bajo un punto de la pantalla; null si cae en el cielo o muy lejos
  const _rayS = new THREE.Raycaster(), _plano = new THREE.Plane(), _ndc = new THREE.Vector2();
  const sueloEn = (x, y) => {
    const r = cv.getBoundingClientRect();
    _ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    camera.updateMatrixWorld();
    _rayS.setFromCamera(_ndc, camera);
    _plano.set(_ejeY, -controls.target.y);
    const p = _rayS.ray.intersectPlane(_plano, new THREE.Vector3());
    if (!p) return null;
    const lim = Math.max(60, camera.position.distanceTo(controls.target) * 6);
    return p.distanceTo(camera.position) > lim ? null : p;
  };
  // trasladar mira y cámara juntas (en el plano)
  const mover = (dx, dz) => { controls.target.x += dx; controls.target.z += dz; camera.position.x += dx; camera.position.z += dz; };
  // girar cámara y mira alrededor de un eje vertical que pasa por c (por omisión, la mira)
  const rotarBy = (da, c = controls.target) => {
    if (!da) return;
    camera.position.sub(c).applyAxisAngle(_ejeY, da).add(c);
    if (c !== controls.target) controls.target.sub(c).applyAxisAngle(_ejeY, da).add(c);
    camera.lookAt(controls.target);
  };
  // acercar (f < 1) o alejar hacia un punto c del suelo, respetando las distancias mínima y máxima
  const escalarHacia = (f, c) => {
    const d = camera.position.distanceTo(controls.target);
    f = THREE.MathUtils.clamp(d * f, controls.minDistance, controls.maxDistance) / d;
    camera.position.sub(c).multiplyScalar(f).add(c);
    controls.target.sub(c).multiplyScalar(f).add(c);
  };
  // inclinar: cambia el ángulo con la vertical (dp > 0 = hacia el horizonte)
  const _esf = new THREE.Spherical();
  const inclinarBy = (dp) => {
    const off = camera.position.clone().sub(controls.target);
    _esf.setFromVector3(off);
    _esf.phi = THREE.MathUtils.clamp(_esf.phi + dp, 0.08, controls.maxPolarAngle);
    camera.position.copy(controls.target).add(off.setFromSpherical(_esf));
    camera.lookAt(controls.target);
  };
  const panBy = (dx, dy) => {
    const dist = camera.position.distanceTo(controls.target);
    const k = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / (cv.clientHeight || 1);
    const rgt = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0); rgt.y = 0; rgt.normalize();
    const fw = camera.getWorldDirection(new THREE.Vector3()); fw.y = 0; fw.normalize();
    const mv = rgt.multiplyScalar(-dx * k).addScaledVector(fw, dy * k * 1.4);
    mover(mv.x, mv.z);
  };
  const zoomBy = (f) => {
    if (followMode === "fpv") { if (f > 1) { g2.out = (g2.out || 1) * f; if (g2.out > 1.18) setFollow(follow, "tps"); } return; }
    const off = camera.position.clone().sub(controls.target), d = off.length();
    if (followMode === "tps" && f < 1 && d <= controls.minDistance + 0.4) { setFollow(follow, "fpv"); return; }
    const nd = THREE.MathUtils.clamp(d * f, controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).addScaledVector(off, nd / d);
  };
  // el usuario toma la cámara: deja de seguir al seleccionado y se cancelan inercia y vuelos
  const tomarCamara = () => { stopAuto(); seguirSel = false; inercia = irA = null; zoomTo = null; };
  const onCtrlStart = () => { if (!followMode) tomarCamara(); }; // ratón con OrbitControls
  controls.addEventListener("start", onCtrlStart);
  const look = (dx, dy, k = 1) => {
    yaw -= dx * 0.0055 * k;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.0048 * k, FPV_PITCH_DOWN, PITCH_UP);
  };
  function endJoy() {
    joyId = null; input.jx = input.jy = 0; input.run = false;
    ui.knob.style.transform = ""; ui.joy.classList.remove("active"); ui.joy.style.left = ""; ui.joy.style.top = "";
  }
  // Tocar a un residente (toque corto, sin arrastre): el más cercano al dedo en pantalla
  const pickAt = (x, y) => {
    const rect = cv.getBoundingClientRect(), v = new THREE.Vector3();
    let best = null, bestD = 46; // radio de toque en px
    for (const w of walkers) {
      if (!w.root.visible) continue;
      v.copy(w.root.position); v.y += 1.3; v.project(camera);
      if (v.z > 1) continue;
      const sx = rect.left + (v.x + 1) / 2 * rect.width, sy = rect.top + (1 - v.y) / 2 * rect.height;
      const d = Math.hypot(sx - x, sy - y);
      if (d < bestD) { bestD = d; best = w; }
    }
    return best;
  };
  const onDown = (e) => {
    if (followMode === "recorrido") {
      if (e.pointerType === "mouse") {
        if (cv.requestPointerLock && document.pointerLockElement !== cv) cv.requestPointerLock()?.catch?.(() => {});
        lookId = e.pointerId; lookLast = { x: e.clientX, y: e.clientY };
        return;
      }
      const rect = cv.getBoundingClientRect();
      if (joyId === null && e.clientX - rect.left < rect.width * 0.45) {
        joyId = e.pointerId; joyO = { x: e.clientX, y: e.clientY };
        ui.joy.classList.add("active");
        ui.joy.style.left = e.clientX - rect.left + "px"; ui.joy.style.top = e.clientY - rect.top + "px";
      } else if (lookId === null) { lookId = e.pointerId; lookLast = { x: e.clientX, y: e.clientY }; }
      cv.setPointerCapture?.(e.pointerId);
      return;
    }
    tap = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (e.pointerType === "touch") pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const r = read2(); g2 = { start: r, last: r, mode: null }; lookDrag = agarre = null; tomarCamara(); tap = null; }
    else {
      lookDrag = followMode === "fpv" ? { x: e.clientX, y: e.clientY } : null;
      inercia = null;
      agarre = !followMode && e.pointerType === "touch" && pts.size === 1
        ? { p: sueloEn(e.clientX, e.clientY), x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vz: 0 } : null;
    }
  };
  const onMove = (e) => {
    if (followMode === "recorrido") {
      if (e.pointerId === joyId) {
        let dx = e.clientX - joyO.x, dy = e.clientY - joyO.y;
        const d = Math.hypot(dx, dy);
        if (d > JR) { dx *= JR / d; dy *= JR / d; }
        ui.knob.style.transform = `translate(${dx}px, ${dy}px)`;
        const m = Math.min(1, d / JR);
        input.jx = m < 0.12 ? 0 : dx / JR; input.jy = m < 0.12 ? 0 : -dy / JR;
        input.run = m > 0.8; // empujar el joystick hasta el borde = correr
      } else if (e.pointerId === lookId && document.pointerLockElement !== cv) {
        look(e.clientX - lookLast.x, e.clientY - lookLast.y, e.pointerType === "mouse" ? 0.8 : 1.15);
        lookLast = { x: e.clientX, y: e.clientY };
      }
      return;
    }
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (lookDrag && followMode === "fpv" && pts.size < 2) {
      lookYaw -= (e.clientX - lookDrag.x) * 0.006;
      lookPitch = THREE.MathUtils.clamp(lookPitch - (e.clientY - lookDrag.y) * 0.005, FPV_PITCH_DOWN, 0.6); // arrastrar hacia arriba = mirar arriba
      lookDrag = { x: e.clientX, y: e.clientY };
      return;
    }
    if (agarre && !followMode && pts.size === 1 && pts.has(e.pointerId)) { // 1 dedo: arrastrar el suelo
      if (e.clientX === agarre.x && e.clientY === agarre.y) return;
      if (Math.hypot(e.clientX - (tap?.x ?? 0), e.clientY - (tap?.y ?? 0)) > 4) tomarCamara();
      const ahora = performance.now(), h = agarre.p && sueloEn(e.clientX, e.clientY);
      let dx = 0, dz = 0;
      if (h) { dx = agarre.p.x - h.x; dz = agarre.p.z - h.z; mover(dx, dz); }
      else { // el dedo está sobre el cielo: desplazamiento por píxeles y se vuelve a agarrar
        const x0 = camera.position.x, z0 = camera.position.z;
        panBy(e.clientX - agarre.x, e.clientY - agarre.y);
        dx = camera.position.x - x0; dz = camera.position.z - z0;
        agarre.p = sueloEn(e.clientX, e.clientY);
      }
      const dts = Math.max(1, ahora - agarre.t) / 1000, a = 0.6; // velocidad suavizada para la inercia
      agarre.vx = agarre.vx * (1 - a) + dx / dts * a; agarre.vz = agarre.vz * (1 - a) + dz / dts * a;
      agarre.x = e.clientX; agarre.y = e.clientY; agarre.t = ahora;
      return;
    }
    if (pts.size !== 2 || !g2) return;
    const cur = read2(), last = g2.last;
    if (!g2.mode) {
      // inclinar = los dos dedos van juntos hacia arriba o abajo; si no, se mueve el mapa (acercar + girar + desplazar)
      const [a0, b0] = g2.start.p, [a1, b1] = cur.p;
      const ax = a1.x - a0.x, ay = a1.y - a0.y, bx = b1.x - b0.x, by = b1.y - b0.y;
      if (Math.max(Math.hypot(ax, ay), Math.hypot(bx, by)) > 10) {
        const vert = Math.sign(ay) === Math.sign(by) && Math.abs(ay) > 1.5 * Math.abs(ax) && Math.abs(by) > 1.5 * Math.abs(bx);
        const sep = Math.abs(cur.d - g2.start.d) < 0.5 * Math.min(Math.abs(ay), Math.abs(by));
        g2.mode = vert && sep ? "inclinar" : "mover";
      }
      if (!g2.mode) return; // aún sin decidir: no se toca el último punto, para no perder el movimiento inicial
    }
    if (g2.mode === "inclinar") { if (followMode !== "fpv") inclinarBy(-(cur.y - last.y) * 0.006); }
    else if (followMode === "fpv") zoomBy(last.d / cur.d);
    else if (followMode === "tps") { rotarBy(difAng(cur.a, last.a)); zoomBy(last.d / cur.d); }
    else {
      const c = sueloEn(last.x, last.y);
      if (c) {
        escalarHacia(last.d / cur.d, c);
        rotarBy(difAng(cur.a, last.a), c);
        camera.lookAt(controls.target);
        const h = sueloEn(cur.x, cur.y);
        if (h) mover(c.x - h.x, c.z - h.z);
      } else { zoomBy(last.d / cur.d); rotarBy(difAng(cur.a, last.a)); }
    }
    g2.last = cur;
  };
  const onUp = (e) => {
    if (followMode === "recorrido") {
      if (e.pointerId === joyId) endJoy();
      if (e.pointerId === lookId) lookId = null;
      return;
    }
    // al soltar el último dedo tras arrastrar, el mapa sigue deslizándose (si el dedo aún se movía)
    if (agarre && pts.has(e.pointerId) && pts.size === 1 && performance.now() - agarre.t < 80 && Math.hypot(agarre.vx, agarre.vz) > 1)
      inercia = { vx: agarre.vx, vz: agarre.vz };
    pts.delete(e.pointerId); if (pts.size < 2) g2 = null; if (!pts.size) lookDrag = agarre = null;
    if (e.type === "pointerup" && tap && !followMode) {
      const ahora = performance.now();
      const moved = Math.hypot(e.clientX - tap.x, e.clientY - tap.y), dt = ahora - tap.t;
      if (moved <= 8 && dt <= 450) {
        const w = pickAt(e.clientX, e.clientY);
        if (w) soc.tocado(w, camera.position); // se gira y reacciona; luego sigue con lo suyo
        ev.onToque(w ? byWalker.get(w) : null);
        // doble toque en el suelo: acercar hacia ese punto
        if (!w && ultToque && ahora - ultToque.t < 320 && Math.hypot(e.clientX - ultToque.x, e.clientY - ultToque.y) < 30) {
          const c = sueloEn(e.clientX, e.clientY);
          if (c) {
            tomarCamara();
            const d = camera.position.distanceTo(controls.target), f = Math.max(controls.minDistance, d * 0.5) / d;
            irA = { x: (c.x - controls.target.x) * (1 - f), z: (c.z - controls.target.z) * (1 - f) };
            zoomTo = d * f;
          }
          ultToque = null;
        } else ultToque = { x: e.clientX, y: e.clientY, t: ahora };
      }
    }
    tap = null;
  };
  const onWheel = (e) => {
    if (followMode === "fpv" && e.deltaY > 0) setFollow(follow, "tps");
    else if (followMode === "tps" && e.deltaY < 0 && camera.position.distanceTo(controls.target) <= controls.minDistance + 0.6) setFollow(follow, "fpv");
  };
  const onMouse = (e) => { if (followMode === "recorrido" && document.pointerLockElement === cv) look(e.movementX, e.movementY, 0.6); };
  const typing = () => document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
  const onKey = (e) => {
    if (followMode !== "recorrido" || typing() || e.repeat) return;
    keys.add(e.code);
    if (e.code === "KeyF") toggleFly();
    if (e.code === "KeyV") toggleView();
    if (e.code === "KeyR") otroPersonaje();
    if (e.code === "Space") e.preventDefault();
  };
  const onKeyUp = (e) => keys.delete(e.code);
  const onBlur = () => keys.clear();
  const noMenu = (e) => e.preventDefault();
  cv.addEventListener("pointerdown", onDown);
  cv.addEventListener("pointermove", onMove);
  cv.addEventListener("pointerup", onUp);
  cv.addEventListener("pointercancel", onUp);
  cv.addEventListener("wheel", onWheel, { passive: true });
  cv.addEventListener("contextmenu", noMenu);
  document.addEventListener("mousemove", onMouse);
  addEventListener("keydown", onKey);
  addEventListener("keyup", onKeyUp);
  addEventListener("blur", onBlur);

  // ── Tamaño ──
  let lastW = 0, lastH = 0;
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h || (w === lastW && h === lastH)) return; // oculto o sin cambios: no se rehace el lienzo
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // ── Bucle ──
  const clock = new THREE.Clock();
  const loop = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    crowd.budget = 3;
    for (const w of walkers) w.update(dt, walkers);
    soc.update(dt);
    if (followMode === "recorrido") {
      updatePlayer(dt);
      for (const w of walkers) w.root.visible = !w.oculto;
      renderer.render(scene, camera);
      return;
    }
    // La cámara sigue con suavidad al seleccionado
    if (sel && seguirSel && !followMode) {
      const p = sel.root.position, k = Math.min(1, dt * 2.5);
      const dx = (p.x - controls.target.x) * k, dz = (p.z - controls.target.z) * k;
      controls.target.x += dx; controls.target.z += dz; camera.position.x += dx; camera.position.z += dz;
    }
    // Inercia del arrastre y vuelo del doble toque
    if (!followMode && inercia) {
      mover(inercia.vx * dt, inercia.vz * dt);
      const fr = Math.exp(-dt * 3.5); inercia.vx *= fr; inercia.vz *= fr;
      if (Math.hypot(inercia.vx, inercia.vz) < 0.5) inercia = null;
    }
    if (!followMode && irA) {
      const k = Math.min(1, dt * 3);
      mover(irA.x * k, irA.z * k); irA.x *= 1 - k; irA.z *= 1 - k;
      if (Math.hypot(irA.x, irA.z) < 0.05) irA = null;
    }
    // Límite suave: el punto de mira no sale de la casa (vuelve frenando, cámara y mira a la vez)
    if (!followMode) {
      const tx = controls.target.x, tz = controls.target.z;
      const PM = 90; // margen fuera de la casa hasta donde se puede desplazar
      const cx = THREE.MathUtils.clamp(tx, -world.halfX - PM, world.halfX + PM), cz = THREE.MathUtils.clamp(tz, -world.halfZ - PM, world.halfZ + PM);
      if (cx !== tx || cz !== tz) {
        const k = 1 - Math.exp(-dt * 5), dx = (cx - tx) * k, dz = (cz - tz) * k;
        controls.target.x += dx; controls.target.z += dz;
        camera.position.x += dx; camera.position.z += dz;
      }
      // suelo bajo la mira: el del piso cortado o, con la casa completa, el más bajo
      let floorY = 0;
      if (cutLevel) floorY = (world.floors[cutLevel - 1].q - world.ground) * world.unit;
      else { const tn = world.nodeAt(controls.target.x, -1e4, controls.target.z); floorY = tn >= 0 ? Math.max(0, world.ny(tn)) : 0; }
      controls.target.y += (THREE.MathUtils.clamp(controls.target.y, floorY + 0.5, floorY + 6) - controls.target.y) * Math.min(1, dt * 5);
    }
    if (followMode === "fpv") {
      for (const w of walkers) w.root.visible = !w.oculto;
      headWorld(follow.root, follow.model, headW);
      // Mientras el dedo mueve la cámara, los giros del residente al caminar no la arrastran
      if (lookDrag && fpvHeading !== null) { const d = follow.heading - fpvHeading; lookYaw -= Math.atan2(Math.sin(d), Math.cos(d)); }
      fpvHeading = follow.heading;
      const y = follow.heading + lookYaw;
      fwdV.set(-Math.sin(y), 0, -Math.cos(y));
      // dentro de la cabeza, un poco hacia atrás; la cabeza se encoge hasta desaparecer para no verle la nuca
      hideHead(follow.model);
      lookV.copy(headW).addScaledVector(fwdV, -0.28); lookV.y += 0.08;
      if (Number.isNaN(camPos.x)) camPos.copy(lookV); else camPos.lerp(lookV, Math.min(1, dt * 18));
      camera.position.copy(camPos);
      lookV.copy(camPos).addScaledVector(fwdV, Math.cos(lookPitch) * 10); lookV.y += Math.sin(lookPitch) * 10;
      camera.lookAt(lookV);
      renderer.render(scene, camera);
      return;
    }
    if (followMode === "tps") { // la mira sigue de cerca al residente (la cámara se traslada con ella)
      const p = follow.root.position, k = Math.min(1, dt * 6);
      const dx = (p.x - controls.target.x) * k, dy = (p.y + 1.5 - controls.target.y) * k, dz = (p.z - controls.target.z) * k;
      controls.target.x += dx; controls.target.y += dy; controls.target.z += dz;
      camera.position.x += dx; camera.position.y += dy; camera.position.z += dz;
    }
    if (zoomTo) {
      const off = camera.position.clone().sub(controls.target), d = off.length();
      const nd = d + (zoomTo - d) * Math.min(1, dt * 3);
      camera.position.copy(controls.target).addScaledVector(off, nd / d);
      if (Math.abs(nd - zoomTo) < 0.5) zoomTo = null;
    }
    controls.update();
    const cy = cutLevel ? world.cutY(cutLevel - 1) - 0.4 : Infinity;
    for (const w of walkers) w.root.visible = !w.oculto && w.root.position.y < cy;
    renderer.render(scene, camera);
  };

  // Pausa cuando la página no se ve o la app pasa a segundo plano (ahorra batería)
  let visible = false, disposed = false;
  const run = () => { clock.getDelta(); renderer.setAnimationLoop(visible && !document.hidden && !disposed ? loop : null); };
  const onVis = () => run();
  document.addEventListener("visibilitychange", onVis);
  const onLost = (e) => { e.preventDefault(); renderer.setAnimationLoop(null); ev.onPerdido(); };
  cv.addEventListener("webglcontextlost", onLost);

  function seleccionar(r) {
    const w = r ? walkerOf.get(r) : null;
    ring.removeFromParent();
    const nuevo = w && w !== sel;
    sel = w || null;
    if (sel) sel.root.add(ring);
    if (nuevo) soc.seleccionado(sel); // sus amigos saludan; sus rivales hacen un gesto
  }
  function otroPersonaje() {
    if (!player) return;
    const quien = newCharacter();
    ev.onAviso(quien ? `Eres ${quien}` : "Nuevo personaje");
  }

  host.appendChild(cv);
  resize();
  renderer.compile(scene, camera); // sombreadores compilados ya: sin tirón en el primer fotograma
  progreso(1);
  emit();

  return {
    residentes,
    pause() { visible = false; endJoy(); keys.clear(); run(); },
    resume() { visible = true; resize(); run(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      if (player) endRecorrido();
      ro.disconnect();
      cv.removeEventListener("pointerdown", onDown); cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerup", onUp); cv.removeEventListener("pointercancel", onUp);
      cv.removeEventListener("wheel", onWheel); cv.removeEventListener("contextmenu", noMenu);
      cv.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("mousemove", onMouse);
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("keydown", onKey); removeEventListener("keyup", onKeyUp); removeEventListener("blur", onBlur);
      controls.removeEventListener("start", stopAuto); controls.removeEventListener("start", onCtrlStart);
      soc.dispose();
      ring.geometry.dispose(); ring.material.dispose();
      disposeAll();
      renderer.forceContextLoss();
      cv.remove();
    },
    seleccionar,
    enfocar(r) {
      const w = walkerOf.get(r);
      if (!w) return;
      if (followMode) setFollow(null);
      seleccionar(r);
      seguirSel = true;
      zoomTo = 45; stopAuto();
      if (world.indoorN(w.node)) setCutLevel(levelOf(w)); // dentro de la casa → cortada en su piso
    },
    siguientePiso() {
      // cada toque baja al siguiente piso; tras el último, la casa completa y vuelve a empezar
      const k = (cutLevel + 1) % (world.floors.length + 1);
      setCutLevel(k);
      return this.nombrePiso(k);
    },
    nombrePiso: (k) => (k ? world.floors[k - 1]?.name || `Piso ${k}` : "Casa completa"),
    seguir(r) {
      if (followMode === "recorrido") return;
      const w = r ? walkerOf.get(r) : null;
      seleccionar(null);
      setFollow(w || null, "fpv");
    },
    lugar: (r) => { const w = walkerOf.get(r); return w ? whereIs(w) : ""; },
    foto: (r) => { const w = walkerOf.get(r); return w ? snapshot(w) : ""; },
    recorrido(on) { if (on && !player) startRecorrido(); else if (!on && player) endRecorrido(); },
    dado: otroPersonaje,
    cambiarCamara: toggleView,
    volar: toggleFly,
    boton(k, on) { input[k] = on; },
    actividad: (r) => soc.describir(walkerOf.get(r)),
    reunir: (r, tipo) => soc.reunir(walkerOf.get(r), tipo),
    ensena: (r) => {
      const w = walkerOf.get(r);
      if (!w || w.idx < 0) return false;
      if (w.car.ensenar >= 0.45) return true;
      for (let j = 0; j < soc.grafo.n; j++) if (soc.grafo.lazo(w.idx, j) === Lazo.Ensena) return true;
      return false;
    },
  };
}
