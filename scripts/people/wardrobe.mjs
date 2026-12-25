// Pieces that everybody of the cast shares: skeleton, shoes, gloves, sleeves.
import { D, bell, box, clamp, ell, mix, ring, seg, sm, smax, smin, spline, tube } from './sdf.mjs';
export const ARM_OUT = 50 * D; // the arms are sculpted held out, so nothing melts into the body
// bones: [name, parent, x, y, z] in the hanging pose
export function rig(o) {
  const { hip, hipX, thigh, ank, sh, arm, fore, neck, head, tail, crest, ear } = o, SP = hip + 0.09, CH = hip + 0.2, el = sh[1] - arm, wr = el - fore, kn = hip - thigh;
  const r = { HIP: [hipX, hip], THI: thigh, SHI: kn - ank, ANK: ank, SH: sh, ELB: arm, WR: fore, SP, CH, NK: neck, HD: head, elbow: el, wrist: wr, knee: kn, tall: o.tall, fist: o.fist, gun: o.gun || 0.86, ...(o.wide && { wide: o.wide }), tank: o.tank };
  r.bones = [['hips', null, 0, hip, 0], ['spine', 'hips', 0, SP, 0], ['chest', 'spine', 0, CH, 0], ['neck', 'chest', 0, neck, 0], ['head', 'neck', 0, head, 0], ['t1', 'hips', ...tail[0]], ['t2', 't1', ...tail[1]], ['t3', 't2', ...tail[2]], ['c1', 'head', ...crest[0]], ['c2', 'c1', ...crest[1]], ['earR', 'head', ...ear], ['earL', 'head', -ear[0], ear[1], ear[2]],
    ...[['R', 1], ['L', -1]].flatMap(([S, s]) => [['arm' + S, 'chest', s * sh[0], sh[1], 0], ['fore' + S, 'arm' + S, s * sh[0], el, 0], ['hand' + S, 'fore' + S, s * sh[0], wr, 0], ['thi' + S, 'hips', s * hipX, hip, 0], ['shi' + S, 'thi' + S, s * hipX, kn, 0], ['foot' + S, 'shi' + S, s * hipX, ank, 0]])];
  return r;
}
// from the sculpted arm to the hanging one: [x from the shoulder, how far down, z]
const c0 = Math.cos(ARM_OUT), s0 = Math.sin(ARM_OUT);
export const hang = (R, x, y, z) => { const X = x - R.SH[0], Y = y - R.SH[1]; return [X * c0 + Y * s0, X * s0 - Y * c0, z]; }, out = (R, x, d, z) => [R.SH[0] + x * c0 + d * s0, R.SH[1] + x * s0 - d * c0, z];
export const armBox = (R, d0, d1, r) => { const a = out(R, 0, d0, 0), b = out(R, 0, d1, 0); return { lo: [0, 1, 2].map(i => Math.min(a[i], b[i]) - r), hi: [0, 1, 2].map(i => Math.max(a[i], b[i]) + r) }; };
export const wArm = R => (x, y, z) => { const d = hang(R, x, y, z)[1], c = sm(0.045, -0.03, d), k = sm(R.ELB - 0.045, R.ELB + 0.045, d); return [['chest', c], ['armR', (1 - c) * (1 - k)], ['foreR', k * (1 - c)]]; };
export const wTorso = R => (x, y) => { const a = sm(R.HIP[1] - 0.01, R.SP + 0.03, y), b = sm(R.SP, R.CH + 0.05, y); return [['hips', 1 - a], ['spine', a * (1 - b)], ['chest', a * b]]; };
export const wLeg = R => (x, y) => { const k = sm(R.knee + 0.045, R.knee - 0.045, y), h = sm(R.HIP[1] - 0.05, R.HIP[1] + 0.04, y); return [['hips', h], ['thiR', (1 - k) * (1 - h)], ['shiR', k * (1 - h)]]; };
// an upright loft: rows [y, half width, front, back], soft curves between
export function loft(rows, { cx = 0, cz = 0, n = 2 } = {}) {
  const at = y => { let i = 0; while (i < rows.length - 2 && y > rows[i + 1][0]) i++; const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)], h = c[0] - b[0], t = clamp((y - b[0]) / h, 0, 1), o = []; for (let k = 1; k < 4; k++) { const m0 = (c[k] - a[k]) / Math.max(1e-6, c[0] - a[0]) * h, m1 = (d[k] - b[k]) / Math.max(1e-6, d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; o.push((2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m1); } return o; };
  const y0 = rows[0][0], y1 = rows[rows.length - 1][0];
  const f = (x, y, z, k = 0.012) => { const [a, fr, bk] = at(y), X = x - cx, Z = z - cz, b = Z < 0 ? fr : bk, q = n === 2 ? Math.hypot(X / a, Z / b) : Math.pow(Math.pow(Math.abs(X / a), n) + Math.pow(Math.abs(Z / b), n), 1 / n), l = Math.hypot(X, Z), d = q < 1e-6 ? -Math.min(a, b) : l * (1 - 1 / q); return smax(smax(d, y - y1, k), y0 - y, k); };
  f.at = at; return f;
}
// a broad feather: spine S = [x, y, f, half width], flat across `n`
export const feather = (P, n, th = 0.013, cup = 0.28, rib = 0.004, soft = 0) => {
  const S = spline(P, 7), l = Math.hypot(...n), N = n.map(v => v / l), S0 = S.map(p => [p[0], p[1], p[2], 0]), Wd = S.map(p => p[3]), at = (x, y, f) => { const q = tube(S0, x, y, f), i = q.t * (S.length - 1), k = Math.min(S.length - 2, Math.floor(i)), a = S[k], b = S[k + 1], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = Math.max(0.002, mix(Wd[k], Wd[k + 1], i - k) * (soft && q.t > 1 - soft ? Math.pow(Math.max(0, 1 - ((q.t - 1 + soft) / soft) ** 2), 0.95) : 1)), on = q.o[0] * N[0] + q.o[1] * N[1] + q.o[2] * N[2], ow = Math.sqrt(Math.max(0, q.d * q.d - on * on)), sg = Math.sign(q.o[0] * (T[1] * N[2] - T[2] * N[1]) + q.o[1] * (T[2] * N[0] - T[0] * N[2]) + q.o[2] * (T[0] * N[1] - T[1] * N[0])); return [q.d, q.t, w, on, ow * sg]; };
  const F = (x, y, f) => { let [d, t, w, on, ow] = at(x, y, f); if (d > 0.1) return d - 0.06; ow = Math.abs(ow); const h = Math.min(th, w * 0.7), bend = on + ow * ow / Math.max(w, 0.01) * cup, m = Math.hypot(ow / w, bend / h), L = Math.hypot(ow, bend); return (m < 1e-6 ? -h : L * (1 - 1 / m)) * 0.8 + rib * bell(ow, 0.0065) * sm(0.05, 0.3, t); };
  F.vein = (x, y, f) => { const [d, t, w, , ow] = at(x, y, f); return [d, ow, t, w]; }; return F; };
