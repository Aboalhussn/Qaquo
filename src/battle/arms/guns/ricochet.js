// «صدى»: echo carbine. A tuning fork for a barrel: two long tines with open air between them; a light bead jumps to and fro in the gap.
import * as THREE from 'three';
import { merge, plate, box, pipe, P, INK, GRAPH, SLATE, STEEL, PALE, matte, satin, metal, glow } from './kit.js';
const PINK = 0xf02ab4, HOT = 0xff8ade, S = [-1, 1], AXIS = 0.108, BEAD = 0.215, HINGE = [0.09, 0.15], TAIL = [-0.075, 0.108], HULL = 0x3f4862;
const flat = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const sides = (pts, x, t, colour, o = {}, b = 0.002) => S.map(s => plate(pts, t, colour, { ...o, x: s * x }, b));
const rel = pts => pts.map(([f, y]) => [f - HINGE[0], y - HINGE[1]]);
export default function () {
  const body = merge([
    // breech: short, deep, cut like a mouth where the fork begins
    plate([[-0.09, 0.062], [-0.108, 0.09], [-0.1, 0.148], [-0.06, 0.168], [0.1, 0.168], [0.2, 0.15], [0.168, 0.108], [0.2, 0.066], [0.16, 0.046], [-0.04, 0.044]], 0.058, HULL, satin, 0.009),
    ...sides([[-0.074, 0.1], [-0.066, 0.146], [-0.044, 0.158], [0.09, 0.158], [0.132, 0.138], [0.104, 0.108], [0.128, 0.078], [0.05, 0.078], [0.03, 0.09]], 0.0305, 0.012, PALE, satin, 0.004),
    // the mark: an echo, three shrinking chevrons
    ...[[0.056, 0.022], [0.028, 0.0165], [0.004, 0.011]].flatMap(([f, h]) => sides([[f - h * 0.7, AXIS + 0.012 + h], [f + 0.009 - h * 0.7, AXIS + 0.012 + h], [f + 0.009, AXIS + 0.012], [f + 0.009 - h * 0.7, AXIS + 0.012 - h], [f - h * 0.7, AXIS + 0.012 - h], [f, AXIS + 0.012]], 0.0365, 0.003, PINK, glow, 0.0006)),
    // lower tine
    plate([[0.13, 0.04], [0.15, 0.076], [0.6, 0.066], [0.628, 0.052], [0.6, 0.036], [0.4, 0.038], [0.33, 0.028], [0.2, 0.028]], 0.04, GRAPH, satin, 0.007),
    P(box(0.016, 0.008, 0.38), PINK, { y: 0.0775, z: -0.375, rx: -0.022, ...glow }),
    ...sides([[0.35, 0.044], [0.36, 0.06], [0.56, 0.055], [0.575, 0.045]], 0.0195, 0.005, SLATE, matte, 0.0015),
    // slanted fore grip
    plate([[0.215, 0.034], [0.305, 0.034], [0.29, 0.006], [0.268, -0.062], [0.232, -0.066], [0.226, -0.01]], 0.034, INK, matte, 0.007),
    // resonator behind the gap
    P(flat(pipe([[0, 0.14], [0.024, 0.14], [0.024, 0.18], [0.014, 0.196], [0, 0.196]], 6)), STEEL, { y: AXIS, ...metal }),
    // sights
    plate([[-0.05, 0.164], [-0.036, 0.186], [-0.022, 0.186], [0.01, 0.164]], 0.026, INK, matte, 0.003),
    // grip, guard, trigger
    plate([[-0.05, 0.05], [0.026, 0.05], [0.01, -0.03], [-0.014, -0.12], [-0.03, -0.134], [-0.088, -0.118], [-0.056, -0.03]], 0.044, INK, matte, 0.009),
    ...sides([[-0.036, 0.024], [0.008, 0.024], [-0.004, -0.03], [-0.026, -0.1], [-0.062, -0.092], [-0.042, -0.03]], 0.021, 0.006, SLATE, matte, 0.002),
    plate([[0.02, 0.048], [0.026, -0.022], [0.096, -0.022], [0.146, 0.032], [0.132, 0.036], [0.09, -0.01], [0.038, -0.01], [0.034, 0.048]], 0.018, INK, satin, 0.002),
    plate([[0.05, 0.05], [0.066, 0.05], [0.058, 0.028], [0.066, 0.006], [0.054, 0.006], [0.046, 0.028]], 0.011, STEEL, metal, 0.002),
  ]);
  // upper tine, hinged at the breech
  const tine = merge([
    plate(rel([[0.09, 0.14], [0.08, 0.164], [0.13, 0.176], [0.34, 0.182], [0.56, 0.172], [0.66, 0.152], [0.672, 0.14], [0.65, 0.144], [0.17, 0.14]]), 0.042, INK, satin, 0.007),
    plate(rel([[0.15, 0.174], [0.17, 0.188], [0.34, 0.194], [0.52, 0.184], [0.6, 0.166], [0.34, 0.174]]), 0.034, PALE, satin, 0.005),
    ...sides(rel([[0.22, 0.152], [0.232, 0.168], [0.4, 0.17], [0.42, 0.153]]), 0.0205, 0.005, SLATE, matte, 0.0015),
    P(box(0.016, 0.008, 0.42), PINK, { y: 0.1315 - HINGE[1], z: -0.4 + HINGE[0], rx: 0.008, ...glow }),
    plate(rel([[0.6, 0.158], [0.612, 0.178], [0.622, 0.178], [0.642, 0.152]]), 0.009, INK, matte, 0.002),
  ]);
  const bead = P(flat(new THREE.OctahedronGeometry(0.018, 0)), HOT, { s: [0.8, 0.9, 1.9], ...glow });
  // charge plugged into the tail
  const plug = merge([
    P(flat(pipe([[0, 0], [0.024, 0], [0.024, 0.11], [0, 0.11]], 6)), PINK, glow),
    P(flat(pipe([[0, -0.045], [0.022, -0.045], [0.032, -0.034], [0.032, -0.008], [0.02, 0.0], [0, 0.0]], 6)), SLATE, metal),
    P(new THREE.CircleGeometry(0.013, 6), PINK, { z: 0.0455, ...glow }),
  ]);
  return {
    len: 0.8, muzzle: [0, AXIS, -0.67], fore: [0, -0.012, -0.262], recoil: [0.045, 0.065], body,
    moves: [{ geo: bead, at: [0, AXIS, -BEAD] }, { geo: tine, at: [0, HINGE[1], -HINGE[0]] }, { geo: plug, at: [0, TAIL[1], -TAIL[0]] }],
    act(mv, { t, shot, re, left, ease }) {
      const [b, u, p] = mv, part = (a, z) => Math.min(1, Math.max(0, (re - a) / (z - a)));
      // the bead runs to the mouth and comes back in ever shorter jumps, like an echo
      const k = Math.min(1, shot / 0.36), jump = k < 1 ? Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k) ** 1.2 : 0;
      b.visible = re < 1 ? re > 0.78 : left > 0.001 || shot < 0.36; b.position.z = -BEAD - 0.42 * jump; b.rotation.z = t * 3; b.scale.setScalar(re < 1 ? Math.max(0.01, ease(part(0.78, 1))) : 1);
      // the fork rings: a fast shiver that dies out; it opens for the new charge
      const lift = re < 1 ? ease(part(0.0, 0.12)) - ease(part(0.76, 0.86)) : 0; u.rotation.x = 0.035 * Math.exp(-shot * 9) * Math.cos(shot * 90) + 0.13 * lift;
      const out = part(0.08, 0.28), d = re === 1 ? 0 : re < 0.42 ? out * out : 1 - ease(part(0.42, 0.66));
      p.visible = re === 1 || out < 1 || re > 0.42; p.position.z = -TAIL[0] + 0.24 * d; p.position.y = TAIL[1] - 0.12 * d * d; p.rotation.x = -0.5 * d;
    },
  };
}
