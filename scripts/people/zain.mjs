// زين: a young otter of the Tigris. Paint for hair, a brush for a tail, puffer vest over a hoodie.
import { D, bell, box, clamp, ell, mix, poly, ring, rotX, seg, sm, smax, smin, spline, tube } from './sdf.mjs';
import { armBox, glove, hang, loft, rig, shoe, sleeve, wArm, wLeg, wTorso } from './wardrobe.mjs';
import { ballField, mouthLine, opening } from './face.mjs';
export const R = rig({ hip: 0.5, hipX: 0.082, thigh: 0.21, ank: 0.09, sh: [0.114, 0.852], arm: 0.18, fore: 0.172, neck: 0.89, head: 0.93, tall: 1.43, fist: 1.22, gun: 0.86, tail: [[0, 0.515, 0.09], [0, 0.425, 0.25], [0.02, 0.515, 0.4]], crest: [[0, 1.38, 0], [0, 1.5, -0.03]], ear: [0.215, 1.23, 0.03], tank: { y: 0.75, z: 0.16, s: 0.72 } });
const band = (f, a, b) => [(x, y, z) => a - f(x, y, z), (x, y, z) => f(x, y, z) - b], yy = (x, y) => y, zz = (x, y, z) => z;
const HC = 1.142, HS = 1.2, DY = 0.048, H = f => (x, y, z) => f(x / HS, (y - HC) / HS, -z / HS) * HS, low = f => (x, y, z) => f(x, y + DY, z); // head space: middle of the head, f forwards
export const mats = {
  lid: { a: 0x8a4f2e, b: 0xf0cfa8, g: 0.12, k: 1 }, fur: { a: 0x9a5a34, b: 0xffe9c9, g: 0.12, k: 1 }, inner: { a: 0xe8967a, g: 0.1, k: 1 }, nose: { a: 0x2a1a22, g: 0.85, k: 3 }, whisk: { a: 0x4a2a1c, g: 0.35, k: 6 }, mouth: { a: 0x7a1f35, g: 0.3, k: 5 }, tongue: { a: 0xff7383, g: 0.55, k: 5 }, tooth: { a: 0xfffdf5, g: 0.7, k: 3 }, eye: { a: 0xffffff, g: 1, k: 4 }, lash: { a: 0x2a161c, g: 0.4, k: 3 }, brow: { a: 0x4a2418, g: 0.15, k: 1 },
  hair: { a: 'T0.58', b: 'T0.88', g: 0.9, k: 2 }, brush: { a: 'T0.66', b: 'T0.92', g: 0.95, k: 2 }, band: { a: 0xfff1dc, g: 0.3, k: 3 },
  vest: { a: 'T', b: 'T0.8', g: 0.38, k: 0 }, vestin: { a: 0x1b2140, g: 0.2, k: 0 }, zip: { a: 0x1b2140, g: 0.5, k: 3 }, pull: { a: 0x19cfc4, g: 0.8, k: 3 }, hoodie: { a: 0xfff1dc, b: 0xeed9bd, g: 0.06, k: 0 }, rib: { a: 0xf3dfc2, g: 0.05, k: 0 }, cord: { a: 0x19cfc4, g: 0.4, k: 3 },
  shorts: { a: 0x222a52, b: 0x161c3a, g: 0.1, k: 0 }, stripe: { a: 'T', g: 0.15, k: 0 }, sock: { a: 0xfff1dc, g: 0.06, k: 0 }, sockT: { a: 'T', g: 0.06, k: 0 },
  armT: { a: 'T', g: 0.1, k: 0 }, armN: { a: 0x222a52, g: 0.1, k: 0 }, sole: { a: 0xfff6e8, g: 0.35, k: 3 }, tread: { a: 0x1b2140, g: 0.3, k: 3 }, upper: { a: 0xfff1dc, g: 0.3, k: 3 }, toecap: { a: 'T', g: 0.5, k: 3 }, heel: { a: 0x222a52, g: 0.4, k: 3 }, wave: { a: 0x222a52, g: 0.45, k: 3 }, tongue2: { a: 'T', g: 0.3, k: 0 }, label: { a: 0x19cfc4, g: 0.5, k: 3 }, lace: { a: 0x19cfc4, g: 0.3, k: 3 },
  glove: { a: 0x222a52, g: 0.35, k: 3 }, gpad: { a: 'T', g: 0.6, k: 3 }, gcuff: { a: 'T', g: 0.2, k: 0 }, badge: { a: 0x19cfc4, g: 0.95, k: 3 }, badge2: { a: 0xffffff, g: 0.95, k: 3 },
};
// ---- head
const eye = { c: [0.106, HC + 0.044, 0.128], r: [0.093, 0.112, 0.097], yaw: 21 * D, pitch: 3 * D, roll: 0 }, rim = { w: 0.86, up: 0.84, lo: 0.8, tilt: 0.05, pu: 0.72, pl: 0.8 };
const TUFT = [[[0.14, -0.045, 0.03], [0.196, -0.05, -0.012], 0.06], [[0.13, -0.085, 0.03], [0.176, -0.104, -0.004], 0.05]];
const bare = H((x, y, f) => { const ax = Math.sqrt(x * x + 1e-5); let d = ell(ax, y, f, [0, 0.05, -0.012], [0.198, 0.172, 0.186]); d = smin(d, ell(ax, y, f, [0, -0.042, 0.01], [0.196, 0.134, 0.17]), 0.07); d = smin(d, ell(ax, y, f, [0.118, -0.058, 0.062], [0.08, 0.072, 0.084]), 0.055); d = smin(d, ell(ax, y, f, [0.045, -0.05, 0.172], [0.058, 0.045, 0.05]), 0.014); d = smin(d, ell(ax, y, f, [0, -0.108, 0.122], [0.066, 0.042, 0.058]), 0.035); d = smin(d, ell(ax, y, f, [0, -0.012, 0.165], [0.042, 0.045, 0.05]), 0.05); d += 0.005 * bell(ax, 0.007) * sm(-0.04, -0.054, y) * sm(0.15, 0.19, f); for (const [a, b, r] of TUFT) d = smin(d, seg(ax, y, f, a, b, r, 0.03), 0.055); return smin(d, seg(ax, y, f, [0, -0.13, -0.01], [0, -0.24, -0.012], 0.062, 0.056), 0.03); });
const bulge = ballField(eye, 0.0075), hole = opening(eye, rim), nude = (x, y, z) => smin(bare(x, y, z), bulge(Math.abs(x), y, z), 0.022);
const calm = { y: HC - 0.079, x: 0.012, w: 0.07, c: 0.027, h: 0.046, p: 2.6, tilt: 0.16, dip: 0.004, lean: 0.45 }, ML = mouthLine(calm);
const cave = (x, y, z) => { const f = -z, m = smax(y - ML.top(x), ML.bot(x) - y, 0.004), dome = ell(x, y, f, [0, HC - 0.09, 0.19], [0.094, 0.06, 0.09]); return smax(m, dome, 0.01); };
const socket = ballField(eye, -0.001), skin = (x, y, z) => { const ax = Math.abs(x); return smax(smax(nude(x, y, z), -smax(hole(ax, y, z), -socket(ax, y, z) - 0.02, 0.003), 0.006), -cave(x, y, z), 0.008); };
// cream from the cheeks down, brown above: soft like fur
const cream = (x, y, z) => { const f = -z / HS, Y = (y - HC) / HS, ax = Math.abs(x) / HS, line = 0.012 - 0.05 * bell(ax - 0.1, 0.055) + 0.02 * sm(0.13, 0.2, ax) - 0.1 * sm(0.05, -0.08, f); return sm(line + 0.032, line - 0.032, Y) * sm(-0.1, 0.0, f); };
const nose = H((x, y, f) => { const ax = Math.sqrt(x * x + 4e-6); let d = ell(ax, y, f, [0.014, -0.008, 0.212], [0.029, 0.0195, 0.022]); d = smin(d, ell(ax, y, f, [0, -0.024, 0.21], [0.017, 0.017, 0.02]), 0.02); return d + 0.004 * Math.exp(-(((ax - 0.022) / 0.006) ** 2) - (((y + 0.017) / 0.005) ** 2)); });
const FX = 0.042, fang = (x, y, z) => { const y0 = ML.top(FX) + 0.007; return seg(x, y, -z, [FX, y0, 0.228], [FX - 0.003, y0 - 0.036, 0.236], 0.0125, 0.002); };
const teeth = (x, y, z) => { const f = -z, t = ML.top(x), arc = Math.hypot(x, (f - 0.145) * 0.78) - 0.068; return smax(smax(Math.abs(arc) - 0.007, Math.abs(y - t - 0.004) - 0.016, 0.008), 0.12 - f, 0.004); };
const tongue = (x, y, z) => { let d = ell(x, y, -z, [0.012, ML.bot(0.012) - 0.006, 0.158], [0.045, 0.019, 0.05]); return d + 0.003 * bell(x - 0.012, 0.006); };
const wk = (x, y, a, b) => [[[x, HC + y, -0.225], [x + 0.05, HC + y + a * 0.45, -0.232], [x + 0.108, HC + y + a, -0.205], [x + 0.158, HC + y + a + b, -0.155]], 0.0034];
const inn = () => [['head', 1]];
export const head = {
  hz: 0.02, skin: nude, mix: cream, eye, rim, lidMat: 'lid', iris: { c: 0x12bfae, r: [0.6, 0.68], pupil: 0.52, cross: 0.13 }, whiskers: [wk(0.112, -0.05, 0.02, 0.004), wk(0.12, -0.072, -0.002, -0.01), wk(0.112, -0.094, -0.022, -0.02)],
  parts: [
    { name: 'head', F: skin, lo: [-0.33, 0.84, -0.32], hi: [0.33, 1.42, 0.27], h: 0.0062, err: 0.0008, tri: [5600, 1300], mats: [['mouth', (x, y, z) => Math.max(nude(x, y, z) + 0.0075, y - ML.top(x) - 0.025, ML.bot(x) - y - 0.03, z + 0.09, 0.012 - hole(Math.abs(x), y, z))], ['fur']], mix: cream, w: inn, fine: (x, y, z) => z < -0.14 && Math.abs(y - HC + 0.085) < 0.055 && Math.abs(x) < 0.09 ? 0.015 : Math.abs(cream(x, y, z) - 0.5) < 0.47 ? 0.0115 : 1 },
    { name: 'nose', F: nose, lo: [-0.075, 1.07, -0.31], hi: [0.075, 1.19, -0.2], h: 0.0038, tri: [420, 110], mats: 'nose', w: inn, still: true },
    { name: 'teeth', F: teeth, lo: [-0.1, 1.0, -0.29], hi: [0.1, 1.14, -0.1], h: 0.0045, tri: [300, 60], mats: 'tooth', w: inn },
    { name: 'fang', F: fang, lo: [0.01, 1.0, -0.29], hi: [0.075, 1.14, -0.18], h: 0.0028, tri: [260, 40], mats: 'tooth', w: inn },
    { name: 'tongue', F: tongue, lo: [-0.06, 0.96, -0.27], hi: [0.09, 1.1, -0.08], h: 0.005, tri: [300, 60], mats: 'tongue', w: inn },
  ],
  lash: { r: 0.0098, flick: 0.014, rise: 0.3, end: 0.3 }, brow: { x0: 0.038, x1: 0.158, y: HC + 0.164, arch: 0.012, tilt: 0.0, r: 0.0165, lift: 0.0085, peak: 1.2 },
  moods: [
    { mouth: calm, lid: { ...rim, up: 0.7, lo: 0.78, tilt: 0.05, flat: 0.92 }, brow: { y: HC + 0.156, tilt: 0.024, arch: 0.004 }, browL: { y: HC + 0.172, arch: 0.018, tilt: 0.0 } },
    { mouth: calm, lid: { up: -0.7, pu: 0.8, flat: 0 }, brow: { y: HC + 0.154 }, browL: { y: HC + 0.17 } },
    { mouth: { ...calm, h: 0.026, c: 0.016, w: 0.062, tilt: 0.05 }, lid: { up: 0.5, lo: 0.62, lidIn: -0.12, flat: 0 }, brow: { y: HC + 0.142, tilt: 0.042, arch: 0.002 } },
    { mouth: { ...calm, h: 0.066, w: 0.078, c: 0.028, tilt: 0.02, lean: 0 }, lid: { up: 0.82, lo: 0.42, flat: 0 }, brow: { y: HC + 0.19, arch: 0.024, tilt: 0 } },
    { mouth: { ...calm, h: 0.02, w: 0.05, c: -0.002, tilt: 0, lean: 0 }, lid: { up: -0.03, lo: 0.05, tilt: -0.14, flat: 0 }, brow: { y: HC + 0.14, tilt: 0.052, arch: 0 } },
  ],
};
// ---- hair: whipped wet paint. One big wave that rises from the brow and rolls back, combed into fat ridges that end in flicks
const LOCKS = [], lock = (P, r) => LOCKS.push(spline(P.map((p, i) => [...p, r[i]]), 7)), FAT = [0.014, 0.044, 0.05, 0.036, 0.005];
[-0.118, -0.062, -0.002, 0.058, 0.112].forEach((x, i) => { const q = x * x, up = [0, 0.012, 0.022, 0.012, -0.002][i], b = [0, 0.016, 0.03, 0.016, 0][i]; lock([[x - 0.014, 0.184 - 2.2 * q + 0.2 * x, 0.138 - 3.4 * q], [x * 1.12 - 0.008, 0.25 - 1.5 * q + 0.12 * x, 0.142 - 2.8 * q], [x * 1.08 + 0.014, 0.32 - 2.2 * q + up, 0.075 - 1.5 * q], [x * 0.95 + 0.05, 0.348 - 2.4 * q + up, -0.015 - b * 0.4], [x * 0.85 + 0.094, 0.392 - 2.8 * q + up * 1.5, -0.105 - b]], FAT); });
[-0.098, -0.03, 0.038, 0.1].forEach((x, i) => { const q = x * x, b = [0, 0.022, 0.014, 0][i]; lock([[x, 0.2 - q * 2, 0.04], [x * 1.1 + 0.01, 0.258 - q * 2, 0.0], [x + 0.022, 0.284 - 2.2 * q, -0.075], [x * 0.97 + 0.036, 0.284 - 2.2 * q, -0.145 - b * 0.5], [x * 0.95 + 0.056, 0.31 - 2.6 * q + b, -0.215 - b]], [0.035, 0.05, 0.046, 0.031, 0.005]); });
[-0.074, 0.0, 0.074].forEach((x, i) => { const b = [0.004, 0.022, 0.01][i]; lock([[x, 0.19, -0.06], [x * 1.1, 0.192, -0.13], [x * 1.08 + 0.01, 0.146 - b, -0.2], [x * 1.1 + 0.022, 0.112 - b, -0.262]], [0.044, 0.05, 0.04, 0.005]); });
[-0.098, -0.034, 0.034, 0.098].forEach((x, i) => { const b = [0, 0.024, 0.012, 0.002][i], z = 2.4 * x * x; lock([[x, 0.14, -0.115 + z], [x * 1.12, 0.1, -0.172 + z], [x * 1.1 + 0.008, 0.03 - b, -0.19 + z], [x * 1.06 + 0.02, -0.036 - b, -0.228 + z]], [0.04, 0.048, 0.037, 0.005]); });
for (const s of [1, -1]) { lock([[s * 0.132, 0.142, 0.085], [s * 0.165, 0.17, 0.03], [s * 0.172, 0.186, -0.045], [s * 0.17, 0.192, -0.1], [s * 0.184, 0.206, -0.165]], [0.02, 0.036, 0.038, 0.027, 0.005]); lock([[s * 0.12, 0.17, 0.04], [s * 0.15, 0.212, -0.02], [s * 0.145, 0.222, -0.09], [s * 0.15, 0.225, -0.145], [s * 0.168, 0.248, -0.2]], [0.032, 0.041, 0.04, 0.027, 0.005]); }
const drip = spline([[-0.008, 0.212, 0.145, 0.026], [-0.01, 0.18, 0.176, 0.019], [-0.004, 0.153, 0.188, 0.0125], [0.002, 0.13, 0.192, 0.0155]], 7);
const hair = H((x, y, f) => { let d = smin(ell(x, y, f, [0.0, 0.245, 0.045], [0.125, 0.09, 0.09]), ell(x, y, f, [0.01, 0.2, -0.06], [0.12, 0.085, 0.1]), 0.03) + 0.004; for (const l of LOCKS) d = smin(d, tube(l, x, y, f).d, 0.011); return smin(d, tube(drip, x, y, f).d, 0.016); });
// ---- ears
const ear = H((x, y, f) => { const p = [x - 0.19, y - 0.07, f + 0.02], a = 0.5, X = p[0] * Math.cos(a) - p[2] * -Math.sin(a), Z = p[0] * -Math.sin(a) + p[2] * Math.cos(a); let d = ell(X, p[1], Z, [0, 0.014, 0], [0.053, 0.056, 0.024]); return smax(d, -ell(X, p[1], Z, [0.004, 0.016, 0.027], [0.032, 0.036, 0.022]), 0.008); });
const earIn = (x, y, z) => { const p = [x / HS - 0.19, (y - HC) / HS - 0.07, -z / HS + 0.02], a = 0.5, X = p[0] * Math.cos(a) + p[2] * Math.sin(a), Z = -p[0] * Math.sin(a) + p[2] * Math.cos(a); return Z < 0 ? 0.01 : Math.hypot((X - 0.004) / 0.032, (p[1] - 0.016) / 0.036) * 0.033 - 0.032; };
// ---- body
const trunk = loft([[0.535, 0.118, 0.104, 0.104], [0.6, 0.122, 0.106, 0.104], [0.7, 0.113, 0.097, 0.097], [0.82, 0.116, 0.093, 0.096], [0.9, 0.11, 0.082, 0.09], [0.955, 0.075, 0.062, 0.07], [0.985, 0.066, 0.058, 0.062]]);
const hem = loft([[0.54, 0.122, 0.112, 0.112], [0.558, 0.136, 0.125, 0.125], [0.585, 0.136, 0.125, 0.125], [0.606, 0.13, 0.118, 0.118]]);
const vestL = loft([[0.6, 0.134, 0.12, 0.122], [0.66, 0.145, 0.131, 0.13], [0.76, 0.147, 0.13, 0.128], [0.86, 0.143, 0.12, 0.124], [0.925, 0.117, 0.1, 0.112], [0.965, 0.086, 0.082, 0.09]]);
const quilt = [0.6, 0.682, 0.762, 0.84, 0.91];
const arm0 = (x, y, z) => { const [X, d, Z] = hang(R, Math.abs(x), y - DY, z); return Math.hypot(X, Z * 0.95) - 0.07 - 0.02 * sm(0.02, 0.1, d); };
const vest = (x, y, z) => { const ax = Math.abs(x), a = Math.atan2(x, -z); let p = 1; for (const q of quilt) p = Math.min(p, Math.abs(y - q - 0.006 * Math.cos(a * 2))); let d = vestL(ax, y, z, 0.02) - 0.0155 * (1 - Math.exp(-((p / 0.019) ** 2))) + 0.008; const lapel = 0.012 + 0.055 * sm(0.78, 0.96, y); d = smax(d, -(smax(ax - lapel, z + 0.02, 0.01)), 0.014); d = smax(d, -smax(arm0(x, y, z), 0.095 - ax, 0.012), 0.014); const c = ring(ax, y - 0.1 * (z + 0.02), z, [0, 0.965, 0.004], 0.098, 0.092, 0.026, 0.036), open = smax(ax - 0.058, z + 0.02, 0.01); return smin(d, smax(c, -open, 0.016), 0.014); };
const zip = (x, y, z) => { const ax = Math.abs(x), lapel = 0.012 + 0.055 * sm(0.78, 0.96, y); return smax(smax(Math.abs(vestL(ax, y, z, 0.02) + 0.004) - 0.0075, Math.abs(ax - lapel + 0.001) - 0.0065, 0.003), smax(0.6 - y, y - 0.935, 0.004), 0.004) + (z > 0 ? 1 : 0); };
const hood = (x, y, z) => { const ax = Math.sqrt(x * x + 1e-5); let d = ell(ax, y, z, [0, 0.93, 0.115], [0.128, 0.092, 0.064]); d = smin(d, seg(ax, y, z, [0, 0.9, 0.14], [0, 0.83, 0.15], 0.05, 0.02), 0.05); d = smin(d, ring(ax, y - 0.2 * z, z, [0, 0.985, 0.022], 0.088, 0.112, 0.022, 0.03), 0.02); d = smax(d, -ell(ax, y, z, [0, 1.02, 0.09], [0.078, 0.07, 0.05]), 0.022); return d + 0.0045 * bell(ax, 0.0045) * sm(0.05, 0.09, z); };
const cord = s => { const S = spline(s > 0 ? [[0.035, 0.955, -0.098, 0.0062], [0.044, 0.9, -0.122, 0.0062], [0.04, 0.85, -0.124, 0.0062], [0.043, 0.815, -0.124, 0.0095], [0.043, 0.8, -0.124, 0.0095]] : [[-0.035, 0.955, -0.098, 0.0062], [-0.043, 0.9, -0.122, 0.0062], [-0.048, 0.87, -0.124, 0.0095], [-0.049, 0.855, -0.124, 0.0095]], 5); return S; }, cR = cord(1), cL = cord(-1);
const cords = (x, y, z) => Math.min(tube(cR, x, y, z).d, tube(cL, x, y, z).d);
// badge: a drop of paint with a wave, on the left of the chest
const bp = [-0.088, 0.79], badgeF = (x, y, z) => { const X = x - bp[0], Y = y - bp[1]; return smax(Math.hypot(X, Y) - 0.0235, Math.abs(vestL(Math.abs(x), y, z, 0.02) - 0.0085) - 0.0065, 0.006) + (z > 0 ? 1 : 0); }, drop = (x, y) => { const X = (x - bp[0]) / 0.0235, Y = (y - bp[1]) / 0.0235; return smin(Math.hypot(X, Y + 0.2) - 0.42, Math.max(Math.abs(X) - 0.32 * (0.7 - Y), Math.abs(Y - 0.2) - 0.5), 0.2) * 0.02; };
// shorts: wide, knee long, turned hem
const leg = loft([[0.3, 0.083, 0.09, 0.088], [0.318, 0.088, 0.095, 0.092], [0.37, 0.084, 0.091, 0.09], [0.43, 0.078, 0.091, 0.096], [0.5, 0.058, 0.082, 0.09], [0.56, 0.035, 0.06, 0.066]], { cx: 0.095 });
const loft2 = loft([[0.44, 0.1, 0.085, 0.09], [0.5, 0.134, 0.102, 0.11], [0.555, 0.13, 0.107, 0.11], [0.61, 0.118, 0.1, 0.1]]);
const shorts0 = (x, y, z) => { const ax = Math.sqrt(x * x + 1e-7), a = Math.atan2(z, ax - 0.095); let d = leg(ax, y, z, 0.008); d += 0.004 * bell(y - 0.333, 0.0045); d -= 0.0055 * bell(y - 0.4 - 0.02 * Math.cos(a - 0.6), 0.014) - 0.005 * bell(y - 0.425 - 0.02 * Math.cos(a - 0.6), 0.01) + 0.006 * bell(y - 0.47 + 0.03 * Math.cos(a), 0.016); d = smax(d, -(smax(Math.hypot(ax - 0.095, z) - 0.073, y - 0.34, 0.01)), 0.006); return smin(d, smax(loft2(ax, y, z), 0.475 - y, 0.03), 0.045); }, shorts = low(shorts0);
const pocket = (x, y, z) => { const X = x, a = box(x, y, z, [0.186, 0.415, 0.004], [0.014, 0.046, 0.043], 0.012), b = box(x, y, z, [0.191, 0.449, 0.004], [0.0155, 0.017, 0.047], 0.008); return Math.min(a, b); };
const calf = (x, y0, z) => { const X = x - 0.082, y = y0 + 0.02; let d = seg(X, y, z, [0, 0.36, 0.004], [0, 0.24, 0.008], 0.043, 0.041); d = smin(d, seg(X, y, z, [0, 0.24, 0.01], [0, 0.12, 0.012], 0.04, 0.033), 0.03); return smin(d, ell(X, y, z, [0, 0.305, -0.018], [0.032, 0.034, 0.032]), 0.02); };
const sock = (x, y, z) => { const X = x - 0.082, l = Math.hypot(X, z - 0.012); let r = 0.048 + 0.0035 * bell(y - 0.198, 0.011) + 0.0025 * Math.cos(y * 210); return smax(smax(l - r, y - 0.212, 0.012), 0.11 - y, 0.01); };
// tail: thick and strong, ends in a brush full of paint
const tl = spline([[0, 0.565, 0.055, 0.05], [0.005, 0.49, 0.15, 0.056], [0.02, 0.455, 0.27, 0.053], [0.04, 0.5, 0.38, 0.046], [0.055, 0.575, 0.435, 0.041]], 8), tipS = spline([[0.053, 0.56, 0.43, 0.036], [0.06, 0.63, 0.455, 0.062], [0.062, 0.71, 0.45, 0.062], [0.052, 0.785, 0.41, 0.036], [0.04, 0.835, 0.365, 0.005]], 9), ferS = spline([[0.05, 0.553, 0.424, 0.05], [0.057, 0.6, 0.447, 0.052]], 4);
const tail = (x, y, z) => tube(tl, x, y, z).d, ferrule = (x, y, z) => { const q = tube(ferS, x, y, z), v = (y - 0.576) * 0.95 + (z - 0.436) * 0.3; return smax(Math.hypot(...q.o) - 0.0535 + 0.004 * bell(v, 0.006), Math.abs(v) - 0.022, 0.008); };
const bristle = (x, y, z) => { const q = tube(tipS, x, y, z), a = Math.atan2(q.o[2] + q.o[1] * 0.4, q.o[0]); return q.d + 0.0065 * Math.pow(Math.abs(Math.cos(a * 3 + q.t * 1.6)), 2.5) * sm(0.02, 0.05, Math.hypot(...q.o)) * sm(0, 0.2, q.t); };
const wTail = (x, y, z) => { const a = sm(0.05, 0.13, z), b = sm(0.2, 0.3, z), c = sm(0.36, 0.44, z + Math.max(0, y - 0.572)); return [['hips', 1 - a], ['t1', a * (1 - b)], ['t2', a * b * (1 - c)], ['t3', a * b * c]]; }, wHair = (x, y, z) => { const Y = (y - HC) / HS, a = sm(0.2, 0.3, Y), b = sm(0.3, 0.37, Y); return [['head', 1 - a], ['c1', a * (1 - b)], ['c2', a * b]]; };
const W = wTorso(R), all = (lo, hi) => ({ lo, hi }), S1 = sleeve(R, [[-0.01, 0.056], [0.06, 0.059], [0.16, 0.06], [0.26, 0.063], [0.3, 0.058], [0.33, 0.045]], { mats: [['armT', band((x, y, z) => hang(R, x, y, z)[1], 0.118, 0.152)], ['armN', band((x, y, z) => hang(R, x, y, z)[1], 0.164, 0.179)], ['hoodie']] }); S1.cull = low(trunk); S1.cullBy = 0.012;
const smudge = (x, y, z) => 0.35 * sm(0.62, 0.57, y);
const down = o => { const f = o.F, c = o.cull, m = o.mix, g = o.mats; return { ...o, F: low(f), lo: [o.lo[0], o.lo[1] - DY, o.lo[2]], hi: [o.hi[0], o.hi[1] - DY, o.hi[2]], cull: c && low(c), mix: m && low(m), mats: typeof g === 'string' ? g : g.map(([n, q]) => (q ? [n, Array.isArray(q) ? q.map(low) : low(q)] : [n])) }; };
export const parts = [
  { name: 'hair', F: hair, ...all([-0.28, 1.05, -0.28], [0.28, 1.66, 0.34]), h: 0.0062, err: 0.0006, eps: 0.006, tri: [6400, 1100], mats: 'hair', mix: (x, y) => sm(1.32, 1.47, y), w: wHair, cull: nude, cullBy: 0.012 },
  { name: 'ear', F: ear, ...all([0.12, 1.13, -0.08], [0.33, 1.33, 0.12]), h: 0.0042, tri: [560, 150], mats: [['inner', earIn], ['fur']], fine: (x, y, z) => Math.abs(earIn(x, y, z)) < 0.012 ? 0.014 : 1, w: () => [['earR', 1]], mirror: true, cull: nude, cullBy: 0.006 },
  down({ name: 'vest', F: vest, ...all([-0.21, 0.57, -0.2], [0.21, 1.03, 0.2]), h: 0.0062, err: 0.0009, tri: [4200, 950], mats: [['vestin', (x, y, z) => vestL(Math.abs(x), y, z, 0.02) - 0.2 * 0 + 0.0125 + 0.05 * sm(0.93, 0.95, y)], ['vest']], mix: (x, y, z) => { let p = 1; for (const q of quilt) p = Math.min(p, Math.abs(y - q)); return Math.exp(-((p / 0.012) ** 2)); }, w: W, cull: trunk, cullBy: 0.006 }),
  down({ name: 'zip', F: zip, ...all([-0.09, 0.58, -0.17], [0.09, 0.96, -0.03]), h: 0.0038, tri: [420, 90], mats: 'zip', w: W, cull: vest, cullBy: 0.004 }),
  down({ name: 'badge', F: badgeF, ...all([-0.125, 0.755, -0.18], [-0.05, 0.825, -0.08]), h: 0.0034, tri: [160, 50], mats: [['badge2', (x, y) => drop(x, y)], ['badge']], fine: () => 0.0085, w: W, cull: vest, cullBy: 0.004 }),
  down({ name: 'trunk', F: (x, y, z) => trunk(x, y, z), ...all([-0.14, 0.52, -0.13], [0.14, 1.0, 0.13]), h: 0.0075, tri: [900, 260], mats: 'hoodie', w: W, cull: (x, y, z) => Math.max(vest(x, y, z), 0.02 - 0.03 * (z > -0.02)) , cullBy: 0.004 }),
  down({ name: 'hem', F: hem, ...all([-0.16, 0.52, -0.15], [0.16, 0.62, 0.15]), h: 0.005, tri: [420, 120], mats: 'rib', w: W }),
  down({ name: 'hood', F: hood, ...all([-0.16, 0.79, -0.13], [0.16, 1.07, 0.22]), h: 0.0062, tri: [1000, 240], mats: 'hoodie', mix: (x, y, z) => sm(0.0, -0.03, ell(x, y, z, [0, 1.02, 0.09], [0.088, 0.08, 0.06])), w: () => [['chest', 1]], cull: (x, y, z) => nude(x, y - DY, z), cullBy: 0.01 }),
  down({ name: 'cords', F: cords, ...all([-0.07, 0.78, -0.15], [0.07, 0.97, -0.07]), h: 0.0036, tri: [360, 80], mats: 'cord', w: W }),
  S1, { name: 'shorts', F: shorts, ...all([-0.21, 0.24, -0.14], [0.21, 0.59, 0.14]), h: 0.0058, err: 0.0009, tri: [2400, 520], mats: [['stripe', [...band(zz, -0.0125, 0.0205), (x) => 0.13 - Math.abs(x), (x, y) => 0.29 - y]], ['stripe', band(yy, 0.261, 0.276)], ['shorts']], mix: (x, y, z) => sm(0.08, 0.05, Math.hypot(Math.abs(x) - 0.095, z)), w: (x, y, z) => wLeg(R)(x, y).map(([b, k]) => [x < 0 ? b.replace('R', 'L') : b, k]), cull: low(trunk), cullBy: 0.012 },
  { name: 'calf', F: calf, ...all([0.01, 0.1, -0.08], [0.15, 0.42, 0.08]), h: 0.006, tri: [420, 120], mats: 'fur', w: wLeg(R), mirror: true, cull: sock, cullBy: 0.004 },
  { name: 'sock', F: sock, ...all([0.01, 0.1, -0.08], [0.15, 0.23, 0.08]), h: 0.0042, tri: [600, 130], mats: [['sockT', band(yy, 0.1695, 0.1865)], ['sock']], w: wLeg(R), mirror: true },
  down({ name: 'tail', F: tail, ...all([-0.08, 0.38, -0.02], [0.13, 0.64, 0.5]), h: 0.0075, tri: [800, 220], mats: 'fur', mix: (x, y, z) => 0.6 * sm(0.0, -0.045, y - 0.47 - 0.6 * Math.max(0, z - 0.3)), w: wTail, cull: shorts0, cullBy: 0.01 }),
  down({ name: 'ferrule', F: ferrule, ...all([-0.02, 0.52, 0.36], [0.13, 0.64, 0.52]), h: 0.0045, tri: [360, 100], mats: 'band', w: wTail }),
  down({ name: 'bristle', F: bristle, ...all([-0.03, 0.53, 0.34], [0.15, 0.86, 0.54]), h: 0.0055, tri: [1300, 320], mats: 'brush', mix: (x, y) => sm(0.6, 0.84, y), w: wTail, cull: ferrule, cullBy: 0.004 }),
  ...shoe(R).map(p => ({ ...p, mats: p.name === 'tongue' ? [['label', p.mats[0][1]], ['tongue2']] : p.mats })), ...glove(R, 1.22),
];
