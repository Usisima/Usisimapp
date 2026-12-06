import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as H from './core';

// Visor del «laboratorio» de animaciones: el modelo base de un sexo y la animación que se elija, con
// pausa, repetición y velocidad. Las animaciones se descargan una a una de public/anims.

const BASE_URL = import.meta.env.BASE_URL;
export interface AnimEntry { name: string; file: string }
export type Sex = 'male' | 'female';

let index: Promise<Record<Sex, AnimEntry[]>> | null = null;
export const animIndex = () => (index ??= fetch(`${BASE_URL}anims/index.json`).then((r) => r.json()));
let bases: Promise<Record<Sex, unknown>> | null = null;
const baseStates = () => (bases ??= fetch(`${BASE_URL}anims/base.json`).then((r) => r.json()));

const loaded = new Map<string, Promise<void>>();
function loadAnim(sex: Sex, e: AnimEntry) {
  const k = `${sex}/${e.file}`;
  if (!loaded.has(k)) loaded.set(k, fetch(`${BASE_URL}anims/${k}.json`).then((r) => r.json()).then((a) => H.registerAnim(sex, a)));
  return loaded.get(k)!;
}

export interface Lab {
  setSex(sex: Sex): Promise<void>;
  play(e: AnimEntry | null): Promise<void>;
  set(o: { playing?: boolean; loop?: boolean; speed?: number }): void;
  restart(): void;
  dispose(): void;
}

interface Anim { duration: number }

export async function createLab(host: HTMLElement, sex: Sex): Promise<Lab> {
  await H.loadPack();
  if (!H.pack) throw new Error('Sin pack de modelos');
  const states = await baseStates();

  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.domElement.className = 'mate-canvas';
  host.appendChild(r.domElement);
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
  oc.minPolarAngle = oc.maxPolarAngle = oc.getPolarAngle();
  oc.update();
  r.domElement.style.touchAction = 'pan-y';

  let curSex = sex, model = H.buildCharacter(states[sex]);
  scene.add(model);
  let anim: Anim | null = null, entry: AnimEntry | null = null, t = 0, playing = true, loop = true, speed = 1;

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

  let last = performance.now();
  r.setAnimationLoop((now: number) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (document.hidden) return;
    if (anim && playing) {
      const d = Math.max(anim.duration, 1 / 30);
      t = loop ? (t + dt * speed) % d : Math.min(t + dt * speed, d);
    }
    H.poseCharacter(model, anim, t);
    oc.update();
    r.render(scene, cam);
  });

  const lab: Lab = {
    async play(e) {
      entry = e; t = 0;
      if (!e) { anim = null; return; }
      await loadAnim(curSex, e);
      if (entry === e) anim = H.getAnim(curSex, e.name);
    },
    async setSex(s) {
      if (s === curSex) return;
      curSex = s;
      scene.remove(model); H.disposeCharacter(model);
      model = H.buildCharacter(states[s]);
      scene.add(model);
      const e = entry;
      anim = null;
      // la misma animación en el otro sexo, si existe
      const list = (await animIndex())[s];
      await lab.play(e && list.find((x: AnimEntry) => x.name === e.name) || null);
    },
    set(o) {
      if (o.playing !== undefined) playing = o.playing;
      if (o.loop !== undefined) { loop = o.loop; if (loop && anim) t %= anim.duration || 1; }
      if (o.speed !== undefined) speed = o.speed;
    },
    restart() { t = 0; },
    dispose() {
      r.setAnimationLoop(null);
      ro.disconnect();
      oc.dispose();
      H.disposeCharacter(model);
      r.dispose();
      r.domElement.remove();
    },
  };
  return lab;
}
