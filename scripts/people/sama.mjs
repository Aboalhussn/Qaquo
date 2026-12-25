// سما: a kingfisher of the marshes. A crest of broad wet feathers, a cropped bomber, pleats over leggings, loose socks and big boots.
import { D, bell, box, clamp, ell, mix, ring, seg, sm, smax, smin, spline, tube } from './sdf.mjs';
import { glove, hang, loft, rig, shoe, sleeve, wLeg, wTorso } from './wardrobe.mjs';
import { ballField, mouthLine, opening } from './face.mjs';
export const R = rig({ hip: 0.515, hipX: 0.074, thigh: 0.215, ank: 0.09, sh: [0.1, 0.862], arm: 0.178, fore: 0.17, neck: 0.9, head: 0.93, tall: 1.43, fist: 1.16, gun: 0.86, tail: [[0, 0.53, 0.1], [0, 0.5, 0.19], [0, 0.47, 0.27]], crest: [[0, 1.33, 0.04], [0, 1.46, 0.14]], ear: [0.19, 1.13, 0.02], tank: { y: 0.755, z: 0.15, s: 0.68 } });
export const sway = { tail: 0.7, hair: 1.1, ear: 1 };
const HC = 1.135, HS = 1.14, H = f => (x, y, z) => f(x / HS, (y - HC) / HS, -z / HS) * HS, band = (f, a, b) => [(x, y, z) => a - f(x, y, z), (x, y, z) => f(x, y, z) - b], yy = (x, y) => y;
const NAVY = 0x222a52, CREAM = 0xfff1dc, HOT = 0xff4f6e, TEAL = 0x12919c;
export const mats = {
  skin: { a: TEAL, b: 0xfff3e2, g: 0.16, k: 1 }, lid: { a: 0x0f7f8c, b: 0xf4e4d2, g: 0.2, k: 1 }, beak: { a: 0xff8a2a, b: 0xffb347, g: 0.6, k: 3 }, tuft: { a: 0xfff3e2, b: HOT, g: 0.3, k: 1 }, mouth: { a: 0x7a1f35, g: 0.3, k: 5 }, tongue: { a: 0xff7383, g: 0.55, k: 5 }, tooth: { a: 0xfffdf5, g: 0.7, k: 3 }, eye: { a: 0xffffff, g: 1, k: 4 }, lash: { a: 0x1b1430, g: 0.5, k: 3 }, brow: { a: 0x0b4a5c, g: 0.2, k: 1 },
  hair: { a: 'T0.6', b: 'T0.9', g: 0.9, k: 2 }, cap: { a: 'T0.5', b: 'T0.62', g: 0.85, k: 2 }, tailT: { a: 'T0.7', b: 'T', g: 0.8, k: 2 }, tailC: { a: TEAL, b: 0x17b3b8, g: 0.6, k: 2 },
  bomber: { a: 'T', b: 'T0.8', g: 0.42, k: 0 }, line: { a: NAVY, g: 0.2, k: 0 }, rib: { a: NAVY, b: 0x161c3a, g: 0.08, k: 0 }, ribL: { a: CREAM, g: 0.08, k: 0 }, bandC: { a: CREAM, g: 0.25, k: 0 }, zip: { a: CREAM, g: 0.6, k: 3 }, tee: { a: CREAM, g: 0.06, k: 0 }, badge: { a: HOT, g: 0.95, k: 3 }, badge2: { a: 0xffffff, g: 0.95, k: 3 },
  skirt: { a: NAVY, b: 0x151b38, g: 0.12, k: 0 }, trim: { a: 'T', g: 0.2, k: 0 }, under: { a: CREAM, b: 0xe6d3bb, g: 0.08, k: 0 }, legs: { a: 0x2b3462, b: 0x1d2446, g: 0.28, k: 0 }, legT: { a: HOT, g: 0.2, k: 0 }, warm: { a: CREAM, b: 0xe9d6bd, g: 0.05, k: 0 }, warmT: { a: 'T', g: 0.05, k: 0 },
  sole: { a: 0xfff6e8, g: 0.35, k: 3 }, tread: { a: HOT, g: 0.35, k: 3 }, upper: { a: 'T', g: 0.5, k: 3 }, toecap: { a: CREAM, g: 0.4, k: 3 }, heel: { a: NAVY, g: 0.4, k: 3 }, wave: { a: NAVY, g: 0.45, k: 3 }, tongue2: { a: CREAM, g: 0.3, k: 0 }, label: { a: HOT, g: 0.5, k: 3 }, lace: { a: CREAM, g: 0.3, k: 3 },
  glove: { a: CREAM, g: 0.3, k: 3 }, gpad: { a: HOT, g: 0.6, k: 3 }, gcuff: { a: NAVY, g: 0.2, k: 0 },
};
// ---- head
const eye = { c: [0.1, HC + 0.03, 0.122], r: [0.092, 0.114, 0.094], yaw: 21 * D, pitch: 1 * D, roll: 0 }, rim = { w: 0.88, up: 0.86, lo: 0.76, tilt: 0.1, pu: 0.72, pl: 0.82 };
const bare = H((x, y, f) => { const ax = Math.sqrt(x * x + 1e-5); let d = ell(ax, y, f, [0, 0.045, -0.012], [0.194, 0.176, 0.186]); d = smin(d, ell(ax, y, f, [0, -0.05, 0.02], [0.182, 0.118, 0.16]), 0.07); d = smin(d, ell(ax, y, f, [0.1, -0.06, 0.082], [0.078, 0.062, 0.078]), 0.05); d = smin(d, ell(ax, y, f, [0, -0.088, 0.128], [0.066, 0.05, 0.06]), 0.045); d = smin(d, ell(ax, y, f, [0, -0.13, 0.112], [0.036, 0.026, 0.04]), 0.04); return smin(d, seg(ax, y, f, [0, -0.12, -0.01], [0, -0.23, -0.012], 0.055, 0.05), 0.03); });
const bulge = ballField(eye, 0.007), hole = opening(eye, rim), nude = (x, y, z) => smin(bare(x, y, z), bulge(Math.abs(x), y, z), 0.022);
const calm = { y: HC - 0.105, x: 0.01, w: 0.05, c: 0.022, h: 0.026, p: 2.4, tilt: 0.16, dip: 0.002, lean: 0.4 }, ML = mouthLine(calm);
const cave = (x, y, z) => { const m = smax(y - ML.top(x), ML.bot(x) - y, 0.004), dome = ell(x, y, -z, [0, HC - 0.11, 0.17], [0.075, 0.05, 0.075]); return smax(m, dome, 0.01); };
const socket = ballField(eye, -0.001), skin = (x, y, z) => { const ax = Math.abs(x); return smax(smax(nude(x, y, z), -smax(hole(ax, y, z), -socket(ax, y, z) - 0.02, 0.003), 0.006), -cave(x, y, z), 0.007); };
// teal cap of small feathers, a white face like a heart
const white = (x, y, z) => { const f = -z / HS, Y = (y - HC) / HS, ax = Math.abs(x) / HS, line = 0.02 + 0.05 * bell(ax - 0.07, 0.05) - 0.1 * sm(0.12, 0.2, ax) - 0.12 * sm(0.08, -0.06, f); return sm(line + 0.036, line - 0.036, Y) * sm(-0.09, 0.0, f); };
const beak = H((x, y, f) => { const ax = Math.sqrt(x * x + 6e-6), t = clamp((f - 0.165) / 0.062, 0, 1), yc = -0.026 - 0.028 * t * t, w = mix(0.036, 0.004, Math.pow(t, 1.7)), h = mix(0.027, 0.006, Math.pow(t, 1.6)), q = Math.hypot(ax / w, (y - yc) / (y > yc ? h : h * 0.75)), l = Math.hypot(ax, y - yc); let d = q < 1e-6 ? -h : l * (1 - 1 / q); return smax(Math.max(d * 0.8, 0.15 - f), f - 0.228, 0.008); });
const tongue = (x, y, z) => ell(x, y, -z, [0.01, ML.bot(0.01) - 0.005, 0.15], [0.034, 0.015, 0.045]) + 0.002 * bell(x - 0.01, 0.005);
// a broad feather: spine S = [x, y, f, half width], flat across `n`
const feather = (P, n, th = 0.013) => {
  const S = spline(P, 7), l = Math.hypot(...n), N = n.map(v => v / l), S0 = S.map(p => [p[0], p[1], p[2], 0]), Wd = S.map(p => p[3]), at = (x, y, f) => { const q = tube(S0, x, y, f), i = q.t * (S.length - 1), k = Math.min(S.length - 2, Math.floor(i)), a = S[k], b = S[k + 1], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = Math.max(0.002, mix(Wd[k], Wd[k + 1], i - k)), on = q.o[0] * N[0] + q.o[1] * N[1] + q.o[2] * N[2], ow = Math.sqrt(Math.max(0, q.d * q.d - on * on)), sg = Math.sign(q.o[0] * (T[1] * N[2] - T[2] * N[1]) + q.o[1] * (T[2] * N[0] - T[0] * N[2]) + q.o[2] * (T[0] * N[1] - T[1] * N[0])); return [q.d, q.t, w, on, ow * sg]; };
  const F = (x, y, f) => { let [d, t, w, on, ow] = at(x, y, f); if (d > 0.1) return d - 0.06; ow = Math.abs(ow); const h = Math.min(th, w * 0.7), bend = on + ow * ow / Math.max(w, 0.01) * 0.28, m = Math.hypot(ow / w, bend / h), L = Math.hypot(ow, bend); return (m < 1e-6 ? -h : L * (1 - 1 / m)) * 0.8 + 0.004 * bell(ow, 0.0065) * sm(0.05, 0.3, t); };
  F.vein = (x, y, f) => { const [d, t, w, , ow] = at(x, y, f); return [d, ow, t, w]; }; return F; };
