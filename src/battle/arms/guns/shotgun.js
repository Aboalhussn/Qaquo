// «سبع»: short shotgun. Two wide barrels one above the other, a mane of raked fins on top, a heavy pale pump that racks after every shot.
import * as THREE from 'three';
import { merge, plate, block, box, pipe, P, INK, GRAPH, SLATE, STEEL, PALE, HP, matte, satin, metal, glow } from './kit.js';
const LIME = 0x8be020, MOSS = 0x47505f, S = [-1, 1], TOP = 0.139, LOW = 0.077, OCT = Math.PI / 8, WIDE = [1.3, 1, 1], PUMP = 0.325;
const cut = g => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
const tube = (pts, colour, o = {}) => P(cut(pipe(pts, 8).rotateZ(OCT)), colour, o);
const sides = (pts, x, t, colour, o = {}, b = 0.002) => S.map(s => plate(pts, t, colour, { ...o, x: s * x }, b));
const shell = o => [P(cut(new THREE.CylinderGeometry(0.0115, 0.0115, 0.046, 6)), 0x86d62a, { ...o, ...satin }), P(cut(new THREE.CylinderGeometry(0.0125, 0.0125, 0.014, 6)), STEEL, { ...o, y: o.y - 0.026, ...metal })];
export default function () {
  const barrel = y => [tube([[0.026, 0.15], [0.03, 0.16], [0.03, 0.535], [0.027, 0.541], [0.022, 0.541], [0.022, 0.5]], STEEL, { y, s: WIDE, ...metal }), P(new THREE.CircleGeometry(0.0225, 8, OCT), 0x07090f, { y, z: -0.505, ry: Math.PI, s: WIDE, ...matte })];
  const body = merge([
    // receiver, square shouldered
    plate([[-0.074, 0.038], [-0.094, 0.1], [-0.05, 0.176], [0.18, 0.176], [0.212, 0.15], [0.212, 0.05], [0.17, 0.022], [0.1, 0.02], [0.08, 0.038]], 0.068, INK, satin, 0.01),
    ...sides([[-0.066, 0.118], [-0.04, 0.162], [0.172, 0.162], [0.198, 0.142], [0.198, 0.092], [0.168, 0.062], [0.15, 0.062], [0.128, 0.118]], 0.036, 0.01, PALE, satin, 0.004),
    ...sides([[0.156, 0.074], [0.163, 0.074], [0.186, 0.098], [0.179, 0.098]], 0.0415, 0.002, LIME, glow, 0.0005),
    P(box(0.004, 0.024, 0.072), INK, { x: 0.041, y: 0.141, z: -0.075, ...matte }), // ejection port
    // three spare shells on each flank
    ...S.flatMap(s => [0.018, 0.05, 0.082].flatMap(f => shell({ x: s * 0.04, y: 0.083, z: -f }))),
    ...sides([[-0.002, 0.052], [-0.002, 0.066], [0.102, 0.066], [0.102, 0.052]], 0.043, 0.022, GRAPH, matte, 0.003),
    ...barrel(TOP), ...barrel(LOW),
    P(box(0.07, 0.006, 0.225), LIME, { y: 0.108, z: -0.325, ...glow }), // light between the barrels
    // jaws: a clamp round both muzzles, notched like an open mouth
    plate([[0.424, 0.1], [0.436, 0.17], [0.49, 0.178], [0.53, 0.158], [0.516, 0.128], [0.484, 0.108]], 0.09, INK, satin, 0.008),
    plate([[0.424, 0.114], [0.484, 0.108], [0.516, 0.09], [0.53, 0.06], [0.49, 0.036], [0.436, 0.044]], 0.09, INK, satin, 0.008),
    ...[0.446, 0.47].flatMap(f => sides([[f, 0.136], [f + 0.01, 0.136], [f + 0.02, 0.16], [f + 0.01, 0.16]], 0.045, 0.004, STEEL, metal, 0.001)),
    // mane
    plate([[0.17, 0.164], [0.17, 0.182], [0.42, 0.178], [0.44, 0.166]], 0.06, GRAPH, satin, 0.004),
    ...[[0.216, 0.044], [0.27, 0.038], [0.324, 0.032], [0.378, 0.026]].map(([f, h]) => plate([[f - 0.004, 0.174], [f - h * 1.1, 0.176 + h], [f + 0.006, 0.18 + h * 0.62], [f + 0.046, 0.174]], 0.036, INK, satin, 0.003)),
    plate([[-0.04, 0.174], [-0.03, 0.192], [0.13, 0.192], [0.15, 0.174]], 0.028, GRAPH, matte, 0.003),
    plate([[0.462, 0.176], [0.472, 0.202], [0.48, 0.202], [0.5, 0.174]], 0.01, LIME, glow, 0.002),
    // solid stock that drops from the back of the receiver
    plate([[-0.07, 0.072], [-0.066, 0.156], [-0.13, 0.142], [-0.25, 0.126], [-0.262, -0.006], [-0.22, -0.016], [-0.15, 0.048]], 0.05, MOSS, matte, 0.01),
    plate([[-0.25, 0.134], [-0.274, 0.128], [-0.288, -0.014], [-0.262, -0.024]], 0.058, INK, matte, 0.006),
    plate([[-0.1, 0.148], [-0.11, 0.162], [-0.236, 0.144], [-0.242, 0.128]], 0.04, PALE, satin, 0.004),
    ...sides([[-0.128, 0.084], [-0.122, 0.094], [-0.226, 0.082], [-0.228, 0.071]], 0.0255, 0.003, LIME, glow, 0.0008),
    // grip, guard, trigger
    plate([[-0.044, 0.04], [0.026, 0.04], [0.008, -0.03], [-0.02, -0.122], [-0.074, -0.112], [-0.048, -0.03]], 0.042, INK, matte, 0.009),
    plate([[0.018, 0.036], [0.028, -0.024], [0.082, -0.024], [0.112, 0.022], [0.1, 0.022], [0.076, -0.013], [0.037, -0.013], [0.03, 0.036]], 0.018, INK, matte, 0.002),
    plate([[0.05, 0.036], [0.064, 0.036], [0.06, 0.0], [0.05, 0.0]], 0.01, STEEL, metal, 0.002),
  ]);
  const pump = merge([
    plate([[-0.085, -0.036], [-0.085, 0.024], [0.072, 0.024], [0.088, 0.008], [0.076, -0.042], [0.05, -0.05], [-0.06, -0.05]], 0.096, SLATE, matte, 0.012),
    ...[-0.066, -0.032, 0.002, 0.036].map(f => plate([[f, -0.054], [f + 0.018, -0.054], [f + 0.036, 0.014], [f + 0.018, 0.014]], 0.106, PALE, satin, 0.005)),
  ]);
  const bolt = merge([block(0.006, 0.02, 0.06, STEEL, { x: 0.041, ...metal }, 0.002), P(box(0.03, 0.012, 0.014), STEEL, { x: 0.052, z: -0.016, ...metal })]);
  const round = merge(shell({ y: 0 })).rotateX(-HP);
  return {
    len: 0.83, muzzle: [0, 0.108, -0.55], fore: [0, 0.03, -PUMP], recoil: [0.085, 0.1], body,
    moves: [{ geo: pump, at: [0, 0.074, -PUMP] }, { geo: bolt, at: [0, 0.141, -0.08] }, { geo: round, at: [0, -0.02, -0.14] }],
    act(mv, { shot, re, left, ease }) {
      const part = (v, a, z) => Math.min(1, Math.max(0, (v - a) / (z - a))), [p, b, r] = mv, u = p.userData;
      let k; // pump: back with a snap, a short stop, home again; it stays back on an empty gun
      if (re < 1) k = (u.open ? 1 : ease(part(re, 0.74, 0.82))) - ease(part(re, 0.87, 0.95));
      else { u.open = left <= 0.001; k = ease(part(shot, 0.15, 0.29)) - (u.open ? 0 : ease(part(shot, 0.36, 0.54))); }
      p.position.z = 0.075 * k - PUMP; b.position.z = 0.055 * k - 0.08;
      // reload: four shells go up into the belly one after the other
      const q = part(re, 0.1, 0.72) * 4, f = q % 1; r.visible = re < 0.72 && re > 0.1 && f < 0.72; // once in, the hand fetches the next one
      const up = re >= 0.72 ? 1 : f < 0.6 ? ease(f / 0.6) : q > 3.5 ? 1 : 1 - part(f, 0.72, 1) ** 2; r.position.set(0, -0.12 + 0.15 * up, -0.1 - 0.05 * up); r.rotation.x = 0.5 * (1 - up);
    },
  };
}
