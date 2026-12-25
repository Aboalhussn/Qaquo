// «صقر»: long bolt-action. Bore line at y 0.118, scope line at y 0.236; butt at z 0.3, muzzle at z -0.98.
import * as THREE from 'three';
import { P, merge, plate, block, box, pipe, rod, INK, GRAPH, SLATE, STEEL, PALE, HP, matte, satin, metal, glow } from './kit.js';
const GOLD = 0xffc531, BORE = 0.118, EYE = 0.236, OCT = Math.PI / 8;
// Machined look: every face flat, eight sides with one side level.
const UP = 0x4d5872, soft = { rough: 0.5, metal: 0.08 };
const cut = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const tube = (pts, y, colour, o = {}, seg = 8) => P(cut(pipe(pts, seg).rotateZ(OCT)), colour, { y, ...o });
// Plate with windows cut through it.
const frame = (pts, holes, t, colour, o, b = 0.005) => { const v = a => a.map(p => new THREE.Vector2(p[0], p[1])), s = new THREE.Shape(v(pts)); s.holes = holes.map(h => new THREE.Path(v(h)));
  return P(new THREE.ExtrudeGeometry(s, { depth: t - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, -t / 2 + b).rotateY(HP), colour, o); };
const both = f => [f(1), f(-1)];
export default function () {
  const body = merge([
    // stock: open frame, pale cheek rest on two posts, ribbed pad
    frame([[-0.03, 0.15], [-0.1, 0.135], [-0.2641, 0.135], [-0.2742, 0.12], [-0.2822, -0.035], [-0.2675, -0.052], [-0.234, -0.042], [-0.1402, 0.022], [-0.075, 0.04], [-0.03, 0.045]], [[[-0.1168, 0.106], [-0.1, 0.066], [-0.1469, 0.046], [-0.2273, -0.008], [-0.2508, -0.008], [-0.2374, 0.106]]], 0.044, GRAPH, soft),
    plate([[-0.1, 0.148], [-0.1235, 0.17], [-0.2206, 0.176], [-0.2441, 0.148]], 0.05, PALE, matte, 0.008),
    ...[-0.142, -0.212].map(f => P(box(0.018, 0.02, 0.022), STEEL, { y: 0.142, z: -f, ...metal })),
    plate([[-0.268, 0.144], [-0.293, 0.138], [-0.2983, 0.05], [-0.3037, -0.05], [-0.276, -0.06]], 0.052, INK, matte, 0.007),
    // grip, trigger and guard
    plate([[0.03, 0.05], [-0.05, 0.05], [-0.066, 0.03], [-0.05, 0.0], [-0.09, -0.125], [-0.08, -0.14], [-0.036, -0.148], [-0.022, -0.135], [-0.018, -0.09], [0.004, -0.02], [0.028, 0.01]], 0.046, INK, matte, 0.01),
    plate([[0.02, 0.04], [0.105, 0.04], [0.11, -0.002], [0.095, -0.018], [0.0, -0.018], [0.004, -0.008], [0.088, -0.008], [0.097, 0.004], [0.094, 0.032], [0.02, 0.032]], 0.02, INK, satin, 0.002),
    P(box(0.01, 0.04, 0.012), STEEL, { y: 0.016, z: -0.05, rx: -0.25, ...metal }),
    // receiver: dark upper with a sloped back, darker lower
    plate([[-0.06, 0.09], [-0.06, 0.14], [-0.02, 0.168], [0.3, 0.168], [0.33, 0.15], [0.33, 0.09]], 0.062, UP, soft, 0.012),
    plate([[-0.04, 0.095], [0.33, 0.095], [0.33, 0.056], [0.24, 0.04], [-0.03, 0.036]], 0.056, INK, matte, 0.006),
    // fore end: one long wedge, pale side shells with a cut waist
    plate([[0.32, 0.158], [0.5, 0.15], [0.545, 0.128], [0.53, 0.095], [0.44, 0.058], [0.32, 0.05]], 0.056, GRAPH, soft, 0.009),
    ...both(s => plate([[0.1, 0.132], [0.115, 0.142], [0.44, 0.138], [0.505, 0.12], [0.45, 0.1], [0.32, 0.09], [0.28, 0.064], [0.19, 0.064], [0.155, 0.1]], 0.012, PALE, { x: s * 0.032, ...matte }, 0.004)),
    ...both(s => merge([0.35, 0.385, 0.42].map(f => P(box(0.003, 0.022, 0.018), INK, { x: s * 0.0385, y: 0.118, z: -f, rx: 0.45, ...matte })))),
    ...both(s => P(box(0.003, 0.005, 0.12), GOLD, { x: s * 0.0285, y: 0.081, z: -0.385, rx: 0.077, ...glow })),
    // barrel and brake
    tube([[0, 0.52], [0.026, 0.52], [0.026, 0.6], [0.0185, 0.62], [0.016, 0.88]], BORE, STEEL, metal),
    ...[0.665].map(f => tube([[0.0165, f - 0.006], [0.021, f - 0.006], [0.021, f + 0.006], [0.0165, f + 0.006]], BORE, SLATE, metal)),
    plate([[0.86, 0.132], [0.882, 0.146], [0.966, 0.142], [0.98, 0.132], [0.98, 0.104], [0.966, 0.094], [0.882, 0.09], [0.86, 0.104]], 0.046, INK, satin, 0.009),
    ...[0.897, 0.924, 0.951].map(f => P(box(0.048, 0.03, 0.011), STEEL, { y: BORE, z: -f, rx: 0.3, ...metal })),
    P(new THREE.CircleGeometry(0.012, 8), 0x07090f, { y: BORE, z: -0.9805, ry: Math.PI, ...matte }),
    // seam behind the shells, ejection port, two pins
    P(box(0.0634, 0.05, 0.004), INK, { y: 0.125, z: -0.075, rx: 0.35, ...matte }), P(box(0.004, 0.03, 0.09), INK, { x: 0.0305, y: BORE + 0.004, z: -0.02, ...matte }),
    P(cut(new THREE.CylinderGeometry(0.007, 0.007, 0.058, 6)), STEEL, { y: 0.064, z: 0, rz: HP, ...metal }),
    // rail and scope
    P(box(0.03, 0.012, 0.32), INK, { y: 0.172, z: -0.15, ...matte }),
    ...[0, 0.215].map(f => plate([[f - 0.024, 0.176], [f - 0.014, 0.22], [f + 0.034, 0.22], [f + 0.044, 0.176]], 0.036, SLATE, satin, 0.004)),
    ...[0.01, 0.225].map(f => tube([[0.026, f - 0.015], [0.034, f - 0.013], [0.034, f + 0.013], [0.026, f + 0.015]], EYE, SLATE, satin)),
    tube([[0.028, -0.108], [0.038, -0.11], [0.04, -0.1], [0.04, -0.055], [0.027, -0.03], [0.027, 0.245], [0.047, 0.3], [0.05, 0.31], [0.05, 0.375], [0.043, 0.38]], EYE, GRAPH, soft),
    tube([[0.0505, 0.35], [0.053, 0.351], [0.053, 0.359], [0.0505, 0.36]], EYE, GOLD, glow),
    tube([[0.043, 0.38], [0.041, 0.36]], EYE, INK, matte), P(new THREE.CircleGeometry(0.042, 8, OCT), 0xb8630c, { y: EYE, z: -0.364, ry: Math.PI, ...glow }), P(new THREE.CircleGeometry(0.03, 8, OCT), GOLD, { x: 0.006, y: EYE - 0.006, z: -0.3645, ry: Math.PI, ...glow }), P(new THREE.CircleGeometry(0.009, 4), 0xfff3c8, { x: -0.014, y: EYE + 0.016, z: -0.365, ry: Math.PI, ...glow }),
    P(new THREE.CircleGeometry(0.034, 8, OCT), 0x120d04, { y: EYE, z: 0.106, ...satin }), P(new THREE.RingGeometry(0.018, 0.023, 8, 1, OCT), GOLD, { y: EYE, z: 0.1075, ...glow }),
    block(0.052, 0.05, 0.056, INK, { y: EYE, z: -0.115, ...satin }, 0.01),
    P(cut(new THREE.CylinderGeometry(0.016, 0.018, 0.028, 8)), STEEL, { y: EYE + 0.038, z: -0.115, ...metal }), P(cut(new THREE.CylinderGeometry(0.014, 0.016, 0.022, 8)), STEEL, { x: -0.036, y: EYE, z: -0.115, rz: HP, ...metal }),
    // bipod folded forward under the barrel
    block(0.044, 0.026, 0.034, INK, { y: 0.082, z: -0.53, ...matte }, 0.006),
    ...both(s => P(rod(0.0075, [s * 0.017, 0.08, -0.535], [s * 0.02, 0.079, -0.715], 6), SLATE, metal)), ...both(s => P(box(0.016, 0.016, 0.03), INK, { x: s * 0.02, y: 0.079, z: -0.725, ...matte })),
  ]);
  const bolt = merge([P(rod(0.012, [0, 0, 0.1], [0, 0, 0.0], 8), STEEL, metal), P(rod(0.0085, [0.02, -0.002, 0.03], [0.074, -0.036, 0.046], 6), STEEL, metal), P(cut(new THREE.OctahedronGeometry(0.021, 1)), SLATE, { x: 0.082, y: -0.041, z: 0.048, ...soft }), P(box(0.004, 0.018, 0.066), STEEL, { x: 0.032, y: 0.004, z: -0.02, ...metal })]);
  const mag = merge([plate([[0.045, 0.045], [-0.045, 0.045], [-0.038, -0.07], [-0.03, -0.078], [0.05, -0.064], [0.056, -0.054]], 0.042, GRAPH, soft, 0.006), P(box(0.0435, 0.005, 0.06), GOLD, { y: -0.035, z: -0.008, rx: 0.15, ...glow })]);
  return { len: 1.28, muzzle: [0, BORE, -0.99], fore: [0, 0.035, -0.36], recoil: [0.075, 0.085], body,
    moves: [{ at: [0, BORE, 0], geo: bolt }, { at: [0, 0.03, -0.18], geo: mag }],
    act(mv, { shot, re, left, ease, hump }) {
      const k = (v, a, b) => ease(Math.min(1, Math.max(0, (v - a) / (b - a)))), z = 0.085;
      let up = 0, out = 0; const u = mv[0].userData; // bolt: lift, draw, push, close; it stays open on an empty magazine
      if (re < 1) { up = (u.open ? 1 : k(re, 0.62, 0.7)) - k(re, 0.92, 0.99); out = (u.open ? 1 : k(re, 0.7, 0.79)) - k(re, 0.83, 0.92); }
      else { u.open = left <= 0.001; up = k(shot, 0.2, 0.32) - (u.open ? 0 : k(shot, 0.72, 0.84)); out = k(shot, 0.32, 0.46) - (u.open ? 0 : k(shot, 0.56, 0.72)); }
      mv[0].rotation.z = up * 1.05; mv[0].position.z = out * z;
      const d = re < 1 ? k(re, 0.08, 0.24) - k(re, 0.36, 0.54) : 0; // magazine drops out, a full one clicks in
      mv[1].visible = d < 0.97; mv[1].position.set(0, 0.03 - 0.24 * d, -0.18 - 0.03 * d); mv[1].rotation.x = 0.35 * d;
    } };
}
