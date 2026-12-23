// Camera, effects, strips and ramps with stand-in karts and hand-made states. No loop: window.shot(name) steps a clock and draws one frame.
import * as THREE from 'three';
import { createWorld } from '../../world/index.js';
import { createEnv, roadHeading } from '../sim/env.js';
import { createKart } from '../sim/state.js';
import { BOOST, DRIFT } from '../sim/config.js';
import { createChaseCamera } from '../render/camera.js';
import { createEffects } from '../render/effects.js';
import { createFeatureViews } from '../render/featureViews.js';

const quality = new URLSearchParams(location.search).get('q') || 'high';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NeutralToneMapping; document.body.append(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.2, 1500);
const world = await createWorld(scene, { quality }), T = world.track.data;
const env = createEnv({ track: T, groundAt: world.groundAt, walls: world.walls, startSlots: world.startSlots, pickupSpots: world.pickupSpots });
const box = (w, h, d, x, y, z, color, g) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.5 })); m.position.set(x, y, z); g.add(m); };
function standIn(color) {
  const g = new THREE.Group(); box(0.9, 0.4, 2, 0, 0.42, 0, color, g); box(0.7, 0.5, 0.5, 0, 0.8, 0.55, 0xfff4de, g); box(0.44, 0.5, 0.4, 0, 0.85, 0.1, 0x2b3a67, g); box(0.4, 0.36, 0.4, 0, 1.24, 0.1, color, g);
  for (const x of [-0.62, 0.62]) for (const z of [-0.66, 0.62]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 18), new THREE.MeshStandardMaterial({ color: 0x23252c, roughness: 0.8 })); m.rotation.z = Math.PI / 2; m.position.set(x, 0.34, z); g.add(m); }
  return g;
}

