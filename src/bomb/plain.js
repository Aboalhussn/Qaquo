// Simple shapes and silence that stand in for a part of the bomb mode that did not load, so a round always runs.
import * as THREE from 'three';
import { BODY } from '../../shared/bomb/config.js';
const no = () => {}, TINT = [0xe5473a, 0x23b7ad, 0xe43d9a, 0xc8743a, 0x7d4bc4, 0x8f5d38];
const mesh = (g, c) => { const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c })); m.castShadow = true; return m; };
const free = root => () => { root.removeFromParent(); root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); };
export const plain = {
  async createPlace(yard) {
    const root = new THREE.Group(), sun = new THREE.DirectionalLight(0xfff0d8, 2.6), waves = [null, new THREE.Group(), new THREE.Group(), new THREE.Group()]; root.name = 'yard'; sun.position.set(18, 34, 12); root.add(sun, new THREE.HemisphereLight(0xcfeaff, 0xa89878, 1.7)); for (const w of waves) if (w) root.add(w);
    const tone = { rim: 0xb9a184, roof: 0xd8c7a4, hallwall: 0xe6d6b4, office: 0x7fb3a8, redbus: 0xd8433a, van: 0xe9b949, coach: 0x4f9bd0, shade: 0xf0883e, taxi: 0xffb21e, tyres: 0x33363f, deck: 0xa9794a, plank: 0xb88a57 }, ground = mesh(new THREE.CircleGeometry(yard.r + 4, 48).rotateX(-Math.PI / 2), 0xcdb894); root.add(ground);
    for (const s of yard.solids) { const Y = s.y1 - s.y0, g = new THREE.BoxGeometry(s.hx * 2, Y, s.hz * 2); if (s.tilt) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + s.tilt * s.sign * (s.along === 'x' ? Math.sign(p.getX(i)) : Math.sign(p.getZ(i)))); g.computeVertexNormals(); } const m = mesh(g, tone[s.t] ?? 0xb7a27e); m.position.set(s.x, (s.y0 + s.y1) / 2, s.z); m.rotation.y = s.rot; (waves[s.wave] || root).add(m); }
    let was = {}; return { id: yard.id, layout: yard.layout, root, enter(scene) { was = { bg: scene.background, fog: scene.fog, env: scene.environment }; scene.background = new THREE.Color(0x9fd6ff); scene.fog = null; scene.environment = null; scene.add(root); }, leave(scene) { scene.remove(root); scene.background = was.bg; scene.fog = was.fog; scene.environment = was.env; },
      update(dt, o) { const f = o?.shape?.fallen || 0; for (let i = 1; i < 4; i++) waves[i].position.y = f >= i ? Math.max(-14, waves[i].position.y - dt * 12) : 0; }, dispose: free(root) };
  },
  createStar() { const root = mesh(new THREE.OctahedronGeometry(0.32), 0xffd23a); return { root, update(dt) { root.rotation.y += dt * 2; }, take() { root.visible = false; }, dispose: free(root) }; },
  createBox() { const root = new THREE.Group(), m = mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), 0x8b5cf6); m.position.y = 0.4; root.add(m); return { root, update(dt) { m.rotation.y += dt; }, take() { root.visible = false; }, dispose: free(root) }; },
  createBombModel({ n = 0 } = {}) { const root = new THREE.Group(); root.add(mesh(new THREE.SphereGeometry(0.17, 16, 12), n ? 0x7a2fbf : 0x20263f)); const f = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12), 0xffc531); f.position.y = 0.21; root.add(f); return { root, update: no, dispose: free(root) }; },
  createEyes({ scene, camera, char, look }) {
    const root = new THREE.Group(), c = TINT[char] ?? 0xffc531, l = mesh(new THREE.SphereGeometry(0.075, 12, 10), c), r = mesh(new THREE.SphereGeometry(0.075, 12, 10), c), b = plain.createBombModel(), fwd = new THREE.Vector3(); l.position.set(-0.24, -0.22, -0.5); r.position.set(0.24, -0.22, -0.5); b.root.position.set(0.1, -0.2, -0.55); root.add(l, r, b.root); scene.add(root); let eye = BODY.eye;
    return { root, event: no, update(dt, v) { eye += ((v.w.low ? BODY.lowEye : BODY.eye) - eye) * (1 - Math.exp(-14 * dt)); b.root.visible = !!v.bomb && !v.flying; camera.rotation.order = 'YXZ'; camera.position.set(v.x, v.y + eye, v.z); camera.rotation.set(v.pitch, v.yaw, 0); camera.updateMatrixWorld(); root.position.copy(camera.position); root.quaternion.copy(camera.quaternion); root.visible = !v.lost; return { done: false }; }, dispose() { b.dispose(); free(root)(); } };
  },
  createToy(char) { const root = new THREE.Group(), body = mesh(new THREE.CapsuleGeometry(0.3, 1.05, 4, 12), TINT[char] ?? 0x888888), hand = new THREE.Object3D(), eyes = mesh(new THREE.BoxGeometry(0.34, 0.12, 0.1), 0xffffff); body.position.y = 0.85; eyes.position.set(0, 1.3, -0.28); hand.position.set(0.25, 1.25, -0.5); root.add(body, eyes, hand); let t = 0; return { root, hand, height: 1.7, update(dt, s) { t += dt; body.scale.y = s.slide ? 0.5 : 1; body.position.y = s.slide ? 0.42 : 0.85 + (s.win ? Math.abs(Math.sin(t * 7)) * 0.3 : 0); eyes.position.y = s.slide ? 0.7 : 1.3; }, dispose: free(root) }; },
  createSound: () => ({ unlock: no, play: no, listener: no, mute: no, loop: () => ({ set: no, stop: no }) }),
};
// The real parts, each on its own: one that is missing or broken is replaced by its simple shape.
const files = import.meta.glob(['./maps/index.js', './props.js', './bomb-model.js', './view/index.js', './cast/index.js', './sound.js']);
export async function loadParts() { const out = { ...plain }; await Promise.all(Object.entries(files).map(([k, f]) => f().then(m => { for (const n in plain) if (m[n]) out[n] = m[n]; }, e => console.warn('bomb mode part missing', k, e)))); return out; }
// Calls one part and puts the simple one in its place when it throws
export function make(P, name, ...a) { try { return P[name](...a); } catch (e) { if (P[name] === plain[name]) throw e; console.error('bomb mode part broken', name, e); P[name] = plain[name]; return plain[name](...a); } }
