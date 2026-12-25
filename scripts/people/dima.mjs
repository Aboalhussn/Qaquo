// ديما: a jungle cat of the marshes. Tall tufted ears out of a sharp glossy bob, a sleeveless hoodie over a striped sweater, headphones, platform trainers, a long ringed tail.
import { D, bell, box, clamp, ell, mix, ring, seg, sm, smax, smin, spline, tube } from './sdf.mjs';
import { both, flat, paintRoll, roll, wShorts, feather, glove, hang, loft, rig, shoe, sleeve, wLeg, wTorso } from './wardrobe.mjs';
import { ballField, mouthLine, opening } from './face.mjs';
export const R = rig({ hip: 0.54, hipX: 0.07, thigh: 0.212, ank: 0.118, sh: [0.098, 0.872], arm: 0.178, fore: 0.17, neck: 0.908, head: 0.94, tall: 1.52, fist: 1.14, gun: 0.86, tail: [[0, 0.56, 0.08], [0.01, 0.48, 0.27], [0.03, 0.62, 0.4]], crest: [[0, 1.34, 0], [0, 1.2, 0.2]], ear: [0.13, 1.31, 0.01], tank: { y: 0.765, z: 0.15, s: 0.66 } });
export const sway = { tail: 0.8, hair: 0.5, ear: 1.3 };
const HC = 1.142, HS = 1.14, H = f => (x, y, z) => f(x / HS, (y - HC) / HS, -z / HS) * HS, band = (f, a, b) => [(x, y, z) => a - f(x, y, z), (x, y, z) => f(x, y, z) - b], yy = (x, y) => y;
const PLUM = 0x4a2a5e, PLUM2 = 0x321a42, CREAM = 0xfff1dc, LIME = 0xc8f03c, FUR = 0xcbaa85, DARK = 0x4f3026;
export const mats = {
  fur: { a: FUR, b: 0xfff3df, g: 0.14, k: 1 }, stripe: { a: DARK, g: 0.14, k: 1 }, lid: { a: 0xb98c62, b: 0xf6e6cf, g: 0.18, k: 1 }, inner: { a: 0xf6ab98, b: 0xb9544f, g: 0.1, k: 1 }, tip: { a: 0x3c231d, g: 0.2, k: 1 }, nose: { a: 0xff7d8e, g: 0.7, k: 3 }, whisk: { a: 0xfffaf0, g: 0.3, k: 6 }, mouth: { a: 0x7a1f35, g: 0.3, k: 5 }, tongue: { a: 0xff7383, g: 0.55, k: 5 }, tooth: { a: 0xfffdf5, g: 0.7, k: 3 }, eye: { a: 0xffffff, g: 1, k: 4 }, lash: { a: 0x24121c, g: 0.5, k: 3 }, brow: { a: 0x4a2a20, g: 0.2, k: 1 },
  hair: { a: 'T0.56', b: 'T0.9', g: 0.92, k: 2 }, hoodie: { a: 'T', b: 'T0.78', g: 0.16, k: 0 }, hoodin: { a: PLUM, g: 0.1, k: 0 }, slash: { a: LIME, g: 0.4, k: 0 }, tee: { a: CREAM, g: 0.05, k: 0 }, knit: { a: CREAM, b: 0xe8d4ba, g: 0.05, k: 7 }, tail: { a: FUR, b: 0xf0d9b8, g: 0.14, k: 8 }, zip: { a: CREAM, g: 0.6, k: 3 },
  phone: { a: 0xfff6e8, g: 0.75, k: 3 }, phoneR: { a: LIME, g: 0.8, k: 3 }, phoneC: { a: PLUM, g: 0.8, k: 3 }, phoneP: { a: 0x2a1836, g: 0.1, k: 0 },
  shorts: { a: 0xbfe33f, b: 0x7da21f, g: 0.12, k: 0 }, under: { a: 0x5c7a1c, g: 0.05, k: 0 }, hemS: { a: CREAM, g: 0.08, k: 0 }, legs: { a: 0xd9cdea, b: 0xb7a6d2, g: 0.22, k: 0 }, legL: { a: LIME, g: 0.25, k: 0 },
  sole: { a: 0xfff6e8, g: 0.35, k: 3 }, tread: { a: LIME, g: 0.35, k: 3 }, upper: { a: 'T', g: 0.5, k: 3 }, toecap: { a: CREAM, g: 0.45, k: 3 }, heel: { a: LIME, g: 0.4, k: 3 }, wave: { a: PLUM, g: 0.45, k: 3 }, tongue2: { a: CREAM, g: 0.3, k: 0 }, label: { a: LIME, g: 0.5, k: 3 }, lace: { a: LIME, g: 0.3, k: 3 },
  glove: { a: CREAM, b: 0xc9b4a4, g: 0.35, k: 3 }, gpad: { a: LIME, g: 0.6, k: 3 }, gcuff: { a: LIME, g: 0.3, k: 0 },
};
// ---- head: broad at the cheeks, a small pointed chin
const eye = { c: [0.098, HC + 0.024, 0.12], r: [0.092, 0.106, 0.094], yaw: 21 * D, pitch: 2 * D, roll: 8 * D }, rim = { w: 0.92, up: 0.8, lo: 0.66, tilt: 0.14, pu: 0.72, pl: 0.9 };
const bare = H((x, y, f) => { const ax = Math.sqrt(x * x + 1e-5); let d = ell(ax, y, f, [0, 0.042, -0.012], [0.19, 0.168, 0.182]); d = smin(d, ell(ax, y, f, [0, -0.045, 0.012], [0.184, 0.104, 0.158]), 0.07); d = smin(d, ell(ax, y, f, [0.112, -0.05, 0.06], [0.08, 0.052, 0.08]), 0.05); d = smin(d, ell(ax, y, f, [0.026, -0.068, 0.15], [0.044, 0.034, 0.04]), 0.022); d = smin(d, ell(ax, y, f, [0, -0.126, 0.112], [0.038, 0.026, 0.045]), 0.05); d = smin(d, ell(ax, y, f, [0, -0.024, 0.155], [0.028, 0.045, 0.036]), 0.045);
  return smin(d, seg(ax, y, f, [0, -0.12, -0.01], [0, -0.23, -0.012], 0.052, 0.048), 0.03); });
