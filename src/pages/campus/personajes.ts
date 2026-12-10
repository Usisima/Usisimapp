// @ts-nocheck
// Personajes del campus (traído de Ukishima99, www/js/campus.js): animaciones con cola y fundido y los
// residentes que pasean, se sientan y duermen por la casa. Quién charla con quién, las clases, las
// comidas y las discusiones las decide la vida social (social.ts), que llega por `crowd.social`.
// Los residentes son los matemáticos de UsisiMath (su `state` de hearthling viene en matematicos.json)
// y cada uno tiene su carácter (caracter.ts): cuánto pasea, cómo respira, qué gestos le salen.
import * as THREE from "three";
import * as H from "./hearthling";
import { B } from "./terreno";
import { caracterDe } from "./caracter";

export const CHAR_SCALE = 0.075; // hearthling (≈33 vóxeles de alto) → ≈2.5 unidades
const WALK_SPEED = 1.35, RUN_SPEED = 3.2;
const PERSONAL_SPACE = 2.2;     // distancia mínima entre destinos de personajes distintos
const RIVAL_AVOID = 9;          // no elige destinos ni asientos a menos de esto de un rival
const TAG_Y = 3.1; // altura del nombre sobre la cabeza
const SEATED_TURN = 0.6;        // sentado, cuánto puede girarse para mirar al vecino (rad)

