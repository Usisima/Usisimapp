// @ts-nocheck
// Visor del residente en grande dentro de su ficha (traído de Ukishima99, createSheet de campus.js):
// primero saluda o reacciona y luego anima tranquilo; se gira con el dedo. Se crea la primera vez que
// se despliega una ficha y solo dibuja mientras se ve.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as H from "./hearthling";
import { AnimPlayer, pickOne } from "./personajes";

const GREET_VIEW = ["emote_wave", "emote_delighted", "talk_surprise", "emote_proud", "emote_fistpump"];
const CHILL_VIEW = ["idle_breathe", "idle_look_around", "idle_sway", "whistle", "yawn", "emote_foottap", "idle_count", "emote_watch"];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export interface Visor {
  /** Pone el lienzo en `stage` y muestra a quien tenga ese estado (si ya lo mostraba, no lo rehace). */
  show(stage: HTMLElement, who: unknown, state: unknown): void;
  setRunning(on: boolean): void;
  dispose(): void;
}

export function createVisor(): Visor {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.domElement.className = "cficha-canvas";
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 2.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(-30, 60, -40); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(32, 1, 1, 1000);
  const oc = new OrbitControls(cam, r.domElement);
  oc.enablePan = false; oc.enableZoom = false; oc.enableDamping = true;
  oc.minPolarAngle = 0.9; oc.maxPolarAngle = 1.62;
  const home = () => { cam.position.set(-26, 26, -78); oc.target.set(0, 16, 0); oc.update(); };
  home();
  const clock = new THREE.Clock();
  let model = null, player = null, sex = "male", who = null, chillT = 0, running = false;
  const pickAnim = (names) => pickOne(names.map((n) => H.getAnim(sex, n)).filter(Boolean)) || null;

  const loop = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (player) {
      if (!player.busy && (chillT -= dt) <= 0) { player.play(pickAnim(CHILL_VIEW)); chillT = rnd(1.5, 4); } // animaciones tranquilas al azar
      player.update(dt); player.pose();
    }
    oc.update();
    r.render(scene, cam);
  };

  return {
    show(stage, w, state) {
      if (r.domElement.parentNode !== stage) stage.appendChild(r.domElement);
      const cw = stage.clientWidth || 1, ch = stage.clientHeight || 1;
      r.setSize(cw, ch, false); cam.aspect = cw / ch; cam.updateProjectionMatrix();
      if (who === w && model) return;
      if (model) { H.disposeCharacter(model); scene.remove(model); }
      who = w;
      model = H.buildCharacter(state);
      sex = model.userData.sex;
      scene.add(model);
      player = new AnimPlayer(model, H.getAnim(sex, "idle_breathe"));
      player.play(pickAnim(GREET_VIEW)); // primero saluda o reacciona
      chillT = rnd(1, 2.5);
      home();
    },
    setRunning(on) {
      if (on === running) return;
      running = on;
      clock.getDelta();
      r.setAnimationLoop(on ? loop : null);
    },
    dispose() {
      r.setAnimationLoop(null);
      if (model) H.disposeCharacter(model);
      oc.dispose();
      r.dispose();
      r.forceContextLoss();
      r.domElement.remove();
    },
  };
}