let fx, feats, chase, groups = [];
const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
function place(k, s, d, { turn = 0, y = null, travel = 0 } = {}) {
  const p = T.at(s, d), g = env.ground(p.x, p.z, p.i), h = roadHeading(T, s), a = env.ground(p.x - Math.sin(h) * 0.6, p.z - Math.cos(h) * 0.6, p.i).y, b = env.ground(p.x + Math.sin(h) * 0.6, p.z + Math.cos(h) * 0.6, p.i).y;
  k.s = s; k.d = d; k.hint = g.i; k.position = { x: p.x, y: y ?? g.y, z: p.z }; k.travel = h + travel; k.heading = h + turn; k.grounded = y === null; k.surface = g.surface;
  Q.setFromEuler(E.set(y === null && Math.abs(a - b) < 0.9 ? Math.atan2(a - b, 1.2) : 0, h, 0)).multiply(Q2.setFromEuler(E.set(0, turn, 0))); k.quaternion = { x: Q.x, y: Q.y, z: Q.z, w: Q.w };
  return g;
}
// Each scene: (kart list, time, events) sets everything for that moment. t runs from 0 to `until`.
const drift = (level, until = 1.3, extra = {}) => ({
  until, s: 1290, ...extra, step([k], t, ev, once) {
    const side = T.curv[T.at(this.s + t * 24).i] > 0 ? 1 : -1; k.speed = 24; place(k, this.s + t * 24, side * 1.5, { turn: -side * 0.5 * Math.min(1, t * 4) }); k.steer = side * 0.6;
    const lv = this.pop && t < this.pop ? level - 1 : level; k.drift = { on: true, side, charge: 1, level: lv }; if (this.pop && t >= this.pop) once('pop', () => ev.push({ type: 'driftLevel', kart: k.id, level }));
  },
});
const boost = (kind, mult, s, until = 0.9) => ({ until, step([k], t, ev, once) { k.speed = 36; place(k, s + t * 36, 0); if (t > 0.25) { once('b', () => ev.push({ type: 'boost', kart: k.id, kind })); k.boost = { time: 1, mult, kind }; } } });
const SCENES = {
  drift0: drift(0), drift1: drift(1), drift2: drift(2), drift3: drift(3), pop1: drift(1, 1.0, { pop: 0.94 }), pop3: drift(3, 1.0, { pop: 0.93 }),
  boost: boost('item', BOOST.item.mult, 1030), driftboost: boost('drift', DRIFT.levels[2].mult, 1030), boostpop: boost('strip', 1.35, 1030, 0.33),
  strip: { until: 0.8, step([k], t) { k.speed = 27; place(k, 696 - 9 - 0.8 * 27 + t * 27, 1); } },
  stripnear: { until: 0.8, step([k], t) { k.speed = 27; place(k, 942 - 4 - 0.8 * 27 + t * 27, -0.6); } },
  bigdrift: { ...drift(3), big: true }, bigboost: { ...boost('item', 1.4, 1030), big: true }, bigspin: { big: true, until: 0.62, step(ks, t, ev, once) { SCENES.spin.step(ks, t, ev, once); } },
  stripfar: { until: 0.8, step([k], t) { k.speed = 27; place(k, 942 - 26 - 0.8 * 27 + t * 27, 0); } },
  ramp: { until: 0.8, step([k], t) { k.speed = 27; place(k, 1482 - 11 - 0.8 * 27 + t * 27, 1.2); } },
  rampside: { until: 0.1, step([k], t) { place(k, 1484, -2.2); }, cam: [1487, -4, 2.4, 1486, 2.8, 0.6] },
  rampback: { until: 0.1, step([k], t) { place(k, 1484, -2.2); }, cam: [1499, -1, 2.2, 1488, 2.6, 0.5] },
  jump: { until: 1.05, ...jump(1.05) }, land: { until: 1.62, ...jump(1.62) },
  hop: { until: 0.5, step([k], t, ev, once) { k.speed = 24; const a = t - 0.38, y = a > 0 && a < 0.3 ? 4.6 * a - 15 * a * a : 0, p = T.at(1050 + t * 24, 0); place(k, 1050 + t * 24, 0, y > 0 ? { y: p.y + y } : {}); if (a > 0) once('h', () => ev.push({ type: 'hop', kart: k.id })); } },
  grass: { until: 1, step([k], t) { k.speed = 18; place(k, 1050 + t * 18, 13.5); } },
  sand: { until: 1, step([k], t) { k.speed = 18; place(k, 1050 + t * 18, 13.5); k.surface = 'sand'; } },
  spin: { until: 0.62, step([k], t, ev, once) { k.speed = 14; const a = Math.max(0, t - 0.3); place(k, 1050 + t * 14, 0, { turn: a * 9 }); if (a) { k.spin = 1; once('s', () => ev.push({ type: 'spin', kart: k.id })); } } },
  bump: { until: 0.86, n: 2, step([k, o], t, ev, once) { k.speed = o.speed = 26; place(k, 1050 + t * 26, -0.8); place(o, 1050.4 + t * 26, 0.75); if (t > 0.8) once('b', () => ev.push({ type: 'bump', kart: k.id, other: o.id, power: 9, x: (k.position.x + o.position.x) / 2, y: k.position.y, z: (k.position.z + o.position.z) / 2 })); } },
  pack: { until: 1.4, n: 6, s: 1290, step(ks, t, ev, once) { ks.forEach((k, i) => { const s = 1290 + t * 24 + [0, 5, 7, 10, 13, 16][i], side = T.curv[T.at(s).i] > 0 ? 1 : -1; k.speed = 24; const dr = i !== 1 && i !== 4; place(k, s, [0, -3.4, 2.6, -1.6, 3.6, 0.6][i], { turn: dr ? -side * 0.45 : 0 }); k.drift = { on: dr, side, charge: 1, level: [3, 0, 2, 1, 0, 3][i] }; if (!dr) k.boost = { time: 1, mult: 1.4, kind: i === 1 ? 'item' : 'strip' }; }); } },
};
function jump() {
  const V = 30, top = 1489.5, t0 = 0.6, vy = 7.5; return { step([k], t, ev, once) {
    k.speed = V; const s = top + (t - t0) * V, a = t - t0;
    if (a <= 0) { place(k, s, 2.8); return; }
    const y0 = T.at(top).y + 1.25, y = y0 + vy * a - 15 * a * a, g = T.at(s).y; k.airTime = a; k.vy = vy - 30 * a;
    if (y > g) { place(k, s, 2.8, { y }); if (a > 0.3) once('t', () => ev.push({ type: 'trick', kart: k.id })); } else { place(k, s, 2.8); once('l', () => ev.push({ type: 'land', kart: k.id })); }
  } };
}