const IDLE_ANIMS = [
  "idle_breathe", "idle_look_around", "idle_sway", "idle_count", "yawn", "whistle", "emote_watch",
  "emote_wave", "emote_dance_handsup", "emote_dance_shuffle", "emote_dance_themonkey", "emote_laugh",
  "emote_applaud", "emote_fistpump", "emote_proud", "emote_foottap", "emote_delighted", "emote_count",
  "emote_browwipe", "emote_complete", "emote_readiness", "emote_reservation", "emote_toolinspection", "emote_watch_upward",
  "emote_watch_pet", "fiddle", "idle_warm_hands", "hand_rub (Frostfeast)", "emote_shout", "promote",
];
// Gestos sueltos que van con cada temple (se suman a los favoritos de su carácter)
const TEMPLE_GESTOS = {
  alegre: ["emote_laugh", "emote_delighted", "whistle", "emote_dance_shuffle", "emote_applaud"],
  serio: ["idle_count", "emote_watch", "emote_toolinspection", "idle_look_around", "emote_count"],
  timido: ["idle_look_around", "fiddle", "emote_reservation", "idle_sway"],
  excentrico: ["emote_dance_themonkey", "emote_watch_upward", "emote_confetti", "whistle", "emote_watch_pet"],
  grunon: ["emote_foottap", "emote_reservation", "idle_breathe", "talk_no_think"],
  apasionado: ["emote_fistpump", "emote_shout", "emote_proud", "promote", "emote_count"],
};
// Respiración de base según el temple (si no está en el pack, idle_breathe)
const TEMPLE_BASE = { alegre: "happy_idle_breathe", excentrico: "idle_sway" };
const SIT_ANIMS = ["sitting_idle", "sitting_drink", "sitting_eat"]; // tras sentarse en el suelo
// Asientos marcados en el editor del campus (casa.json → asientos): sentarse en una silla
export const CHAIR_ANIMS = ["sitting_on_chair_idle", "sitting_on_chair_idle", "sitting_on_chair_eat", "sitting_on_chair_drink"];
const SEAT_CHANCE = 0.3;   // probabilidad de ir a sentarse al elegir destino (si hay un asiento libre cerca)
const SEAT_MOVE = 0.6;     // segundos para pasar de la casilla de enfrente al asiento (y de vuelta)
const rnd = (a, b) => a + Math.random() * (b - a);
export const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Lo que comparte el grupo en cada fotograma: cuántos caminos se pueden calcular (lo repone el bucle
// del campus) y la vida social (social.ts), que decide qué hacer al llegar a un sitio
export const crowd = { budget: 0, social: null };

// ───────────── Animaciones con cola y fundido ─────────────
// Gestos (no en bucle): nunca se cortan; lo siguiente espera en cola a que terminen.
// Bases en bucle (respirar, escuchar, caminar): pueden dar paso a lo siguiente en cualquier momento.
// Todo cambio se funde suavemente durante FADE segundos.
const FADE = 0.3;
export const smooth = (x) => x * x * (3 - 2 * x);

export class AnimPlayer {
  constructor(model, base) { this.model = model; this.base = base; this.cur = null; this.prev = null; this.fade = 1; this.queue = []; }
  dur(item) { return Math.max(item.A?.duration || 0, 1 / H.FPS); }
  // ¿Hay un gesto en curso o pendiente?
  get busy() { return (this.cur && !this.cur.loop && this.cur.t < this.dur(this.cur)) || this.queue.length > 0; }
  play(A, { loop = false } = {}) {
    if (!A) return;
    const item = { A, t: 0, loop };
    if (!this.cur || (this.cur.loop && !this.queue.length)) this.switchTo(item);
    else this.queue.push(item);
  }
  // Cambio inmediato con fundido (solo para empezar/terminar de caminar, nunca sobre un gesto)
  force(A, { loop = true } = {}) { this.queue.length = 0; this.switchTo({ A, t: 0, loop }); }
  // Cambia la respiración de base; si ahora mismo está respirando la de antes, pasa a la nueva con fundido
  setBase(A) {
    if (!A || A === this.base) return;
    const old = this.base;
    this.base = A;
    if (this.cur?.loop && this.cur.A === old && !this.queue.length) this.switchTo({ A, t: 0, loop: true });
  }
  switchTo(item) { this.prev = this.cur; this.cur = item; this.fade = this.prev ? 0 : 1; }
  update(dt) {
    if (this.prev && this.fade < 1) { this.fade = Math.min(1, this.fade + dt / FADE); this.prev.t += dt; }
    const c = this.cur;
    if (!c) { if (this.base) this.switchTo({ A: this.base, t: 0, loop: true }); return; }
    c.t += dt;
    const d = this.dur(c);
    if (c.t >= d) {
      if (this.queue.length) this.switchTo(this.queue.shift());
      else if (c.loop) c.t %= d;
      else if (this.base) this.switchTo({ A: this.base, t: 0, loop: true }); // al acabar un gesto vuelve a respirar
      else c.t = d;
    } else if (c.loop && this.queue.length) this.switchTo(this.queue.shift());
  }
  time(item) { const d = this.dur(item); return item.loop ? item.t % d : Math.min(item.t, d - 1e-3); }
  pose() {
    const c = this.cur, p = this.prev;
    if (!c) return;
    if (p && this.fade < 1) H.poseCharacterBlend(this.model, p.A, this.time(p), c.A, this.time(c), smooth(this.fade));
    else H.poseCharacter(this.model, c.A, this.time(c));
  }
}

// ───────────── Personajes ─────────────
export class Walker {
  constructor(scene, world, pf, walkers = [], spec = null) {
    this.scene = scene; this.world = world; this.pf = pf;
    this.spec = spec;              // matemático residente (siempre el mismo aspecto) o null = visitante aleatorio
    this.name = spec?.name || null;
    this.car = caracterDe(spec?.id);
    this.idx = -1;                 // índice en el grafo social (lo pone social.ts)
    this.rivales = [];             // walkers rivales (lo pone social.ts): se evitan
    this.act = null;               // actividad social en curso (charla, clase, comida…)
    this.animo = 0; this.animoT = 0; // −1 molesto/triste … +1 contento; vuelve a 0 con el tiempo
    this.mirarP = new THREE.Vector3(); this.mirarT = 0; // mirar algo un rato (gana a lo demás)
    this.oculto = false;           // lo está usando el jugador en el recorrido
    this.toques = [];              // instantes de los últimos toques del usuario
    this.paso = 0.82 + 0.36 * this.car.energia; // ritmo al caminar
    this.root = new THREE.Group();
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02;
    this.root.add(shadow); this.shadow = shadow;
    scene.add(this.root);
    this.regenerate();
    if (this.name) { // nombre flotando sobre la cabeza
      const tag = makeNameTag(this.name);
      tag.position.y = TAG_Y;
      this.root.add(tag);
      this.tag = tag;
    }
    const t = this.randomTarget(walkers);
    this.node = t;                                                   // superficie (nodo) donde está parado
    this.root.position.set(world.nx(t), world.ny(t), world.nz(t));
    this.goal = new THREE.Vector3(world.nx(t), world.ny(t), world.nz(t));
    this.heading = Math.random() * Math.PI * 2;
    this.cooldown = rnd(0, 4);
    this.placed = true;
    this.idle(rnd(0.5, 3));
  }
  regenerate() {
    if (this.model) { H.disposeCharacter(this.model); this.root.remove(this.model); }
    this.state = this.spec ? JSON.parse(JSON.stringify(this.spec.state)) : H.randomState({ hatChance: 0.2 });
    this.model = H.buildCharacter(this.state);
    this.model.scale.setScalar(CHAR_SCALE);
    this.root.add(this.model);
    this.sex = this.state.sex;
    this.walkAnim = H.getAnim(this.sex, "walk");
    this.runAnim = H.getAnim(this.sex, "run") || this.walkAnim;
    this.calmBase = H.getAnim(this.sex, "idle_breathe");
    this.templeBase = H.getAnim(this.sex, TEMPLE_BASE[this.car.temple]) || this.calmBase;
    this.happyBase = H.getAnim(this.sex, "happy_idle_breathe") || this.templeBase;
    this.sadBase = H.getAnim(this.sex, "sad_idle_breathe") || this.calmBase;
    this.base = this.templeBase;
    this.idlePool = IDLE_ANIMS.map((n) => H.getAnim(this.sex, n)).filter(Boolean);
    // sus gestos: los favoritos del carácter y los de su temple (solo los que hay en el pack)
    this.gestoPool = [...this.car.gestos, ...(TEMPLE_GESTOS[this.car.temple] || [])].map((n) => H.getAnim(this.sex, n)).filter(Boolean);
    const prev = this.player;
    this.player = new AnimPlayer(this.model, this.base);
    if (prev?.cur) this.player.force(prev.cur.A, { loop: prev.cur.loop });
  }
  anim(name) { return H.getAnim(this.sex, name); }
  // Una animación al azar de la lista, solo entre las que existen para este personaje
  pick(names) { return pickOne(names.map((n) => this.anim(n)).filter(Boolean)) || null; }
  // Toca una de la lista (gesto: no corta lo que esté haciendo, va en cola)
  gesto(names) { const A = this.pick(names); if (A) this.player.play(A); return !!A; }
  // Ánimo: cambia la respiración de base (contento, molesto o la de su temple) y se pasa con el tiempo
  setAnimo(v, secs = 25) { this.animo = v; this.animoT = secs; this.updateBase(); }
  updateBase() {
    const A = this.animo <= -0.3 ? this.sadBase : this.animo >= 0.5 ? this.happyBase : this.templeBase;
    this.base = A; this.player.setBase(A);
  }
  // Mirar un punto (o a alguien) unos segundos: gana a donde lo haga mirar su actividad
  mirar(p, secs = 2) { this.mirarP.set(p.x, p.y, p.z); this.mirarT = secs; }
  get sentado() { return this.mode === "seating" || this.mode === "seated" || this.mode === "unseating" || this.mode === "sit"; }
  get libre() { return !this.oculto && !this.act && this.mode === "idle" && this.cooldown <= 0; }

  // Destino transitable y con espacio: lejos de la posición y del destino de los demás
  // Casi siempre una habitación de la casa; paseos cortos en el mismo piso y, de vez en cuando, a otro piso
  pickTarget() {
    const T = this.world, me = this.root.position;
    const pool = Math.random() < 0.88 || !T.outside.length ? T.rooms : T.outside;
    const reach = 25 + 30 * this.car.energia; // los enérgicos pasean más lejos
    for (let k = 0; k < 40; k++) {
      const t = pickOne(pool);
      if (!this.placed || Math.random() < 0.05) return t;                         // a veces cambia de piso o de ala
      if (Math.hypot(T.nx(t) - me.x, T.nz(t) - me.z) < reach && Math.abs(T.ny(t) - me.y) < 3) return t;
    }
    return pickOne(pool);
  }
  // ¿Hay un rival (o algo que evitar) cerca de (x, z)?
  nearRival(x, z) {
    for (const r of this.rivales) {
      const p = r.root.position;
      if (Math.hypot(p.x - x, p.z - z) < RIVAL_AVOID) return true;
      if (r.goal && Math.hypot(r.goal.x - x, r.goal.z - z) < RIVAL_AVOID) return true;
    }
    return !!(this.evitar && this.evitar.t > 0 && Math.hypot(this.evitar.x - x, this.evitar.z - z) < RIVAL_AVOID);
  }
  randomTarget(walkers = []) {
    const T = this.world;
    let best = null, bestD = -1;
    for (let k = 0; k < 25; k++) {
      const t = this.pickTarget();
      const x = T.nx(t), z = T.nz(t);
      if (k < 20 && this.nearRival(x, z)) continue; // los rivales se evitan
      let d = Infinity;
      for (const w of walkers) {
        if (w === this) continue;
        d = Math.min(d, Math.hypot(w.root.position.x - x, w.root.position.z - z));
        if (w.goal) d = Math.min(d, Math.hypot(w.goal.x - x, w.goal.z - z));
      }
      if (d >= PERSONAL_SPACE * 1.5) return t;
      if (d > bestD) { bestD = d; best = t; }
    }
    return best || this.pickTarget();
  }
  cell() { return this.node; }
  // Si quedó en una superficie sin salida (encima de una losa, junto a un muro), salta a la buena más cercana del mismo piso
  unstick() {
    const T = this.world, p = this.root.position;
    if (T.reach(this.node)) return;
    const i0 = T.toI(p.x), j0 = T.toJ(p.z), h = p.y / T.unit + T.ground;
    for (let r = 0; r <= 8; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      const n = T.near(i0 + a, j0 + b, h, 6 * T.q);
      if (T.reach(n)) { p.x = T.nx(n); p.z = T.nz(n); this.node = n; return; }
    }
  }

  // Reposo: respira y encadena 1–2 gestos (los suyos más a menudo; cada uno termina antes del siguiente)
  idle(seconds, quiet = false) {
    this.leaveSeat();
    this.mode = "idle";
    this.t = 0;
    const e = this.car.energia;
    this.until = seconds ?? rnd(2.5, 6) * (1.45 - 0.8 * e); // los tranquilos se quedan más rato quietos
    if (this.player.cur?.A === this.walkAnim || this.player.cur?.A === this.runAnim) this.player.force(this.base);
    // A veces se sienta un rato en el suelo (los de poca energía, más)
    const sit = !quiet && Math.random() < 0.06 + 0.08 * (1 - e) && this.anim("sit_on_ground") && this.pick(SIT_ANIMS);
    if (sit) {
      this.mode = "sit"; this.until = rnd(7, 15);
      this.player.play(this.anim("sit_on_ground"));
      this.player.play(sit, { loop: true });
      return;
    }
    if (!quiet && Math.random() < 0.55 + 0.4 * e) {
      const n = Math.random() < 0.65 ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const pool = this.gestoPool.length && Math.random() < 0.55 ? this.gestoPool : this.idlePool;
        this.player.play(pickOne(pool));
      }
    }
  }
  goSomewhere(walkers) {
    // Calcular caminos cuesta: solo unos pocos residentes por fotograma; los demás esperan su turno
    if (crowd.budget <= 0) return;
    if (Math.random() < SEAT_CHANCE * (1.3 - 0.6 * this.car.energia) && this.goSit()) return;
    for (let tries = 0; tries < 3 && crowd.budget > 0; tries++) {
      crowd.budget--;
      const goal = this.randomTarget(walkers);
      if (this.walkTo(goal, Math.random() < 0.05 + 0.12 * this.car.energia)) return;
    }
    if (crowd.budget > 0) this.idle(2); // sin turno: lo vuelve a intentar en el siguiente fotograma
  }
  // Camino hasta un nodo (A*); true si ya va en camino. `exact`: punto final exacto (no el centro de la casilla)
  walkTo(goal, run = false, exact = null) {
    const T = this.world;
    this.unstick();
    let start = this.node;
    if (!T.reach(start)) start = goal; // por si quedó fuera del suelo
    const path = start === goal ? [start, goal] : this.pf.find(start, goal);
    if (!path || path.length < 2) return false;
    this.path = path.slice(1).map((n) => new THREE.Vector3(T.nx(n), T.ny(n), T.nz(n))); // centro de cada casilla: nunca apunta a un muro
    if (exact) this.path.push(new THREE.Vector3(exact.x, exact.y, exact.z));
    this.startWalking(run);
    return true;
  }
  // Ir a un asiento libre cercano (mismo piso, sin rivales al lado); true si ya va en camino
  goSit() {
    const T = this.world, me = this.root.position;
    const free = T.seats.filter((st) => !st.by && Math.abs(st.y - me.y) < 3 && Math.hypot(st.x - me.x, st.z - me.z) < 45 && !this.nearRival(st.x, st.z));
    if (!free.length || crowd.budget <= 0) return false;
    crowd.budget--;
    return this.goSitAt(pickOne(free));
  }
  goSitAt(seat) {
    const T = this.world;
    if (seat.by && seat.by !== this) return false;
    this.unstick();
    const start = T.reach(this.node) ? this.node : seat.n;
    const path = start === seat.n ? [seat.n, seat.n] : this.pf.find(start, seat.n);
    if (!path || path.length < 2) return false;
    this.leaveSeat();
    this.seat = seat; seat.by = this;
    this.path = path.slice(1).map((n) => new THREE.Vector3(T.nx(n), T.ny(n), T.nz(n)));
    this.startWalking(false);
    return true;
  }
  leaveSeat() { if (this.seat) { if (this.seat.by === this) this.seat.by = null; this.seat = null; } }
  // Levantarse de la silla (si está sentado); el resto lo hace update
  standUp() { if (this.mode === "seated") this.until = 0; }
  startWalking(run = false) {
    this.goal = this.path[this.path.length - 1];
    this.running = run;
    this.mode = "walk"; this.t = 0;
    this.player.force(run ? this.runAnim : this.walkAnim); // empezar a andar: fundido desde la pose actual
  }
  // Acudir a una actividad: va a `dest` ({x,y,z} o un asiento) en cuanto haya turno para calcular el camino
  acudir(act, dest) {
    this.act = act; this.dest = dest;
    if (this.mode === "seated") { this.until = 0; this.afterStand = "acudir"; return; }
    if (this.mode === "sleep") this.wake(false);
    if (this.mode === "sit") this.player.force(this.base);
    this.mode = "acudir"; this.t = 0;
    if (this.player.cur?.A === this.walkAnim || this.player.cur?.A === this.runAnim) this.player.force(this.base);
  }
  // Calcula el camino hacia la actividad (con turno); si no hay manera, se retira de ella
  goToDest() {
    if (crowd.budget <= 0 || this.player.busy) return; // termina su gesto antes de ponerse en marcha
    crowd.budget--;
    const T = this.world, d = this.dest, me = this.root.position;
    let ok;
    if (d.n !== undefined && d.heading !== undefined) ok = this.goSitAt(d); // un asiento
    else if (Math.hypot(d.x - me.x, d.z - me.z) < 0.35) { this.path = []; this.arrive(); return; }
    else if (this.canGo(me.x, me.z, d.x, d.z) >= 0 && Math.hypot(d.x - me.x, d.z - me.z) < 8) {
      this.path = [new THREE.Vector3(d.x, me.y, d.z)]; this.startWalking(false); ok = true;
    } else {
      const n = T.nodeAt(d.x, d.y + 0.5, d.z);
      ok = T.reach(n) && this.walkTo(n, Math.hypot(d.x - me.x, d.z - me.z) > 25, d);
    }
    if (!ok) { const a = this.act; this.act = null; a?.retirar(this); if (this.mode === "acudir") this.idle(1, true); }
  }
  // Al llegar: al asiento se sienta; a una actividad, avisa; si no, la vida social decide (charla…)
  arrive() {
    if (this.seat) { // llegó frente a su asiento: se desliza hasta él y se sienta
      this.mode = "seating"; this.t = 0;
      this.from = this.root.position.clone();
      this.player.force(this.base);
      return;
    }
    if (this.act) { this.player.force(this.base); this.mode = "act"; this.t = 0; this.act.llego(this); return; }
    if (crowd.social) crowd.social.alLlegar(this); else this.idle();
  }
  // Pararse un momento (gesto de saludo, susto) y luego seguir con lo que hacía
  pause() {
    if (this.mode !== "walk") return;
    this.mode = "react"; this.t = 0;
    this.player.force(this.base);
  }
  // Siesta de pie (de noche o los de poca energía)
  sleep(secs) {
    this.leaveSeat();
    this.mode = "sleep"; this.t = 0; this.until = secs;
    const down = this.anim("goto_sleep_from_standing"), loopA = this.anim("sleeping_while_standing");
    if (down) this.player.play(down);
    if (loopA) this.player.play(loopA, { loop: true });
  }
  wake(startled) {
    if (this.mode !== "sleep") return;
    this.player.force(this.base);
    if (startled) { this.gesto(["on_hit", "hit_stun"]); this.gesto(["talk_surprise"]); }
    else this.gesto(["yawn"]);
    this.mode = "idle"; this.t = 0; this.until = rnd(1, 3);
  }
  // Mueve solo si la nueva posición es transitable (por ejes, para deslizarse junto a obstáculos)
  // ¿Se puede pasar de (x0,z0) a (x1,z1) sin muros ni escalones altos? Devuelve la superficie de llegada (o -1)
  canGo(x0, z0, x1, z1) {
    const T = this.world;
    let cur = this.node;
    if (cur < 0) return -1;
    const steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (B * 0.4));
    let pi = T.toI(x0), pj = T.toJ(z0);
    for (let s = 1; s <= steps; s++) {
      const i = T.toI(x0 + (x1 - x0) * s / steps), j = T.toJ(z0 + (z1 - z0) * s / steps);
      if (i === pi && j === pj) continue;
      if (i !== pi && j !== pj && (T.step(cur, i, pj) < 0 || T.step(cur, pi, j) < 0)) return -1;
      cur = T.step(cur, i, j);
      if (cur < 0) return -1;
      pi = i; pj = j;
    }
    return cur;
  }
  moveTo(nx, nz) {
    const pos = this.root.position;
    let n;
    if ((n = this.canGo(pos.x, pos.z, nx, nz)) >= 0) { pos.x = nx; pos.z = nz; this.node = n; }
    else if ((n = this.canGo(pos.x, pos.z, nx, pos.z)) >= 0) { pos.x = nx; this.node = n; }
    else if ((n = this.canGo(pos.x, pos.z, pos.x, nz)) >= 0) { pos.z = nz; this.node = n; }
  }
  faceTo(p) { this.targetHeading = Math.atan2(-(p.x - this.root.position.x), -(p.z - this.root.position.z)); }

  update(dt, walkers) {
    if (this.oculto) return; // lo maneja el jugador en el recorrido
    this.t += dt;
    this.cooldown -= dt;
    if (this.evitar) this.evitar.t -= dt;
    if (this.animoT > 0 && (this.animoT -= dt) <= 0 && this.animo !== 0) { this.animo = 0; this.updateBase(); }
    if (this.mode === "walk") {
      const target = this.path[0];
      const pos = this.root.position;
      const dx = target.x - pos.x, dz = target.z - pos.z, dist = Math.hypot(dx, dz);
      const speed = (this.running ? RUN_SPEED : WALK_SPEED) * this.paso;
      if (dist < 0.12) {
        this.path.shift(); this.stuckT = 0;
        if (!this.path.length) this.arrive(walkers);
      } else {
        const step = Math.min(dist, speed * dt), ox = pos.x, oz = pos.z;
        this.moveTo(pos.x + (dx / dist) * step, pos.z + (dz / dist) * step);
        this.targetHeading = Math.atan2(-dx, -dz);
        // ¿Atorado? (casi no avanza): se salta ese punto y, si no queda camino, se recoloca y descansa
        this.stuckT = Math.hypot(pos.x - ox, pos.z - oz) < step * 0.3 ? (this.stuckT || 0) + dt : 0;
        if (this.stuckT > 0.8) {
          this.stuckT = 0; this.path.shift();
          if (!this.path.length) {
            this.unstick();
            if (this.act) this.arrive(); // llega como pueda a su actividad
            else this.idle(1, true);
          }
        }
      }
    } else if (this.mode === "react") {
      // parado un momento (saludo, susto): al terminar el gesto sigue su camino
      if (!this.player.busy && this.t > 0.3) {
        if (this.path?.length) { this.mode = "walk"; this.player.force(this.running ? this.runAnim : this.walkAnim); }
        else this.idle(rnd(0.5, 1.5), true);
      }
    } else if (this.mode === "acudir") {
      this.goToDest();
    } else if (this.mode === "seating" || this.mode === "unseating") {
      // pasar de la casilla de enfrente al asiento (o de vuelta), con el giro hacia donde mira el asiento
      const st = this.seat, k = smooth(Math.min(1, this.t / SEAT_MOVE)), pos = this.root.position;
      if (!st) { this.idle(1, true); }
      else {
        const sitting = this.mode === "seating";
        const a = sitting ? this.from : new THREE.Vector3(st.x, st.y, st.z), b = sitting ? new THREE.Vector3(st.x, st.y, st.z) : this.back;
        pos.lerpVectors(a, b, k);
        if (sitting) this.targetHeading = st.heading;
        if (this.t >= SEAT_MOVE) {
          if (sitting) {
            this.mode = "seated"; this.t = 0; this.until = this.act ? Infinity : rnd(15, 40) * (1.3 - 0.5 * this.car.energia);
            const down = this.anim("sit_on_chair"), loopA = this.pick(CHAIR_ANIMS) || this.anim("chair_idle");
            if (down) this.player.play(down);
            if (loopA) this.player.play(loopA, { loop: true });
            if (this.act) this.act.llego(this);
          } else if (this.afterStand === "acudir" && this.act) { // se levantó para ir a una actividad
            this.leaveSeat(); this.afterStand = null; this.mode = "acudir"; this.t = 0;
          } else { this.afterStand = null; this.idle(rnd(0.5, 1.5), true); }
        }
      }
    } else if (this.mode === "seated") {
      if (this.t >= this.until) { // se levanta y vuelve a la casilla de enfrente
        this.player.force(this.base);
        this.mode = "unseating"; this.t = 0;
        this.back = new THREE.Vector3(this.world.nx(this.seat.n), this.world.ny(this.seat.n), this.world.nz(this.seat.n));
        this.node = this.seat.n;
      }
    } else if (this.mode === "sit") {
      if (this.t >= this.until) { this.player.force(this.base); this.idle(rnd(0.5, 1.5), true); } // se levanta (fundido)
    } else if (this.mode === "sleep") {
      if (this.t >= this.until) this.wake(false);
    } else if (this.mode === "idle" && this.t >= this.until && !this.player.busy) {
      this.goSomewhere(walkers);                                    // solo cuando terminó su gesto
    }
    // (mode "act": lo dirige su actividad)

    // Mirar algo un rato (al usuario, a quien celebra) gana a lo demás; sentado, solo gira un poco
    if (this.mirarT > 0 && this.mode !== "walk") {
      this.mirarT -= dt;
      this.faceTo(this.mirarP);
    }
    if (this.mode === "seated" && this.seat && this.targetHeading !== undefined) {
      let d = this.targetHeading - this.seat.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.targetHeading = this.seat.heading + Math.max(-SEATED_TURN, Math.min(SEATED_TURN, d));
    }
    // Giro suave hacia donde va o mira
    if (this.targetHeading !== undefined) {
      let d = this.targetHeading - this.heading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * Math.min(1, dt * 8);
    }
    this.root.rotation.y = this.heading;
    // Sube y baja con el suelo (escalones, losas, alfombras)
    const onSeat = this.mode === "seating" || this.mode === "seated" || this.mode === "unseating";
    this.shadow.visible = !onSeat; // sentado no lleva sombra (quedaría flotando sobre el asiento)
    if (this.node >= 0 && !onSeat) this.root.position.y += (this.world.ny(this.node) - this.root.position.y) * Math.min(1, dt * 14);
    // al caminar, la animación de andar va al ritmo de sus pasos
    this.player.update(this.mode === "walk" ? dt * this.paso : dt);
    this.player.pose();
  }
  dispose() {
    this.leaveSeat(); H.disposeCharacter(this.model); this.scene.remove(this.root);
    this.shadow.geometry.dispose(); this.shadow.material.dispose();
    if (this.tag) { this.tag.material.map.dispose(); this.tag.material.dispose(); }
  }
}

// Etiqueta con el nombre de un residente (siempre mirando a la cámara)
export function makeNameTag(text, bg = "rgba(0,0,0,0.55)", h = 0.5) {
  const cv = document.createElement("canvas");
  const ctx = cv.getContext("2d");
  ctx.font = '600 40px "DM Sans", system-ui, sans-serif';
  const w = Math.ceil(ctx.measureText(text).width) + 36;
  cv.width = w; cv.height = 60;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(0, 0, w, 60, 30); ctx.fill();
  ctx.font = '600 40px "DM Sans", system-ui, sans-serif'; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, 32);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sprite.renderOrder = 10;
  sprite.scale.set((h * w) / 60, h, 1);
  return sprite;
}
