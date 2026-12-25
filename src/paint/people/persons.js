// Who is who above the neck: eyes, small unevenness, and the haircut (built from clumps, see strands.js).
import { D, mix, sm } from './clay.js'; import { add, rand, vmix } from './strands.js';
const wob = (r, k) => (r() - 0.5) * 2 * k;
// زين: thick hair pushed up and over to one side in big flicks, short dark sides
function zainHair(S) {
  const r = rand(77), dk = 0x4a2f28, go = (az, el, L, rise, flow, flick, w, o = {}) => { L *= 0.86; rise *= 0.66; const p = S.at(az, el, -0.004), n = S.out(p), l = Math.hypot(...flow), f = flow.map(q => q / l), at = (a, b, u = 0) => add(add(add(p, n, a * L * rise), f, b * L), [0, 1, 0], u * L);
    S.lock([p, at(0.42, 0.04), at(0.78, 0.27), at(0.92, 0.6, flick * 0.25), at(0.9, 0.9, flick * 0.7), at(0.82, 1.12, flick * 1.25)], w, w * 0.52, { root: dk, r0: 0.02, r1: 0.55, dark: 0.5, hi: 1.02, pt: 1.7, end: 0.95, nv: 11, nu: 6, swell: 0.4, base: 0.72, ...o }); };
  // back and crown first, then forward: each row covers the roots of the one behind
  for (const [az, el, L, fx] of [[164, 12, 0.062, 0.1], [-164, 12, 0.062, -0.1], [134, 14, 0.06, 0.35], [-134, 14, 0.06, -0.35], [180, 27, 0.078, 0], [150, 29, 0.078, 0.35], [-150, 29, 0.078, -0.35], [120, 28, 0.07, 0.45], [-120, 28, 0.07, -0.45]]) go(az, el, L, 0.34, [fx, -0.95, 0.42], 0.1, 0.0235, { split: 2 });
  for (const [az, el, L, fx] of [[172, 46, 0.1, 0.1], [128, 48, 0.1, 0.55], [-132, 48, 0.1, -0.3], [96, 34, 0.08, 0.35], [-96, 34, 0.08, -0.3], [112, 58, 0.11, 0.4], [-112, 60, 0.11, 0.1]]) go(az, el, L, 0.5, [fx, -0.2, 0.9], 0.14, 0.034, { split: 1 });
  for (const [az, el, L] of [[84, 62, 0.118], [-90, 64, 0.118], [150, 78, 0.12], [-20, 82, 0.13]]) go(az, el, L, 0.8, [0.75, 0.35, 0.6], 0.25, 0.037);
  for (const [az, el, L, rise, fl] of [[-62, 40, 0.1, 0.62, [0.35, 0.6, 0.5]], [70, 40, 0.1, 0.6, [0.6, 0.3, 0.55]], [-46, 56, 0.128, 0.85, [0.7, 0.45, 0.2]], [40, 58, 0.13, 0.85, [0.95, 0.3, 0.25]], [-2, 60, 0.138, 0.92, [0.95, 0.3, 0.2]]]) go(az, el, L, rise, fl, 0.24, 0.037);
  for (const [az, L, rise, fl, w] of [[-44, 0.105, 0.72, [0.5, 0.75, -0.1], 0.027], [-25, 0.13, 0.8, [0.85, 0.5, -0.1], 0.033], [-3, 0.142, 0.8, [1, 0.36, -0.08], 0.036], [20, 0.134, 0.76, [1, 0.3, -0.02], 0.034], [42, 0.108, 0.68, [0.9, 0.2, 0.15], 0.029]]) go(az, 37 - Math.abs(az) * 0.06, L, rise, fl, 0.2, w);
  // two loose ones that fall on the forehead
  for (const [az, q, w] of [[-14, [[-0.05, 0.27, -0.148], [-0.062, 0.235, -0.146], [-0.05, 0.205, -0.138]], 0.0125], [6, [[-0.012, 0.285, -0.158], [-0.03, 0.25, -0.154], [-0.026, 0.222, -0.141]], 0.0095]]) S.clump([S.at(az, 46, 0.0), S.at(az, 44, 0.026), ...q], w, w * 0.5, { root: dk, r1: 0.3, dark: 0.7, base: 0.35, hi: 1.12, nv: 11, pt: 2.2 });
}
// سما: combed back over the skull into a high tail, a swept fringe, two long locks at the temples
const TIE = [180, 40];
function samaHair(S) {
  const r = rand(31), dk = 0x35232f, o = { root: dk, r0: 0, r1: 0.5, dark: 0.6, hi: 0.98, nu: 6, pt: 6, end: 0.5, base: 0.8 };
  for (const s of [1, -1]) for (const [az, el, w, k] of [[6, 31, 0.021, 1], [22, 30, 0.022, 0], [39, 26, 0.022, 1], [55, 15, 0.022, 0], [69, 3, 0.022, 1], [82, -8, 0.021, 0], [100, -16, 0.022, 1], [120, -27, 0.023, 0], [141, -34, 0.023, 1], [162, -38, 0.023, 0], [180, -39, 0.024, 1]]) { if (az === 180 && s < 0 || S.low && k && az !== 180 && az !== 6) continue; S.clump(S.over([s * az, el], TIE, 6, v => 0.0015 + 0.0125 * sm(0, 0.35, v) + 0.0035 * k + 0.006 * v), S.low ? w * 1.9 : w * 1.08, 0.0095, { ...o, nv: 11, swell: 0.3, twist: s * 0.12 }); }
  const fr = (a, w, q = {}) => S.lock(a, w, w * 0.46, { root: dk, r1: 0.4, dark: 0.6, hi: 1.06, pt: 1.9, end: 0.9, nv: 12, split: 1, ...q });
  // fringe, parted a little to one side: longer at the outside
  for (const [a0, a1, y1, w, b] of [[4, -62, 0.166, 0.017, 0.017], [8, -46, 0.176, 0.019, 0.0195], [12, -26, 0.188, 0.018, 0.022], [20, 62, 0.168, 0.017, 0.0165], [17, 44, 0.18, 0.018, 0.02], [14, 28, 0.193, 0.014, 0.0215]]) { const e1 = Math.asin((y1 - 0.198) / 0.119) / D; fr([S.at(a0, 40, 0.004), S.at(mix(a0, a1, 0.18), 33, b * 0.95), S.at(mix(a0, a1, 0.45), mix(33, e1, 0.35), b), S.at(mix(a0, a1, 0.78), mix(33, e1, 0.72), b * 0.85), S.at(a1, e1, b * 0.62)], w); }
  for (const s of [1, -1]) { const L = s > 0 ? 1 : 0.86, y = v => 0.215 - v * 0.2 * L; fr([[s * 0.1, 0.215, -0.046], [s * 0.1185, y(0.2), -0.056], [s * 0.1215, y(0.45), -0.062], [s * 0.112, y(0.72), -0.07], [s * 0.1, y(0.95), -0.077], [s * 0.103, y(1.12), -0.073]], 0.014, { nv: 15, up: p => [s * 0.9, 0, -0.5] }); if (!S.low) fr([[s * 0.108, 0.2, -0.03], [s * 0.1235, 0.17, -0.036], [s * 0.127, 0.13, -0.04], [s * 0.119, 0.095, -0.044]], 0.0085, { nv: 10, split: 0, up: p => [s, 0, -0.3] }); }
}
// the tail hangs on its own bones, so it is built into the body
export function samaTail(S) {
  const r = rand(5), C = [[0, 0.291, 0.122], [0, 0.352, 0.17], [0, 0.334, 0.236], [0, 0.232, 0.272], [0.002, 0.118, 0.266], [0.012, 0.012, 0.276], [0.034, -0.062, 0.302]], R = [0.013, 0.031, 0.043, 0.045, 0.039, 0.025, 0.011], n = S.low ? 5 : 9;
  for (let i = 0; i < n; i++) { const f = (i / n) * Math.PI * 2 + 0.2, k = 1 + wob(r, 0.13), len = wob(r, 0.035) - 0.02 * Math.cos(f), pts = C.map((c, j) => { const A = C[Math.max(0, j - 1)], B = C[Math.min(6, j + 1)], ty = B[1] - A[1], tz = B[2] - A[2], l = Math.hypot(ty, tz), a = f + j * 0.05; return [c[0] + Math.sin(a) * R[j] * k, c[1] + Math.cos(a) * R[j] * k * -tz / l * -1 - (j > 4 ? len * (j - 4) * 0.6 : 0), c[2] + Math.cos(a) * R[j] * k * -ty / l]; });
    S.lock(pts, S.low ? 0.034 : 0.0245 * (1 + wob(r, 0.15)), 0.014, { root: 0x35232f, r0: 0, r1: 0.14, dark: 0.62, hi: 1.05, nv: 16, nu: 6, pt: 2.4, end: 0.85, base: 0.5, swell: 0.3, split: i % 2 + 1, up: (p, v) => { const q = v * 6, j = Math.min(5, Math.floor(q)), c = vmix(C[j], C[j + 1], q - j); return [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; } }); }
}
// جاد: tall springy curls on top, faded sides
function jadHair(S) {
  const r = rand(12), edge = az => 20 + 11 * sm(70, 25, Math.abs(az)) - 4 * sm(110, 180, Math.abs(az)), H = el => 0.012 + 0.052 * sm(18, 62, el);
  S.mass((u, v) => { const az = u * 360 - 180, e0 = edge(az), el = mix(e0 - 3, 90, 1 - Math.pow(1 - v, 1.35)); return S.at(az, el, (v ? H(el) * 0.86 : 0) + 0.002); }, 26, 9, 'T', (u, v) => mix(0.08, 0.26, v));
  const N = S.low ? 50 : 76; for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N * 0.76, az = ((i * 137.508) % 360) - 180, el = Math.asin(y) / D, e0 = edge(az); if (el < e0 - 1) continue; const k = sm(e0, e0 + 26, el), p = S.at(az, el, H(el) * 0.74), n = S.out(p), R = (S.low ? 0.0175 : 0.0162) * (1 + wob(r, 0.16)), L = mix(0.016, 0.03, k) * (1 + wob(r, 0.2)), a = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], x = norm(crs(n, a)), z = crs(n, x), ph = r() * 6.28, dir = r() < 0.5 ? 1 : -1, turns = 1.12, q = [], up = 0.35 * k; for (let j = 0; j <= 7; j++) { const t = j / 7, f = ph + dir * t * turns * 6.28, rr = R * (1 - 0.35 * t); q.push([0, 1, 2].map(m => p[m] + (n[m] + (m === 1 ? up : 0)) * L * t + x[m] * Math.cos(f) * rr + z[m] * Math.sin(f) * rr)); }
    const c = j => [0, 1, 2].map(m => p[m] + (n[m] + (m === 1 ? up : 0)) * L * j); S.clump(q, S.low ? 0.0215 : 0.0138, S.low ? 0.015 : 0.0118, { root: 0x2a1c30, r0: 0, r1: 0.4, dark: 0.45, hi: 1.08, nv: 12, nu: 4, pt: 3, end: 0.6, base: 0.7, swell: 0.25, ridge: 0.1, dens: 3.6, up: (b, v) => { const m = c(v), d = [b[0] - m[0], b[1] - m[1], b[2] - m[2]]; return [d[0] / R + n[0] * 0.55, d[1] / R + n[1] * 0.55, d[2] / R + n[2] * 0.55]; } }); }
}
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
// ديما: a sleek bob that turns in under the jaw, full fringe, one light streak
function dimaHair(S) {
  const r = rand(9), dk = S.hex('T').map(v => v * 0.3), W = 0xf6f2ea, side = (az, y, R) => { const a = az * D; return [Math.sin(a) * R * 0.98, y, 0.012 - Math.cos(a) * R]; };
  const o = { root: dk, r0: 0, r1: 0.42, dark: 0.62, hi: 1.04, nv: 14, nu: 6, pt: 3.4, end: 0.75, base: 0.55, swell: 0.4 };
  S.mass((u, v) => { const az = 64 + u * 232, el = 90 - v * 95; return v < 0.72 ? S.at(az, 90 - v / 0.72 * 92, 0.012 + 0.004 * v) : side(az, mix(0.19, 0.062, (v - 0.72) / 0.28), mix(0.135, 0.126, (v - 0.72) / 0.28)); }, 22, 9, 'T', (u, v) => 0.22);
  const bob = (az, w, k, q = {}) => { const s = az > 180 ? -1 : 1, front = Math.min(1, Math.max(0, (95 - Math.abs(az > 180 ? 360 - az : az)) / 30)), y1 = 0.012 - 0.022 * front + wob(r, 0.007), t = k * 0.006; S.lock([S.at(az * 0.6 + (az > 180 ? 144 : 0) + s * 4, 86, 0.021), S.at(az, 56, 0.0265 + t), side(az, 0.2, 0.146 + t), side(az, 0.125, 0.15 + t), side(az - s * front * 2, 0.06, 0.143 + t), side(az - s * front * 9, y1, 0.121 + t * 0.6)], w, 0.0115, { ...o, split: S.low ? 0 : k ? 1 : 0, ...q }); };
  const n = S.low ? 11 : 19; for (const k of [0, 1]) for (let i = 0; i < n; i++) if (i % 2 === k) bob(68 + (i / (n - 1)) * 224, S.low ? 0.036 : 0.0235, k);
  // fringe
  const fr = [-47, -33, -20, -7, 6, 19, 32, 46]; fr.forEach((az, i) => { if (S.low && i % 2 && i !== 7) return; const y = 0.187 - 0.011 * sm(28, 47, Math.abs(az)) + wob(r, 0.0035), q = S.at(az * 1.04 + 3, Math.asin((y - 0.198) / 0.119) / D, 0.013); S.lock([S.at(az * 0.45, 84, 0.022), S.at(az * 0.75, 58, 0.0295), S.at(az * 0.92, 32, 0.0275 + 0.002 * (i % 2)), S.at(az, 14, 0.0235 + 0.002 * (i % 2)), q], S.low ? 0.03 : 0.0175, 0.0088, { ...o, nv: 12, split: i % 2 + 1, hi: 1.08 }); });
  S.lock([S.at(-28, 80, 0.026), S.at(-52, 55, 0.034), side(-62, 0.2, 0.1525), side(-65, 0.13, 0.155), side(-62, 0.066, 0.147), side(-56, 0.02, 0.134)], 0.0135, 0.0095, { ...o, col: W, root: 0xc9b59c, dark: 0.8, hi: 1, split: 1 });
}
export const PERSON = {
  zain: { uneven: { smirk: 0.0024, brow: 0.0015 }, iris: 0x9a6428, root: 0x33262b, hair: zainHair },
  sama: { uneven: { smirk: 0.0024, brow: 0.0022 }, iris: 0x6f7038, root: 0x35232f, hair: samaHair },
  jad: { uneven: { smirk: 0.0014, brow: 0.001 }, iris: 0x6a4026, root: 0x211a20, hair: jadHair },
  dima: { uneven: { smirk: 0.0036, brow: 0.0034 }, iris: 0x3b8fae, root: 'T', hair: dimaHair },
};
