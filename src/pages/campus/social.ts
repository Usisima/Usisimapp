// @ts-nocheck
// Vida social del campus: quién busca a quién, de qué hablan y cómo reaccionan.
// · Grafo (grafo.ts): amigos, familia, maestros y alumnos, rivales y afinidad suave por área y época.
// · Carácter (caracter.ts): temple, energía, ganas de charlar y de enseñar.
// · Actividades: charla entre amigos, charla de cortesía, tertulia en corro (3–5), discusión entre
//   rivales, consuelo, clase (un maestro y 2–4 alumnos) y comida en asientos cercanos. Además, momentos
//   sueltos: celebrar un descubrimiento, saludo de lejos entre amigos, desdén entre rivales, siesta.
// · Un director propone actividades cada pocos segundos a residentes libres; lo caro (pares O(n²))
//   va con un temporizador, nunca en cada fotograma, y los caminos respetan `crowd.budget`.
// · Usuario: tocar a alguien (reacciona y vuelve a lo suyo), la ficha abierta (sus amigos saludan y sus
//   rivales hacen un gesto) y el recorrido (reaccionan al acercarse; si te paras, charlan contigo).
// Nada aquí depende de la geometría concreta de la casa: solo de rooms, seats, nodeAt/reach y, si el
// campus los trae, de los puntos de interés genéricos (world.puntos: pizarra, chimenea…).
import * as THREE from "three";
import { crowd, pickOne, CHAIR_ANIMS } from "./personajes";
import { construirGrafo, Lazo } from "./grafo";

// ── Ritmo del director ──
const DIRECTOR_DT = 1.4;          // cada cuánto propone actividades (s)
const PROPUESTAS = 5;             // residentes al azar que mira en cada propuesta
const MAX_ACTIVIDADES = 16;       // a la vez, para que el campus no sea un hervidero
const CRUCE_DT = 0.6;             // cada cuánto mira cruces entre pares (saludos, desdén)
const JUGADOR_DT = 0.4;           // cada cuánto mira quién está cerca del jugador
// ── Distancias (unidades del mundo) ──
const MISMO_PISO = 2;             // diferencia de altura para considerar que están en el mismo piso
const TALK_DIST = 2.2;            // separación en una charla de dos
const TALK_RANGE = 7;             // al llegar a un sitio, con quién de alrededor puede charlar
const AMIGO_RANGE = 45;           // hasta dónde va a buscar a un amigo
const GRUPO_RANGE = 26;           // de dónde salen los de una tertulia o una clase
const SALUDO_LEJOS = [3.5, 13];   // distancia para saludarse de lejos al cruzarse
const DESDEN_DIST = 6;            // rivales que se cruzan
const SEAT_GROUP = 3.6;           // asientos a menos de esto forman una «mesa»
const REUNION_MAX = 16;           // segundos máximos esperando a que lleguen todos
const RECUERDO_CRUCE = 90;        // segundos antes de volver a saludar (o despreciar) al mismo
// ── Umbrales de afinidad ──
const AMIGO = 0.45, RIVAL = -0.4, AFIN = 0.1;
// ── Usuario ──
const TOQUES_VENTANA = 6, TOQUES_IRRITA = 3;  // tres toques en seis segundos lo irritan
const VER_JUGADOR = 7, CHARLA_JUGADOR = 3.4;  // distancia a la que reaccionan / charlan con el jugador
const QUIETO_PARA_CHARLAR = 1.6;              // segundos quieto junto a alguien para que te hable
const RECUERDO_JUGADOR = 40;                  // segundos antes de volver a reaccionar al jugador
const SELECCION_RANGE = 40;                   // amigos y rivales que reaccionan al abrir una ficha

const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));

// ── Animaciones por momento ──
const SALUDO = ["emote_wave", "wave"];
const HABLA = ["talk_generic", "talk_question", "talk_exclamation", "talk_consideration", "talk_idontknow", "talk_yes_think", "talk_no_think"];
const HABLA_DISCUSION = ["talk_exclamation_irritated", "emote_anger", "talk_no", "talk_no_think", "talk_exclamation", "emote_foottap"];
const HABLA_MAESTRO = ["talk_generic", "emote_count", "idle_count", "emote_toolinspection", "promote", "talk_consideration", "talk_exclamation"];
const RESPUESTA_MAESTRO = ["talk_yes_think", "talk_consideration", "talk_idontknow", "talk_generic"];
const HABLA_TRISTE = ["emote_cry", "despair", "talk_idontknow"];
const HABLA_CONSUELO = ["talk_consideration", "talk_generic", "emote_concerned"];
const ESCUCHA = "talk_listen";
const REAC_BIEN = ["talk_yes_quick", "emote_laugh", "emote_delighted", "emote_applaud", "talk_surprise", "emote_relieved"];
const REAC_NEUTRA = ["talk_yes_quick", "talk_no_quick", "talk_surprise", "talk_idontknow", "emote_concerned"];
const REAC_MAL = ["talk_no", "talk_no_quick", "emote_reservation", "emote_foottap", "talk_exclamation_irritated"];
const REAC_ALUMNO = ["talk_yes_quick", "talk_yes_quick", "talk_surprise", "emote_delighted", "talk_idontknow"];
const APLAUSO = ["emote_applaud", "emote_applaud_upward", "emote_delighted"];
const DESDEN = ["emote_reservation", "talk_no_quick", "emote_foottap"];
const ENFADO = ["emote_anger", "talk_exclamation_irritated"];
// Momentos entre dos amigos: [gestos de uno, gestos del otro]
const JUNTOS = [
  [["emote_dance_handsup", "emote_dance_shuffle", "emote_dance_themonkey"], ["emote_dance_handsup", "emote_dance_shuffle", "emote_dance_themonkey"]],
  [["emote_laugh"], ["emote_laugh", "emote_delighted"]],
  [["emote_toolinspection", "emote_count", "idle_count"], ["emote_applaud", "emote_delighted", "talk_surprise"]],
  [["emote_fistpump"], ["emote_fistpump", "emote_proud"]],
  [["emote_confetti"], ["emote_applaud_upward", "emote_applaud"]],
  [["emote_watch_upward"], ["emote_watch_upward", "talk_question"]],
  [["emote_complete"], ["emote_applaud", "emote_relieved"]],
];
// Cuánto le cuesta no discutir con un rival, según su temple
const PELEON = { grunon: 0.6, apasionado: 0.5, serio: 0.25, excentrico: 0.2, alegre: 0.1, timido: 0.05 };
// Cómo responde a un toque del usuario, según su temple
const TOQUE_SALUDO = {
  alegre: [["emote_wave", "wave"], ["emote_laugh", "emote_delighted"]],
  serio: [["talk_yes_quick", "emote_watch"], ["talk_question", "talk_consideration"]],
  timido: [["emote_reservation", "idle_look_around"], ["fiddle", "emote_wave"]],
  excentrico: [["emote_dance_themonkey", "emote_wave"], ["emote_confetti", "whistle", "emote_watch_upward"]],
  grunon: [["talk_no_quick", "emote_watch"], ["emote_foottap", "talk_no"]],
  apasionado: [["emote_wave", "emote_fistpump"], ["talk_exclamation", "promote"]],
};
const TOQUE_IRRITADO = { grunon: ["emote_anger", "talk_exclamation_irritated", "emote_roar"], apasionado: ["emote_anger", "talk_exclamation_irritated"] };

