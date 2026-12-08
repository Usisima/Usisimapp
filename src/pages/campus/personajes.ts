// @ts-nocheck
// Personajes del campus (traído de Ukishima99, www/js/campus.js): animaciones con cola y fundido,
// conversaciones entre dos y los residentes que pasean, se sientan y charlan por la casa.
// Los residentes son los matemáticos de Usisima (su `state` de hearthling viene en matematicos.json).
import * as THREE from "three";
import * as H from "./hearthling";
import { B } from "./terreno";

export const CHAR_SCALE = 0.075; // hearthling (≈33 vóxeles de alto) → ≈2.5 unidades
const WALK_SPEED = 1.35, RUN_SPEED = 3.2;
const PERSONAL_SPACE = 2.2;     // distancia mínima entre destinos de personajes distintos
const TALK_DIST = 2.2;  // distancia a la que conversan
const TALK_RANGE = 7, TALK_CHANCE = 0.6; // radio para buscar con quién hablar y probabilidad

const IDLE_ANIMS = [
  "idle_breathe", "idle_look_around", "idle_sway", "idle_count", "yawn", "whistle", "emote_watch",
  "emote_wave", "emote_dance_handsup", "emote_dance_shuffle", "emote_dance_themonkey", "emote_laugh",
  "emote_applaud", "emote_fistpump", "emote_proud", "emote_foottap", "emote_delighted", "emote_count",
];
// Más gestos sueltos
IDLE_ANIMS.push("emote_browwipe", "emote_complete", "emote_readiness", "emote_reservation", "emote_toolinspection", "emote_watch_upward",
  "emote_watch_pet", "fiddle", "idle_warm_hands", "hand_rub (Frostfeast)", "idle_look_around", "emote_confetti", "emote_shout", "promote");