window.shot = (name, { fps = 60, until = null, live = false } = {}) => {
  let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same picture every time
  const sc = SCENES[name]; fx?.dispose(); feats?.dispose(); for (const g of groups) scene.remove(g);
  const karts = Array.from({ length: sc.n || 1 }, (_, i) => createKart({ id: 'k' + i, kart: 'sagr' }));
  groups = karts.map((k, i) => { const g = standIn([0xf0202c, 0x7a5cff, 0x19b98a, 0xffa51f, 0xff5fa8, 0x2f7bff][i]); scene.add(g); return g; });
  if (sc.big) for (const g of groups) g.scale.set(1.5, 1.7, 1.35);
  feats = createFeatureViews({ scene, env, quality }); fx = createEffects({ scene, camera: cam, env, root: document.body, quality }); chase = createChaseCamera(cam);
  const views = new Map(karts.map((k, i) => [k.id, { group: groups[i], position: groups[i].position, model: sc.big ? { rig: { exhaust: [0.5, 0.9, 1.5], rearWheel: [0.93, 0.58, 0.84], halfWidth: 1.15, length: 2.9, height: 2.45 } } : {} }])), state = { karts, phase: 'racing' }, done = new Set(), log = [], dt = 1 / fps; let t = 0;
  const once = (id, f) => { if (!done.has(id)) { done.add(id); f(); } }, end = until ?? sc.until, start = performance.now();
  for (let n = Math.round(end * fps), i = 0; i <= n; i++) {
    t = i * dt; const ev = []; sc.step(karts, t, ev, once);
    karts.forEach((k, j) => { groups[j].position.copy(k.position); groups[j].quaternion.copy(k.quaternion); });
    chase.update(dt, karts[0], env, { ...karts[0].position, heading: karts[0].heading }); chase.onEvents(ev, karts[0]); feats.update(dt, t); fx.update(dt, state, views, ev, 'k0');
    if (live) r.render(scene, cam);
    log.push([cam.position.x, cam.position.y, cam.position.z, cam.fov, karts[0].position.y]);
  }
  if (sc.cam) { const [s, d, y, s2, d2, y2] = sc.cam, a = T.at(s, d), b = T.at(s2, d2); cam.position.set(a.x, a.y + y, a.z); cam.up.set(0, 1, 0); cam.lookAt(b.x, b.y + y2, b.z); }
  const cpu = performance.now() - start; r.render(scene, cam); const calls = r.info.render.calls, vis = []; scene.traverse(o => { if (/^(fx-|ramps|strips)/.test(o.name) && o.visible) vis.push(o.name); });
  return { calls, effects: vis, cpuPerStep: +(cpu / (end * fps)).toFixed(3), fov: +cam.fov.toFixed(1), log };
};
// Largest gap between the drawn ramps/strips and env.ground, in metres.
window.checkSurfaces = () => {
  feats ??= createFeatureViews({ scene, env, quality }); const ray = new THREE.Raycaster(), out = { ramp: 0, strip: 0, missed: 0 }, down = new THREE.Vector3(0, -1, 0); feats.root.updateMatrixWorld(true);
  for (const [key, list, name] of [['ramp', env.features.ramps, 'ramps'], ['strip', env.features.strips, 'strips']]) for (const f of list) for (let i = 0; i < 300; i++) {
    const p = T.at(f.s + f.length * (0.01 + 0.98 * Math.random()), f.d + (Math.random() - 0.5) * f.width * 0.97), g = env.ground(p.x, p.z, p.i); ray.set(new THREE.Vector3(p.x, g.y + 5, p.z), down);
    const h = ray.intersectObject(feats.root.getObjectByName(name))[0]; if (h) out[key] = Math.max(out[key], Math.abs(h.point.y - g.y)); else out.missed++;
  }
  return out;
};
window.ready = true;