const ao = (w) => (w.sex === "female" ? "a" : "o");
const nombre = (w) => w.name || "alguien";
function lista(ws) {
  const n = ws.map(nombre);
  if (n.length <= 1) return n[0] || "";
  if (n.length === 2) return `${n[0]} y ${n[1]}`;
  if (n.length === 3) return `${n[0]}, ${n[1]} y ${n[2]}`;
  return `${n[0]}, ${n[1]} y ${n.length - 2} más`;
}
const mismoPiso = (a, b) => Math.abs(a.root.position.y - b.root.position.y) < MISMO_PISO;
const dist = (a, b) => Math.hypot(a.root.position.x - b.root.position.x, a.root.position.z - b.root.position.z);

// ───────────── Actividad: reunión (cada uno acude a su sitio) → la actividad → fin ─────────────
class Actividad {
  constructor(soc, tipo, host, min = 2) {
    this.soc = soc; this.tipo = tipo; this.host = host; this.min = min;
    this.miembros = []; this.llegados = new Set();
    this.fase = "reunion"; this.t = 0; this.pausa = 0; this.done = false;
  }
  // El anfitrión se queda donde está (o va a su asiento); los demás acuden a `dest`
  unir(w, dest) {
    if (w.act && w.act !== this) w.act.retirar(w);
    this.miembros.push(w);
    if (dest) w.acudir(this, dest);
    else {
      w.act = this;
      if (w.mode === "walk") w.path = [];
      if (w.mode === "sleep") w.wake(false);
      if (w.mode === "sit" || w.mode === "walk") w.player.force(w.base);
      w.mode = "act"; w.t = 0;
      this.llego(w);
    }
  }
  llego(w) { this.llegados.add(w); }
  retirar(w) {
    const mio = w.act === this; // si ya está en otra actividad, su estado es de aquella
    if (mio) w.act = null;
    const i = this.miembros.indexOf(w);
    if (i >= 0) this.miembros.splice(i, 1);
    this.llegados.delete(w);
    if (mio) {
      if (w.mode === "act" || w.mode === "acudir") w.idle(rnd(0.5, 1.5), true);
      else if (w.mode === "seated") w.standUp();
      w.cooldown = Math.max(w.cooldown, rnd(4, 8));
    }
    if (!this.done && (w === this.host || (this.fase !== "reunion" && this.miembros.length < this.min))) this.terminar();
  }
  update(dt) {
    if (this.done) return;
    this.t += dt;
    // alguien se fue por su cuenta (el jugador lo tomó, otra actividad): fuera de esta
    for (let i = this.miembros.length - 1; i >= 0; i--) if (this.miembros[i].act !== this) this.retirar(this.miembros[i]);
    if (this.done) return;
    if (this.fase === "reunion") {
      let todos = true;
      for (const m of this.miembros) if (!this.llegados.has(m)) { todos = false; break; }
      this.mientrasLlegan(dt);
      if (todos || this.t > REUNION_MAX) {
        for (const m of [...this.miembros]) if (!this.llegados.has(m)) this.retirar(m);
        if (this.done) return;
        if (this.llegados.size >= this.min) { this.fase = "inicio"; this.t = 0; this.empezar(); }
        else this.terminar();
      }
      return;
    }
    if (this.pausa > 0) { this.pausa -= dt; this.mirarse(); return; }
    this.paso(dt);
  }
  mientrasLlegan() {
    // el anfitrión mira al que viene más cerca
    const h = this.host;
    if (h.mode !== "act") return;
    let best = null, bd = Infinity;
    for (const m of this.miembros) if (m !== h && !this.llegados.has(m)) { const d = dist(m, h); if (d < bd) { bd = d; best = m; } }
    if (best) h.faceTo(best.root.position);
  }
  mirarse() {}
  empezar() {}
  paso() {}
  get ocupados() { let b = false; for (const m of this.miembros) if (m.player.busy) { b = true; break; } return b; }
  terminar(cool = 1) {
    if (this.done) return;
    this.done = true;
    if (this.pz) this.pz.by = null; // suelta la pizarra (o el punto de interés)
    for (const m of [...this.miembros]) {
      if (m.act !== this) continue;
      m.act = null;
      if (m.mode === "seated" || m.mode === "seating") m.standUp();
      else if (m.mode === "act" || m.mode === "acudir") m.idle(rnd(0.3, 1.4), true);
      m.cooldown = rnd(7, 15) * cool * (1.3 - 0.6 * m.car.sociable);
    }
  }
  otros(w) { return this.miembros.filter((m) => m !== w); }
  describir() { return ""; }
}

