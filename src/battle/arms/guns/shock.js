// «عاصفة»: air-shock cannon. Stocky housing with a carry bar over the violet cell; three claws hold a core that floats in the open.
import * as THREE from 'three';
import { merge, plate, box, pipe, P, INK, GRAPH, SLATE, STEEL, PALE, matte, satin, metal, glow } from './kit.js';
const VIOLET = 0x7a45ff, HOT = 0x9468ff, S = [-1, 1], BORE = 0.104, NECK = 0.325, CORE = 0.462, CELL = [0.03, 0.204], HULL = 0x3f4862;
const flat = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const tube = (pts, colour, o = {}, seg = 8) => P(flat(pipe(pts, seg).rotateZ(Math.PI / seg)), colour, o);
const sides = (pts, x, t, colour, o = {}, b = 0.002) => S.map(s => plate(pts, t, colour, { ...o, x: s * x }, b));
// One claw in the plane through the bore: [forward from the neck, distance from the bore].
const claw = a => [
  plate([[-0.03, 0.036], [-0.03, 0.068], [0.045, 0.108], [0.15, 0.112], [0.235, 0.082], [0.282, 0.046], [0.225, 0.062], [0.145, 0.084], [0.075, 0.08], [0.03, 0.042]], 0.036, INK, satin, 0.006),
  plate([[0.0, 0.082], [0.045, 0.108], [0.15, 0.112], [0.215, 0.09], [0.2, 0.104], [0.148, 0.124], [0.04, 0.12]], 0.026, PALE, satin, 0.004),
  plate([[0.09, 0.0775], [0.143, 0.081], [0.215, 0.061], [0.205, 0.059], [0.142, 0.076], [0.095, 0.073]], 0.014, VIOLET, glow, 0.001),
].map(g => g.rotateZ(a));
export default function () {
  const body = merge([
    // housing: deep dark hull, cut keel
    plate([[-0.2, 0.052], [-0.224, 0.1], [-0.19, 0.166], [-0.12, 0.178], [0.17, 0.178], [0.25, 0.152], [0.264, 0.104], [0.25, 0.056], [0.205, 0.03], [-0.1, 0.036]], 0.088, HULL, satin, 0.014),
    plate([[0.08, 0.046], [0.27, 0.05], [0.29, 0.032], [0.255, 0.006], [0.13, 0.002], [0.1, 0.016]], 0.05, GRAPH, matte, 0.008),
    // pale shoulder shell that sweeps down to the neck
    ...sides([[-0.186, 0.102], [-0.166, 0.156], [-0.04, 0.166], [0.03, 0.138], [0.16, 0.138], [0.238, 0.118], [0.246, 0.094], [0.15, 0.106], [0.02, 0.106], [-0.05, 0.08], [-0.16, 0.08]], 0.045, 0.012, PALE, satin, 0.004),
    ...sides([[0.012, 0.09], [0.15, 0.09], [0.225, 0.078], [0.225, 0.071], [0.149, 0.083], [0.012, 0.083]], 0.0445, 0.003, VIOLET, glow, 0.0005),
    ...[0, 1, 2].flatMap(i => sides([[-0.15 + i * 0.03, 0.096], [-0.137 + i * 0.03, 0.096], [-0.117 + i * 0.03, 0.14], [-0.13 + i * 0.03, 0.14]], 0.0515, 0.003, INK, matte, 0.0008)), // intake cuts
    // butt pad
    plate([[-0.196, 0.036], [-0.216, 0.1], [-0.186, 0.176], [-0.216, 0.176], [-0.252, 0.104], [-0.226, 0.026]], 0.074, GRAPH, matte, 0.008),
    // stepped neck with coil rings
    tube([[0.0, 0.24], [0.066, 0.24], [0.066, 0.262], [0.048, 0.268], [0.048, 0.33], [0.036, 0.352], [0.0, 0.344]], SLATE, { y: BORE, ...satin }),
    ...[0.274, 0.298].map(f => tube([[0.046, f], [0.058, f + 0.002], [0.058, f + 0.012], [0.046, f + 0.014]], STEEL, { y: BORE, ...metal })),
    P(new THREE.CircleGeometry(0.03, 8, Math.PI / 8), HOT, { y: BORE, z: -0.353, ry: Math.PI, ...glow }),
    // carry bar over the cell
    plate([[-0.125, 0.168], [-0.098, 0.252], [0.1, 0.252], [0.19, 0.168], [0.148, 0.168], [0.086, 0.23], [-0.078, 0.23], [-0.09, 0.168]], 0.034, INK, satin, 0.005),
    plate([[-0.086, 0.249], [-0.08, 0.26], [0.082, 0.26], [0.096, 0.249]], 0.024, SLATE, matte, 0.003),
    ...[-0.074, 0.118].map(f => P(box(0.05, 0.03, 0.02), GRAPH, { y: 0.186, z: -f, ...matte })), // cradle
    // grip and guard
    plate([[-0.042, 0.04], [0.026, 0.04], [0.008, -0.03], [-0.02, -0.124], [-0.074, -0.114], [-0.048, -0.03]], 0.044, INK, matte, 0.009),
    plate([[0.02, 0.038], [0.03, -0.024], [0.078, -0.024], [0.108, 0.01], [0.096, 0.012], [0.072, -0.013], [0.04, -0.013], [0.032, 0.038]], 0.018, INK, matte, 0.002),
    plate([[0.036, 0.04], [0.05, 0.04], [0.044, 0.018], [0.05, 0.0], [0.04, 0.0], [0.034, 0.018]], 0.01, STEEL, metal, 0.002),
  ]);
  const claws = merge([0, 1, 2].flatMap(i => claw(i * Math.PI * 2 / 3)));
  const core = merge([P(flat(new THREE.IcosahedronGeometry(0.044, 0)), HOT, glow), P(flat(new THREE.TorusGeometry(0.061, 0.005, 3, 12)), STEEL, { rx: 1.1, ...metal })]);
  const cell = merge([
    tube([[0, -0.075], [0.02, -0.075], [0.02, 0.075], [0, 0.075]], VIOLET, glow, 6),
    ...[-0.082, -0.008, 0.066].map((f, i) => tube([[0, f], [0.0245, f], [0.0245, f + 0.016], [0, f + 0.016]], i === 1 ? INK : STEEL, metal, 6)),
  ]);
  return {
    len: 0.86, muzzle: [0, BORE, -0.6], fore: [0, 0.008, -0.2], recoil: [0.065, 0.05], body,
    moves: [{ geo: core, at: [0, BORE, -CORE] }, { geo: claws, at: [0, BORE, -NECK] }, { geo: cell, at: [0, CELL[1], -CELL[0]] }],
    act(mv, { t, shot, re, left, ease }) {
      const [c, k, m] = mv, part = (a, z) => Math.min(1, Math.max(0, (re - a) / (z - a)));
      // the shot throws the core forward and the claws open; the next core grows back between them
      const empty = re < 0.7 || (re === 1 && left <= 0.001), grow = re < 1 ? ease(part(0.7, 0.95)) : ease(Math.min(1, Math.max(0, (shot - 0.12) / 0.4))), off = shot < 0.07 && re === 1, size = off ? 1 + shot * 8 : empty ? 0 : grow;
      c.visible = size > 0.02; c.scale.setScalar(Math.max(0.02, size * (1 + 0.05 * Math.sin(t * 5)))); c.rotation.set(t * 0.9, t * 1.7, 0); c.position.z = -CORE - (off ? shot * 2 : 0); c.position.y = BORE + 0.003 * Math.sin(t * 2.6);
      const open = shot < 0.05 ? shot / 0.05 : 1 - ease(Math.min(1, (shot - 0.05) / 0.35)), shut = empty ? 0.2 : 0;
      k.scale.set(1 + 0.24 * open - shut, 1 + 0.24 * open - shut, 1 - 0.1 * open); k.rotation.z = 0.5 * open;
      // the spent cell slides out to the left, a fresh one slides in
      const out = part(0.06, 0.28), d = re === 1 ? 0 : re < 0.4 ? out * out : 1 - ease(part(0.4, 0.64));
      m.visible = re === 1 || out < 1 || re > 0.4; m.position.x = -0.22 * d; m.position.y = CELL[1] - 0.16 * d * d; m.rotation.z = 1.2 * d;
    },
  };
}
