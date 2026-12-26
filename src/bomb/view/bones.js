// Bones of the first person. Right hand: wrist at the origin, fingers along -Z, back of the hand +Y, thumb towards -X. The left one is worked out as a right one and
// mirrored at the end. A pose = 16 angles in degrees, four for each of thumb, index, middle, ring: [splay, bend 1, bend 2, bend 3].
import * as THREE from 'three';
const D = Math.PI / 180;
export const FINGERS = [
  { at: [-0.040, -0.013, -0.026], rest: [-14, 46, 58], len: [0.040, 0.031, 0.022], r: [0.0215, 0.0200, 0.0190, 0.0172] },
  { at: [-0.0365, 0.002, -0.086], rest: [0, 13, 5], len: [0.036, 0.027, 0.020], r: [0.0186, 0.0180, 0.0174, 0.0160] },
  { at: [0.0010, 0.005, -0.092], rest: [0, 0, 0], len: [0.040, 0.029, 0.021], r: [0.0190, 0.0184, 0.0178, 0.0164] },
  { at: [0.0375, 0.000, -0.084], rest: [0, -14, -6], len: [0.033, 0.025, 0.019], r: [0.0180, 0.0173, 0.0166, 0.0154] },
];
export const FORE = 0, HAND = 1, finger = (i, k) => 2 + i * 3 + k, UPPER = 14, CUFF = 15, SIDE = 16, THIGH = 32, SHIN = 33, FOOT = 34, TOE = 35, LEG = 4, TORSO = 40, TAIL = 41, COUNT = 42;
export const ARM = { fore: 0.25, upper: 0.27 }, LEGS = { thigh: 0.42, shin: 0.40 };
const e = new THREE.Euler(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
const BASE = FINGERS.map(f => new THREE.Quaternion().setFromEuler(new THREE.Euler(f.rest[0] * D, f.rest[1] * D, f.rest[2] * D, 'YXZ')));
const PLACE = Array.from({ length: 12 }, (_, n) => { const i = n / 3 | 0, k = n % 3; return k ? new THREE.Vector3(0, 0, -FINGERS[i].len[k - 1]) : new THREE.Vector3(...FINGERS[i].at); });
export function links(pose, out) { // the 12 links in the space of the hand
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const o = i * 4; if (k) r.setFromEuler(e.set(-pose[o + 1 + k] * D, 0, 0)); else r.copy(BASE[i]).multiply(q.setFromEuler(e.set(-pose[o + 1] * D, pose[o] * D, 0, 'YXZ'))); m.compose(PLACE[i * 3 + k], r, one); const X = out[i * 3 + k]; if (k) X.multiplyMatrices(out[i * 3 + k - 1], m); else X.copy(m); } return out;
}
const mats = n => Array.from({ length: n }, () => new THREE.Matrix4());
export const REST = links(new Float32Array(16), mats(12)), REST_INV = REST.map(x => x.clone().invert());
// How the fingers have to bend to lie on a ball: middle c (in the space of the hand), radius R. fat = thickness factor of this toy's fingers
export function wrap(c, R, fat = 1, splay = [0, 0, 0, 0], most = [55, 85, 85, 70]) {
  const pose = new Float32Array(16), L = mats(12), p = new THREE.Vector3(), C = new THREE.Vector3(...c); for (let i = 0; i < 4; i++) pose[i * 4] = splay[i];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const f = FINGERS[i], o = i * 4 + 1 + k; let last = -25; for (let a = -25; a <= most[k + (i ? 1 : 0)] ; a += 1) { pose[o] = a; links(pose, L); let near = 9; for (const u of [0.45, 0.75, 1]) near = Math.min(near, p.set(0, 0, -f.len[k] * u).applyMatrix4(L[i * 3 + k]).distanceTo(C) - R - f.r[k + 1] * fat); if (near < 0.0005) break; last = a; } pose[o] = last; }
  return pose;
}
// The bones as three.js wants them, but written by hand: every matrix is in the space of the camera
export class Bones extends THREE.Skeleton {
  constructor() { super(Array.from({ length: COUNT }, () => new THREE.Bone())); }
  update() { if (this.boneTexture) this.boneTexture.needsUpdate = true; }
  set(i, mat) { mat.toArray(this.boneMatrices, i * 16); }
  gone(i) { this.boneMatrices.fill(0, i * 16, i * 16 + 15); this.boneMatrices[i * 16 + 15] = 1; } // everything of it in one point
}