// ---- high chunky trainer. Local: x across (+ outside), y up, f forwards
export function shoe(R, s = 1, { high = 0.15, out = 0, plat = 0 } = {}) {
  const hx = R.HIP[0], L = p => [(p[0] - hx) / s, p[1] / s - plat, -p[2] / s];
  const flat = (x, f, g = 0) => { const a = [0.002, -0.045], b = [0.0, 0.118], t = clamp((f - a[1]) / (b[1] - a[1]), 0, 1); return Math.hypot(x - mix(a[0], b[0], t), f - mix(a[1], b[1], t)) - mix(0.05, 0.066, sm(0, 1, t)) - g + 0.006 * bell(f - 0.03, 0.035) * (x < 0 ? 1.4 : 0.6); };
  const soleF = (x, y, f) => { const up = 0.9 * Math.max(0, f - 0.12) ** 2 * 3 + 0.5 * Math.max(0, -f - 0.05) ** 2 * 3, Y = y - up, w = 0.006 * sm(0.052, 0.012, Y) + 0.0035 * bell(Y - 0.04, 0.008), top = 0.05 + 0.012 * sm(-0.02, -0.08, f) + 0.007 * sm(0.09, 0.17, f); const Yb = Y + plat, lug = 0.0035 * sm(0.017, 0.012, Yb) * Math.max(0, Math.sin(Math.atan2(x, f - 0.03) * 26)); return smax(smax(flat(x, f, w) + lug, Y - top, 0.014), -Yb, 0.01) + 0.0045 * bell(Yb - 0.0175, 0.0035) + (plat ? 0.004 * bell(Yb - 0.036, 0.0035) : 0); };
  const toe = (x, y, f) => ell(x, y, f, [0, 0.055, 0.112], [0.062, 0.052, 0.07]);
  const upF = (x, y, f) => { let d = toe(x, y, f); d = smin(d, seg(x, y, f, [0, 0.07, 0.055], [0, 0.1, -0.042], 0.052, 0.054), 0.03); d = smin(d, seg(x, y, f, [0, 0.1, -0.03], [0, high - 0.012, -0.036], 0.054, 0.056), 0.03); d = smin(d, ring(x, y - (f + 0.036) * -0.12, f, [0, high, -0.036], 0.046, 0.05, 0.016, 0.017), 0.008); d += 0.0035 * bell(f - 0.128 + 0.5 * x * x / 0.06, 0.005) * sm(0.05, 0.07, y); return d; };
  const tongue = (x, y, f) => { const t = clamp((y - 0.09) / 0.12, 0, 1), F = mix(0.062, 0.026 + out, t) + 0.012 * sm(0.75, 1, t); return box(x, y, f, [0, 0.145, F], [0.029, 0.068, 0.011], 0.0105); };
  const lace = (x, y, f) => { let d = 1; for (const [yy, ff, w] of [[0.116, 0.101, 0.036], [0.128, 0.079, 0.035], [0.15, 0.063, 0.035]]) { const X = Math.min(1, Math.abs(x) / w); d = Math.min(d, seg(x, y, f, [-w, yy - 0.008, ff - 0.015], [0, yy, ff + 0.003], 0.0088), seg(x, y, f, [0, yy, ff + 0.003], [w, yy - 0.008, ff - 0.015], 0.0088)); } return d; };
  const tab = (x, y, f) => box(x, y, f, [0, high + 0.004, -0.098], [0.013, 0.026, 0.008], 0.008);
  const F = g => (x, y, z) => { const p = L([x, y, z]); return g(...p) * s; }, w = () => [['footR', 1]], m = 0.012, lo = [hx - 0.09 * s, -0.022, -0.205 * s], hi = [hx + 0.09 * s, (high + plat + 0.075) * s, 0.125 * s];
  const wave = (x, y, z) => { const [X, Y, f] = L([x, y, z]); return Y - 0.074 - 0.011 * Math.sin(f * 62 + (X > 0 ? 0 : 1)) - 0.02 * sm(-0.02, -0.08, f); };
  return [
    { name: 'sole', F: F(soleF), lo, hi: [hi[0], (0.1 + plat) * s, hi[2]], h: 0.0042, err: 0.0007, tri: [900, 240], mats: [['tread', (x, y, z) => { const [, Y, f] = L([x, y, z]); return Y - 0.9 * Math.max(0, f - 0.12) ** 2 * 3 - 0.5 * Math.max(0, -f - 0.05) ** 2 * 3 - 0.0175 + plat; }], ['sole']], w, mirror: true },
    { name: 'upper', F: F(upF), lo, hi, h: 0.0042, err: 0.0006, tri: [1500, 380], mats: [['toecap', (x, y, z) => { const [X, Y, f] = L([x, y, z]); return 0.128 - 0.5 * X * X / 0.06 - f; }], ['heel', (x, y, z) => { const [, Y, f] = L([x, y, z]); return f + 0.072 + 0.25 * (Y - 0.1); }], ['wave', wave], ['upper']], fine: (x, y, z) => { const [, Y, f] = L([x, y, z]); return Y > 0.05 && Y < 0.14 && f < 0.12 ? 0.02 : 1; }, w, mirror: true, cull: F(soleF), cullBy: 0.006 },
    { name: 'tongue', F: F(tongue), lo, hi, h: 0.004, tri: [240, 70], mats: [['label', (x, y, z) => { const [, Y] = L([x, y, z]); return 0.176 - Y; }], ['tongue']], w, mirror: true, cull: F(upF), cullBy: 0.005 },
    { name: 'lace', F: F(lace), lo, hi, h: 0.003, tri: [330, 60], mats: 'lace', w, mirror: true, cull: F(tongue), cullBy: 0.007 },
    { name: 'tab', F: F(tab), lo, hi, h: 0.004, tri: [80, 30], mats: 'lace', w, mirror: true, cull: F(upF), cullBy: 0.005 },
  ];
}
// ---- big glove closed round a grip. Local: x (palm looks to -x), y from the wrist, z, thumb to the front
export function glove(R, K) {
  const g = [-0.03 * K, -0.075 * K], q = p => { const [x, d, z] = hang(R, ...p); return [x, R.ELB + R.WR - d, z]; }, D0 = R.ELB + R.WR;
  const fr = 0.032, finger = [-0.042, 0, 0.041].map((z, i) => spline([24, -28, -80, -132, -176, -205].map((a, j) => [g[0] + Math.cos(a * D) * (fr + 0.002), g[1] + Math.sin(a * D) * fr * (1 + 0.02 * i), z * (1 - 0.05 * j / 5), [0.0215, 0.024, 0.024, 0.0235, 0.0215, 0.019][j] * (i === 2 ? 0.94 : 1)]), 3));
  const thumb = spline([[0.004, -0.024, -0.034, 0.024], [-0.004, -0.05, -0.066, 0.0225], [-0.03, -0.074, -0.076, 0.0215], [-0.056, -0.083, -0.07, 0.019]], 4);
  const hand = (x, y, z) => { let d = ell(x, y, z, [0.008, -0.055, 0.002], [0.032, 0.056, 0.058]); d = smin(d, seg(x, y, z, [0, 0.02, 0], [0.002, -0.03, 0], 0.031, 0.036), 0.02); let f = 1; for (const s of finger) f = smin(f, tube(s, x, y, z).d, 0.007); d = smin(d, f, 0.012); return smin(d, tube(thumb, x, y, z).d, 0.014); };
  const pad = (x, y, z) => ell(x, y, z, [0.036, -0.058, 0.0], [0.0115, 0.027, 0.034]);
  const cuff = (x, y, z) => { const r = 0.046 + 0.006 * sm(0.0, 0.05, y); return smax(Math.abs(Math.hypot(x, z) - r + 0.011) - 0.011, Math.abs(y - 0.026) - 0.027, 0.018); };
  const F = f => (...p) => f(...q(p)), B = armBox(R, D0 - 0.08, D0 + 0.16, 0.115), w = (x, y, z) => { const d = hang(R, x, y, z)[1], k = sm(D0 - 0.03, D0 + 0.012, d); return [['foreR', 1 - k], ['handR', k]]; };
  return [
    { name: 'glove', F: F(hand), ...B, h: 0.0042, err: 0.0006, tri: [1500, 340], mats: 'glove', w, mirror: true, cull: F(cuff), cullBy: 0.004 },
    { name: 'gpad', F: F(pad), ...B, h: 0.0036, tri: [170, 50], mats: 'gpad', w: () => [['handR', 1]], mirror: true, cull: F(hand), cullBy: 0.004 },
    { name: 'gcuff', F: F(cuff), ...B, h: 0.0042, tri: [330, 90], mats: 'gcuff', w: () => [['foreR', 1]], mirror: true },
  ];
}
// baggy sleeve: gathers above the cuff. rows [down from the shoulder, radius]
export function sleeve(R, rows, { mats = 'cloth', gather = 1, tri = [1500, 330], band, name = 'sleeve' } = {}) {
  const top = rows[0][0], end = rows[rows.length - 1][0], at = d => { let i = 0; while (i < rows.length - 2 && d > rows[i + 1][0]) i++; const a = rows[i], b = rows[i + 1]; return mix(a[1], b[1], sm(a[0], b[0], d)); };
  const F = (x, y, z) => { const [X, d, Z] = hang(R, x, y, z), an = Math.atan2(Z, X), f = Math.cos(an - 0.6), l = Math.hypot(X, Z); let r = at(d); r += gather * (0.006 * bell(d - end + 0.045 + f * 0.008, 0.013) - 0.0045 * bell(d - end + 0.072 + f * 0.012, 0.009) + 0.0055 * bell(d - end + 0.095 - Math.sin(an) * 0.01, 0.014) + 0.005 * bell(d - R.ELB + 0.02 + 0.02 * Math.cos(an), 0.014) - 0.005 * bell(d - R.ELB - 0.004 + 0.016 * Math.cos(an), 0.011) + 0.005 * bell(d - R.ELB - 0.03 + 0.01 * Math.cos(an), 0.013)); return smax(smax(l - r, d - end, 0.016), top - d, 0.03); };
  return { name, F, ...armBox(R, top - 0.01, end + 0.01, 0.1), h: 0.005, err: 0.0009, tri, mats, w: wArm(R), mirror: true };
}
