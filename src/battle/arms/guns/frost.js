// «صقيع»: cold rifle. Pale shell, a comb of cooling fins round a lit cold pipe, a six-sided cold cell slung under the receiver, icicle muzzle.
import * as THREE from 'three';
import { merge, plate, box, pipe, rod, P, INK, GRAPH, SLATE, STEEL, PALE, HP, matte, satin, metal, glow } from './kit.js';
const ICE = 0x58bdf5, S = [-1, 1], BORE = 0.118, FIN = 0.315, CELL = [0.2, 0.012], ROD = [0.285, 0.275]; // ROD = start and length of the cold pipe
const flat = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const tube = (pts, colour, o = {}, seg = 8) => P(flat(pipe(pts, seg).rotateZ(Math.PI / seg)), colour, o);
const sides = (pts, x, t, colour, o = {}, b = 0.002) => S.map(s => plate(pts, t, colour, { ...o, x: s * x }, b));
const frame = (pts, hole, t, colour, o, b = 0.005) => { const v = a => a.map(p => new THREE.Vector2(p[0], p[1])), s = new THREE.Shape(v(pts)); s.holes = [new THREE.Path(v(hole))];
  return P(new THREE.ExtrudeGeometry(s, { depth: t - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, -t / 2 + b).rotateY(HP), colour, o); };
export default function () {
  const body = merge([
    // stock: one dark wedge with a window
    frame([[-0.07, 0.152], [-0.29, 0.148], [-0.3, 0.0], [-0.262, -0.02], [-0.16, 0.046], [-0.07, 0.056]], [[-0.13, 0.114], [-0.13, 0.078], [-0.17, 0.066], [-0.25, 0.022], [-0.25, 0.114]], 0.042, GRAPH, matte),
    plate([[-0.09, 0.15], [-0.112, 0.166], [-0.27, 0.166], [-0.288, 0.146]], 0.046, PALE, satin, 0.005), // cheek rest
    plate([[-0.288, 0.158], [-0.312, 0.15], [-0.322, 0.0], [-0.29, -0.032], [-0.282, 0.0]], 0.05, INK, matte, 0.006),
    // receiver
    plate([[-0.1, 0.07], [-0.11, 0.126], [-0.06, 0.158], [0.27, 0.158], [0.3, 0.14], [0.3, 0.084], [0.24, 0.06]], 0.056, INK, satin, 0.01),
    plate([[-0.07, 0.034], [-0.09, 0.08], [0.31, 0.08], [0.3, 0.052], [0.1, 0.046], [0.08, 0.034]], 0.046, GRAPH, matte, 0.006),
    ...sides([[-0.092, 0.118], [-0.056, 0.148], [0.09, 0.148], [0.118, 0.126], [0.2, 0.126], [0.222, 0.148], [0.262, 0.148], [0.288, 0.132], [0.262, 0.084], [0.2, 0.074], [-0.04, 0.074], [-0.092, 0.09]], 0.03, 0.012, PALE, satin, 0.004),
    ...sides([[0.128, 0.136], [0.192, 0.136], [0.2, 0.144], [0.12, 0.144]], 0.0275, 0.004, ICE, glow, 0.0008), // light in the notch
    ...sides([[-0.03, 0.092], [0.06, 0.092], [0.078, 0.106], [-0.03, 0.106]], 0.0355, 0.003, SLATE, matte, 0.0008),
    // rail with a low open sight
    plate([[-0.04, 0.154], [-0.03, 0.168], [0.2, 0.168], [0.222, 0.154]], 0.026, INK, matte, 0.003),
    ...S.map(s => plate([[-0.012, 0.166], [0.004, 0.196], [0.026, 0.196], [0.052, 0.166]], 0.007, INK, { ...satin, x: s * 0.014 }, 0.002)),
    // keel for the left hand
    plate([[0.29, 0.052], [0.3, 0.09], [0.6, 0.098], [0.64, 0.084], [0.58, 0.066], [0.48, 0.05], [0.34, 0.036]], 0.05, GRAPH, matte, 0.008),
    // barrel and icicle muzzle: three long cut shards round it
    tube([[0.027, 0.555], [0.027, 0.585], [0.018, 0.6], [0.016, 0.76], [0.01, 0.76], [0.01, 0.74], [0, 0.74]], STEEL, { y: BORE, ...metal }),
    ...[0, 1, 2].flatMap(i => [
      plate([[0.65, 0.012], [0.665, 0.03], [0.735, 0.038], [0.83 - (i ? 0.035 : 0), 0.026], [0.79 - (i ? 0.02 : 0), 0.016]], 0.024, PALE, satin, 0.004),
      plate([[0.63, 0.012], [0.645, 0.026], [0.69, 0.034], [0.7, 0.012]], 0.028, INK, satin, 0.004),
    ].map(g => g.rotateZ(i * Math.PI * 2 / 3).translate(0, BORE, 0))),
    // grip, guard, trigger
    plate([[-0.044, 0.04], [0.024, 0.04], [0.006, -0.03], [-0.022, -0.124], [-0.074, -0.114], [-0.048, -0.03]], 0.042, INK, matte, 0.009),
    plate([[0.018, 0.038], [0.03, -0.024], [0.074, -0.024], [0.09, 0.0], [0.09, 0.04], [0.08, 0.04], [0.079, 0.002], [0.068, -0.013], [0.038, -0.013], [0.03, 0.038]], 0.016, INK, matte, 0.002),
    plate([[0.036, 0.04], [0.05, 0.04], [0.044, 0.018], [0.05, 0.0], [0.04, 0.0], [0.034, 0.018]], 0.01, STEEL, metal, 0.002),
    // hooks that carry the cell
    ...[0.128, 0.262].map(f => plate([[f, 0.054], [f + 0.018, 0.054], [f + 0.014, 0.03], [f + 0.004, 0.03]], 0.05, STEEL, metal, 0.002)),
  ]);
  // fins: thin blades with cut corners under one falling line; a pale crest on each
  const fins = merge(Array.from({ length: 6 }, (_, i) => { const f = i * 0.043, h = 0.2 - i * 0.009, w = 0.066 - i * 0.002; return [plate([[f, 0.084], [f + 0.017, 0.084], [f + 0.017, 0.15], [f + 0.006, h - 0.014], [f - 0.011, h - 0.014], [f, 0.15]], w, SLATE, satin, 0.002), P(box(w - 0.016, 0.015, 0.018), PALE, { y: h - 0.006, z: -(f - 0.007), rx: 0.35, ...satin })]; }).flat());
  const cold = tube([[0, 0], [0.022, 0], [0.022, ROD[1]], [0, ROD[1]]], ICE, glow, 6);
  const cell = merge([
    tube([[0, -0.07], [0.027, -0.07], [0.027, 0.07], [0, 0.07]], ICE, glow, 6),
    ...S.map(s => tube(s < 0 ? [[0, -0.094], [0.02, -0.094], [0.032, -0.082], [0.032, -0.058], [0, -0.058]] : [[0, 0.054], [0.032, 0.054], [0.032, 0.076], [0.018, 0.092], [0, 0.092]], INK, satin, 6)),
    ...[0, 1, 2].map(i => { const a = -HP + (i - 1) * Math.PI / 3 * 2, x = Math.cos(a) * 0.029, y = Math.sin(a) * 0.029; return P(rod(0.005, [x, y, 0.07], [x, y, -0.07], 4), STEEL, metal); }),
    ...[-0.012].map(f => tube([[0.026, f], [0.0305, f], [0.0305, f + 0.014], [0.026, f + 0.014]], INK, satin, 6)),
  ]);
  return {
    len: 1.13, muzzle: [0, BORE, -0.82], fore: [0, 0.04, -0.37], recoil: [0.05, 0.045], body,
    moves: [{ geo: fins, at: [0, 0, -FIN] }, { geo: cell, at: [0, CELL[1], -CELL[0]] }, { geo: cold, at: [0, BORE, -ROD[0]] }],
    act(mv, { shot, re, left, ease }) {
      const [f, c, r] = mv, part = (a, z) => Math.min(1, Math.max(0, (re - a) / (z - a)));
      // fins close up with the shot and spread again
      const p = shot < 0.03 ? shot / 0.03 : 1 - ease(Math.min(1, (shot - 0.03) / 0.3)); f.scale.z = 1 - 0.22 * p; f.position.z = -FIN + 0.004 * p;
      // the light in the pipe is what is left in the cell; it fills again when the new one is in
      const q = re < 1 ? ease(part(0.68, 0.95)) : left; r.visible = q > 0.01; r.scale.z = Math.max(0.01, q);
      const out = part(0.06, 0.28), d = re === 1 ? 0 : re < 0.4 ? out * out : 1 - ease(part(0.4, 0.64));
      c.visible = re === 1 || out < 1 || re > 0.4; c.position.set(-0.05 * d, CELL[1] - 0.3 * d, -CELL[0] - 0.05 * d); c.rotation.x = -0.5 * d;
    },
  };
}