const bulge = ballField(eye, 0.007), hole = opening(eye, rim), nude = (x, y, z) => smin(bare(x, y, z), bulge(Math.abs(x), y, z), 0.022);
const calm = { y: HC - 0.104, x: -0.01, w: 0.06, c: 0.024, h: 0.024, p: 2.2, tilt: -0.2, dip: 0.0055, lean: -0.5 }, ML = mouthLine(calm);
const cave = (x, y, z) => { const m = smax(y - ML.top(x), ML.bot(x) - y, 0.004), dome = ell(x, y, -z, [0, HC - 0.112, 0.165], [0.078, 0.05, 0.075]); return smax(m, dome, 0.01); };
const socket = ballField(eye, -0.001), skin = (x, y, z) => { const ax = Math.abs(x); return smax(smax(nude(x, y, z), -smax(hole(ax, y, z), -socket(ax, y, z) - 0.02, 0.003), 0.006), -cave(x, y, z), 0.006); };
const cream = (x, y, z) => { const f = -z / HS, Y = (y - HC) / HS, ax = Math.abs(x) / HS, line = -0.03 + 0.02 * bell(ax, 0.03) - 0.02 * bell(ax - 0.085, 0.03) - 0.035 * sm(0.1, 0.19, ax) - 0.06 * sm(0.06, -0.06, f); return sm(line + 0.028, line - 0.028, Y) * sm(-0.08, 0.02, f); };
const near = (d, a) => Math.max(a, Math.abs(d) * 1.3), ST = [[0.178, -0.03, 0.112, -0.052, 0.0095], [0.168, -0.062, 0.112, -0.076, 0.0085]], BR = [[0, 0.135, 0, 0.066, 0.0098], [0.028, 0.135, 0.023, 0.084, 0.0085]];
const stripes = (x, y, z) => { const ax = Math.abs(x) / HS, Y = (y - HC) / HS, f = -z / HS; if (f < 0.02) return 0.03; let d = 1; for (const [x0, y0, x1, y1, r] of ST) d = Math.min(d, seg(ax, Y + 0.05 * (ax - 0.14), 0, [x0, y0, 0], [x1, y1, 0], r, 0.0012)); if (Y > 0) for (const [x0, y0, x1, y1, r] of BR) d = Math.min(d, seg(ax, Y, 0, [x0, y0, 0], [x1, y1, 0], r, 0.0012)); return d * HS; };
const nose = H((x, y, f) => { const ax = Math.sqrt(x * x + 4e-6); let d = ell(ax, y, f, [0.0085, -0.036, 0.187], [0.0165, 0.0105, 0.0125]); return smin(d, ell(ax, y, f, [0, -0.045, 0.186], [0.009, 0.0095, 0.011]), 0.012); });
const FX = -0.032, fang = (x, y, z) => { const y0 = ML.top(FX) + 0.006; return seg(x, y, -z, [FX, y0, 0.19], [FX + 0.002, y0 - 0.027, 0.199], 0.0095, 0.0016); };
const tongue = (x, y, z) => ell(x, y, -z, [-0.008, ML.bot(-0.008) - 0.004, 0.135], [0.036, 0.013, 0.036]) + 0.002 * bell(x + 0.008, 0.005);
const inn = () => [['head', 1]], wk = (y, a, b) => [[[0.075, HC + y, -0.2], [0.13, HC + y + a * 0.5, -0.215], [0.19, HC + y + a, -0.19], [0.25, HC + y + a + b, -0.14]], 0.0026];
export const head = {
  hz: 0.02, skin: nude, mix: cream, eye, rim, lidMat: 'lid', iris: { c: 0x9ddc2e, r: [0.68, 0.72], pupil: 0.62, slit: 1.7, cross: 0.1 }, whiskers: [wk(-0.068, 0.016, 0.004), wk(-0.082, -0.004, -0.012)],
  parts: [
    { name: 'head', F: skin, lo: [-0.28, 0.86, -0.27], hi: [0.28, 1.4, 0.24], h: 0.006, err: 0.0008, tri: [5000, 1200], mats: [['mouth', (x, y, z) => Math.max(nude(x, y, z) + 0.0075, y - ML.top(x) - 0.025, ML.bot(x) - y - 0.03, z + 0.09, 0.012 - hole(Math.abs(x), y, z))], ['stripe', stripes, true], ['fur']], mix: cream, w: inn, fine: (x, y, z) => Math.min(z < -0.14 && Math.abs(y - HC + 0.112) < 0.035 && Math.abs(x) < 0.07 ? 0.013 : Math.abs(cream(x, y, z) - 0.5) < 0.46 ? 0.0135 : 1, near(stripes(x, y, z), y > HC + 0.05 ? 0.0082 : 0.0105)) },
    { name: 'nose', F: nose, lo: [-0.04, 1.07, -0.24], hi: [0.04, 1.13, -0.18], h: 0.003, tri: [320, 80], mats: 'nose', w: inn, still: true },
    { name: 'fang', F: fang, lo: [-0.045, 0.98, -0.23], hi: [-0.005, 1.06, -0.16], h: 0.0026, tri: [200, 40], mats: 'tooth', w: inn },
    { name: 'tongue', F: tongue, lo: [-0.06, 0.97, -0.21], hi: [0.05, 1.05, -0.08], h: 0.0045, tri: [220, 50], mats: 'tongue', w: inn },
  ],
  lash: { r: 0.0115, flick: 0.036, rise: 0.62, end: 0.26 }, brow: { x0: 0.062, x1: 0.15, y: HC + 0.142, arch: 0.012, tilt: 0.03, r: 0.0105, lift: 0.006, peak: 1.5 },
  moods: [
    { mouth: calm, lid: { ...rim, up: 0.5, lo: 0.6, tilt: 0.16, flat: 0 }, brow: { y: HC + 0.136 }, browL: { y: HC + 0.146, arch: 0.018 } },
    { mouth: calm, lid: { up: -0.6, pu: 0.85, flat: 0 }, brow: { y: HC + 0.13 }, browL: { y: HC + 0.138 } },
    { mouth: { ...calm, h: 0.01, c: 0.012, w: 0.044, tilt: -0.12 }, lid: { up: 0.42, lo: 0.52, lidIn: -0.12 }, brow: { y: HC + 0.126, tilt: 0.05, arch: 0.004 } },
    { mouth: { ...calm, h: 0.046, w: 0.058, c: 0.022, tilt: -0.04, lean: 0 }, lid: { up: 0.74, lo: 0.32 }, brow: { y: HC + 0.166, arch: 0.022, tilt: 0.01 } },
    { mouth: { ...calm, h: 0.013, w: 0.034, c: -0.004, tilt: 0, lean: 0 }, lid: { up: -0.03, lo: 0.05, tilt: -0.1 }, brow: { y: HC + 0.128, tilt: 0.05, arch: 0 } },
  ],
};
// ---- ears: tall, cupped to the front, dark tufts on the tips
const earN = [0.28, 0.12, -0.95], earLeaf = feather([[0.092, 0.115, 0.0, 0.058], [0.116, 0.2, -0.008, 0.075], [0.145, 0.29, -0.018, 0.055], [0.168, 0.352, -0.026, 0.028], [0.18, 0.385, -0.032, 0.012]], earN, 0.02, 0.42, 0);
const tufts = [spline([[0.158, 0.325, -0.022, 0.018], [0.176, 0.385, -0.032, 0.0165], [0.194, 0.43, -0.044, 0.0105], [0.22, 0.476, -0.062, 0.003]], 6)];
const earF = H((x, y, f) => { let d = earLeaf(x, y, f); for (const t of tufts) d = smin(d, tube(t, x, y, f).d, 0.012); return d; });
const earIn = (x, y, z) => { const [, ow, t, w] = earLeaf.vein(x / HS, (y - HC) / HS, -z / HS), g = [0, 1, 2].map(k => { const e = [0, 0, 0]; e[k] = 0.002; return earF(x + e[0], y + e[1], z + e[2]) - earF(x - e[0], y - e[1], z - e[2]); }), l = Math.hypot(...g) || 1, front = (g[0] * earN[0] + g[1] * earN[1] - g[2] * earN[2]) / l; return Math.max(Math.abs(ow) - w * 0.72, (t - 0.8) * 0.1, (front + 0.25) * 0.02); }, earTip = (x, y) => HC + 0.342 * HS - y;
// ---- hair: a glossy bob cut to points, a long fringe swept to one side
const LOCKS = [], lock = (P, r) => LOCKS.push(spline(P.map((p, i) => [...p, r[i]]), 6));
lock([[0.075, 0.196, 0.09], [0.03, 0.202, 0.142], [-0.04, 0.17, 0.178], [-0.105, 0.112, 0.17], [-0.158, 0.046, 0.128]], [0.022, 0.036, 0.038, 0.03, 0.004]);
lock([[0.07, 0.205, 0.07], [0.0, 0.222, 0.115], [-0.085, 0.192, 0.142], [-0.156, 0.118, 0.122], [-0.196, 0.02, 0.088], [-0.194, -0.075, 0.084], [-0.166, -0.15, 0.092]], [0.022, 0.038, 0.042, 0.04, 0.034, 0.027, 0.004]);
lock([[0.07, 0.2, 0.085], [0.104, 0.18, 0.13], [0.142, 0.126, 0.138], [0.172, 0.07, 0.108]], [0.022, 0.034, 0.028, 0.004]);
lock([[0.085, 0.195, 0.05], [0.142, 0.17, 0.085], [0.186, 0.09, 0.076], [0.198, 0.0, 0.066], [0.178, -0.085, 0.072]], [0.022, 0.036, 0.035, 0.029, 0.004]);
const bobF = (x, y, f) => { const ax = Math.sqrt(x * x + 1e-5), a = Math.atan2(x, -f - 0.02), k = Math.abs(((a / Math.PI * 7.5) % 1 + 1) % 1 - 0.5) * 2; let d = ell(ax, y, f, [0, 0.045, -0.02], [0.211, 0.182, 0.204]); d = smin(d, ell(ax, y, f, [0, -0.05, -0.045], [0.224, 0.15, 0.188]), 0.06); d += 0.012 * Math.pow(k, 4) * sm(0.16, 0.02, y); d = smax(d, -0.118 - 0.034 * (1 - k) + 0.0 * ax - y, 0.012); d = smax(d, -smax(0.078 - f, y - 0.15, 0.03), 0.02); return smax(d, -ell(ax, y, f, [0, -0.15, -0.02], [0.17, 0.12, 0.15]), 0.02); };
const hair = H((x, y, f) => { let d = bobF(x, y, f); for (const l of LOCKS) d = smin(d, tube(l, x, y, f).d, 0.012); return d; });
// ---- body
const W = wTorso(R), all = (lo, hi) => ({ lo, hi }), chest = () => [['chest', 1]], dn = (x, y, z) => hang(R, x, y, z)[1];
const trunk = loft([[0.5, 0.098, 0.086, 0.094], [0.6, 0.094, 0.08, 0.084], [0.7, 0.092, 0.082, 0.082], [0.8, 0.098, 0.084, 0.084], [0.87, 0.088, 0.068, 0.076], [0.915, 0.058, 0.05, 0.055], [0.96, 0.05, 0.046, 0.048]]);
const SW = loft([[0.548, 0.112, 0.1, 0.104], [0.572, 0.13, 0.119, 0.122], [0.62, 0.13, 0.12, 0.12], [0.7, 0.122, 0.11, 0.11], [0.8, 0.116, 0.1, 0.102], [0.87, 0.1, 0.08, 0.088], [0.915, 0.07, 0.062, 0.068]]), sweater = (x, y, z) => { const a = Math.atan2(z, Math.abs(x)); return SW(Math.abs(x), y, z, 0.014) - 0.004 * bell(y - 0.6 - 0.012 * Math.sin(a * 4), 0.011) + 0.0035 * bell(y - 0.578, 0.006); };
const knitV = v => (x, y, z) => [0, clamp(v(x, y, z) / 0.364, 0.012, 1)]; // where along the wool: seven stripes to the unit
const HL = loft([[0.63, 0.13, 0.122, 0.122], [0.65, 0.147, 0.138, 0.134], [0.7, 0.15, 0.139, 0.132], [0.78, 0.142, 0.126, 0.124], [0.86, 0.12, 0.1, 0.106], [0.905, 0.088, 0.078, 0.086]]), hl = (x, y, z) => HL(Math.abs(x), y, z, 0.016), openH = y => 0.004 + 0.052 * sm(0.79, 0.91, y);
const arm0 = (x, y, z) => { const [X, d, Z] = hang(R, Math.abs(x), y, z); return Math.hypot(X, Z * 0.95) - 0.066 - 0.02 * sm(0.0, 0.08, d); };
const hoodie = (x, y, z) => { const ax = Math.abs(x), a = Math.atan2(z, ax); let d = hl(x, y, z) - 0.004 * bell(y - 0.672 - 0.01 * Math.sin(a * 5), 0.012) + 0.0045 * bell(y - 0.655, 0.0045); d = smax(d, -smax(ax - openH(y), z + 0.02, 0.01), 0.01); d = smax(d, -smax(arm0(x, y, z), 0.082 - ax, 0.012), 0.012); let h = ell(ax, y, z, [0, 0.9, 0.095], [0.118, 0.07, 0.06]); h = smin(h, ring(ax, y - 0.16 * z, z, [0, 0.905, 0.012], 0.086, 0.09, 0.02, 0.03), 0.03); h = smax(h, -ell(ax, y, z, [0, 0.965, 0.075], [0.076, 0.06, 0.052]), 0.018); h = smax(h, -smax(ax - 0.054, z + 0.02, 0.01), 0.012); return smin(d, h, 0.016); };
const zip = (x, y, z) => { const ax = Math.abs(x); return smax(smax(Math.abs(hl(x, y, z) + 0.002) - 0.007, Math.abs(ax - openH(y) + 0.001) - 0.0058, 0.003), smax(0.64 - y, y - 0.895, 0.004), 0.004) + (z > 0 ? 1 : 0); };
// three quick claw marks on the chest
const slash = (x, y, z) => { if (z > 0) return 0.05; let d = 1; for (const [i, l] of [[0, 0.03], [1, 0.038], [2, 0.028]]) { const cx = -0.046 - i * 0.0235, cy = 0.75 + (i - 1) * 0.004; d = Math.min(d, seg(x, y, 0, [cx - l * 0.42, cy + l * 0.9, 0], [cx + l * 0.42, cy - l * 0.9, 0], 0.0075, 0.0026)); } return d; };
// headphones round the neck
const PH = ring, pc = [0.096, 0.88, -0.092], pn = [0.5, 0.42, -0.757], cupL = (x, y, z) => { const p = [x - pc[0], y - pc[1], z - pc[2]], a = p[0] * pn[0] + p[1] * pn[1] + p[2] * pn[2], r = Math.sqrt(Math.max(0, p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - a * a)); return [r, a]; };
const cup = (x, y, z) => { const [r, a] = cupL(x, y, z); return smin(smax(Math.abs(a) - 0.0155, r - 0.05, 0.012), smax(Math.abs(a - 0.014) - 0.007, r - 0.035, 0.006), 0.003); }, pband = (x, y, z) => { const ax = Math.abs(x); return smax(PH(ax, y - 0.02 + 0.32 * (z - 0.0), z, [0, 0.912, 0.0], 0.107, 0.108, 0.0135, 0.019), -(z + 0.066), 0.01); };
// shorts, leggings
const legS = loft([[0.375, 0.076, 0.082, 0.084], [0.39, 0.081, 0.087, 0.089], [0.45, 0.076, 0.087, 0.096], [0.52, 0.058, 0.078, 0.088], [0.57, 0.035, 0.058, 0.064]], { cx: 0.084 }), seat = loft([[0.46, 0.09, 0.08, 0.088], [0.52, 0.12, 0.098, 0.106], [0.57, 0.112, 0.095, 0.099], [0.61, 0.098, 0.084, 0.088]]);
const shorts = (x, y, z) => { const ax = Math.sqrt(x * x + 1e-7), a = Math.atan2(z, ax - 0.084); let d = legS(ax, y, z, 0.007) - 0.0045 * bell(y - 0.45 - 0.016 * Math.cos(a - 0.6), 0.016) * sm(-0.02, 0.04, ax - 0.084); d = smax(d, 0.009 * sm(0.47, 0.42, y) - ax, 0.01); d = smax(d, 0.394 - y, 0.006); return smin(d, smax(seat(ax, y, z), 0.49 - y, 0.03), 0.035); };
const wPants = both(wShorts(R, 0.25), 0.44);
const legF = (x, y, z) => { const X = x - 0.07; let d = seg(X, y, z, [0, 0.52, 0.004], [0, 0.34, 0], 0.06, 0.05); d = smin(d, seg(X, y, z, [0, 0.34, 0], [0, 0.275, 0.01], 0.044, 0.043), 0.03); d = smin(d, seg(X, y, z, [0, 0.275, 0.012], [0, 0.13, 0.012], 0.043, 0.035), 0.03); return d - 0.003 * bell(y - 0.225, 0.012) - 0.003 * bell(y - 0.2, 0.01); };
// tail: long, in one easy S, with rings
const TL = spline([[0, 0.585, 0.055, 0.034], [0.004, 0.515, 0.15, 0.038], [0.012, 0.475, 0.265, 0.04], [0.03, 0.52, 0.375, 0.042], [0.045, 0.635, 0.43, 0.043], [0.036, 0.76, 0.425, 0.043], [0.012, 0.86, 0.375, 0.038], [-0.012, 0.915, 0.31, 0.026], [-0.02, 0.93, 0.27, 0.01]], 6), tail = (x, y, z) => tube(TL, x, y, z).d, wTail = (x, y, z) => { const a = sm(0.05, 0.13, z), b = sm(0.2, 0.31, z), up = Math.max(0, y - 0.5), c = sm(0.36, 0.46, z + up * 0.9 + (y > 0.6 ? 0.2 : 0)); return [['hips', 1 - Math.max(a, y > 0.66 ? 1 : 0)], ['t1', a * (1 - b) * (y > 0.66 ? 0 : 1)], ['t2', a * b * (1 - c) * (y > 0.66 ? 0 : 1)], ['t3', y > 0.66 ? 1 : a * b * c]]; };
const S1 = sleeve(R, [[-0.012, 0.052], [0.06, 0.06], [0.16, 0.068], [0.25, 0.076], [0.296, 0.07], [0.33, 0.048]], { mats: 'knit', tri: [1500, 330] }); S1.uv = knitV((x, y, z) => dn(x, y, z) + 0.012); S1.cull = trunk; S1.cullBy = 0.02;
const wHair = (x, y, z) => { const a = sm(1.1, 1.0, y) * sm(-0.06, 0.06, z); return [['head', 1 - a * 0.7], ['c2', a * 0.7]]; };
export const parts = [
  { name: 'hair', F: hair, ...all([-0.29, 0.93, -0.27], [0.29, 1.44, 0.29]), h: 0.006, err: 0.0008, eps: 0.004, tri: [5600, 1100], mats: 'hair', mix: (x, y, z) => sm(1.16, 1.36, y), w: wHair, cull: nude, cullBy: 0.012 },
  { name: 'ear', F: earF, ...all([0.0, 1.2, -0.1], [0.3, 1.72, 0.12]), h: 0.0038, eps: 0.003, tri: [1500, 300], mats: [['tip', earTip], ['inner', earIn], ['fur']], fine: (x, y, z) => near(earTip(x, y), 0.02), w: () => [['earR', 1]], mirror: true, mix: (x, y, z) => (earIn(x, y, z) < 0.0005 ? sm(0.36, 0.17, (y - HC) / HS - 0.6 * Math.abs(x / HS - 0.12)) : 0), cull: nude, cullBy: 0.008 },
  { name: 'hoodie', F: hoodie, ...all([-0.17, 0.61, -0.17], [0.17, 1.0, 0.18]), h: 0.0058, err: 0.0009, tri: [3400, 760], mats: [['slash', slash, true], ['hoodin', (x, y, z) => Math.max(hl(x, y, z) + 0.013, y - 0.88)], ['hoodie']], mix: (x, y, z) => sm(0.0, -0.03, ell(x, y, z, [0, 0.965, 0.075], [0.086, 0.07, 0.062])), fine: (x, y, z) => near(slash(x, y, z), 0.009), w: W, cull: trunk, cullBy: 0.006 },
  { name: 'zip', F: zip, ...all([-0.08, 0.62, -0.17], [0.08, 0.92, -0.03]), h: 0.0038, tri: [380, 90], mats: 'zip', w: W, cull: hoodie, cullBy: 0.004 },
  { name: 'sweater', F: sweater, ...all([-0.15, 0.53, -0.14], [0.15, 0.95, 0.14]), h: 0.0055, tri: [1600, 380], mats: 'knit', uv: knitV((x, y) => y - 0.545), w: W, cull: (x, y, z) => Math.min(trunk(x, y, z), hoodie(x, y, z)), cullBy: 0.006 },
  { name: 'trunk', F: (x, y, z) => trunk(x, y, z), ...all([-0.12, 0.48, -0.11], [0.12, 0.98, 0.11]), h: 0.007, tri: [600, 170], mats: [['fur', (x, y) => 0.895 - y], ['tee']], mix: (x, y) => (y > 0.88 ? 1 : 0), w: W, cull: (x, y, z) => Math.min(sweater(x, y, z), shorts(x, y, z)), cullBy: 0.004 },
  { name: 'cup', F: cup, ...all([0.03, 0.81, -0.15], [0.16, 0.95, -0.03]), h: 0.0036, tri: [620, 130], mats: [['phoneR', [(x, y, z) => cupL(x, y, z)[0] - 0.037, (x, y, z) => 0.025 - cupL(x, y, z)[0], (x, y, z) => 0.012 - cupL(x, y, z)[1]]], ['phoneC', [(x, y, z) => cupL(x, y, z)[0] - 0.025, (x, y, z) => 0.012 - cupL(x, y, z)[1]]], ['phoneP', (x, y, z) => cupL(x, y, z)[1] + 0.0025], ['phone']], fine: (x, y, z) => { const [q, a] = cupL(x, y, z); return a < 0 ? 1 : near(Math.min(Math.abs(q - 0.037), Math.abs(q - 0.025)), 0.012); }, w: chest, mirror: true },
  { name: 'pband', F: pband, ...all([-0.13, 0.85, -0.09], [0.13, 0.98, 0.13]), h: 0.0042, tri: [600, 130], mats: 'phone', w: chest },
  S1,
  { name: 'shorts', F: shorts, ...all([-0.19, 0.36, -0.12], [0.19, 0.62, 0.13]), h: 0.0055, err: 0.0005, tri: [2100, 440], mats: 'shorts', mix: (x, y, z) => sm(0.03, 0.0, Math.abs(x)) * 0.7, w: wPants, cull: trunk, cullBy: 0.012 },
  flat({ name: 'cuffs', cx: 0.084, at: () => [0.0775, 0.0835, 0.0865], prof: paintRoll(roll(0.368, 0.412, 0.0105, 0.007, 0.01), 'hemS', 'hemS', 'hemS', 'hemS', 'hemS', 'hemS', 'under'), lid: 'under', seg: [30, 14], w: wShorts(R, 0.25), mirror: true }),
  flat({ name: 'hem', at: () => [0.123, 0.112, 0.1135], prof: paintRoll(roll(0.54, 0.586, 0.015, 0.0085, 0.024), 'hemS'), seg: [34, 16], w: W }),
  { name: 'legs', F: legF, ...all([0.005, 0.09, -0.08], [0.14, 0.59, 0.09]), h: 0.0056, tri: [800, 200], mats: [['legL', band(yy, 0.282, 0.296)], ['legs']], w: wLeg(R), mirror: true, cull: (x, y, z) => (y > 0.43 ? shorts(x, y, z) + 0.01 : 1), cullBy: 0.004 },
  { name: 'tail', F: tail, ...all([-0.07, 0.42, -0.01], [0.1, 0.96, 0.49]), h: 0.0058, tri: [1700, 360], mats: 'tail', uv: (x, y, z) => [0, Math.max(0.012, tube(TL, x, y, z).t)], mix: (x, y, z) => 0.0, w: wTail, cull: shorts, cullBy: 0.01 },
  ...shoe(R, 1, { high: 0.15, out: 0.03, plat: 0.028 }).map(p => ({ ...p, mats: p.name === 'tongue' ? [['label', p.mats[0][1]], ['tongue2']] : p.mats })), ...glove(R, 1.14),
];
