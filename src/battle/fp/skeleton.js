// The bones of a hand. Right hand, metres: wrist at the origin, fingers along -Z, back of the hand +Y, thumb towards -X. The left hand is the mirror image in X.
// Used by the page, by the tool that bakes the skin (scripts/fp/bake-hand.mjs) and by the one that finds the grips (scripts/fp/bake-grips.mjs).
import { Matrix4, Quaternion, Vector3, Euler } from 'three';
const D = Math.PI / 180;
// at = first joint, rest = its own turn [x, y, z] in degrees, len = the three links, r = thickness at the four ends
export const FINGERS = [
  { name: 'thumb', at: [-0.0185, -0.0075, -0.02], rest: [-16, 42, 58], len: [0.045, 0.0345, 0.029], r: [0.0150, 0.0118, 0.0108, 0.0088] },
  { name: 'index', at: [-0.0300, 0.0022, -0.0885], rest: [0, 2, 3], len: [0.0455, 0.0275, 0.0235], r: [0.0108, 0.0094, 0.0086, 0.0068] },
  { name: 'middle', at: [-0.0090, 0.0052, -0.0935], rest: [0, 0, 0], len: [0.0500, 0.0310, 0.0245], r: [0.0109, 0.0096, 0.0088, 0.0070] },
  { name: 'ring', at: [0.0120, 0.0034, -0.0885], rest: [0, -2, -4], len: [0.0465, 0.0290, 0.0240], r: [0.0104, 0.0091, 0.0084, 0.0067] },
  { name: 'pinky', at: [0.0310, -0.0022, -0.0795], rest: [0, -5, -9], len: [0.0365, 0.0215, 0.0210], r: [0.0094, 0.0081, 0.0074, 0.0059] },
];
// Bones: 0 forearm, 1 hand, 2.. five fingers of three links. A pose = 20 angles in degrees, four a finger: [splay, bend 1, bend 2, bend 3]; for the thumb [swing, bend 1, bend 2, bend 3].
export const BONES = 17, POSE = 20, WRIST = 0.0;
// Half width and half height of the bare arm, z metres behind the wrist.
const S = (a, b, x) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
export const armSize = z => [0.0262 + 0.0168 * S(0.02, 0.24, z), 0.0192 + 0.0208 * S(0.015, 0.24, z)];
// Fingers a little apart and bent: this is how the skin was made, so no joint has to travel far.
export const REST = [0, 6, 8, 8, 7, 16, 20, 14, 0, 16, 20, 14, -7, 16, 20, 14, -14, 16, 20, 14];
const e = new Euler(), q = new Quaternion(), m = new Matrix4(), one = new Vector3(1, 1, 1);
const BASE = FINGERS.map(f => new Quaternion().setFromEuler(new Euler(f.rest[0] * D, f.rest[1] * D, f.rest[2] * D, 'YXZ')));
// Turn of link k of finger i, relative to the link before it.
export function link(i, k, pose, out) { const o = i * 4; if (k) return out.setFromEuler(e.set(-pose[o + 1 + k] * D, 0, 0)); return out.copy(BASE[i]).multiply(q.setFromEuler(e.set(-pose[o + 1] * D, pose[o] * D, 0, 'YXZ'))); }
export const offset = (i, k) => (k ? [0, 0, -FINGERS[i].len[k - 1]] : FINGERS[i].at);
const PLACE = Array.from({ length: 15 }, (_, n) => new Vector3(...offset(n / 3 | 0, n % 3))), r = new Quaternion();
// All 15 link matrices in the space of the hand.
export function matrices(pose, out = Array.from({ length: 15 }, () => new Matrix4())) {
  for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { m.compose(PLACE[i * 3 + k], link(i, k, pose, r), one); const M = out[i * 3 + k]; if (k) M.multiplyMatrices(out[i * 3 + k - 1], m); else M.copy(m); } return out;
}
export const HAND = 1.22; // size of the hands against the weapons, whose grips are a little big
