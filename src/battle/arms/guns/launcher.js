// «بركان»: heavy launcher. Four fat chambers turn under a pale bridge, the wide barrel opens like a crater and slides back on every shot.
import * as THREE from 'three';
import { merge, plate, block, box, pipe, P, INK, GRAPH, STEEL, PALE, HP, matte, satin, metal, glow } from './kit.js';
const LAVA = 0xff7410, STONE = 0x3d465c, S = [-1, 1], BORE = 0.135, HUB = 0.083, ARM = 0.052, DRUM = 0.208, OCT = Math.PI / 8;
const cut = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const tube = (pts, colour, o = {}) => P(cut(pipe(pts, 8).rotateZ(OCT)), colour, o); // eight flat sides, one of them level
const sides = (pts, x, t, colour, o = {}, b = 0.002) => S.map(s => plate(pts, t, colour, { ...o, x: s * x }, b));
const four = f => [0, 1, 2, 3].flatMap(i => f({ x: Math.sin(i * HP) * ARM, y: Math.cos(i * HP) * ARM }));
export default function () {
  const body = merge([
    // rear housing, raked back; pale shoulder blade on both flanks
    plate([[-0.1, 0.04], [-0.122, 0.11], [-0.075, 0.186], [0.108, 0.186], [0.108, 0.026], [0.03, 0.03]], 0.074, INK, satin, 0.01),
    ...sides([[-0.092, 0.098], [-0.062, 0.172], [0.106, 0.172], [0.106, 0.12], [0.06, 0.12], [0.036, 0.086], [-0.082, 0.086]], 0.0385, 0.012, PALE, satin, 0.004),
    ...sides([[0.018, 0.13], [0.026, 0.13], [0.048, 0.16], [0.04, 0.16]], 0.0452, 0.002, LAVA, glow, 0.0005),
    ...sides([[0.074, 0.05], [0.09, 0.05], [0.09, 0.066], [0.074, 0.066]], 0.0385, 0.008, STEEL, metal, 0.002),
    // bridge over the drum and keel under it
    plate([[-0.05, 0.186], [-0.03, 0.214], [0.27, 0.214], [0.4, 0.206], [0.43, 0.188]], 0.052, GRAPH, satin, 0.007),
    plate([[0.1, 0.2], [0.112, 0.224], [0.262, 0.224], [0.286, 0.2]], 0.034, PALE, satin, 0.004),
    plate([[0.07, 0.03], [0.09, -0.032], [0.33, -0.032], [0.35, -0.02], [0.35, -0.012], [0.108, -0.012], [0.1, 0.03]], 0.034, INK, matte, 0.004),
    // front collar and fore end
    plate([[0.304, -0.028], [0.304, 0.196], [0.372, 0.196], [0.396, 0.16], [0.396, 0.064], [0.372, 0.0], [0.34, -0.03]], 0.1, INK, satin, 0.012),
    ...sides([[0.314, 0.052], [0.314, 0.176], [0.352, 0.176], [0.372, 0.15], [0.372, 0.078]], 0.0505, 0.008, STONE, satin, 0.003),
    plate([[0.38, 0.062], [0.38, 0.014], [0.42, 0.004], [0.5, 0.014], [0.548, 0.062]], 0.062, GRAPH, matte, 0.008),
    P(box(0.03, 0.03, 0.2), STEEL, { y: HUB, z: -DRUM, ...metal }), // axle
    // shoulder brace: two bars and a thick pad
    plate([[-0.1, 0.118], [-0.09, 0.158], [-0.25, 0.158], [-0.25, 0.124]], 0.044, INK, satin, 0.006),
    plate([[-0.09, 0.044], [-0.1, 0.078], [-0.24, 0.05], [-0.24, 0.018]], 0.032, GRAPH, matte, 0.005),
    plate([[-0.222, 0.0], [-0.228, 0.168], [-0.262, 0.172], [-0.29, 0.14], [-0.29, 0.03], [-0.262, -0.01]], 0.066, STONE, matte, 0.01),
    // grip, trigger, sight
    plate([[-0.046, 0.04], [0.028, 0.04], [0.01, -0.03], [-0.016, -0.124], [-0.07, -0.114], [-0.048, -0.03]], 0.044, INK, matte, 0.009),
    plate([[0.022, 0.036], [0.03, -0.022], [0.084, -0.03], [0.094, -0.018], [0.036, -0.011], [0.032, 0.036]], 0.018, INK, matte, 0.002),
    plate([[0.05, 0.036], [0.064, 0.036], [0.058, 0.0], [0.05, 0.0]], 0.01, STEEL, metal, 0.002),
    ...S.map(s => plate([[-0.02, 0.21], [-0.004, 0.246], [0.012, 0.246], [0.034, 0.21]], 0.008, INK, { x: s * 0.018, ...satin }, 0.002)),
    plate([[0.352, 0.206], [0.366, 0.24], [0.374, 0.24], [0.392, 0.204]], 0.01, INK, matte, 0.002),
  ]);
  const barrel = merge([
    tube([[0.056, -0.01], [0.056, 0.142], [0.047, 0.148], [0.047, 0.164], [0.06, 0.168], [0.068, 0.182], [0.068, 0.246]], STONE, satin),
    tube([[0.068, 0.246], [0.06, 0.256], [0.05, 0.256], [0.046, 0.13]], INK, satin),
    // broken rim: four blocks stand proud of the mouth
    ...[0, 1, 2, 3].map(i => P(box(0.046, 0.02, 0.066), i % 2 ? STONE : PALE, { x: Math.sin(i * HP) * 0.064, y: Math.cos(i * HP) * 0.064, z: -0.236, rz: -i * HP, ...satin })),
    tube([[0.052, 0.147], [0.052, 0.166]], LAVA, glow), // light in the throat of the crater
    P(new THREE.CircleGeometry(0.046, 8, OCT), 0x10131c, { z: -0.13, ry: Math.PI, ...matte }), P(new THREE.RingGeometry(0.03, 0.042, 8, 1, OCT), LAVA, { z: -0.1315, ry: Math.PI, ...glow }),
    ...S.flatMap(s => [0.02, 0.055, 0.09].map(f => plate([[f, -0.012], [f + 0.014, -0.012], [f + 0.03, 0.02], [f + 0.016, 0.02]], 0.004, INK, { x: s * 0.0525, ...matte }, 0.001))),
  ]);
  const drum = merge([
    tube([[0.046, -0.07], [0.046, 0.066], [0, 0.066]], STEEL, metal),
    ...four(o => [
      tube([[0.022, -0.086], [0.039, -0.078], [0.039, 0.062], [0.022, 0.076]], STONE, { ...o, ...satin }),
      tube([[0.0402, 0.014], [0.0402, 0.026]], LAVA, { ...o, ...glow }),
      P(new THREE.CircleGeometry(0.0225, 8, OCT), LAVA, { ...o, z: 0.086, ...glow }), P(new THREE.CircleGeometry(0.0225, 8, OCT), INK, { ...o, z: -0.076, ry: Math.PI, ...matte }),
    ]),
  ]);
  const load = merge(four(o => [P(cut(pipe([[0, -0.05], [0.027, -0.05], [0.027, -0.012]], 6)), INK, { ...o, ...satin }), P(cut(pipe([[0.027, -0.012], [0.012, 0.03]], 6)), LAVA, { ...o, ...glow })]));
  return {
    len: 0.93, muzzle: [0, BORE, -0.65], fore: [0, -0.012, -0.36], recoil: [0.08, 0.075], body,
    moves: [{ geo: drum, at: [0, HUB, -DRUM] }, { geo: barrel, at: [0, BORE, -0.375] }, { geo: load, at: [0, HUB, 0.1] }],
    act(mv, { shot, re, ease }) {
      const part = (v, a, z) => Math.min(1, Math.max(0, (v - a) / (z - a))), [d, b, l] = mv;
      b.position.z = -0.375 + 0.055 * (shot < 0.03 ? shot / 0.03 : 1 - ease(part(shot, 0.07, 0.42))); // barrel soaks up the kick
      // drum: a quarter turn brings the next chamber up; to reload it swings out, takes four shells at once, spins and shuts
      const out = re < 1 ? ease(part(re, 0.06, 0.2)) - ease(part(re, 0.78, 0.9)) : 0;
      d.position.x = -0.15 * out; d.position.y = HUB - 0.05 * out;
      d.rotation.z = re < 1 ? ease(part(re, 0.55, 0.9)) * HP * 4 : ease(part(shot, 0.14, 0.4)) * HP;
      const k = 1 - ease(part(re, 0.28, 0.5)); l.visible = re > 0.24 && re < 0.52;
      l.position.set(-0.15, HUB - 0.05, -DRUM + 0.05 + 0.17 * k);
    },
  };
}
