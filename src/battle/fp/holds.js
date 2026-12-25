// The baked grips of the war weapons, ready for the rig: { p, q, a } for each named hold; on = the moving part it rides on.
import GRIPS from './grips.js';
import { FREE, PINCH, NIP, KNOB, ROUND } from './poses.js';
import { Quaternion, Euler, Vector3 } from 'three';
import { HAND } from './skeleton.js';
const MAG = { pistol: 1, sniper: 1, launcher: 2, shock: 2, rifle: 1, frost: 1, ricochet: 2, blade: 2, smg: 1 }, D = Math.PI / 180;
// A hold given by the point of the hand that touches: point (right hand), turn [pitch, yaw, roll], where it goes on the part.
const by = (point, turn, to, a, left = true) => { const q = new Quaternion().setFromEuler(new Euler(turn[0] * D, turn[1] * D, turn[2] * D, 'YXZ')), v = new Vector3(left ? -point[0] : point[0], point[1], point[2]).multiplyScalar(HAND).applyQuaternion(q); return { p: [to[0] - v.x, to[1] - v.y, to[2] - v.z], q: q.toArray(), a }; };
export function holdsOf(key, kind, gun) {
  const G = GRIPS[key][kind], h = { R: G.R, L: G.L }; if (key === 'pistol') h.L = { ...FREE, p: [-0.3, -0.72, 0.06] }; /* held in one hand: the left one hangs free and only comes up to reload */ if (G.mag) h.mag = { ...G.mag, on: MAG[key] };
  if (key === 'rifle') h.bolt = { ...by(NIP, [-8, -38, 62], [-0.052, 0, 0], PINCH), on: 0 };
  if (key === 'smg') h.bolt = { ...by(NIP, [-8, -38, 62], [-0.05, 0, 0], PINCH), on: 0 };
  if (key === 'sniper') h.knob = { ...by(ROUND, [35, 20, -50], [0.083, -0.041, 0.048], KNOB, false), on: 0 };
  if (key === 'shotgun') { const at = gun.moves[0].position; h.L = { ...G.L, on: 0, from: [at.x, at.y, at.z] }; h.round = { ...by(NIP, [30, -20, 150], [0, -0.004, 0.01], PINCH), on: 2 }; h.round0 = h.round; }
  if (key === 'launcher') h.drum = { ...G.mag, p: [G.mag.p[0], G.mag.p[1] - 0.013, G.mag.p[2] - 0.01], on: 0, still: true }; // the drum turns, the hand does not
  return h;
}