const CREST = [], put = (P, n, th) => CREST.push(feather(P, n, th));
// crest: a fan of broad feathers that rises from the brow and leans back, a second row under it, short ones at the nape and the temples
put([[0.0, 0.19, 0.11, 0.028], [0.004, 0.28, 0.085, 0.056], [0.01, 0.365, 0.01, 0.066], [0.014, 0.41, -0.095, 0.05], [0.016, 0.445, -0.2, 0.003]], [0, 0.8, 0.6], 0.021);
put([[0.0, 0.2, 0.03, 0.04], [0, 0.275, -0.03, 0.066], [0.0, 0.31, -0.13, 0.066], [0.0, 0.315, -0.23, 0.042], [0.0, 0.335, -0.31, 0.003]], [0, 1, 0.25], 0.02);
put([[0.0, 0.18, -0.08, 0.06], [0, 0.205, -0.16, 0.085], [0.0, 0.17, -0.245, 0.072], [0.0, 0.135, -0.33, 0.003]], [0, 0.9, -0.4], 0.02); put([[0.0, 0.14, -0.14, 0.06], [0, 0.105, -0.21, 0.088], [0.0, 0.035, -0.25, 0.07], [0.0, -0.035, -0.3, 0.003]], [0, 0.5, -0.85], 0.019); put([[0.0, 0.04, -0.165, 0.05], [0, -0.02, -0.196, 0.078], [0.0, -0.085, -0.208, 0.058], [0.0, -0.145, -0.24, 0.003]], [0, 0.2, -1], 0.018);
for (const s of [1, -1]) {
  put([[s * 0.045, 0.19, 0.105, 0.026], [s * 0.078, 0.262, 0.075, 0.05], [s * 0.108, 0.33, 0.0, 0.057], [s * 0.132, 0.362, -0.095, 0.042], [s * 0.158, 0.4, -0.19, 0.003]], [s * 0.45, 0.75, 0.5], 0.019);
  put([[s * 0.09, 0.165, 0.085, 0.026], [s * 0.138, 0.215, 0.045, 0.047], [s * 0.178, 0.255, -0.03, 0.05], [s * 0.202, 0.272, -0.115, 0.036], [s * 0.232, 0.302, -0.2, 0.003]], [s * 0.7, 0.65, 0.35], 0.018);
  put([[s * 0.128, 0.125, 0.07, 0.024], [s * 0.172, 0.15, 0.02, 0.043], [s * 0.2, 0.165, -0.06, 0.046], [s * 0.214, 0.168, -0.14, 0.032], [s * 0.24, 0.185, -0.215, 0.003]], [s * 0.9, 0.4, 0.2], 0.017);
  put([[s * 0.07, 0.2, 0.0, 0.035], [s * 0.1, 0.24, -0.08, 0.052], [s * 0.112, 0.235, -0.175, 0.045], [s * 0.125, 0.245, -0.265, 0.003]], [s * 0.5, 0.85, 0], 0.018);
  put([[s * 0.15, 0.07, 0.035, 0.022], [s * 0.183, 0.072, -0.02, 0.04], [s * 0.188, 0.052, -0.095, 0.042], [s * 0.182, 0.035, -0.165, 0.003]], [s * 0.97, 0.15, 0], 0.016);
  put([[s * 0.075, 0.165, -0.09, 0.05], [s * 0.112, 0.165, -0.155, 0.078], [s * 0.128, 0.115, -0.215, 0.066], [s * 0.15, 0.075, -0.285, 0.003]], [s * 0.55, 0.65, -0.55], 0.019);
  put([[s * 0.09, 0.08, -0.12, 0.05], [s * 0.122, 0.055, -0.165, 0.078], [s * 0.124, -0.01, -0.195, 0.06], [s * 0.136, -0.07, -0.24, 0.003]], [s * 0.65, 0.3, -0.75], 0.018);
  put([[s * 0.09, 0.0, -0.14, 0.042], [s * 0.104, -0.045, -0.155, 0.058], [s * 0.1, -0.098, -0.165, 0.042], [s * 0.1, -0.148, -0.19, 0.003]], [s * 0.6, 0.1, -0.8], 0.016);
}
// the fringe: broad feathers laid over the brow to one side
put([[0.055, 0.205, 0.11, 0.028], [0.01, 0.206, 0.152, 0.044], [-0.05, 0.172, 0.18, 0.044], [-0.112, 0.118, 0.164, 0.03], [-0.158, 0.066, 0.12, 0.003]], [-0.2, 0.45, 0.85], 0.017);
put([[0.05, 0.215, 0.1, 0.028], [-0.02, 0.232, 0.13, 0.044], [-0.095, 0.2, 0.135, 0.042], [-0.155, 0.142, 0.1, 0.028], [-0.196, 0.098, 0.05, 0.003]], [-0.35, 0.6, 0.7], 0.017);
put([[0.045, 0.21, 0.115, 0.028], [0.08, 0.186, 0.148, 0.038], [0.124, 0.14, 0.135, 0.032], [0.164, 0.09, 0.09, 0.003]], [0.5, 0.45, 0.75], 0.016);
const cap = H((x, y, f) => { const line = 0.15 - 0.28 * sm(0.09, -0.09, f); return smax(ell(Math.abs(x), y, f, [0, 0.045, -0.012], [0.203, 0.186, 0.197]), line - y, 0.018); });
// across and along the feather that is on top here
const lie = (list, X, Y, f) => { let b = 1, v = [0, 0]; for (const c of list) { const d = c(X, Y, f); if (d < b) { b = d; const q = c.vein(X, Y, f); v = [q[1] / q[3], Math.max(0.02, q[2])]; } } return v; };
const crest = H((x, y, f) => { let d = 1; for (const c of CREST) d = smin(d, c(x, y, f), 0.004); return d; });
const tuftS = [[[0.148, -0.035, 0.07, 0.02], [0.188, -0.034, 0.03, 0.036], [0.206, -0.018, -0.03, 0.034], [0.222, 0.012, -0.09, 0.003]], [[0.135, -0.075, 0.07, 0.02], [0.172, -0.085, 0.03, 0.034], [0.19, -0.078, -0.028, 0.03], [0.212, -0.062, -0.08, 0.003]]].map(P => feather(P, [0.95, -0.1, 0.25], 0.014));
const tuft = H((x, y, f) => { let d = 1; for (const t of tuftS) d = smin(d, t(Math.abs(x), y, f), 0.004); return d; });
const inn = () => [['head', 1]];
export const head = {
  hz: 0.02, skin: nude, mix: white, eye, rim, lidMat: 'lid', iris: { c: 0xffa51f, r: [0.62, 0.72], pupil: 0.5, cross: 0.12 },
  parts: [
    { name: 'head', F: skin, lo: [-0.28, 0.86, -0.3], hi: [0.28, 1.43, 0.25], h: 0.0062, err: 0.0008, tri: [4600, 1200], mats: [['mouth', (x, y, z) => Math.max(nude(x, y, z) + 0.0075, y - ML.top(x) - 0.025, ML.bot(x) - y - 0.03, z + 0.09, 0.012 - hole(Math.abs(x), y, z))], ['skin']], mix: white, w: inn, fine: (x, y, z) => z < -0.14 && Math.abs(y - HC + 0.112) < 0.04 && Math.abs(x) < 0.07 ? 0.013 : Math.abs(white(x, y, z) - 0.5) < 0.46 ? 0.012 : 1, cull: (x, y, z) => Math.min(1, cap(x, y, z)), cullBy: 0.008 },
    { name: 'beak', F: beak, lo: [-0.05, 1.05, -0.3], hi: [0.05, 1.17, -0.165], h: 0.0036, tri: [420, 110], mats: 'beak', mix: (x, y, z) => sm(0.2, 0.28, -z), w: inn, still: true },
    { name: 'tongue', F: tongue, lo: [-0.05, 0.96, -0.22], hi: [0.07, 1.06, -0.08], h: 0.0045, tri: [220, 50], mats: 'tongue', w: inn },
  ],
  lash: { r: 0.0118, flick: 0.034, rise: 0.75, end: 0.32 }, brow: { x0: 0.045, x1: 0.13, y: HC + 0.158, arch: 0.012, tilt: 0.01, r: 0.0105, lift: 0.006, peak: 1.4 },
  moods: [
    { mouth: calm, lid: { ...rim, up: 0.76, lo: 0.74, tilt: 0.12 }, brow: {}, browL: { y: HC + 0.163 } },
    { mouth: calm, lid: { up: -0.69, pu: 0.82 }, brow: { y: HC + 0.152 }, browL: { y: HC + 0.156 } },
    { mouth: { ...calm, h: 0.012, c: 0.012, w: 0.044 }, lid: { up: 0.54, lo: 0.6, lidIn: -0.12 }, brow: { y: HC + 0.146, tilt: 0.036, arch: 0.004 } },
    { mouth: { ...calm, h: 0.05, w: 0.06, c: 0.024, tilt: 0.0, lean: 0 }, lid: { up: 0.82, lo: 0.4 }, brow: { y: HC + 0.19, arch: 0.022, tilt: 0 } },
    { mouth: { ...calm, h: 0.014, w: 0.034, c: -0.004, tilt: 0, lean: 0 }, lid: { up: -0.03, lo: 0.05, tilt: -0.12 }, brow: { y: HC + 0.146, tilt: 0.046, arch: 0 } },
  ],
};
// ---- body
const W = wTorso(R), all = (lo, hi) => ({ lo, hi });
const trunk = loft([[0.47, 0.098, 0.088, 0.096], [0.53, 0.099, 0.084, 0.09], [0.6, 0.094, 0.082, 0.084], [0.7, 0.096, 0.088, 0.084], [0.8, 0.1, 0.086, 0.086], [0.86, 0.09, 0.07, 0.078], [0.905, 0.062, 0.054, 0.058], [0.95, 0.054, 0.05, 0.052]]);
const bomb = loft([[0.612, 0.118, 0.11, 0.108], [0.64, 0.143, 0.133, 0.13], [0.7, 0.152, 0.14, 0.138], [0.78, 0.142, 0.128, 0.13], [0.85, 0.118, 0.1, 0.108], [0.895, 0.088, 0.078, 0.088]]);
const lapel = y => 0.006 + 0.05 * sm(0.74, 0.9, y), arm0 = (x, y, z) => { const [X, d, Z] = hang(R, Math.abs(x), y, z); return Math.hypot(X, Z * 0.95) - 0.05; };
const bomber = (x, y, z) => { const ax = Math.abs(x), a = Math.atan2(z, ax); let d = bomb(ax, y, z, 0.016) - 0.004 * bell(y - 0.665 - 0.012 * Math.sin(a * 5), 0.012) + 0.004 * bell(y - 0.69 - 0.012 * Math.sin(a * 5 + 1), 0.01) - 0.004 * bell(y - 0.75 + 0.02 * Math.cos(a * 2), 0.014); d = smax(d, -smax(ax - lapel(y), z + 0.02, 0.01), 0.01); return d; };
const waist = loft([[0.59, 0.114, 0.106, 0.104], [0.602, 0.124, 0.116, 0.114], [0.632, 0.126, 0.118, 0.116], [0.645, 0.12, 0.112, 0.11]]), waistR = (x, y, z) => waist(x, y, z, 0.01);
const collar = (x, y, z) => { const ax = Math.abs(x); return smax(ring(ax, y - 0.12 * (z + 0.02), z, [0, 0.9, 0.006], 0.088, 0.084, 0.024, 0.045), -smax(ax - 0.05, z + 0.02, 0.01), 0.012); };
const zip = (x, y, z) => { const ax = Math.abs(x); return smax(smax(Math.abs(bomb(ax, y, z, 0.016) + 0.002) - 0.007, Math.abs(ax - lapel(y) + 0.001) - 0.006, 0.003), smax(0.62 - y, y - 0.885, 0.004), 0.004) + (z > 0 ? 1 : 0); };
const bp = [-0.078, 0.765], badgeF = (x, y, z) => smax(Math.hypot(x - bp[0], y - bp[1]) - 0.021, Math.abs(bomb(Math.abs(x), y, z, 0.016) - 0.006) - 0.0065, 0.006) + (z > 0 ? 1 : 0), leafF = (x, y) => { const X = Math.abs(x - bp[0]) / 0.021, Y = (y - bp[1]) / 0.021; return (smin(Math.hypot(X, Y + 0.2) - 0.42, Math.max(X - 0.32 * (0.7 - Y), Math.abs(Y - 0.2) - 0.5), 0.2)) * 0.02; };
// skirt: deep pleats, a second pale layer under it
const pleat = (rows, n, dep) => { const L = loft(rows), F = (x, y, z) => { const a = Math.atan2(z, x), t = sm(rows[rows.length - 1][0], rows[0][0], y), q = Math.abs(((a / Math.PI * n) % 2 + 2) % 2 - 1); return (L(x, y, z, 0.006) + dep * t * (q - 0.5) * 2) * 0.8; }; F.side = (x, y, z) => { const [a, f, b] = L.at(y), k = Math.hypot(x / a, z / (z < 0 ? f : b)), l = Math.hypot(x, z); return l * (1 - 1 / k); }; return F; };
const skirt = pleat([[0.4, 0.198, 0.186, 0.196], [0.45, 0.172, 0.16, 0.17], [0.51, 0.138, 0.122, 0.13], [0.555, 0.112, 0.098, 0.106], [0.585, 0.106, 0.094, 0.1]], 9, 0.014), under = pleat([[0.374, 0.193, 0.181, 0.191], [0.41, 0.178, 0.166, 0.176], [0.44, 0.15, 0.138, 0.148], [0.47, 0.11, 0.1, 0.108]], 9, 0.013);
const wSkirt = (x, y, z) => { const k = 0.6 * sm(0.52, 0.4, y), r = sm(-0.05, 0.05, x); return [['hips', 1 - k], ['thiR', k * r], ['thiL', k * (1 - r)]]; };
const legF = (x, y, z) => { const X = x - 0.074; let d = seg(X, y, z, [0, 0.5, 0.004], [0, 0.31, 0], 0.062, 0.046); d = smin(d, seg(X, y, z, [0, 0.31, 0], [0, 0.25, 0.01], 0.045, 0.044), 0.03); return smin(d, seg(X, y, z, [0, 0.25, 0.012], [0, 0.12, 0.012], 0.044, 0.034), 0.03); };
const warm = (x, y, z) => { const X = x - 0.074, a = Math.atan2(z, X), l = Math.hypot(X, z - 0.014), t = sm(0.16, 0.255, y); const r = mix(0.067, 0.061, t) + 0.0065 * Math.sin(y * 170 + 0.9 * Math.sin(a + 0.5)) * sm(0.262, 0.235, y); return smax(smax(l - r, y - 0.264, 0.014), 0.156 - y, 0.014) * 0.85; };
const TF = [feather([[0, 0.54, -0.06, 0.03], [0, 0.505, -0.15, 0.046], [0, 0.46, -0.25, 0.046], [0, 0.44, -0.33, 0.006]], [0, 1, -0.4], 0.014), ...[1, -1].map(s => feather([[s * 0.02, 0.53, -0.06, 0.028], [s * 0.05, 0.488, -0.14, 0.04], [s * 0.085, 0.44, -0.225, 0.036], [s * 0.105, 0.42, -0.29, 0.005]], [s * 0.3, 1, -0.4], 0.012))];
const tailA = (x, y, z) => TF[0](x, y, -z), tailB = (x, y, z) => Math.min(TF[1](x, y, -z), TF[2](x, y, -z)), wTail = (x, y, z) => { const a = sm(0.08, 0.13, z), b = sm(0.17, 0.22, z), c = sm(0.25, 0.3, z); return [['hips', 1 - a], ['t1', a * (1 - b)], ['t2', a * b * (1 - c)], ['t3', a * b * c]]; };
const S1 = sleeve(R, [[-0.012, 0.052], [0.06, 0.062], [0.16, 0.072], [0.25, 0.079], [0.292, 0.068], [0.322, 0.045]], { mats: [['bandC', band((x, y, z) => hang(R, x, y, z)[1], 0.112, 0.136)], ['line', band((x, y, z) => hang(R, x, y, z)[1], 0.15, 0.163)], ['bomber']], tri: [1600, 330] }); S1.cull = trunk; S1.cullBy = 0.02;
const wHair = (x, y, z) => { const q = z + Math.max(0, y - 1.4) * 0.8, a = sm(0.05, 0.16, q), b = sm(0.18, 0.3, q); return [['head', 1 - a], ['c1', a * (1 - b)], ['c2', a * b]]; };
export const parts = [
  { name: 'crest', F: crest, ...all([-0.3, 0.94, -0.26], [0.3, 1.67, 0.42]), h: 0.0052, err: 0.0007, eps: 0.004, tri: [6200, 1200], mats: [['hair', (x, y, z) => lie(CREST, x / HS, (y - HC) / HS, -z / HS)[0], true], ['hair']], uv: (x, y, z) => lie(CREST, x / HS, (y - HC) / HS, -z / HS), mix: (x, y, z) => sm(-0.08, 0.16, z + (y - 1.33) * 0.6), w: wHair, cull: (x, y, z) => Math.min(cap(x, y, z), bare(x, y, z)), cullBy: 0.012 },
  { name: 'cap', F: cap, ...all([-0.25, 0.94, -0.24], [0.25, 1.43, 0.26]), h: 0.0075, tri: [900, 260], mats: 'cap', mix: (x, y, z) => sm(1.2, 1.36, y), w: inn, cull: crest, cullBy: 0.006 },
  { name: 'tuft', F: tuft, ...all([0.1, 1.0, -0.12], [0.3, 1.2, 0.13]), h: 0.0042, eps: 0.004, tri: [900, 200], mats: 'tuft', uv: (x, y, z) => lie(tuftS, x / HS, (y - HC) / HS, -z / HS), mix: (x, y, z) => sm(0.03, 0.09, z), w: () => [['earR', 1]], mirror: true, cull: nude, cullBy: 0.008 },
  { name: 'bomber', F: bomber, ...all([-0.18, 0.59, -0.17], [0.18, 0.92, 0.17]), h: 0.0062, err: 0.0009, tri: [2600, 620], mats: [['line', (x, y, z) => bomb(Math.abs(x), y, z, 0.016) + 0.013], ['bomber']], w: W, cull: trunk, cullBy: 0.006 },
  { name: 'waist', F: waistR, ...all([-0.14, 0.58, -0.13], [0.14, 0.66, 0.13]), h: 0.004, tri: [500, 130], mats: [['ribL', band(yy, 0.61, 0.622)], ['rib']], w: W, cull: trunk, cullBy: 0.006 },
  { name: 'collar', F: collar, ...all([-0.12, 0.84, -0.12], [0.12, 0.96, 0.13]), h: 0.0042, tri: [700, 150], mats: [['ribL', band((x, y, z) => y - 0.12 * (z + 0.02), 0.912, 0.921)], ['rib']], w: () => [['chest', 1]] },
  { name: 'zip', F: zip, ...all([-0.08, 0.6, -0.17], [0.08, 0.91, -0.03]), h: 0.0038, tri: [380, 90], mats: 'zip', w: W, cull: bomber, cullBy: 0.004 },
  { name: 'badge', F: badgeF, ...all([-0.115, 0.735, -0.18], [-0.045, 0.8, -0.08]), h: 0.0034, tri: [160, 50], mats: [['badge2', leafF], ['badge']], fine: () => 0.0075, w: W, cull: bomber, cullBy: 0.004 },
  { name: 'trunk', F: (x, y, z) => trunk(x, y, z), ...all([-0.13, 0.45, -0.12], [0.13, 0.96, 0.12]), h: 0.007, tri: [900, 240], mats: [['skin', (x, y) => 0.885 - y], ['legs', (x, y) => y - 0.575], ['tee']], mix: (x, y) => (y > 0.88 ? 1 : 0), w: W, cull: (x, y, z) => Math.min(bomber(x, y, z), y < 0.56 ? skirt(x, y, z) : 1), cullBy: 0.004 },
  S1,
  { name: 'skirt', F: skirt, ...all([-0.22, 0.385, -0.21], [0.22, 0.6, 0.22]), h: 0.0052, eps: 0.0022, tri: [2600, 560], mats: [['trim', band(yy, 0.411, 0.426)], ['skirt']], mix: (x, y, z) => sm(-0.004, -0.02, loft0(x, y, z)), w: wSkirt },
  { name: 'under', F: under, ...all([-0.21, 0.36, -0.2], [0.21, 0.56, 0.21]), h: 0.0055, eps: 0.0022, tri: [1800, 380], mats: [['rib', (x, y, z) => Math.max(under.side(x, y, z) + 0.019, y - 0.4)], ['under']], mix: (x, y, z) => sm(0.385, 0.4, y), w: wSkirt, cull: skirt, cullBy: 0.006 },
  { name: 'legs', F: legF, ...all([0.005, 0.1, -0.08], [0.15, 0.56, 0.09]), h: 0.006, tri: [700, 180], mats: 'legs', w: wLeg(R), mirror: true, cull: (x, y, z) => Math.min(warm(x, y, z), y > 0.43 ? skirt(x, y, z) + 0.02 : 1), cullBy: 0.004 },
  { name: 'warm', F: warm, ...all([0, 0.105, -0.08], [0.15, 0.275, 0.09]), h: 0.0046, tri: [1200, 260], mats: 'warm', w: (x, y, z) => { const k = sm(0.262, 0.18, y); return [['shiR', 1 - k], ['footR', k]]; }, mirror: true },
  { name: 'tailA', F: tailA, ...all([-0.07, 0.41, 0.03], [0.07, 0.58, 0.36]), h: 0.005, tri: [420, 110], mats: 'tailT', uv: (x, y, z) => lie([TF[0]], x, y, -z), mix: (x, y, z) => sm(0.1, 0.3, z), w: wTail },
  { name: 'tailB', F: tailB, ...all([-0.16, 0.39, 0.03], [0.16, 0.58, 0.32]), h: 0.005, tri: [600, 160], mats: 'tailC', uv: (x, y, z) => lie([TF[1], TF[2]], x, y, -z), mix: (x, y, z) => sm(0.1, 0.27, z), w: wTail },
  ...shoe(R, 1, { high: 0.152, out: 0.036 }).map(p => ({ ...p, mats: p.name === 'tongue' ? [['label', p.mats[0][1]], ['tongue2']] : p.mats })), ...glove(R, 1.16),
];
function loft0(x, y, z) { const a = Math.atan2(z, x), q = Math.abs(((a / Math.PI * 9) % 2 + 2) % 2 - 1); return (0.5 - q) * 0.05; }
