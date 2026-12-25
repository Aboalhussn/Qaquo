// جاد: a softshell turtle of the Euphrates. A slab of combed hair over shaved sides, a snorkel of a nose, a varsity jacket under a shell worn like a rucksack, wide cargo trousers.
import { D, bell, box, clamp, ell, mix, ring, seg, sm, smax, smin, spline, tube } from './sdf.mjs';
import { collarHoop, flat, ribbon, paintRoll, roll, glove, hang, loft, rig, shoe, sleeve, wLeg, wTorso } from './wardrobe.mjs';
import { ballField, mouthLine, opening } from './face.mjs';
export const R = rig({ hip: 0.465, hipX: 0.106, thigh: 0.18, ank: 0.098, sh: [0.154, 0.812], arm: 0.176, fore: 0.172, neck: 0.86, head: 0.9, tall: 1.4, wide: 0.05, fist: 1.3, gun: 0.9, tail: [[0, 0.47, 0.12], [0, 0.43, 0.2], [0, 0.42, 0.26]], crest: [[0, 1.34, 0], [-0.18, 1.36, -0.03]], ear: [0.24, 1.12, 0.02], tank: { y: 0.72, z: 0.208, s: 0.72 } });
export const sway = { tail: 0.8, hair: 0.5, ear: 0 };
const HC = 1.106, HS = 1.2, H = f => (x, y, z) => f(x / HS, (y - HC) / HS, -z / HS) * HS, band = (f, a, b) => [(x, y, z) => a - f(x, y, z), (x, y, z) => f(x, y, z) - b], yy = (x, y) => y;
const PINE = 0x2b5b4d, PINE2 = 0x1c3f37, SAND = 0xe3c694, CREAM = 0xfff1dc, HOT = 0xff5a4d;
export const mats = {
  skin: { a: 0xa19f55, b: 0xfaf0cc, g: 0.2, k: 1 }, spot: { a: 0x716c3a, b: 0xd9cb92, g: 0.2, k: 1 }, lid: { a: 0x87854a, b: 0xe9dfb4, g: 0.2, k: 1 }, snout: { a: 0xa19f55, b: 0x8c8745, g: 0.4, k: 1 }, nostril: { a: 0x2c2416, g: 0.1, k: 1 }, mouth: { a: 0x7a1f35, g: 0.3, k: 5 }, tongue: { a: 0xff7383, g: 0.55, k: 5 }, tooth: { a: 0xfffdf5, g: 0.7, k: 3 }, eye: { a: 0xffffff, g: 1, k: 4 }, lash: { a: 0x20210f, g: 0.4, k: 3 }, brow: { a: 0x35300f, g: 0.15, k: 1 },
  hair: { a: 'T0.6', b: 'T0.9', g: 0.9, k: 2 },
  jacket: { a: 'T', b: 'T0.8', g: 0.4, k: 0 }, inside: { a: PINE, g: 0.1, k: 0 }, rib: { a: PINE, b: PINE2, g: 0.08, k: 0 }, ribL: { a: CREAM, g: 0.08, k: 0 }, arm: { a: PINE, b: PINE2, g: 0.45, k: 0 }, armC: { a: CREAM, g: 0.2, k: 0 }, armT: { a: 'T', g: 0.3, k: 0 }, snap: { a: CREAM, g: 0.9, k: 3 }, tee: { a: CREAM, g: 0.06, k: 0 }, strap: { a: 0x3b4642, g: 0.25, k: 3 }, buckle: { a: HOT, g: 0.8, k: 3 }, badge: { a: CREAM, g: 0.2, k: 0 }, badge2: { a: HOT, g: 0.3, k: 0 },
  shell: { a: 0x6b7236, b: 0x565a2a, g: 0.7, k: 3 }, shellS: { a: 0xb7b45e, g: 0.7, k: 3 }, lip: { a: 0xf3e2a4, g: 0.6, k: 3 }, tailS: { a: 0xa19f55, b: 0xfaf0cc, g: 0.2, k: 1 },
  cargo: { a: SAND, b: 0xc5a573, g: 0.08, k: 0 }, pocket: { a: SAND, b: 0xc5a573, g: 0.08, k: 0 }, tabH: { a: HOT, g: 0.3, k: 0 }, legT: { a: 'T', g: 0.15, k: 0 }, cuff: { a: PINE, g: 0.08, k: 0 },
  sole: { a: 0xfff6e8, g: 0.35, k: 3 }, tread: { a: PINE2, g: 0.35, k: 3 }, upper: { a: 'T', g: 0.45, k: 3 }, toecap: { a: CREAM, g: 0.45, k: 3 }, heel: { a: PINE, g: 0.4, k: 3 }, wave: { a: PINE, g: 0.45, k: 3 }, tongue2: { a: CREAM, g: 0.3, k: 0 }, lace: { a: CREAM, g: 0.3, k: 3 },
  glove: { a: CREAM, b: 0xbf9c80, g: 0.3, k: 3 }, gpad: { a: 'T', g: 0.6, k: 3 }, gcuff: { a: HOT, g: 0.2, k: 0 },
};
// ---- head: wide, low and flat on top
const eye = { c: [0.122, HC + 0.03, 0.118], r: [0.09, 0.104, 0.094], yaw: 24 * D, pitch: 2 * D, roll: 0 }, rim = { w: 0.86, up: 0.82, lo: 0.78, tilt: 0.03, pu: 0.72, pl: 0.8 };
const bare = H((x, y, f) => { const ax = Math.sqrt(x * x + 1e-5); let d = smax(ell(ax, y, f, [0, 0.03, -0.012], [0.214, 0.172, 0.186]), y - 0.16, 0.05); d = smin(d, ell(ax, y, f, [0, -0.055, 0.008], [0.212, 0.114, 0.168]), 0.07); d = smin(d, ell(ax, y, f, [0.132, -0.066, 0.058], [0.084, 0.064, 0.084]), 0.055); d = smin(d, ell(ax, y, f, [0, -0.068, 0.135], [0.108, 0.06, 0.066]), 0.045); d = smin(d, ell(ax, y, f, [0, -0.118, 0.112], [0.07, 0.036, 0.055]), 0.035); d = smin(d, seg(ax, y, f, [0, -0.03, 0.142], [0, -0.0165, 0.19], 0.05, 0.0275), 0.05); return smin(d, seg(ax, y, f, [0, -0.13, -0.01], [0, -0.24, -0.012], 0.07, 0.066), 0.03); });
const bulge = ballField(eye, 0.0075), hole = opening(eye, rim), nude = (x, y, z) => smin(bare(x, y, z), bulge(Math.abs(x), y, z), 0.022);
const calm = { y: HC - 0.098, x: 0.008, w: 0.096, c: 0.036, h: 0.036, p: 2.8, tilt: 0.06, dip: 0, lean: 0.2 }, ML = mouthLine(calm);
const cave = (x, y, z) => { const m = smax(y - ML.top(x), ML.bot(x) - y, 0.005), dome = ell(x, y, -z, [0, HC - 0.1, 0.18], [0.13, 0.07, 0.1]); return smax(m, dome, 0.01); };
const socket = ballField(eye, -0.001), skin = (x, y, z) => { const ax = Math.abs(x); return smax(smax(nude(x, y, z), -smax(hole(ax, y, z), -socket(ax, y, z) - 0.02, 0.003), 0.006), -cave(x, y, z), 0.008); };
const cream = (x, y, z) => { const f = -z / HS, Y = (y - HC) / HS, ax = Math.abs(x) / HS, line = -0.036 + 0.016 * bell(ax, 0.05) - 0.012 * bell(ax - 0.1, 0.04) + 0.012 * sm(0.13, 0.2, ax) - 0.09 * sm(0.05, -0.08, f); return Math.max(sm(line + 0.032, line - 0.032, Y) * sm(-0.1, 0.0, f), 0.0); };
// soft round spots on the temples, the brow and the cheeks: [across, up, forwards, size]
const SPOTS = [[0.198, 0.052, 0.06, 0.02], [0.204, 0.01, 0.03, 0.014], [0.19, 0.094, 0.04, 0.012], [0.2, -0.03, 0.075, 0.0125], [0.186, -0.046, 0.115, 0.009], [0.212, 0.05, 0.008, 0.012], [0.03, 0.09, 0.165, 0.0125], [-0.028, 0.066, 0.178, 0.0085], [-0.012, 0.108, 0.155, 0.009]];
const spots = (x, y, z) => { const X = x / HS, Y = (y - HC) / HS, f = -z / HS; let d = 1; for (const [a, b, c, r] of SPOTS) d = Math.min(d, Math.hypot((c < 0.15 ? Math.abs(X) : X) - a, Y - b, f - c) - r); return d * HS; };
const NO = [0.0105, -0.0095, 0.2205], NR = [0.0036, 0.0048, 0.0066], snoutC = (x, y, f) => { const ax = Math.sqrt(x * x + 1e-6); let d = ell(ax, y, f, [0, -0.0155, 0.19], [0.036, 0.0265, 0.028]); d = smin(d, ell(ax, y, f, [0, -0.0145, 0.2095], [0.0205, 0.0165, 0.0165]), 0.018); return smax(d, -ell(ax, y, f, NO, NR), 0.003); }, snout = H(snoutC);
const nostril = (x, y, z) => ell(Math.abs(x) / HS, (y - HC) / HS, -z / HS, NO, NR.map(v => v + 0.0006)) * HS;
const arc = (x, f) => (Math.hypot(x / 0.125, (f - 0.105) / 0.108) - 1) * 0.1, teeth = (x, y, z) => { const f = -z, t = ML.top(x); return smax(smax(Math.abs(arc(x, f)) - 0.007, Math.abs(y - t - 0.004) - 0.0185, 0.008), 0.11 - f, 0.004) + 0.0018 * bell(Math.abs(Math.abs(x) - 0.024) - 0.0, 0.0022) + 0.0018 * bell(Math.abs(x) - 0.066, 0.0022); };
const tongue = (x, y, z) => ell(x, y, -z, [0.008, ML.bot(0.008) - 0.004, 0.155], [0.058, 0.017, 0.05]) + 0.003 * bell(x - 0.008, 0.006);
const near = (d, a) => Math.max(a, Math.abs(d) * 1.3); // small triangles only where a mark ends
const inn = () => [['head', 1]];
export const head = {
  hz: 0.02, skin: nude, mix: cream, eye, rim, lidMat: 'lid', iris: { c: 0x2f8dff, r: [0.6, 0.68], pupil: 0.52, cross: 0.12 },
  parts: [
    { name: 'head', F: skin, lo: [-0.33, 0.8, -0.34], hi: [0.33, 1.36, 0.27], h: 0.0062, err: 0.0008, tri: [5600, 1300], mats: [['mouth', (x, y, z) => Math.max(nude(x, y, z) + 0.0075, y - ML.top(x) - 0.025, ML.bot(x) - y - 0.03, z + 0.09, 0.012 - hole(Math.abs(x), y, z))], ['spot', spots, true], ['skin']], mix: cream, w: inn, fine: (x, y, z) => z < -0.12 && Math.abs(y - HC + 0.09) < 0.05 && Math.abs(x) < 0.12 ? 0.015 : Math.min(Math.abs(cream(x, y, z) - 0.5) < 0.46 ? 0.0145 : 1, near(spots(x, y, z), 0.0115)) },
    { name: 'snout', F: snout, lo: [-0.05, 1.04, -0.29], hi: [0.05, 1.14, -0.2], h: 0.0036, tri: [620, 130], mats: [['nostril', nostril], ['snout']], mix: (x, y, z) => sm(0.202, 0.222, -z / HS), fine: (x, y, z) => Math.abs(nostril(x, y, z)) < 0.006 ? 0.007 : 1, w: inn, still: true },
    { name: 'teeth', F: teeth, lo: [-0.14, 0.97, -0.24], hi: [0.14, 1.09, -0.1], h: 0.0045, tri: [420, 80], mats: 'tooth', w: inn },
    { name: 'tongue', F: tongue, lo: [-0.06, 0.93, -0.22], hi: [0.08, 1.02, -0.08], h: 0.005, tri: [300, 60], mats: 'tongue', w: inn },
  ],
  lash: { r: 0.0092, flick: 0.006, rise: 0.2, end: 0.28 }, brow: { x0: 0.046, x1: 0.178, y: HC + 0.152, arch: 0.01, tilt: -0.006, r: 0.021, lift: 0.008, peak: 1.1 },
  moods: [
    { mouth: calm, lid: { ...rim, up: 0.56, lo: 0.74, tilt: 0.0, flat: 0.86 }, brow: { y: HC + 0.146 }, browL: { y: HC + 0.158, arch: 0.018 } },
    { mouth: calm, lid: { up: -0.7, pu: 0.8, flat: 0 }, brow: { y: HC + 0.132 }, browL: { y: HC + 0.142 } },
    { mouth: { ...calm, h: 0.02, c: 0.02, w: 0.08, tilt: 0.03 }, lid: { up: 0.42, lo: 0.6, lidIn: -0.12, flat: 0 }, brow: { y: HC + 0.122, tilt: 0.036, arch: 0.002 } },
    { mouth: { ...calm, h: 0.062, w: 0.1, c: 0.036, tilt: 0, lean: 0 }, lid: { up: 0.78, lo: 0.4, flat: 0 }, brow: { y: HC + 0.166, arch: 0.02, tilt: -0.004 } },
    { mouth: { ...calm, h: 0.02, w: 0.06, c: -0.004, tilt: 0, lean: 0 }, lid: { up: -0.03, lo: 0.05, tilt: -0.14, flat: 0 }, brow: { y: HC + 0.126, tilt: 0.046, arch: 0 } },
  ],
};
// ---- hair: a thick wet mop, parted high on the right. Fat clumps roll up from the part, sweep over to the left and flick out; the nape is long and curls away from the shell
const LOCKS = [], lock = (P, r) => LOCKS.push(spline(P.map((p, i) => [...p, r[i]]), 6)), WAVE = [0.03, 0.05, 0.057, 0.05, 0.033, 0.005], SIDE = [0.028, 0.043, 0.047, 0.038, 0.005];
lock([[0.092, 0.172, 0.108], [0.04, 0.236, 0.158], [-0.05, 0.238, 0.182], [-0.138, 0.182, 0.156], [-0.2, 0.108, 0.112], [-0.256, 0.092, 0.084]], WAVE);
lock([[0.09, 0.19, 0.062], [0.035, 0.268, 0.1], [-0.066, 0.28, 0.116], [-0.166, 0.222, 0.094], [-0.236, 0.14, 0.052], [-0.3, 0.128, 0.02]], WAVE);
lock([[0.085, 0.195, 0.0], [0.03, 0.276, 0.026], [-0.068, 0.288, 0.036], [-0.168, 0.226, 0.014], [-0.236, 0.128, -0.028], [-0.296, 0.088, -0.066]], WAVE);
lock([[0.08, 0.19, -0.06], [0.026, 0.262, -0.05], [-0.07, 0.268, -0.052], [-0.16, 0.2, -0.072], [-0.214, 0.095, -0.112], [-0.262, 0.03, -0.158]], WAVE);
lock([[-0.12, 0.16, 0.07], [-0.188, 0.122, 0.056], [-0.216, 0.052, 0.034], [-0.22, -0.02, 0.014], [-0.25, -0.074, 0.004]], [0.03, 0.042, 0.04, 0.03, 0.004]);
lock([[-0.13, 0.15, 0.0], [-0.196, 0.105, -0.02], [-0.218, 0.02, -0.05], [-0.22, -0.06, -0.08], [-0.256, -0.118, -0.104]], [0.03, 0.048, 0.048, 0.036, 0.004]);
lock([[0.085, 0.18, 0.1], [0.144, 0.194, 0.104], [0.198, 0.136, 0.084], [0.22, 0.066, 0.054], [0.256, 0.026, 0.03]], SIDE);
lock([[0.08, 0.196, 0.04], [0.15, 0.216, 0.034], [0.21, 0.148, 0.01], [0.23, 0.048, -0.02], [0.27, -0.012, -0.052]], [0.03, 0.05, 0.054, 0.043, 0.005]);
lock([[0.08, 0.19, -0.03], [0.148, 0.2, -0.05], [0.202, 0.115, -0.08], [0.215, 0.005, -0.1], [0.246, -0.066, -0.128]], [0.03, 0.05, 0.054, 0.043, 0.005]);
[-0.128, -0.044, 0.044, 0.128].forEach((x, i) => { const z = 2.6 * x * x, u = [0, 0.02, 0.008, -0.004][i]; lock([[x * 0.7, 0.2, -0.085], [x, 0.168, -0.152 + z * 0.6], [x * 1.12, 0.07, -0.198 + z], [x * 1.12 - 0.01, -0.034 - u, -0.2 + z], [x * 1.2 - 0.03, -0.116 - u, -0.246 + z]], [0.04, 0.052, 0.054, 0.043, 0.005]); });
const hair = H((x, y, f) => { let d = smin(ell(x, y, f, [-0.005, 0.1, -0.03], [0.2, 0.14, 0.18]), ell(x, y, f, [-0.03, 0.2, 0.05], [0.13, 0.07, 0.1]), 0.03); d = smax(d, 0.045 + 0.1 * sm(-0.02, 0.07, f) - y, 0.02); for (const l of LOCKS) d = smin(d, tube(l, x, y, f).d, 0.008); return d; });
// ---- body
const W = wTorso(R), all = (lo, hi) => ({ lo, hi }), chest = () => [['chest', 1]];
const trunk = loft([[0.44, 0.13, 0.11, 0.115], [0.55, 0.135, 0.112, 0.112], [0.7, 0.14, 0.11, 0.108], [0.8, 0.13, 0.095, 0.1], [0.86, 0.085, 0.07, 0.078], [0.93, 0.07, 0.064, 0.068]]);
const JL = loft([[0.545, 0.158, 0.138, 0.134], [0.58, 0.198, 0.172, 0.156], [0.66, 0.21, 0.18, 0.158], [0.74, 0.206, 0.168, 0.15], [0.81, 0.182, 0.138, 0.134], [0.865, 0.118, 0.1, 0.108]]), jl = (x, y, z) => JL(Math.abs(x), y, z, 0.022), open = y => 0.004 + 0.062 * sm(0.78, 0.9, y);
const jacket = (x, y, z) => { const ax = Math.abs(x), a = Math.atan2(z, ax); let d = jl(x, y, z) - 0.005 * bell(y - 0.6 - 0.012 * Math.sin(a * 5 + 1), 0.012) + 0.0045 * bell(y - 0.626 - 0.014 * Math.sin(a * 4), 0.011) - 0.004 * bell(y - 0.7 + 0.022 * Math.cos(a * 2), 0.015); d += 0.004 * bell(ax - 0.016, 0.003) * (z < 0 ? 1 : 0); return smax(d, -smax(ax - open(y), z + 0.02, 0.01), 0.01); };
const waist = loft([[0.5, 0.146, 0.128, 0.126], [0.512, 0.16, 0.142, 0.138], [0.55, 0.163, 0.145, 0.14], [0.566, 0.155, 0.138, 0.134]]), waistR = (x, y, z) => waist(x, y, z, 0.012);
const collar = (x, y, z) => { const ax = Math.abs(x); return smax(ring(ax, y - 0.12 * (z + 0.02), z, [0, 0.868, 0.004], 0.106, 0.1, 0.027, 0.04), -smax(ax - 0.058, z + 0.02, 0.01), 0.014); };
const snapF = (x, y, z) => { let d = 1; for (const Y of [0.605, 0.68, 0.755]) d = Math.min(d, ell(x, y, z, [0.0, Y, -JL.at(Y)[1] - 0.003], [0.0125, 0.0125, 0.0075])); return d; };
// straps of the shell, with buckles
const lane = y => 0.108 + 0.1 * sm(0.73, 0.61, y), lw = y => 0.0175 * (1 + 0.55 * bell(y - 0.67, 0.035)), strap = (x, y, z) => smax(smax(Math.abs(jl(x, y, z) - 0.008) - 0.012, Math.abs(Math.abs(x) - lane(y)) - lw(y), 0.007), smax(0.585 - y, z - 0.1, 0.01), 0.006), buckle = (x, y, z) => smax(smax(Math.abs(jl(x, y, z) - 0.017) - 0.0095, Math.abs(Math.abs(x) - lane(y)) - 0.025, 0.007), smax(Math.abs(y - 0.762) - 0.0165, z, 0.01), 0.007);
// a felt patch: three waves in a shell
const bp = [-0.052, 0.665], patch = (x, y, z) => smax(Math.hypot((x - bp[0]) / 1.08, y - bp[1]) - 0.03, Math.abs(jl(x, y, z) - 0.004) - 0.0055, 0.006) + (z > 0 ? 1 : 0), waves = (x, y) => { const X = x - bp[0], Y = y - bp[1], q = Y - 0.0035 * Math.sin(X * 190); return Math.max(Math.hypot(X / 1.08, Y) - 0.0245, Math.min(Math.abs(q - 0.0105), Math.abs(q + 0.0095)) - 0.0055); };
// shell: low, smooth, a soft pale lip all round, a seat for the tank
const SY = 0.676, shellF = (x, y, z) => { const ax = Math.sqrt(x * x + 1e-6); let d = smax(ell(ax, y, z, [0, SY, 0.1], [0.236, 0.226, 0.185]), 0.128 - z, 0.012); d = smin(d, ell(ax, y, z, [0, SY, 0.145], [0.282, 0.258, 0.036]), 0.03); return smax(d, -box(ax, y, z, [0, 0.728, 0.262], [0.07, 0.132, 0.062], 0.045), 0.018); };
const lipF = (x, y) => 0.9 - Math.hypot(x / 0.28, (y - SY) / 0.256), SS = [[0.125, 0.81, 0.027], [0.184, 0.728, 0.021], [0.122, 0.7, 0.019], [0.186, 0.634, 0.026], [0.124, 0.606, 0.018], [0.138, 0.535, 0.024], [0.055, 0.522, 0.021]], shellS = (x, y, z) => { let d = 1; for (const [a, b, r] of SS) d = Math.min(d, Math.hypot(Math.abs(x) - a, y - b) - r); return z < 0.15 ? 0.01 : d; };
// trousers: wide, pockets on the side, gathered over the boots
const LX = 0.116, legL = loft([[0.128, 0.07, 0.078, 0.076], [0.15, 0.09, 0.098, 0.096], [0.2, 0.099, 0.112, 0.112], [0.28, 0.096, 0.108, 0.11], [0.37, 0.092, 0.106, 0.112], [0.45, 0.07, 0.096, 0.104], [0.52, 0.045, 0.07, 0.08]], { cx: LX }), seat = loft([[0.39, 0.12, 0.1, 0.108], [0.45, 0.158, 0.122, 0.13], [0.51, 0.148, 0.12, 0.122], [0.56, 0.13, 0.106, 0.11]]);
const cargo = (x, y, z) => { const ax = Math.sqrt(x * x + 1e-7), a = Math.atan2(z, ax - LX); let d = legL(ax, y, z, 0.012); d -= 0.007 * bell(y - 0.178 - 0.012 * Math.cos(a - 0.6), 0.012) - 0.006 * bell(y - 0.2 - 0.014 * Math.cos(a - 0.6), 0.009) + 0.007 * bell(y - 0.224 - 0.016 * Math.cos(a + 0.5), 0.014) - 0.005 * bell(y - 0.252 - 0.016 * Math.cos(a + 0.5), 0.01) + 0.005 * bell(y - 0.4 + 0.03 * Math.cos(a), 0.016); d = smax(d, 0.013 * sm(0.38, 0.32, y) - ax, 0.012); return smin(d, smax(seat(ax, y, z), 0.42 - y, 0.03), 0.03); };
const wPants = (x, y, z) => { const q = sm(-0.034, 0.034, x), o = []; for (const [b, k] of wLeg(R)(x, y)) b === 'hips' ? o.push([b, k]) : o.push([b, k * q], [b.replace('R', 'L'), k * (1 - q)]); return o; };
const pocketF = (x, y, z) => { const ax = x, o = ax - LX - 0.094; const body = box(o, y, z, [0.004, 0.3, 0.004], [0.017, 0.05, 0.05], 0.014), flap = box(o, y, z, [0.009, 0.338, 0.004], [0.0185, 0.0185, 0.055], 0.01); return Math.min(body, flap); };
const tailF = tube.bind(null, spline([[0, 0.49, 0.08, 0.045], [0, 0.44, 0.17, 0.036], [0, 0.415, 0.24, 0.024], [0, 0.425, 0.3, 0.006]], 6)), wTail = (x, y, z) => { const a = sm(0.09, 0.15, z), b = sm(0.18, 0.22, z); return [['hips', 1 - a], ['t1', a * (1 - b)], ['t2', a * b]]; };
const dn = (x, y, z) => hang(R, x, y, z)[1], S1 = sleeve(R, [[-0.016, 0.068], [0.06, 0.078], [0.15, 0.085], [0.24, 0.09], [0.292, 0.077], [0.325, 0.05]], { mats: [['armC', band(dn, 0.1, 0.12)], ['armT', band(dn, 0.12, 0.146)], ['armC', band(dn, 0.146, 0.166)], ['arm']], tri: [1250, 300] }); S1.cull = trunk; S1.cullBy = 0.02;
const wHair = (x, y, z) => { const X = x / HS, Y = (y - HC) / HS, a = sm(0.18, 0.27, Math.hypot(X, Math.min(0, Y) * 0.9)) * 0.8, t = sm(0.2, 0.3, Y) * 0.5; return [['head', 1 - Math.max(a, t)], ['c1', Math.max(t - a, 0)], ['c2', a]]; };
export const parts = [
  { name: 'hair', F: hair, ...all([-0.4, 0.92, -0.32], [0.38, 1.56, 0.36]), h: 0.006, err: 0.0006, eps: 0.005, tri: [7000, 1150], mats: 'hair', mix: (x, y, z) => sm(1.12, 1.42, y - z * 0.25), w: wHair, cull: nude, cullBy: 0.012 },
  { name: 'jacket', F: jacket, ...all([-0.22, 0.52, -0.2], [0.22, 0.89, 0.18]), h: 0.0062, err: 0.0009, tri: [3200, 700], mats: [['inside', (x, y, z) => jl(x, y, z) + 0.013], ['jacket']], mix: (x, y, z) => sm(0.6, 0.55, y), w: W, cull: trunk, cullBy: 0.006 },
  flat({ name: 'waist', at: () => [0.147, 0.129, 0.127], prof: [[-0.006, 0.572, 'rib'], [0.01, 0.57, 'rib'], [0.0165, 0.562, 'rib'], [0.0175, 0.545, 'ribL'], [0.0175, 0.53, 'rib'], [0.0165, 0.512, 'rib'], [0.011, 0.503, 'rib'], [0.002, 0.501, 'rib'], [-0.002, 0.52, 'rib', 1]], seg: [36, 16], w: W }),
  collarHoop([0, 0.868, 0.004], 0.106, 0.1, 0.027, 0.04, 0.056, 0.12, { name: 'collar', w: chest }),
  { name: 'snaps', F: snapF, ...all([-0.02, 0.585, -0.2], [0.02, 0.775, -0.12]), h: 0.0034, tri: [240, 50], mats: 'snap', w: W, cull: jacket, cullBy: 0.004 },
  { name: 'patch', F: patch, ...all([-0.095, 0.625, -0.21], [-0.01, 0.705, -0.1]), h: 0.0034, tri: [220, 60], mats: [['badge2', waves, true], ['badge']], fine: (x, y) => near(waves(x, y), 0.0078), w: W, cull: jacket, cullBy: 0.004 },
  ribbon({ name: 'strap', path: [[0.1, 0.85, 0.07], [0.104, 0.885, 0.0], [0.107, 0.865, -0.06], [0.108, 0.81, -0.12], [0.108, 0.755, -0.15], [0.113, 0.705, -0.16], [0.145, 0.657, -0.15], [0.188, 0.628, -0.09], [0.206, 0.618, 0.0], [0.2, 0.62, 0.09]], F: jl, half: t => 0.0175 + 0.007 * bell(t - 0.72, 0.18), mat: 'strap', w: W, mirror: true }),
  { name: 'buckle', F: buckle, ...all([0.07, 0.735, -0.2], [0.15, 0.79, -0.08]), h: 0.0038, tri: [160, 50], mats: 'buckle', w: W, mirror: true, cull: jacket, cullBy: 0.004 },
  { name: 'trunk', F: (x, y, z) => trunk(x, y, z), ...all([-0.16, 0.42, -0.14], [0.16, 0.95, 0.14]), h: 0.0075, tri: [700, 200], mats: 'tee', w: W, cull: (x, y, z) => Math.min(jacket(x, y, z), waistR(x, y, z), cargo(x, y, z)), cullBy: 0.004 },
  S1,
  { name: 'shell', F: shellF, ...all([-0.3, 0.4, 0.08], [0.3, 0.95, 0.3]), h: 0.006, err: 0.0005, tri: [2400, 520], mats: [['lip', lipF], ['shellS', shellS, true], ['shell']], mix: (x, y, z) => sm(0.29, 0.2, z), fine: (x, y, z) => z > 0.14 ? Math.min(near(shellS(x, y, z), 0.021), Math.abs(lipF(x, y)) < 0.03 ? 0.03 : 1) : 1, w: chest },
  flat({ name: 'ankle', cx: LX, at: () => [0.071, 0.079, 0.077], prof: [[-0.006, 0.163, 'cuff'], [0.007, 0.162, 'cuff'], [0.0125, 0.155, 'cuff'], [0.013, 0.137, 'cuff'], [0.0085, 0.128, 'cuff'], [-0.004, 0.127, 'cuff']], seg: [28, 14], w: wLeg(R), mirror: true }),
  { name: 'cargo', F: cargo, ...all([-0.24, 0.1, -0.14], [0.24, 0.57, 0.15]), h: 0.006, err: 0.0009, tri: [2700, 600], mats: 'cargo', mix: (x, y, z) => sm(0.2, 0.15, y) * 0.7, w: wPants, cull: trunk, cullBy: 0.012 },
  { name: 'pocket', F: pocketF, ...all([0.18, 0.23, -0.07], [0.27, 0.37, 0.08]), h: 0.0045, tri: [420, 100], mats: [['tabH', (x, y, z) => Math.max(Math.abs(z - 0.004) - 0.012, Math.abs(y - 0.324) - 0.007, 0.215 - x), true], ['pocket']], mix: (x, y) => sm(0.322, 0.31, y) * 0.5, w: wLeg(R), mirror: true, cull: cargo, cullBy: 0.004 },
  { name: 'tail', F: (x, y, z) => tailF(x, y, z).d, ...all([-0.06, 0.37, 0.02], [0.06, 0.55, 0.32]), h: 0.006, tri: [260, 80], mats: 'tailS', mix: (x, y, z) => sm(0.0, -0.03, y - 0.45 + 0.1 * z), w: wTail, cull: cargo, cullBy: 0.01 },
  ...shoe(R, 1.12, { high: 0.148, out: 0.0 }).map(p => ({ ...p, F: p.name === 'tongue' ? (x, y, z) => smax(p.F(x, y, z), y - 0.158, 0.012) : p.F, mats: p.name === 'tongue' ? 'tongue2' : p.mats })), ...glove(R, 1.3),
];