// ───────────── Charla de 2 a 5: saludo → turnos (habla / escuchan / reaccionan) → despedida ─────────────
// tono: amistosa · cortesia · tertulia · discusion · consuelo · clase
class Charla extends Actividad {
  constructor(soc, tono, host) {
    super(soc, tono, host, 2);
    this.tono = tono;
    this.turnos = { amistosa: ri(4, 8), cortesia: ri(2, 5), tertulia: ri(5, 9), discusion: ri(3, 6), consuelo: ri(3, 5), clase: ri(6, 10) }[tono];
    this.orador = null; this.oyente = null; this.pregunta = null;
  }
  empezar() {
    const ms = this.miembros;
    this.fase = "saludo";
    for (const m of ms) {
      if (this.tono === "discusion") continue;
      if (this.tono === "consuelo") { if (m === this.host) m.gesto(["emote_cry", "despair"]); else { m.gesto(["emote_concerned"]); } continue; }
      if (this.tono === "clase" && m === this.host) { m.gesto(["promote", "emote_wave", "wave"]); continue; }
      m.gesto(SALUDO);
      if (this.tono === "amistosa") { m.gesto(m.car.temple === "apasionado" ? ["emote_fistpump"] : ["emote_delighted", "emote_laugh"]); }
    }
    this.orador = this.tono === "clase" || this.tono === "consuelo" ? this.host : pickOne(ms);
  }
  // Todos miran a quien habla; quien habla mira a alguien del grupo (o al centro en la clase)
  mirarse() {
    const s = this.orador;
    if (!s) return;
    for (const m of this.miembros) if (m !== s && m.mode === "act") m.faceTo(s.root.position);
    if (s.mode === "act") {
      if (this.tono === "clase" && !this.pregunta && this.frente) s.faceTo(this.frente);
      else if (this.oyente) s.faceTo(this.oyente.root.position);
    }
  }
  elegirOrador() {
    const ms = this.miembros, prev = this.orador;
    if (this.tono === "clase") {
      if (this.pregunta) return this.host;                         // responde a la pregunta
      if (prev === this.host && ms.length > 1 && Math.random() < 0.28) { // un alumno pregunta
        const a = pickOne(this.otros(this.host));
        this.pregunta = a;
        return a;
      }
      return this.host;
    }
    if (ms.length === 2) return ms[0] === prev ? ms[1] : ms[0];
    // tertulia: más a menudo los sociables; nunca dos veces seguidas el mismo
    let tot = 0;
    for (const m of ms) if (m !== prev) tot += 0.3 + m.car.sociable;
    let r = Math.random() * tot;
    for (const m of ms) if (m !== prev && (r -= 0.3 + m.car.sociable) <= 0) return m;
    return ms[0];
  }
  hablar(s) {
    let lista;
    if (this.tono === "discusion") lista = Math.random() < 0.12 ? ["emote_roar"] : HABLA_DISCUSION;
    else if (this.tono === "consuelo") lista = s === this.host ? HABLA_TRISTE : HABLA_CONSUELO;
    else if (this.tono === "clase") lista = s === this.host ? (this.pregunta ? RESPUESTA_MAESTRO : HABLA_MAESTRO) : ["talk_question"];
    else lista = HABLA;
    const n = this.tono === "clase" && s === this.host ? ri(2, 3) : ri(1, 3);
    for (let k = 0; k < n; k++) s.gesto(lista);
  }
  reaccion(l, s) {
    if (this.tono === "clase") return l === this.host ? null : REAC_ALUMNO;
    if (this.tono === "consuelo") return l === this.host ? ["emote_relieved", "talk_yes_quick"] : ["emote_concerned"];
    if (this.tono === "discusion") return REAC_MAL;
    const a = this.soc.afin(l, s);
    return a >= 0.35 ? REAC_BIEN : a <= RIVAL ? REAC_MAL : REAC_NEUTRA;
  }
  paso() {
    const ms = this.miembros;
    this.mirarse();
    switch (this.fase) {
      case "saludo":
        if (!this.ocupados) { this.pausa = rnd(0.2, 0.6); this.fase = "turno"; }
        break;
      case "turno": {
        const s = this.elegirOrador();
        this.orador = s;
        this.oyente = ms.length === 2 ? (ms[0] === s ? ms[1] : ms[0]) : this.pregunta && s === this.host ? this.pregunta : pickOne(this.otros(s));
        this.hablar(s);
        for (const m of ms) {
          if (m === s) continue;
          // en grupos grandes no todos ponen cara de escuchar: algunos solo respiran
          const A = ms.length > 3 && Math.random() < 0.4 ? m.base : m.anim(ESCUCHA);
          m.player.play(A || m.base, { loop: true });
        }
        this.fase = "habla";
        break;
      }
      case "habla":
        if (!this.orador.player.busy) {
          const s = this.orador, pReac = ms.length === 2 ? 0.75 : 0.45;
          let n = 0;
          for (const l of ms) {
            if (l === s || n >= 2 || Math.random() > pReac) continue;
            const r = this.reaccion(l, s);
            if (r && l.gesto(r)) n++;
          }
          s.player.play(s.base, { loop: true });
          if (this.tono === "clase" && s === this.host) this.pregunta = null; // ya respondió
          this.fase = "reaccion";
        }
        break;
      case "reaccion":
        if (!this.ocupados) {
          this.pausa = rnd(0.3, 1.0);                                  // silencio breve antes del siguiente turno
          if (this.momentoJuntos()) { this.fase = "juntos"; break; }
          this.fase = --this.turnos <= 0 && !this.pregunta ? "despedida" : "turno";
          if (this.fase === "despedida") this.despedir();
        }
        break;
      case "juntos":
        if (!this.ocupados) {
          this.pausa = rnd(0.3, 0.8);
          this.fase = --this.turnos <= 0 ? "despedida" : "turno";
          if (this.fase === "despedida") this.despedir();
        }
        break;
      case "despedida":
        if (!this.ocupados) this.cerrar();
        break;
    }
  }
  // A veces, un momento juntos: amigos bailan o chocan el puño; en una tertulia, alguien celebra
  momentoJuntos() {
    const ms = this.miembros;
    if (this.tono === "amistosa" && ms.length === 2 && Math.random() < 0.35) {
      const [ga, gb] = pickOne(JUNTOS), x = pickOne(ms), y = x === ms[0] ? ms[1] : ms[0];
      x.gesto(ga); y.gesto(gb);
      return true;
    }
    if (this.tono === "tertulia" && Math.random() < 0.14) {
      const x = pickOne(ms);
      x.gesto(["emote_confetti", "emote_shout", "emote_fistpump"]);
      for (const m of ms) if (m !== x) m.gesto(this.soc.afin(m, x) <= RIVAL ? DESDEN : APLAUSO);
      return true;
    }
    return false;
  }
  despedir() {
    const ms = this.miembros;
    if (this.tono === "discusion") {
      // uno se va enfadado (el más impulsivo, con más probabilidad), o los dos se dan la espalda
      const [a, b] = ms;
      const loser = Math.random() < 0.5 + (a.car.energia - b.car.energia) * 0.4 ? a : b, other = loser === a ? b : a;
      if (Math.random() < 0.55) { loser.gesto(ENFADO); other.gesto(DESDEN); this.seFue = loser; }
      else for (const m of ms) m.gesto(DESDEN);
      return;
    }
    if (this.tono === "clase") {
      for (const m of ms) if (m !== this.host) m.gesto(["emote_applaud", "emote_applaud_upward"]);
      this.host.gesto(["emote_proud", "promote"]);
      return;
    }
    if (this.tono === "consuelo") { for (const m of ms) m.gesto(["emote_relieved"]); return; }
    for (const m of ms) m.gesto(SALUDO);
  }
  cerrar() {
    const ms = [...this.miembros];
    if (this.tono === "discusion") {
      for (const m of ms) m.setAnimo(-0.5, 25);
      if (this.seFue) {
        const o = ms.find((m) => m !== this.seFue);
        this.seFue.setAnimo(-0.8, 35);
        if (o) this.seFue.evitar = { x: o.root.position.x, z: o.root.position.z, t: 40 };
      }
    } else if (this.tono === "consuelo") { this.host.setAnimo(0.2, 15); }
    else if (this.tono === "amistosa" || this.tono === "tertulia") for (const m of ms) m.setAnimo(0.6, 20);
    else if (this.tono === "clase") this.host.setAnimo(0.6, 20);
    this.terminar(this.tono === "discusion" ? 2 : 1);
    if (this.seFue && this.seFue.mode === "idle") { this.seFue.until = 0; this.seFue.cooldown = 30; } // se marcha ya
  }
  describir(w) {
    const o = this.otros(w);
    if (this.fase === "reunion") {
      if (w === this.host) return o.length ? `Esperando a ${lista(o)}` : "Esperando";
      return `Va a reunirse con ${nombre(this.host)}`;
    }
    switch (this.tono) {
      case "clase": return w === this.host ? `Dando clase a ${lista(o)}` : `En la clase de ${nombre(this.host)}`;
      case "discusion": return `Discutiendo con ${lista(o)}`;
      case "consuelo": return w === this.host ? `${nombre(o[0])} l${ao(w) === "a" ? "a" : "o"} consuela` : `Consolando a ${nombre(this.host)}`;
      case "tertulia": return `De tertulia con ${lista(o)}`;
      default: return `Charlando con ${lista(o)}`;
    }
  }
}

