// Shapes of a hand and small sums for moving it. Everything is said for the right hand, in metres in front of the eye: x right, y up, -z away.
// Fingers: thumb, index, middle, ring; each [splay, bend 1, bend 2, bend 3] in degrees.
import * as THREE from 'three';
import { wrap } from './bones.js';
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ss = (a, b, x) => sm((x - a) / (b - a)), damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const F = (...l) => new Float32Array(l.flat());
export const HANDS = {
  relax: F([4, 6, 16, 12], [-2, 24, 30, 18], [0, 28, 34, 20], [2, 32, 38, 22]),
  loose: F([-4, 14, 26, 18], [-8, 50, 58, 34], [0, 54, 62, 36], [8, 58, 64, 38]),       // running
  fist: F([-16, 24, 42, 34], [-12, 76, 88, 58], [0, 78, 88, 60], [13, 80, 88, 60]),
  open: F([16, -6, 4, 4], [3, 4, 8, 6], [0, 2, 8, 6], [-3, 6, 9, 6]),
  wide: F([26, -12, -4, 0], [10, -6, 2, 2], [0, -8, 2, 2], [-10, -4, 3, 2]),             // fright, waiting for a catch, pushing
  flat: F([20, -10, 0, 0], [5, -12, 0, 2], [0, -14, 0, 2], [-5, -11, 0, 2]),               // palm on a wall
  hook: F([10, 10, 10, 6], [-2, 34, 42, 20], [0, 36, 42, 20], [2, 34, 42, 20]),           // over an edge
  thumb: F([24, -26, -10, -12], [-12, 76, 88, 58], [0, 78, 88, 60], [13, 80, 88, 60]),
  can: F([-6, 26, 30, 20], [-8, 50, 52, 34], [0, 52, 54, 34], [9, 54, 54, 34]),            // round a little can
};
export class Pose {
  constructor() { this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.a = new Float32Array(16); }
  copy(o) { this.p.copy(o.p); this.q.copy(o.q); this.a.set(o.a); return this; }
  set(x, y, z, rx, ry, rz, a) { this.p.set(x, y, z); this.q.setFromEuler(E.set(rx, ry, rz, 'YXZ')); this.a.set(a); return this; }
  to(o, k, arc = 0) { if (k <= 0) return this; this.p.lerp(o.p, k); if (arc) this.p.y += arc * Math.sin(k * Math.PI); this.q.slerp(o.q, k); for (let i = 0; i < 16; i++) this.a[i] += (o.a[i] - this.a[i]) * k; return this; }
  bend(o, k) { for (let i = 0; i < 16; i++) this.a[i] += (o[i] - this.a[i]) * k; return this; }
}
const E = new THREE.Euler(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m = new THREE.Matrix4();
// Turn of a hand whose palm looks along n and whose fingers point along f as well as they can
export function facing(q, nx, ny, nz, fx, fy, fz) { Y.set(-nx, -ny, -nz).normalize(); Z.set(-fx, -fy, -fz); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); return q.setFromRotationMatrix(m.makeBasis(X, Y, Z)); }
// Fingers round the bomb and where its middle is, seen from the hand. One per thickness of finger.
export function cupOf(fat, R) { const c = new THREE.Vector3(0.004, -0.029 * (0.6 + 0.4 * fat) - R - 0.001, -0.072); return { c, a: wrap(c.toArray(), R, fat, [10, 4, 0, -4]) }; }
export class Spring { constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; } step(dt, to = 0) { for (let n = Math.ceil(dt * 120), h = dt / n; n-- > 0;) { this.v += ((to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } rest() { this.x = this.v = 0; } }
// Two bones from a (shoulder, hip) to c (wrist, ankle): where the joint between them is. side = the way it sticks out. a is pulled along when c is too far away.
const d = new THREE.Vector3(), s = new THREE.Vector3();
export function joint(a, c, la, lb, side, out) { d.subVectors(c, a); let l = d.length(); const most = (la + lb) * 0.995; if (l > most) { a.addScaledVector(d, (l - most) / l); l = most; } d.normalize(); const u = clamp((la * la + l * l - lb * lb) / (2 * l), -la, la), h = Math.sqrt(Math.max(0, la * la - u * u)); s.copy(side).addScaledVector(d, -side.dot(d)).normalize(); return out.copy(a).addScaledVector(d, u).addScaledVector(s, h); }
// A bone at p whose +Z looks towards e, turned round that axis as near as it can to up
export function along(out, p, e, up) { Z.subVectors(e, p).normalize(); Y.copy(up).addScaledVector(Z, -up.dot(Z)); if (Y.lengthSq() < 1e-6) Y.set(0, 0, 1).addScaledVector(Z, -Z.z); Y.normalize(); X.crossVectors(Y, Z); return out.makeBasis(X, Y, Z).setPosition(p); }
