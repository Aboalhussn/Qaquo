// Simple shapes and silence that stand in for a part of the paint mode that did not load, so a match always runs.
import * as THREE from 'three';
import { BODY } from '../../shared/paint/config.js';
import { MAP } from '../../shared/paint/map.js';
import { createGrid, readDrop, DROP } from '../../shared/paint/grid.js';
import { flightAt } from '../../shared/paint/sim.js';
const no = () => {};
export const plain = {
  createPainter: null, createHands: null, // people.js; without it the capsule below
  createCharacter(id, { teamColor }) { const root = new THREE.Group(), hand = new THREE.Object3D(), m = new THREE.Mesh(new THREE.CapsuleGeometry(BODY.radius * 0.8, BODY.height - 0.7, 4, 12), new THREE.MeshLambertMaterial({ color: teamColor })); m.position.y = BODY.height / 2; hand.position.set(0.4, 1.1, -0.3); root.add(m, hand); return { root, hand, height: BODY.height, update(dt, s) { hand.rotation.x = s.pitch || 0; } }; },
  createArena() {
    const root = new THREE.Group(), grid = createGrid(MAP), tone = { deck: 0x4b5478, gate: 0x9fe8ff, rail: 0x3b4468, back: 0x8893b5, crate: 0xc7a06b, container: 0x2f8f9e }; let keep = null; const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(20, 40, 12); root.add(sun, new THREE.HemisphereLight(0xcfeaff, 0xa89878, 1.6));
    for (const s of MAP.solids) { const X = s.x1 - s.x0, Y = s.y1 - s.y0, Z = s.z1 - s.z0, g = new THREE.BoxGeometry(X, Y, Z), gate = s.kind === 'gate'; if (s.ramp) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const a = s.ramp[0] === 'x' ? p.getX(i) > 0 : p.getZ(i) > 0; if (a !== (s.ramp[1] === '+')) p.setY(i, s.yl - s.y0 - Y / 2); } g.computeVertexNormals(); } const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: tone[s.kind] ?? 0xd8d2c6, transparent: gate, opacity: gate ? 0.25 : 1 })); m.position.set((s.x0 + s.x1) / 2, s.y0 + Y / 2, (s.z0 + s.z1) / 2); root.add(m); }
    return { root, grid, sun, addDrops(b) { const v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let o = 0; o + DROP <= b.byteLength; o += DROP) grid.splat(readDrop(v, o)); }, setSheet: p => grid.unpack(p), clear: () => grid.clear(), update: no, setOwn: no,
      overview(c, k) { c.position.lerp(new THREE.Vector3(34 * (1 - k) + 0.01, 74, 0), k); c.lookAt(0, 0, 0); }, apply(s) { keep = [s.background, s.fog]; s.background = new THREE.Color(0x8fd0f5); s.fog = null; }, restore(s) { if (keep) [s.background, s.fog] = keep; keep = null; }, dispose: no };
  },
  createArm() { const root = new THREE.Group(), muzzle = new THREE.Object3D(), m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.5), new THREE.MeshLambertMaterial({ color: 0x2a3160 })); m.position.z = -0.2; muzzle.position.z = -0.5; root.add(m, muzzle); return { root, muzzle, fore: [0, 0, -0.21], kick: no, update: no, icon: '', dispose: no }; },
  createTank(color) { const root = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.35, 10), new THREE.MeshLambertMaterial({ color })); return { root, level: no, dispose: no }; },
  createHands: null, createPainter: null, armIcon: id => `<svg viewBox="0 0 48 32"><text x="24" y="24" text-anchor="middle" font-size="22" fill="currentColor">${id + 1}</text></svg>`, bombIcon: null, specialIcon: null,
  createDiver(color) { const root = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8).scale(1, 0.35, 1), new THREE.MeshLambertMaterial({ color })); return { root, update: no }; },
  createPaintFx(scene) { const g = new THREE.SphereGeometry(0.16, 8, 6), live = new Map(); return { shot(id, f, s, color) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color })); m.t = 0; m.f = f; scene.add(m); live.set(id, m); }, stop(id) { live.get(id)?.removeFromParent(); live.delete(id); }, bomb(id, f, c) { this.shot(id, f, null, c); }, burst: no, boom: no, storm: no, slam: no, out: no, spawn: no, landing: no, trail: no, number: no, laser: no,
    update(dt) { for (const [id, m] of live) { m.t += dt; flightAt(m.f, m.t, m.position); if (m.t > m.f.end.t) this.stop(id); } }, clear() { for (const id of live.keys()) this.stop(id); }, dispose: no }; },
  createPaintSound: () => ({ unlock: no, play: no, loop: no, listener: no, mute: no }),
};
// vite leaves files that do not exist out of this list
const files = import.meta.glob(['./arena.js', './arms.js', './diver.js', './fx.js', './sound.js', './people.js']);
export async function loadParts() { const out = { ...plain }; await Promise.all(Object.values(files).map(f => f().then(m => { for (const k in plain) if (m[k]) out[k] = m[k]; }, e => console.warn('paint mode part missing', e)))); return out; }