// ───────────── Comida: amigos en asientos cercanos, comen, beben y charlan entre asientos ─────────────
class Comida extends Actividad {
  constructor(soc, host) { super(soc, "comida", host, 2); this.dur = rnd(35, 60); this.sig = 0; this.orador = null; }
  empezar() {
    this.fase = "comida";
    for (const m of this.miembros) { m.player.play(m.pick(["sitting_on_chair_eat", "sitting_on_chair_drink"]) || m.base, { loop: true }); }
  }
  paso(dt) {
    if (this.t > this.dur) { for (const m of this.miembros) m.setAnimo(0.5, 20); this.terminar(); return; }
    if ((this.sig -= dt) > 0) return;
    this.sig = rnd(3, 6);
    // turno de palabra: los demás miran (girándose un poco en la silla) a quien habla
    const ms = this.miembros;
    this.orador = pickOne(ms);
    for (const m of ms) if (m !== this.orador) m.mirar(this.orador.root.position, 3);
    // alguien cambia de bocado: comer, beber o descansar
    const x = pickOne(ms);
    const A = x.pick(CHAIR_ANIMS);
    if (A && x.mode === "seated") x.player.play(A, { loop: true });
  }
  describir(w) {
    const o = this.otros(w);
    if (this.fase === "reunion") return `Va a comer con ${lista(o)}`;
    return o.length ? `Comiendo con ${lista(o)}` : "Comiendo";
  }
}

// ───────────── Charla con el jugador del recorrido ─────────────
class CharlaJugador {
  constructor(soc, w) {
    this.soc = soc; this.w = w; this.tipo = "jugador"; this.done = false; this.fase = "saludo"; this.turnos = ri(4, 7); this.pausa = 0;
    this.miembros = [w];
    w.act = this; w.mode = "act"; w.t = 0;
    if (w.player.cur?.A === w.walkAnim) w.player.force(w.base);
    w.gesto(SALUDO);
  }
  retirar(w) { if (w.act === this) w.act = null; this.done = true; if (w.mode === "act") w.idle(1, true); }
  update(dt) {
    const w = this.w, J = this.soc.jug;
    if (this.done) return;
    if (w.act !== this || !J) { this.terminar(); return; }
    w.faceTo(J.pos);
    if (dist2(w.root.position, J.pos) > 25 && this.fase !== "adios") { this.fase = "adios"; w.gesto(SALUDO); } // se alejó
    if (this.pausa > 0) { this.pausa -= dt; return; }
    if (w.player.busy) return;
    switch (this.fase) {
      case "saludo": // habla el residente
        for (let k = ri(1, 2); k > 0; k--) w.gesto(HABLA);
        this.fase = "habla";
        break;
      case "habla":
        // ahora «habla» el jugador: el residente escucha y el personaje del jugador gesticula
        w.player.play(w.anim(ESCUCHA) || w.base, { loop: true });
        J.gesto?.(["talk_generic", "talk_question", "talk_consideration", "talk_exclamation"]);
        this.pausa = rnd(1.8, 3.2);
        this.fase = "escucha";
        break;
      case "escucha": // reacciona a lo que «dijo» el jugador y vuelve a hablar (o se despide)
        w.player.play(w.base, { loop: true });
        w.gesto(this.soc.afinJugador(w) >= 0.35 || Math.random() < 0.5 ? REAC_BIEN : REAC_NEUTRA);
        if (--this.turnos <= 0) { this.fase = "adios"; w.gesto(SALUDO); break; }
        this.fase = "saludo";
        this.pausa = rnd(0.3, 0.8);
        break;
      case "adios": this.terminar(); break;
    }
  }
  terminar() {
    if (this.done) return;
    this.done = true;
    const w = this.w;
    if (w.act === this) { w.act = null; w.idle(rnd(0.5, 1.5), true); w.cooldown = rnd(8, 14); w.setAnimo(0.4, 15); }
  }
  describir() { return "Charlando contigo"; }
}
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

