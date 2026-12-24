// «زنبور»: tiny machine pistol. Blunt short body, a sting for a muzzle, a long straight magazine and two pale wings that buzz while it fires.
import { merge, plate, block, box, pipe, P, INK, GRAPH, STEEL, PALE, matte, satin, metal, glow } from './kit.js';
const GOLD = 0xf2de12, BROW = 0x4b4f5c, S = [-1, 1], OCT = Math.PI / 8, MAG = [0.118, 0.03], LEAN = 0.07;
const cut = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const tube = (pts, colour, o = {}) => P(cut(pipe(pts, 8).rotateZ(OCT)), colour, o);
const sides = (pts, x, t, colour, o = {}, b = 0.002) => S.map(s => plate(pts, t, colour, { ...o, x: s * x }, b));
export default function () {
  const body = merge([
    // upper: high blunt back, nose cut down to the sting
    plate([[-0.092, 0.088], [-0.1, 0.12], [-0.066, 0.158], [0.15, 0.158], [0.236, 0.13], [0.25, 0.1], [0.236, 0.088]], 0.056, INK, satin, 0.009),
    ...sides([[0.05, 0.1], [0.028, 0.146], [0.146, 0.146], [0.214, 0.124], [0.226, 0.106], [0.17, 0.1]], 0.029, 0.01, PALE, satin, 0.004),
    // three slanted bands across the tail
    ...[-0.076, -0.044, -0.012].map(f => plate([[f, 0.1], [f + 0.013, 0.1], [f + 0.031, 0.142], [f + 0.018, 0.142]], 0.0585, GOLD, glow, 0.0012)),
    // lower
    plate([[-0.066, 0.034], [-0.086, 0.088], [0.226, 0.088], [0.2, 0.058], [0.16, 0.044], [0.156, -0.006], [0.082, -0.002], [0.078, 0.036]], 0.05, BROW, matte, 0.007),
    ...sides([[0.092, 0.008], [0.088, 0.064], [0.146, 0.064], [0.146, 0.004]], 0.0255, 0.006, GRAPH, matte, 0.003),
    ...sides([[-0.05, 0.056], [-0.038, 0.056], [-0.038, 0.068], [-0.05, 0.068]], 0.0255, 0.006, STEEL, metal, 0.002),
    // hand stop: a mandible bent forward
    plate([[0.166, 0.06], [0.206, 0.02], [0.25, 0.004], [0.262, 0.016], [0.238, 0.036], [0.23, 0.074]], 0.034, INK, matte, 0.006),
    // sting
    tube([[0, 0.236], [0.026, 0.236], [0.024, 0.262], [0.017, 0.27], [0.015, 0.318], [0.009, 0.318], [0.009, 0.3], [0, 0.3]], STEEL, { y: 0.114, ...metal }),
    tube([[0.0265, 0.246], [0.028, 0.247], [0.028, 0.254], [0.026, 0.256]], GOLD, { y: 0.114, ...glow }),
    // grip, guard, trigger
    plate([[-0.044, 0.038], [0.026, 0.038], [0.01, -0.03], [-0.012, -0.118], [-0.064, -0.112], [-0.046, -0.03]], 0.04, INK, matte, 0.008),
    plate([[0.018, 0.036], [0.028, -0.022], [0.084, -0.022], [0.084, -0.012], [0.036, -0.012], [0.03, 0.036]], 0.016, INK, matte, 0.002),
    plate([[0.046, 0.036], [0.06, 0.036], [0.056, 0.002], [0.048, 0.002]], 0.01, STEEL, metal, 0.002),
    // stub brace, sights
    plate([[-0.09, 0.094], [-0.09, 0.134], [-0.128, 0.126], [-0.14, 0.06], [-0.118, 0.05], [-0.108, 0.088]], 0.036, GRAPH, matte, 0.006),
    plate([[-0.03, 0.156], [-0.02, 0.17], [0.12, 0.17], [0.134, 0.156]], 0.024, GRAPH, matte, 0.003),
    plate([[0.166, 0.146], [0.17, 0.176], [0.178, 0.176], [0.198, 0.142]], 0.009, INK, matte, 0.002),
  ]);
  const bolt = merge([block(0.066, 0.012, 0.022, STEEL, metal, 0.003), block(0.012, 0.018, 0.026, STEEL, { x: -0.04, ...metal }, 0.003)]);
  const mag = merge([
    plate([[-0.024, 0.0], [0.024, 0.0], [0.024, -0.222], [-0.024, -0.214]], 0.03, GRAPH, satin, 0.005),
    ...[-0.06, -0.09, -0.12, -0.15, -0.18].flatMap(y => sides([[-0.01, y], [0.01, y - 0.006], [0.01, y - 0.017], [-0.01, y - 0.011]], 0.0165, 0.003, GOLD, glow, 0.0008)),
    plate([[-0.03, -0.208], [0.032, -0.216], [0.036, -0.238], [-0.03, -0.23]], 0.04, INK, matte, 0.005),
  ]).rotateX(LEAN);
  const wings = merge(S.map(s => plate([[0.062, -0.004], [0.01, 0.022], [-0.128, 0.044], [-0.166, 0.036], [-0.13, 0.016], [-0.076, 0.004], [-0.06, -0.006]], 0.007, PALE, { x: s * 0.02, rz: -s * 0.85, ...satin }, 0.002)));
  return {
    len: 0.47, muzzle: [0, 0.114, -0.33], fore: [0, 0.03, -0.2], recoil: [0.022, 0.026], body,
    moves: [{ geo: bolt, at: [0, 0.128, -0.19] }, { geo: mag, at: [0, MAG[1], -MAG[0]] }, { geo: wings, at: [0, 0.158, 0] }],
    act(mv, { t, shot, re, ease }) {
      const [b, m, w] = mv, part = (a, z) => Math.min(1, Math.max(0, (re - a) / (z - a)));
      // bolt: one quick trip inside a shot (0.083 s apart), racked by hand after a reload
      const c = shot < 0.015 ? shot / 0.015 : Math.max(0, 1 - (shot - 0.015) / 0.05), rack = re < 1 ? ease(part(0.74, 0.84)) - part(0.87, 0.93) : 0;
      b.position.z = -0.19 + 0.05 * Math.max(c, rack);
      const buzz = Math.max(0, 1 - shot / 0.22); w.rotation.x = buzz * (0.05 + 0.07 * Math.sin(t * 150));
      // magazine falls straight out, a new one is pushed home
      const out = part(0.06, 0.26), k = re === 1 ? 0 : re < 0.4 ? out * out : 1 - ease(part(0.4, 0.62));
      m.visible = re === 1 || out < 1 || re > 0.4; m.position.y = MAG[1] - 0.36 * k; m.position.z = -MAG[0] - 0.026 * k;
    },
  };
}
