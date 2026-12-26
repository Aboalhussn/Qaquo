// Pieces that several skins share: boots, straps, buttons, hats.
import * as THREE from 'three';
import { TAU, ball, bell, box, clamp, cloth, crom, disc, frame, join, leaf, loft, mix, net, put, rope, round, slab, sm, star, wLeg } from './sew.js';
export const GOLD = { a: 0xe9b64a, b: 0xa8701c, g: 0.9, k: 3, p: 15 }, BRASS = { a: 0xd9a64a, b: 0x8a5a1c, g: 0.88, k: 3, p: 15 }, STEEL = { a: 0xc3ccd8, b: 0x7c8794, g: 0.92, k: 3, p: 15 };
export const PI = Math.PI, DEG = PI / 180, FRONT = -PI / 2, BACK = PI / 2;
// a round knob that sits on something: at, the way it looks
export const stud = (at, along, r, h = r * 0.5, n = 8) => put(round([[0, h], [r * 0.55, h * 0.85], [r, h * 0.2], [r, -h * 0.4], [0, -h * 0.4]].reverse(), n), { at, along });
// a hoop of any profile round an upright body: L = loft, y, rows [out, up]
export const hoop = (L, y, rows, n, { dy = () => 0, grow = 0, arc = null } = {}) => { const s = net(n, rows.length - 1, (u, v) => { const a = arc ? mix(arc[0], arc[1], u) : u * TAU, [o, h] = rows[Math.round(v * (rows.length - 1))], [w, f, b] = L(y), c = Math.cos(a), q = Math.sin(a); return [c * (w + o + grow), y + h + dy(a), q * ((q < 0 ? f : b) + o + grow)]; }, { wrap: !arc }); return s; };
// the round edge of a thick band: closed ring section
export const bandRows = (h, th, r = 0.35) => [[0, -h / 2], [th * (1 - r), -h / 2], [th, -h / 2 + th * r], [th, h / 2 - th * r], [th * (1 - r), h / 2], [0, h / 2], [-0.004, 0], [0, -h / 2]];
export const belt = (L, y, h, th, n, o) => { const s = hoop(L, y, bandRows(h, th), n, o); if (o?.arc) return s; let v = 0; for (let i = 0; i < s.T.length; i += 3) { const [a, b, c] = [s.T[i] * 3, s.T[i + 1] * 3, s.T[i + 2] * 3], P = s.P; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); } if (v < 0) for (let i = 0; i < s.T.length; i += 3) { const q = s.T[i + 1]; s.T[i + 1] = s.T[i + 2]; s.T[i + 2] = q; } return s; };
// a ring on the right arm (or a cuff): rows [radius, down the arm]
export const onArm = (T, rows, n, k = 1) => { const s = round(rows.map(([r, d]) => [r, -d]), n, { ez: k }), P = []; for (let i = 0; i < s.P.length; i += 3) P.push(...T.arm(s.P[i], -s.P[i + 1], s.P[i + 2])); return { ...s, P }; };
// a boot. top = how high the shaft goes, w = weights are made here: foot below the ankle, shin above
export function boot(T, R, { shoe, sole, top = 0.2, wide = 1, long = 1, shaft = 0.056, turn = null, plat = 0, toe = 1 }) {
  const x0 = R.HIP[0], n = T.n(18, 8), w = (x, y) => { const k = sm(R.ANK + 0.02, R.ANK + 0.07, y); return [['footR', 1 - k], ['shiR', k]]; }, foot = () => [['footR', 1]];
  const at = t => { const f = mix(-0.088, 0.172 * long, t), W = (0.052 + 0.016 * sm(0.15, 0.7, t)) * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(t * 2 - 1), 4))) * wide, H = mix(0.125, 0.062 * toe, sm(0.3, 0.72, t)) * Math.sqrt(Math.max(0.03, 1 - Math.pow(Math.max(0, t - 0.62) / 0.38, 3))) * Math.sqrt(Math.max(0.08, 1 - Math.pow(Math.max(0, 0.16 - t) / 0.16, 2) * 0.7)); return [f, W, H]; };
  const upper = net(n, T.n(11, 5), (u, v) => { const [f, W, H] = at(v), a = u * TAU, c = Math.cos(a), s = Math.sin(a), y0 = 0.028 + plat; return [x0 + Math.sign(c) * Math.pow(Math.abs(c), 0.8) * W, s > 0 ? y0 + Math.pow(s, 0.85) * H : y0 + s * 0.012, -f]; }, { ends: true });
  const S = (y, k) => [y, k]; void S; const rows = [[shaft * 0.94, 0.07 + plat], [shaft * 0.92, 0.12 + plat], [shaft * 0.98, mix(0.12 + plat, top, 0.5)], [shaft * 1.06, top - 0.012], [shaft * 1.12, top], [shaft * 0.98, top + 0.003], [shaft * 0.86, top - 0.02]];
  T.add(shut2(upper), shoe, foot, { mirror: true, crease: 1.3 }).add(put(round(rows, n), { at: [x0, 0, 0.022] }), shoe, w, { mirror: true, crease: 1.2 });
  if (turn) T.add(put(round([[shaft * 0.98, turn.y + 0.004], [shaft * 1.16, turn.y - 0.004], [shaft * 1.32, turn.y - turn.h * 0.55], [shaft * 1.36, turn.y - turn.h], [shaft * 1.24, turn.y - turn.h - 0.004], [shaft * 1.02, turn.y - turn.h * 0.7]].reverse(), n), { at: [x0, 0, 0.022] }), turn.m, w, { mirror: true });
  const out = Array.from({ length: T.n(20, 9) }, (_, i, ) => { const a = i / T.n(20, 9) * TAU, c = Math.cos(a), t = 0.5 + 0.5 * Math.sin(a), [f, W] = at(clamp(t, 0.02, 0.98)); return [Math.sign(c) * Math.pow(Math.abs(c), 0.75) * (W + 0.008), mix(-0.1, 0.184 * long, t) + 0 * f]; });
  T.add(put(slab(out, 0.034 + plat, 0.006), { at: [x0, 0.017 + plat / 2, 0], rx: -PI / 2 }), sole, foot, { mirror: true }); return at;
}
const shut2 = s => { let v = 0; const { P, T } = s; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3]; v += (P[a] - P[0]) * ((P[b + 1] - P[1]) * (P[c + 2] - P[2]) - (P[b + 2] - P[2]) * (P[c + 1] - P[1])) - (P[a + 1] - P[1]) * ((P[b] - P[0]) * (P[c + 2] - P[2]) - (P[b + 2] - P[2]) * (P[c] - P[0])) + (P[a + 2] - P[2]) * ((P[b] - P[0]) * (P[c + 1] - P[1]) - (P[b + 1] - P[1]) * (P[c] - P[0])); } if (v < 0) for (let i = 0; i < T.length; i += 3) { const q = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = q; } return s; };
export const outward = shut2;
export const SHOE = /^(sole|tread|upper|toecap|heel|wave|tongue2|label|lace)$/;
export const torus = (R, r, n, k) => outward(net(n, k, (u, v) => { const a = u * TAU, b = v * TAU; return [Math.cos(a) * (R + Math.cos(b) * r), Math.sin(b) * r, Math.sin(a) * (R + Math.cos(b) * r)]; }));
// a face that has to look to the front
export const outwardZ = s => { let q = 0; const { P, T } = s; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3]; q += (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]); } if (q > 0) for (let i = 0; i < T.length; i += 3) { const k = T[i + 1]; T[i + 1] = T[i + 2]; T[i + 2] = k; } return s; };
// braid or piping along a line f(t)
export const along = (T, f, n, r, o = {}) => rope(Array.from({ length: n }, (_, i) => [...f(i / (n - 1)), r]), { n: T.n(Math.round(n * 1.6), n >> 1), k: T.n(6, 4), ...o });
// a long scarf end or ribbon that hangs and flutters: C = [x, y, z, half width]
export const ribbon = (C, up, o = {}) => leaf(C, up, { n: 8, k: 2, th: 0.004, cup: 0.05, tip: 0.02, ...o });
export { THREE };
