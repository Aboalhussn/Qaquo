// «هلال»: compact crossbow frame. The crescent lies on a raked cradle between two limbs; an energy string throws it.
import * as THREE from 'three';
import { P, merge, plate, block, box, rod, INK, GRAPH, SLATE, STEEL, PALE, matte, satin, metal, glow } from './kit.js';
const TEAL = 0x17e6a4, HOT = 0xa8ffe4, S = [-1, 1], TILT = 0.2; // TILT: the cradle rises to the front, so the shooter sees the whole moon
// Flat plate seen from above: [[right, forward], ...], t thick, centred on y = 0.
const flat = (pts, t, colour, o = {}, b = 0.004) => P(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: t - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, -t / 2 + b).rotateX(-Math.PI / 2), colour, o);
const mir = pts => pts.map(([x, f]) => [-x, f]).reverse(), wings = (pts, t, colour, o, b) => [flat(pts, t, colour, o, b), flat(mir(pts), t, colour, o, b)];
// The flying blade: diamond section swept along a moon arc, dark spine, lit bevel, white-hot edge. 0.5 m wide, centred, bow to -Z.
const N = 14, A = 1.92, RO = 0.25;
function strip(q0, q1, h0, h1, colour, m) { // band between two shares of the way from the inner arc (0) to the cutting edge (1), h = half thickness
  const pos = [], at = (i, q, h) => { const a = (i / N * 2 - 1) * A, t = Math.abs(i / N * 2 - 1), w = 0.108 * (1 - t ** 2.2) + 0.002, k = RO - w * (1 - q) - (q === 0 && (i === 4 || i === 10) ? 0.016 : 0), y = h * (1 - t ** 3); return [Math.sin(a) * k, y, -Math.cos(a) * k + 0.075]; };
  for (let i = 0; i < N; i++) for (const s of S) { const a = at(i, q0, h0 * s), b = at(i + 1, q0, h0 * s), c = at(i, q1, h1 * s), d = at(i + 1, q1, h1 * s); s > 0 ? pos.push(...a, ...b, ...d, ...a, ...d, ...c) : pos.push(...a, ...d, ...b, ...a, ...c, ...d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return P(g, colour, m);
}
export const crescent = () => merge([strip(0, 0.36, 0.002, 0.014, GRAPH, satin), strip(0.36, 0.84, 0.014, 0.004, TEAL, glow), strip(0.84, 1, 0.004, 0, HOT, glow)]);
const CRADLE = [0, 0.13, -0.36], TIP = [0.232, 0.17], CELL = [0.052, 0.05];
// Everything that belongs to the cradle is built flat and tilted as one.
const raked = g => g.rotateX(TILT).translate(...CRADLE);
export default function () {
  const body = merge([
    // spine: rear block, waist, then a beam that climbs under the cradle; pale shell over the back half
    plate([[-0.09, 0.056], [-0.118, 0.1], [-0.085, 0.146], [0.09, 0.146], [0.13, 0.112], [0.24, 0.092], [0.46, 0.136], [0.475, 0.112], [0.43, 0.078], [0.25, 0.046], [0.1, 0.044]], 0.05, INK, satin, 0.008),
    ...S.map(s => plate([[-0.096, 0.104], [-0.07, 0.137], [0.082, 0.137], [0.112, 0.106], [0.19, 0.088], [0.16, 0.072], [0.095, 0.066], [0.01, 0.066], [-0.02, 0.086], [-0.084, 0.088]], 0.01, PALE, { x: s * 0.028, ...satin }, 0.003)),
    ...S.map(s => plate([[-0.06, 0.107], [0.06, 0.107], [0.09, 0.081], [0.13, 0.081], [0.13, 0.086], [0.092, 0.086], [0.0625, 0.1125], [-0.055, 0.1125]], 0.003, TEAL, { x: s * 0.034, ...glow }, 0.0005)),
    ...S.flatMap(s => [0, 1, 2].map(i => plate([[0.25 + i * 0.045, 0.062 + i * 0.009], [0.268 + i * 0.045, 0.065 + i * 0.009], [0.288 + i * 0.045, 0.086 + i * 0.009], [0.27 + i * 0.045, 0.083 + i * 0.009]], 0.004, STEEL, { x: s * 0.0255, ...metal }, 0.001))),
    // stock: two raked struts and a butt cut like a waning moon
    plate([[-0.085, 0.146], [-0.105, 0.112], [-0.2, 0.108], [-0.215, 0.134], [-0.18, 0.15]], 0.034, GRAPH, satin, 0.006),
    plate([[-0.075, 0.06], [-0.1, 0.088], [-0.235, 0.014], [-0.23, -0.016]], 0.026, SLATE, satin, 0.005),
    plate([[-0.19, 0.16], [-0.24, 0.156], [-0.276, 0.1], [-0.28, 0.03], [-0.25, -0.04], [-0.196, -0.076], [-0.222, -0.022], [-0.224, 0.04], [-0.21, 0.1]], 0.046, GRAPH, matte, 0.007),
    plate([[-0.112, 0.147], [-0.128, 0.163], [-0.226, 0.17], [-0.244, 0.156]], 0.038, PALE, satin, 0.004),
    // grip and the long loop that runs from its foot to the front hold
    plate([[-0.042, 0.06], [0.03, 0.06], [0.014, -0.03], [-0.008, -0.11], [-0.064, -0.122], [-0.046, -0.03]], 0.042, INK, matte, 0.008),
    plate([[-0.06, -0.122], [-0.01, -0.104], [0.08, -0.09], [0.2, -0.03], [0.33, 0.075], [0.36, 0.075], [0.22, -0.05], [0.09, -0.112], [-0.01, -0.13]], 0.026, SLATE, satin, 0.005),
    plate([[0.05, 0.054], [0.066, 0.054], [0.058, 0.03], [0.066, 0.004], [0.055, 0.004], [0.046, 0.03]], 0.011, STEEL, metal, 0.002),
    // front hold
    plate([[0.2, 0.062], [0.33, 0.076], [0.345, 0.05], [0.29, 0.004], [0.225, -0.032], [0.195, -0.006]], 0.044, GRAPH, matte, 0.008),
    // sight: a low half moon on a foot
    plate([[-0.03, 0.144], [0.05, 0.144], [0.03, 0.164], [-0.02, 0.164]], 0.026, INK, matte, 0.003),
    ...S.map(s => plate([[-0.012, 0.16], [0.016, 0.16], [0.002, 0.204], [-0.012, 0.204]], 0.006, INK, { x: s * 0.018, ...matte }, 0.0015)), P(box(0.006, 0.01, 0.006), TEAL, { y: 0.17, z: 0.004, ...glow }),
    raked(merge([
      // cradle: arrow plate under the blade, two limbs with claws that hold its horns
      flat([[0, 0.2], [0.03, 0.16], [0.034, -0.12], [0.018, -0.17], [-0.018, -0.17], [-0.034, -0.12], [-0.03, 0.16]], 0.022, SLATE, { y: -0.026, ...satin }),
      ...wings([[0.02, 0.13], [0.09, 0.112], [0.155, 0.064], [0.206, -0.03], [0.236, -0.15], [0.214, -0.178], [0.176, -0.06], [0.132, 0.018], [0.08, 0.056], [0.02, 0.06]], 0.02, INK, { y: -0.028, ...satin }),
      ...wings([[0.04, 0.078], [0.082, 0.07], [0.138, 0.028], [0.182, -0.052], [0.206, -0.126], [0.192, -0.05], [0.146, 0.044], [0.086, 0.088], [0.04, 0.096]], 0.004, PALE, { y: -0.017, ...satin }, 0.001),
      ...S.map(s => block(0.03, 0.044, 0.05, STEEL, { x: s * TIP[0], y: -0.012, z: TIP[1] - 0.01, ...metal }, 0.007)),
      ...S.map(s => P(rod(0.005, [s * 0.012, -0.013, 0.12], [s * 0.012, -0.013, -0.15], 4), STEEL, metal)),
      flat([[-0.026, 0.176], [0, 0.206], [0.026, 0.176], [0.02, 0.15], [-0.02, 0.15]], 0.036, INK, { y: -0.018, ...satin }),
    ])),
  ]);
  // the string: a V one metre deep, scaled to how far it is drawn
  const w = 0.0035, v = S.map(s => { const a = [s * TIP[0], 0], b = [0, 1]; const g = new THREE.BufferGeometry(), y = w; g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], -y, 0, a[0], y, 0, b[0], y, 1, b[0], -y, 1, a[0], 0, -0.06, a[0], 0, 0.06, b[0], 0, 1.04, b[0], 0, 0.96], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(8).fill([0, 1, 0]).flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0, 4, 5, 6, 4, 6, 7, 6, 5, 4, 7, 6, 4]); return P(g, TEAL, glow); });
  const cell = merge([block(0.036, 0.09, 0.06, GRAPH, { y: -0.03, ...satin }, 0.008), block(0.044, 0.02, 0.07, SLATE, { y: -0.076, ...satin }, 0.005), ...S.map(s => P(box(0.003, 0.042, 0.03), TEAL, { x: s * 0.0185, y: -0.034, ...glow }))]);
  const on = (y, f) => [0, CRADLE[1] + y * Math.cos(TILT) + f * Math.sin(TILT), CRADLE[2] - f * Math.cos(TILT) + y * Math.sin(TILT)], b0 = on(0.004, 0.0), s0 = on(-0.004, -TIP[1]), c0 = [0, CELL[1], -0.13];
  return {
    len: 0.86, muzzle: [0, 0.17, -0.58], fore: [0, 0.004, -0.265], recoil: [0.05, 0.05], body,
    moves: [{ geo: crescent(), at: b0 }, { geo: merge(v), at: s0 }, { geo: cell, at: c0 }],
    act(mv, { t, shot, re, left, ease }) {
      const k = (v, a, b) => ease(Math.min(1, Math.max(0, (v - a) / (b - a)))), [m, s, c] = mv;
      const has = left > 0.001 && re === 1, grow = re < 1 ? k(re, 0.74, 0.96) : has ? k(shot, 0.34, 0.72) : 0; // a new crescent forms on the cradle
      const go = shot < 0.05 ? shot / 0.05 : 1, out = shot < 0.05 && re === 1;
      m.visible = out || grow > 0.02; m.rotation.x = TILT; m.scale.setScalar(out ? 1 : Math.max(0.02, grow)); m.rotation.y = out ? 0 : (1 - grow) * 3.4;
      m.position.set(0, b0[1] - (out ? -0.03 * go : 0), b0[2] - (out ? 0.3 * go : 0));
      s.rotation.x = TILT; s.scale.z = 0.012 + 0.1 * (out ? 1 - go : grow) + (shot < 0.3 && !out ? 0.012 * Math.sin(shot * 120) * (1 - shot / 0.3) : 0);
      const d = re < 1 ? k(re, 0.08, 0.26) - k(re, 0.4, 0.62) : 0; c.visible = d < 0.97; c.position.y = c0[1] - 0.2 * d; c.rotation.x = 0.3 * d;
    },
  };
}