// ───────────── La sociedad: grafo, director y reacciones ─────────────
export class Sociedad {
  constructor(walkers, mates, world) {
    this.walkers = walkers; this.world = world;
    this.grafo = construirGrafo(mates);
    for (const w of walkers) w.idx = w.spec ? this.grafo.idx(w.spec.id) : -1;
    const porIdx = new Map(walkers.filter((w) => w.idx >= 0).map((w) => [w.idx, w]));
    this.porIdx = porIdx;
    for (const w of walkers) w.rivales = w.idx < 0 ? [] : this.grafo.cercanos(w.idx, RIVAL).map((j) => porIdx.get(j)).filter(Boolean);
    this.acts = [];
    this.t = 0; this.tDirector = rnd(2, 4); this.tCruce = 0; this.tJugador = 0;
    this.cruces = new Map();   // par → instante del último saludo o desdén
    this.mesas = this.agruparAsientos();
    this.jug = null;           // jugador del recorrido: { pos, idx, gesto(), quieto }
    crowd.social = this;
  }
  dispose() { if (crowd.social === this) crowd.social = null; this.acts = []; }
  afin(a, b) { return this.grafo.afin(a.idx, b.idx); }
  // Afinidad de un residente con el jugador: por el grafo si el jugador es un matemático; si no, por su carácter
  afinJugador(w) {
    const J = this.jug;
    if (J && J.idx >= 0) return this.grafo.afin(J.idx, w.idx);
    const t = w.car.temple;
    return (w.car.sociable - 0.5) * 0.8 + (t === "alegre" ? 0.2 : t === "grunon" ? -0.35 : t === "timido" ? -0.1 : 0);
  }
  // «Mesas»: asientos del mismo piso a menos de SEAT_GROUP unos de otros (encadenados)
  agruparAsientos() {
    const S = this.world.seats || [], grupo = new Array(S.length).fill(-1), mesas = [];
    for (let i = 0; i < S.length; i++) {
      if (grupo[i] >= 0) continue;
      const m = [], pila = [i]; grupo[i] = mesas.length;
      while (pila.length) {
        const k = pila.pop(); m.push(S[k]);
        for (let j = 0; j < S.length; j++) {
          if (grupo[j] >= 0) continue;
          if (Math.abs(S[j].y - S[k].y) < 1 && Math.hypot(S[j].x - S[k].x, S[j].z - S[k].z) < SEAT_GROUP) { grupo[j] = mesas.length; pila.push(j); }
        }
      }
      if (m.length >= 2) mesas.push(m);
    }
    return mesas;
  }
  // Puntos de interés genéricos del campus (world.puntos, si el modelo los trae): el más cercano de un tipo
  punto(w, tipos, max = 35) {
    const P = this.world.puntos;
    if (!P?.length) return null;
    let best = null, bd = max;
    for (const p of P) {
      if (!tipos.includes(p.tipo) || p.by || Math.abs(p.y - w.root.position.y) > MISMO_PISO) continue;
      const d = Math.hypot(p.x - w.root.position.x, p.z - w.root.position.z);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  // ¿Se puede estar de pie en (x, y, z)? (suelo alcanzable a esa altura)
  sitio(x, y, z) {
    const T = this.world, n = T.nodeAt(x, y + 0.6, z);
    if (!T.reach(n) || Math.abs(T.ny(n) - y) > 0.7) return null;
    return { x, y: T.ny(n), z };
  }
  // Residentes libres cerca de w (mismo piso), del más cercano al más lejano
  cerca(w, R, filtro) {
    const r = [];
    for (const o of this.walkers) if (o !== w && o.libre && mismoPiso(o, w) && dist(o, w) <= R && (!filtro || filtro(o))) r.push(o);
    return r.sort((a, b) => dist(a, w) - dist(b, w));
  }
  agregar(a) { this.acts.push(a); return a; }

  // ── Crear actividades ──
  // Charla de dos: el anfitrión espera; el otro va a TALK_DIST de él, en la línea entre ambos
  charla(tono, host, otro) {
    const hp = host.root.position, op = otro.root.position;
    let dx = op.x - hp.x, dz = op.z - hp.z;
    const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const spot = this.sitio(hp.x + dx * TALK_DIST, hp.y, hp.z + dz * TALK_DIST);
    if (!spot && d > TALK_DIST + 0.5) return null;
    const a = this.agregar(new Charla(this, tono, host));
    a.unir(host);
    a.unir(otro, d <= TALK_DIST + 0.4 ? null : spot);
    return a;
  }
  // Grupo en corro (tertulia) o en arco frente al maestro (clase)
  grupo(tono, host, otros) {
    const hp = host.root.position;
    // hacia dónde están los invitados (de ahí vienen)
    let ux = 0, uz = 0;
    for (const o of otros) { ux += o.root.position.x - hp.x; uz += o.root.position.z - hp.z; }
    const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const pz = this.punto(host, tono === "clase" ? ["pizarra"] : ["chimenea", "fogata", "corro"]);
    const a = this.agregar(new Charla(this, tono, host));
    const sitios = [];
    if (tono === "clase") {
      // si hay pizarra, el maestro da la clase frente a ella; los alumnos, en arco delante
      let cx = hp.x, cz = hp.z, base = Math.atan2(uz, ux);
      if (pz) { pz.by = a; a.pz = pz; cx = pz.x; cz = pz.z; base = pz.heading; }
      const R = 2.8, n = otros.length;
      for (let k = 0; k < n; k++) { const ang = base + (k - (n - 1) / 2) * 0.55; sitios.push(this.sitio(cx + Math.cos(ang) * R, hp.y, cz + Math.sin(ang) * R)); }
      a.frente = new THREE.Vector3(cx + Math.cos(base) * R, hp.y, cz + Math.sin(base) * R);
      a.unir(host, pz ? this.sitio(pz.x, pz.y, pz.z) : null);
    } else {
      const n = otros.length + 1, R = 1.4 + 0.3 * n;
      const cx = pz ? pz.x : hp.x + ux * R, cz = pz ? pz.z : hp.z + uz * R;
      const a0 = Math.atan2(hp.z - cz, hp.x - cx);
      for (let k = 1; k < n; k++) { const ang = a0 + (k * 2 * Math.PI) / n; sitios.push(this.sitio(cx + Math.cos(ang) * R, hp.y, cz + Math.sin(ang) * R)); }
      a.unir(host);
    }
    otros.forEach((o, k) => {
      let s = sitios[k];
      if (!s) { // sin sitio en el corro: junto al anfitrión, en la línea hacia él
        const op = o.root.position, d = Math.hypot(op.x - hp.x, op.z - hp.z) || 1;
        s = this.sitio(hp.x + ((op.x - hp.x) / d) * TALK_DIST, hp.y, hp.z + ((op.z - hp.z) / d) * TALK_DIST);
      }
      if (s) a.unir(o, s);
    });
    if (a.miembros.length < 2) { a.terminar(); return null; }
    return a;
  }
  comida(host) {
    // la mesa más cercana con sitio para varios y sin rivales sentados
    const me = host.root.position;
    let mesa = null, bd = 40;
    for (const m of this.mesas) {
      const libres = m.filter((s) => !s.by);
      if (libres.length < 2 || Math.abs(m[0].y - me.y) > 3) continue;
      if (m.some((s) => s.by && host.rivales.includes(s.by))) continue;
      const d = Math.hypot(m[0].x - me.x, m[0].z - me.z);
      if (d < bd) { bd = d; mesa = m; }
    }
    if (!mesa) return null;
    const libres = mesa.filter((s) => !s.by);
    const invitados = this.cerca(host, GRUPO_RANGE, (o) => this.afin(host, o) >= AFIN && !host.rivales.includes(o)).slice(0, Math.min(3, libres.length - 1));
    if (!invitados.length) return null;
    const a = this.agregar(new Comida(this, host));
    [host, ...invitados].forEach((w, k) => a.unir(w, libres[k]));
    return a;
  }
  // Celebrar un descubrimiento: grita y lanza confeti; los de alrededor miran y aplauden (los rivales, no)
  celebrar(w) {
    w.gesto(["emote_shout", "emote_fistpump"]); w.gesto(["emote_confetti", "emote_proud"]);
    w.setAnimo(0.8, 20);
    for (const o of this.walkers) {
      if (o === w || o.oculto || o.act || !mismoPiso(o, w) || dist(o, w) > 10) continue;
      if (o.mode !== "idle" && o.mode !== "walk") continue;
      o.pause();
      o.mirar(w.root.position, 4);
      o.gesto(this.afin(o, w) <= RIVAL ? DESDEN : APLAUSO);
    }
  }

  // ── Director: propone actividades a residentes libres ──
  proponer() {
    const h = new Date().getHours();
    const noche = h >= 23 || h < 6, horaComida = (h >= 13 && h < 15) || (h >= 20 && h < 22);
    const W = this.walkers;
    for (let k = 0; k < PROPUESTAS && this.acts.length < MAX_ACTIVIDADES; k++) {
      const w = W[Math.floor(Math.random() * W.length)];
      if (!w.libre || w.player.busy) continue;
      const c = w.car;
      // triste o molesto: un amigo cercano viene a consolarlo
      if (w.animo <= -0.3 && Math.random() < 0.5) {
        const f = this.cerca(w, 30, (o) => this.afin(w, o) >= AMIGO)[0];
        if (f && this.charla("consuelo", w, f)) continue;
      }
      if (Math.random() < c.ensenar * 0.22) {
        // clase: primero sus alumnos de verdad, luego los afines
        const al = this.cerca(w, GRUPO_RANGE, (o) => this.grafo.lazo(w.idx, o.idx) === Lazo.Ensena);
        const af = this.cerca(w, GRUPO_RANGE, (o) => !al.includes(o) && this.afin(w, o) >= AFIN && !w.rivales.includes(o));
        const alumnos = [...al, ...af].slice(0, 4);
        if (alumnos.length >= 2 && (al.length || c.ensenar >= 0.4) && this.grupo("clase", w, alumnos)) continue;
      }
      if (Math.random() < 0.07 * c.sociable * (horaComida ? 2.5 : 1) && this.comida(w)) continue;
      if (Math.random() < c.sociable * 0.2) {
        const cand = this.cerca(w, GRUPO_RANGE, (o) => this.afin(w, o) >= AFIN), elegidos = [];
        for (const o of cand) { // sin rivales dentro del corro
          if (elegidos.length >= 4) break;
          if (!w.rivales.includes(o) && elegidos.every((e) => this.afin(e, o) > RIVAL)) elegidos.push(o);
        }
        if (elegidos.length >= 2 && this.grupo("tertulia", w, elegidos)) continue;
      }
      if (Math.random() < c.sociable * 0.3 && w.idx >= 0) {
        // busca a un amigo libre (aunque esté lejos, en el mismo piso)
        const f = this.cerca(w, AMIGO_RANGE, (o) => this.afin(w, o) >= AMIGO)[0];
        if (f && this.charla("amistosa", f, w)) continue;
      }
      if (Math.random() < (1 - c.energia) * 0.04 * (noche ? 5 : 1)) { w.sleep(rnd(15, 40)); continue; }
      if (Math.random() < c.energia * 0.03) { this.celebrar(w); w.cooldown = 20; continue; }
      if (noche && Math.random() < 0.15) w.gesto(["yawn"]);
    }
  }
  // Al llegar a un destino de paseo: charlar con quien esté cerca, según la relación
  alLlegar(w) {
    if (w.cooldown > 0 || Math.random() > 0.35 + 0.5 * w.car.sociable || this.acts.length >= MAX_ACTIVIDADES) { w.idle(); return; }
    let o = null, bd = TALK_RANGE;
    for (const x of this.walkers) {
      if (x === w || x.oculto || x.act || x.mode !== "idle" || !mismoPiso(x, w)) continue;
      const d = dist(x, w);
      if (d < bd) { bd = d; o = x; }
    }
    if (!o) { w.idle(); return; }
    const a = this.afin(w, o);
    if (a <= RIVAL) {
      if (o.libre && Math.random() < (PELEON[w.car.temple] + PELEON[o.car.temple]) / 2 && this.charla("discusion", o, w)) return;
      this.desden(w, o); w.idle(rnd(1, 2), true); return;
    }
    if (o.libre && a >= AMIGO && this.charla("amistosa", o, w)) return;
    if (o.libre && Math.random() < 0.55 && this.charla("cortesia", o, w)) return;
    w.idle();
  }
  desden(w, o) {
    const p = w.root.position, q = o.root.position;
    w.mirar({ x: p.x * 2 - q.x, y: p.y, z: p.z * 2 - q.z }, 2.5); // le da la espalda
    w.gesto(DESDEN);
  }
  // Cruces entre pares (cada CRUCE_DT): amigos se saludan de lejos, rivales se desprecian
  mirarCruces() {
    const W = this.walkers, n = W.length, t = this.t, L2 = SALUDO_LEJOS[1] ** 2;
    for (let i = 0; i < n; i++) {
      const a = W[i];
      if (a.oculto || a.act || a.idx < 0) continue;
      const pa = a.root.position;
      for (let j = i + 1; j < n; j++) {
        const b = W[j];
        if (b.oculto || b.act || b.idx < 0) continue;
        const pb = b.root.position, dx = pa.x - pb.x, dz = pa.z - pb.z, d2 = dx * dx + dz * dz;
        if (d2 > L2 || Math.abs(pa.y - pb.y) > MISMO_PISO) continue;
        if (a.mode !== "walk" && b.mode !== "walk") continue; // solo al cruzarse
        const key = i * n + j;
        if (t - (this.cruces.get(key) ?? -1e9) < RECUERDO_CRUCE) continue;
        const af = this.grafo.afin(a.idx, b.idx), d = Math.sqrt(d2);
        if (af >= AMIGO && d > SALUDO_LEJOS[0]) {
          for (const [x, y] of [[a, b], [b, a]]) {
            if (x.mode !== "walk" && x.mode !== "idle") continue;
            x.pause(); x.mirar(y.root.position, 2); x.gesto(SALUDO);
          }
          this.cruces.set(key, t);
        } else if (af <= RIVAL && d < DESDEN_DIST) {
          const x = PELEON[a.car.temple] >= PELEON[b.car.temple] ? a : b, y = x === a ? b : a;
          if (x.mode === "walk" || x.mode === "idle") { x.pause(); this.desden(x, y); }
          this.cruces.set(key, t);
        }
      }
    }
  }

  // ── Usuario ──
  // Toque: se gira hacia la cámara y reacciona según su temple y lo que hacía; luego sigue con lo suyo
  tocado(w, cam) {
    if (!w || w.oculto) return;
    const t = this.t;
    w.toques = w.toques.filter((x) => t - x < TOQUES_VENTANA);
    w.toques.push(t);
    const n = w.toques.length, tm = w.car.temple;
    if (w.mode === "sleep") { w.wake(true); w.mirar(cam, 2.5); return; }
    w.mirar(cam, 2.5);
    if (w.act) for (const m of w.act.miembros) if (m !== w) m.mirar(cam, 1.6); // los de su grupo también miran
    if (w.sentado) return; // sentado: solo mira
    if (w.mode === "walk") w.pause();
    if (n >= TOQUES_IRRITA) {
      w.gesto(TOQUE_IRRITADO[tm] || ["emote_foottap", "talk_no"]);
      if (n >= TOQUES_IRRITA + 2) w.setAnimo(-0.4, 15);
      return;
    }
    const [primero, segundo] = TOQUE_SALUDO[tm] || TOQUE_SALUDO.serio;
    const fav = w.car.gestos.filter((g) => w.anim(g));
    w.gesto(n === 2 && fav.length ? fav : n === 2 ? segundo : primero);
  }
  // Ficha abierta: sus amigos cercanos lo miran y saludan; sus rivales hacen un gesto de desdén
  seleccionado(w) {
    if (!w || w.idx < 0) return;
    for (const o of this.walkers) {
      if (o === w || o.oculto || o.idx < 0 || !mismoPiso(o, w) || dist(o, w) > SELECCION_RANGE) continue;
      const a = this.afin(w, o);
      if (a >= AMIGO) {
        if (o.libre || o.mode === "walk") { o.pause(); o.mirar(w.root.position, 2.5); o.gesto(SALUDO); }
      } else if (a <= RIVAL) {
        if (o.libre || o.mode === "walk") { o.pause(); this.desden(o, w); }
      }
    }
  }
  // Recorrido: el motor informa en cada fotograma; lo de verdad va cada JUGADOR_DT
  setJugador(j) {
    if (!j && this.jug) for (const a of this.acts) if (a.tipo === "jugador") a.terminar();
    this.jug = j ? { pos: new THREE.Vector3(), quietoT: 0, idx: -1, ...j } : null;
  }
  // Con quién charla el jugador (para que su personaje lo mire en tercera persona)
  get conJugador() { for (const a of this.acts) if (a.tipo === "jugador" && !a.done) return a.w; return null; }
  mirarJugador() {
    const J = this.jug;
    if (!J) return;
    const t = this.t;
    let cercano = null, bd = CHARLA_JUGADOR ** 2;
    for (const w of this.walkers) {
      if (w.oculto) continue;
      const p = w.root.position;
      if (Math.abs(p.y - J.pos.y) > MISMO_PISO) continue;
      const d2 = dist2(p, J.pos);
      if (d2 > VER_JUGADOR ** 2) continue;
      if (w.libre && d2 < bd) { bd = d2; cercano = w; }
      if (t - (w.vioJugador ?? -1e9) < RECUERDO_JUGADOR) continue;
      w.vioJugador = t;
      const a = this.afinJugador(w);
      if (w.act || w.sentado || w.mode === "sleep") continue;
      if (a >= AMIGO) { w.pause(); w.mirar(J.pos, 2.5); w.gesto(SALUDO); }
      else if (a <= RIVAL) {
        w.pause(); w.mirar(J.pos, 1.2); w.gesto(["emote_anger", "talk_no_quick", "emote_reservation"]);
        w.evitar = { x: J.pos.x, z: J.pos.z, t: 30 }; // se aparta
        if (w.mode === "idle") w.until = Math.min(w.until, w.t + 1.5);
      } else if (w.mode === "idle") { // curiosidad
        w.mirar(J.pos, 3);
        if (Math.random() < 0.5) w.gesto(["idle_look_around", "talk_question", "emote_watch"]);
      }
    }
    // quieto junto a alguien: puede empezar a hablarte
    if (J.quietoT >= QUIETO_PARA_CHARLAR && cercano && !this.conJugador && Math.random() < 0.4 + 0.5 * cercano.car.sociable
      && this.afinJugador(cercano) > -0.15) {
      this.acts.push(new CharlaJugador(this, cercano));
      J.quietoT = -6; // un rato sin nuevas charlas
    }
  }
  jugador(dt, pos, moviendo) {
    const J = this.jug;
    if (!J) return;
    J.pos.copy(pos);
    J.quietoT = moviendo ? 0 : J.quietoT + dt;
    if ((this.tJugador -= dt) <= 0) { this.tJugador = JUGADOR_DT; this.mirarJugador(); }
  }
  // El jugador toma a un matemático (o lo suelta): desaparece del campus mientras tanto
  ocultar(w) {
    if (w.act) w.act.retirar(w);
    w.leaveSeat();
    if (w.mode === "sleep") w.wake(false);
    w.mode = "idle"; w.path = []; w.oculto = true; w.root.visible = false;
  }
  mostrar(w, pos) {
    const T = this.world;
    w.oculto = false; w.root.visible = true;
    if (pos) {
      const n = T.nodeAt(pos.x, pos.y + 0.3, pos.z);
      if (T.reach(n)) { w.node = n; w.root.position.set(pos.x, T.ny(n), pos.z); }
    }
    w.player.force(w.base);
    w.idle(rnd(1, 3), true);
    w.cooldown = 3;
  }
  // Reunir a sus amigos alrededor (botón de la ficha). Devuelve el texto del aviso
  reunir(w, tipo = "tertulia") {
    if (!w || w.oculto) return "";
    if (w.sentado) return `${nombre(w)} está sentad${ao(w)}; prueba en un momento`;
    if (w.act) { if (w.act.host === w && w.act.tipo === tipo) return `${nombre(w)} ya está en ello`; w.act.retirar(w); }
    const filtro = tipo === "clase"
      ? (o) => !w.rivales.includes(o) && (this.grafo.lazo(w.idx, o.idx) === Lazo.Ensena || this.afin(w, o) >= AFIN)
      : (o) => this.afin(w, o) >= AFIN && !w.rivales.includes(o);
    // también los que pasean (no solo los que están quietos)
    const cand = [];
    for (const o of this.walkers) {
      if (o === w || o.oculto || o.act || o.sentado || o.mode === "sleep" || !mismoPiso(o, w) || dist(o, w) > 60 || !filtro(o)) continue;
      cand.push(o);
    }
    cand.sort((a, b) => this.afin(w, b) - this.afin(w, a));
    const elegidos = [];
    for (const o of cand) { if (elegidos.length >= 4) break; if (elegidos.every((e) => this.afin(e, o) > RIVAL)) elegidos.push(o); }
    if (!elegidos.length) return `No hay nadie cerca para reunirse con ${nombre(w)}`;
    for (const o of elegidos) if (o.mode === "walk") { o.path = []; o.player.force(o.base); o.mode = "idle"; }
    const a = elegidos.length === 1 ? this.charla(tipo === "clase" ? "clase" : "amistosa", w, elegidos[0]) : this.grupo(tipo, w, elegidos);
    if (!a) return `No hay sitio para reunirse aquí`;
    w.gesto(["emote_wave", "wave"]);
    return tipo === "clase" ? `${nombre(w)} llama a clase a ${lista(elegidos)}` : `${nombre(w)} reúne a ${lista(elegidos)}`;
  }
  // Qué está haciendo (para la ficha)
  describir(w) {
    if (!w) return "";
    if (w.oculto) return "Lo llevas tú en el recorrido";
    if (w.act && !w.act.done) { const s = w.act.describir(w); if (s) return s; }
    switch (w.mode) {
      case "sleep": return "Echando una siesta";
      case "seating": case "seated": return "Descansando en un asiento";
      case "sit": return `Sentad${ao(w)} en el suelo`;
      case "walk": return w.running ? "Va con prisa" : "Paseando";
      default: return w.animo <= -0.3 ? `Molest${ao(w)}` : w.animo >= 0.5 ? `Content${ao(w)}` : "Mirando alrededor";
    }
  }

  update(dt) {
    this.t += dt;
    for (const a of this.acts) a.update(dt);
    let k = 0;
    for (const a of this.acts) if (!a.done) this.acts[k++] = a;
    this.acts.length = k;
    if ((this.tDirector -= dt) <= 0) { this.tDirector = DIRECTOR_DT; this.proponer(); }
    if ((this.tCruce -= dt) <= 0) { this.tCruce = CRUCE_DT; this.mirarCruces(); }
  }
}