const SIT_ANIMS = ["sitting_idle", "sitting_drink", "sitting_eat"]; // tras sentarse en el suelo
// Asientos marcados en el editor del campus (casa.json → asientos): sentarse en una silla
const CHAIR_ANIMS = ["sitting_on_chair_idle", "sitting_on_chair_idle", "sitting_on_chair_eat", "sitting_on_chair_drink"];
const SEAT_CHANCE = 0.3;   // probabilidad de ir a sentarse al elegir destino (si hay un asiento libre cerca)
const SEAT_MOVE = 0.6;     // segundos para pasar de la casilla de enfrente al asiento (y de vuelta)
const TALK_ANIMS = ["talk_generic", "talk_question", "talk_exclamation", "talk_yes_quick", "talk_consideration", "talk_listen", "talk_idontknow"];
const rnd = (a, b) => a + Math.random() * (b - a);
export const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Lo que comparte el grupo en cada fotograma: cuántos caminos se pueden calcular (lo repone el bucle
// del campus) y las conversaciones activas
export const crowd = { budget: 0, conversations: [] };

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

// ───────────── Conversaciones: saludo → turnos (habla / escucha / reacciona) → despedida ─────────────
const GREET_ANIMS = ["emote_wave", "wave"];
const SPEAK_ANIMS = ["talk_generic", "talk_question", "talk_exclamation", "talk_consideration", "talk_idontknow", "talk_yes_think", "talk_no_think", "talk_exclamation_irritated"];
const LISTEN_ANIM = "talk_listen";
const REACT_ANIMS = ["talk_yes_quick", "talk_no_quick", "talk_surprise", "emote_laugh", "emote_delighted", "emote_applaud", "emote_concerned", "emote_relieved", "talk_idontknow", "talk_no"];

// Momentos entre dos: [gestos de uno, gestos del otro] (cada uno elige uno de su lista)
const PAIR_ACTS = [
  [["emote_dance_handsup", "emote_dance_shuffle", "emote_dance_themonkey"], ["emote_dance_handsup", "emote_dance_shuffle", "emote_dance_themonkey"]],
  [["emote_laugh"], ["emote_laugh", "emote_delighted"]],
  [["emote_toolinspection", "emote_count", "idle_count"], ["emote_applaud", "emote_delighted", "talk_surprise"]],
  [["emote_fistpump"], ["emote_fistpump", "emote_proud"]],
  [["emote_confetti"], ["emote_applaud_upward", "emote_applaud"]],
  [["talk_exclamation_irritated", "emote_anger"], ["talk_no", "emote_reservation", "talk_no_think"]],
  [["emote_cry", "despair"], ["emote_concerned", "talk_consideration"]],
  [["emote_shout"], ["talk_surprise", "cower"]],
  [["emote_watch_upward"], ["emote_watch_upward", "talk_question"]],
  [["emote_complete"], ["emote_applaud", "emote_relieved"]],
];

class Conversation {
  constructor(a, b) {
    this.a = a; this.b = b;
    a.conv = b.conv = this;
    a.mode = b.mode = "talk";
    a.waitingFor = b.waitingFor = null;
    this.turnsLeft = 3 + Math.floor(Math.random() * 5);           // 3–7 turnos
    this.speaker = Math.random() < 0.5 ? a : b;
    this.pause = 0;
    this.phase = "greet";
    for (const w of [a, b]) w.player.play(w.pick(GREET_ANIMS));
  }
  get listener() { return this.speaker === this.a ? this.b : this.a; }
  startTurn() {
    const s = this.speaker, l = this.listener;
    const n = 1 + Math.floor(Math.random() * 3);                  // 1–3 frases seguidas
    for (let k = 0; k < n; k++) s.player.play(s.pick(SPEAK_ANIMS));
    l.player.play(l.anim(LISTEN_ANIM), { loop: true });
    this.phase = "speak";
  }
  update(dt) {
    const { a, b } = this;
    a.faceTo(b.root.position); b.faceTo(a.root.position);
    if (this.pause > 0) { this.pause -= dt; return; }
    switch (this.phase) {
      case "greet":
        if (!a.player.busy && !b.player.busy) { this.pause = rnd(0.2, 0.6); this.phase = "first"; }
        break;
      case "first": this.startTurn(); break;
      case "speak":
        if (!this.speaker.player.busy) {
          const l = this.listener;
          if (Math.random() < 0.75) l.player.play(l.pick(REACT_ANIMS)); // reacción del que escuchaba
          this.speaker.player.play(this.speaker.base, { loop: true });
          this.phase = "react";
        }
        break;
      case "react":
        if (!this.listener.player.busy) {
          this.pause = rnd(0.3, 1.0);                              // silencio breve antes del siguiente turno
          if (Math.random() < 0.28) {                               // a veces, un momento juntos
            const [ga, gb] = pickOne(PAIR_ACTS), first = Math.random() < 0.5;
            const x = first ? a : b, y = first ? b : a;
            x.player.play(x.pick(ga)); y.player.play(y.pick(gb));
            this.phase = "joint";
            break;
          }
          if (--this.turnsLeft <= 0) {
            this.phase = "bye";
            for (const w of [a, b]) w.player.play(w.pick(GREET_ANIMS));
          } else { this.speaker = this.listener; this.phase = "first"; }
        }
        break;
      case "joint":
        if (!a.player.busy && !b.player.busy) { this.pause = rnd(0.3, 0.8); this.phase = --this.turnsLeft <= 0 ? "byeStart" : "first"; this.speaker = this.listener; }
        break;
      case "byeStart":
        this.phase = "bye";
        for (const w of [a, b]) w.player.play(w.pick(GREET_ANIMS));
        break;
      case "bye":
        if (!a.player.busy && !b.player.busy) this.end();
        break;
    }
  }
  end() {
    this.phase = "done";
    for (const w of [this.a, this.b]) { w.conv = null; w.idle(rnd(0.3, 1.5), true); w.cooldown = rnd(6, 12); }
  }
}

// ───────────── Personajes ─────────────
export class Walker {
  constructor(scene, world, pf, walkers = [], spec = null) {
    this.scene = scene; this.world = world; this.pf = pf;
    this.spec = spec;              // matemático residente (siempre el mismo aspecto) o null = visitante aleatorio
    this.name = spec?.name || null;
    this.root = new THREE.Group();
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02;
    this.root.add(shadow); this.shadow = shadow;
    scene.add(this.root);
    this.regenerate();
    if (this.name) { // nombre flotando sobre la cabeza
      const tag = makeNameTag(this.name);
      tag.position.y = 3.1;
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
    this.base = H.getAnim(this.sex, "idle_breathe");
    this.idlePool = IDLE_ANIMS.map((n) => H.getAnim(this.sex, n)).filter(Boolean);
    const prev = this.player;
    this.player = new AnimPlayer(this.model, this.base);
    if (prev?.cur) this.player.force(prev.cur.A, { loop: prev.cur.loop });
  }
  anim(name) { return H.getAnim(this.sex, name); }
  // Una animación al azar de la lista, solo entre las que existen para este personaje
  pick(names) { return pickOne(names.map((n) => this.anim(n)).filter(Boolean)) || null; }
  // Destino transitable y con espacio: lejos de la posición y del destino de los demás
  // Casi siempre una habitación de la casa; paseos cortos en el mismo piso y, de vez en cuando, a otro piso
  pickTarget() {
    const T = this.world, me = this.root.position;
    const pool = Math.random() < 0.88 || !T.outside.length ? T.rooms : T.outside;
    for (let k = 0; k < 40; k++) {
      const t = pickOne(pool);
      if (!this.placed || Math.random() < 0.05) return t;                         // a veces cambia de piso o de ala
      if (Math.hypot(T.nx(t) - me.x, T.nz(t) - me.z) < 45 && Math.abs(T.ny(t) - me.y) < 3) return t;
    }
    return pickOne(pool);
  }
  randomTarget(walkers = []) {
    const T = this.world;
    let best = null, bestD = -1;
    for (let k = 0; k < 25; k++) {
      const t = this.pickTarget();
      const x = T.nx(t), z = T.nz(t);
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

  // Reposo: respira y encadena 1–2 gestos al azar (cada uno termina antes del siguiente)
  idle(seconds, quiet = false) {
    this.leaveSeat();
    this.mode = "idle";
    this.waitingFor = null;
    this.t = 0;
    this.until = seconds ?? rnd(2.5, 6);
    if (this.player.cur?.A === this.walkAnim || this.player.cur?.A === this.runAnim) this.player.force(this.base);
    // A veces se sienta un rato en el suelo
    const sit = !quiet && Math.random() < 0.1 && this.anim("sit_on_ground") && this.pick(SIT_ANIMS);
    if (sit) {
      this.mode = "sit"; this.until = rnd(7, 15);
      this.player.play(this.anim("sit_on_ground"));
      this.player.play(sit, { loop: true });
      return;
    }
    if (!quiet) {
      const n = Math.random() < 0.6 ? 1 : 2;
      for (let k = 0; k < n; k++) this.player.play(pickOne(this.idlePool));
    }
  }
  goSomewhere(walkers) {
    // Calcular caminos cuesta: solo unos pocos residentes por fotograma; los demás esperan su turno
    if (crowd.budget <= 0) return;
    if (Math.random() < SEAT_CHANCE && this.goSit()) return;
    for (let tries = 0; tries < 3 && crowd.budget > 0; tries++) {
      crowd.budget--;
      const goal = this.randomTarget(walkers);
      const T = this.world;
      this.unstick();
      let start = this.node;
      if (!T.reach(start)) start = goal; // por si quedó fuera del suelo
      const path = this.pf.find(start, goal);
      if (path && path.length > 1) {
        this.path = path.slice(1).map((n) => new THREE.Vector3(T.nx(n), T.ny(n), T.nz(n))); // centro de cada casilla: nunca apunta a un muro
        this.startWalking(Math.random() < 0.12);
        return;
      }
    }
    if (crowd.budget > 0) this.idle(2); // sin turno: lo vuelve a intentar en el siguiente fotograma
  }
  // Ir a un asiento libre cercano (mismo piso); true si ya va en camino
  goSit() {
    const T = this.world, me = this.root.position;
    const free = T.seats.filter((st) => !st.by && Math.abs(st.y - me.y) < 3 && Math.hypot(st.x - me.x, st.z - me.z) < 45);
    if (!free.length || crowd.budget <= 0) return false;
    crowd.budget--;
    const seat = pickOne(free);
    this.unstick();
    const start = T.reach(this.node) ? this.node : seat.n;
    const path = start === seat.n ? [seat.n, seat.n] : this.pf.find(start, seat.n);
    if (!path || path.length < 2) return false;
    this.seat = seat; seat.by = this;
    this.path = path.slice(1).map((n) => new THREE.Vector3(T.nx(n), T.ny(n), T.nz(n)));
    this.startWalking(false);
    return true;
  }
  leaveSeat() { if (this.seat) { if (this.seat.by === this) this.seat.by = null; this.seat = null; } }
  startWalking(run = false) {
    this.goal = this.path[this.path.length - 1];
    this.running = run;
    this.mode = "walk"; this.t = 0;
    this.player.force(run ? this.runAnim : this.walkAnim); // empezar a andar: fundido desde la pose actual
  }
  // Al llegar: a veces busca a alguien quieto cerca, se acerca caminando y empieza una conversación
  arrive(walkers) {
    if (this.seat) { // llegó frente a su asiento: se desliza hasta él y se sienta
      this.mode = "seating"; this.t = 0;
      this.from = this.root.position.clone();
      this.player.force(this.base);
      return;
    }
    const me = this.root.position;
    const pending = this.pendingTalk;
    this.pendingTalk = null;
    if (pending) {
      if (pending.waitingFor === this && pending.mode === "wait") { this.player.force(this.base); crowd.conversations.push(new Conversation(this, pending)); return; }
      this.idle(); return;
    }
    const buddy = this.cooldown <= 0 && Math.random() < TALK_CHANCE && walkers.find((w) => !w.hiddenFor &&
      w !== this && w.mode === "idle" && w.cooldown <= 0 && Math.abs(w.root.position.y - me.y) < 2 && w.root.position.distanceTo(me) <= TALK_RANGE); // si está en un gesto, el saludo espera a que termine
    if (!buddy) { this.idle(); return; }
    // Punto de charla: a TALK_DIST del compañero, en la línea entre ambos
    const bp = buddy.root.position;
    let dx = me.x - bp.x, dz = me.z - bp.z;
    const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const tx = bp.x + dx * TALK_DIST, tz = bp.z + dz * TALK_DIST;
    buddy.mode = "wait"; buddy.waitingFor = this; buddy.t = 0;     // el compañero espera mirándolo
    if (d <= TALK_DIST + 0.3 || this.canGo(me.x, me.z, tx, tz) < 0) {
      this.player.force(this.base); crowd.conversations.push(new Conversation(this, buddy)); return;
    }
    this.path = [new THREE.Vector3(tx, me.y, tz)];
    this.pendingTalk = buddy;
    this.startWalking(false);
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
    this.t += dt;
    this.cooldown -= dt;
    if (this.mode === "walk") {
      const target = this.path[0];
      const pos = this.root.position;
      const dx = target.x - pos.x, dz = target.z - pos.z, dist = Math.hypot(dx, dz);
      const speed = this.running ? RUN_SPEED : WALK_SPEED;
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
          if (!this.path.length) { this.unstick(); this.pendingTalk = null; this.idle(1, true); }
        }
      }
    } else if (this.mode === "wait") {
      // Espera a quien viene a hablar; si tarda demasiado, sigue con lo suyo
      if (this.waitingFor) this.faceTo(this.waitingFor.root.position);
      if (this.t > 12 || !this.waitingFor) this.idle();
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
            this.mode = "seated"; this.t = 0; this.until = rnd(15, 40);
            const down = this.anim("sit_on_chair"), loopA = this.pick(CHAIR_ANIMS) || this.anim("chair_idle");
            if (down) this.player.play(down);
            if (loopA) this.player.play(loopA, { loop: true });
          } else this.idle(rnd(0.5, 1.5), true);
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
    } else if (this.mode === "idle" && this.t >= this.until && !this.player.busy) {
      this.goSomewhere(walkers);                                    // solo cuando terminó su gesto
    }
    // (mode "talk": lo dirige la conversación)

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
    this.player.update(dt);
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
