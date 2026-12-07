// @ts-nocheck
// Genera las fotos de los matemáticos (public/mates/<id>.webp) y hojas de muestra de las prendas.
// Lo usa servidor.mjs: ?modo=fotos guarda una foto por matemático; ?modo=prendas&sex=male dibuja
// todas las prendas en una cuadrícula.
import * as THREE from 'three';
import * as H from '../../src/lib/hearthling/core';
import mates from '../../src/data/matematicos.json';

const q = new URLSearchParams(location.search);
// ?pack=completo: el pack completo de Ukishima99 (servidor.mjs lo sirve en /__pack)
if (q.get('pack')) { const f = window.fetch; window.fetch = (u, o) => f(String(u).endsWith('mates/pack.json') ? '/__pack' : u, o); }
const W = 480, HH = 640;
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(1);
document.body.appendChild(r.domElement);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 2.3));
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(-30, 60, -40);
scene.add(sun);
const DIR = new THREE.Vector3(-24, 9, -84).normalize(); // de dónde mira la cámara del visor
const DIST = +(q.get('dist') || 79);

// Encuadre: los ojos del personaje en el centro de la foto
function shoot(state, w, h, x = 0, y = 0) {
  const m = H.buildCharacter(state);
  scene.add(m);
  const sex = state.sex;
  const a = H.pivotAt(new THREE.Vector3(), sex, 'eyeL', null, 0), b = H.pivotAt(new THREE.Vector3(), sex, 'eyeR', null, 0);
  const eye = a.add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, +(q.get('dy') || 0), 0));
  const cam = new THREE.PerspectiveCamera(30, w / h, 1, 1000);
  cam.position.copy(eye).addScaledVector(DIR, DIST);
  cam.lookAt(eye);
  r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); r.setScissorTest(true);
  r.render(scene, cam);
  scene.remove(m); H.disposeCharacter(m);
}
const save = (name, url) => fetch('/__save?name=' + encodeURIComponent(name), { method: 'POST', body: url });

(async () => {
  await H.loadPack();
  const modo = q.get('modo');
  if (modo === 'fotos') {
    r.setSize(W, HH, false);
    const only = q.get('ids')?.split(',');
    for (const m of mates) {
      if (only && !only.includes(m.id)) continue;
      r.clear(); shoot(m.state, W, HH);
      await save(m.id, r.domElement.toDataURL('image/png'));
    }
  } else if (modo === 'prendas') {
    const sex = q.get('sex') || 'male', cat = q.get('cat') || 'clothing';
    const list = H.pack.equipment[cat], cols = 8, cw = 180, ch = 240, rows = Math.ceil(list.length / cols);
    r.setSize(cols * cw, rows * ch, false);
    r.setClearColor(0x777777, 1); r.setScissorTest(false); r.clear();
    list.forEach((_, i) => {
      const s = H.defaultState(sex);
      s[cat] = i; s.hair = 0;
      if (cat !== 'clothing') s.clothing = 1;
      shoot(s, cw, ch, (i % cols) * cw, (rows - 1 - Math.floor(i / cols)) * ch);
    });
    await save(`prendas-${cat}-${sex}`, r.domElement.toDataURL('image/png'));
  }
  if (modo === 'hoja') {
    // Todos los matemáticos (en el orden del JSON) en una cuadrícula, para revisar los outfits
    const cols = 10, cw = 150, ch = 200, rows = Math.ceil(mates.length / cols);
    r.setSize(cols * cw, rows * ch, false);
    r.setClearColor(0x808080, 1); r.setScissorTest(false); r.clear();
    mates.forEach((m, i) => shoot(m.state, cw, ch, (i % cols) * cw, (rows - 1 - Math.floor(i / cols)) * ch));
    await save('hoja', r.domElement.toDataURL('image/png'));
  }
  if (modo === 'base') {
    // Color dominante de cada prenda sin tono, por sexo: sirve para calcular el outfitTone que da un color dado
    const res = {};
    for (const sex of ['male', 'female']) res[sex] = H.pack.equipment.clothing.map((_, i) => { const s = H.defaultState(sex); s.clothing = i; return H.outfitColor(s); });
    await save('base.json', JSON.stringify(res));
  }
  await fetch('/__done', { method: 'POST' });
})();
