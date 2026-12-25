// The four painters: زين، سما، جاد، ديما. 'T' is the team colour. Each entry: skeleton, face drawing, badge, and build(M, R, H).
import { D, TAU, M4, mix, sm, bell, curve, Loft, clamp } from './clay.js';
import { rig } from './rig.js';
import { Head, skull, cap, lock, strand } from './head.js';
import { SIDES, torso, neck, arm, leg, trouser, shoe, harness, creases, RIB, wTorso } from './wear.js';
const WHITE = 0xf6f2ea, INKY = 0x343849, NAVY = 0x2b3050;
const wild = i => Math.sin(i * 12.9898) * 43758.5453 % 1; // a fixed scatter
// torso rows from [height, half width, front, back]
const L = (rows, bump, n = 2.45) => new Loft(rows, { n, bump });
const band = (M, R, l, y0, y1, col, o = {}) => M.shell(l, { ...RIB, lu: 0.4, lo: y0, hi: y1, w: wTorso(R), part: 'torso', edge: 0.01, col, ...o });
// a cloth ring round the neck (collar, hood edge, bandana): rows [radius x, radius z, y, dz]
const ringOf = (M, rows, o) => M.surf({ nu: 28, nv: rows.length - 1, lv: 1, wrap: true, w: 'chest', part: 'torso', k: 0, ...o, f: (u, v) => { const [x, z, y, dz = 0, dip = 0] = rows[Math.round(v * (rows.length - 1))], h = u * TAU, c = Math.cos(h); return [Math.sin(h) * x, y - dip * (0.5 + 0.5 * c), dz - c * z]; } });
const badge = (M, l, x, y, w, h, back, W, col = 'T') => M.surf({ nu: 8, nv: 6, lu: 0.6, lv: 0.6, w: W, part: 'torso', col, uvIn: () => true, uv: (u, v) => [u, v], cell: 5, face: [0, 0, back ? 1 : -1], f: (u, v) => { const X = x + (u - 0.5) * w * (back ? -1 : 1), Y = y + (v - 0.5) * h; return [X, Y, back ? l.back(X, Y, 0.0025) : l.z(X, Y, 0.0025)]; } });

// ---------------------------------------------------------------- زين: a big soft hoodie, cargo shorts, swept-up hair
const zain = {
  rig: { hip: 0.905, thigh: 0.415, sh: [0.163, 1.325], neck: 1.38, chin: 1.4, head: 1.11, scale: 0.985, foot: 1.12 }, accent: 0xffa114,
  face: { skin: 0xdfa679, browC: 0x30222a, iris: 0x8a5a24, eyeW: 0.031, eyeH: 0.0222, lash: 0.7, browT: 0.0062, browY: 0.173, arch: 0.004, browTilt: 0.0, blush: 0.25, grin: true, mouthW: 0.029, smirk: 0.5,
    mark(g, X, Y, U) { g.save(); g.translate(X(-0.064), Y(0.094)); g.rotate(-0.32); g.fillStyle = '#f3e3c8'; g.beginPath(); g.roundRect(-U(0.0155), -U(0.0048), U(0.031), U(0.0096), U(0.0046)); g.fill(); g.fillStyle = '#d9bf98'; g.fillRect(-U(0.005), -U(0.0048), U(0.01), U(0.0096)); g.restore(); } },
  badge(g, N, c) { g.translate(N / 2, N / 2); g.scale(N / 100, N / 100); g.fillStyle = '#f6f2ea'; g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(12, -18, 30, -2, 30, 16); g.arc(0, 14, 30, 0.05, Math.PI - 0.05); g.bezierCurveTo(-30, -2, -12, -18, 0, -40); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(-22, 8); g.quadraticCurveTo(-11, 0, 0, 9); g.quadraticCurveTo(11, 18, 22, 9); g.lineTo(22, 16); g.arc(0, 14, 22, 0.1, Math.PI - 0.1); g.fill(); },
  build(M, R, H) {
    const F = this.face, skin = F.skin, hair = 0x33262e, hood = 'T', dk = 0x3a3e52;
    neck(M, R, skin, 0.05); skull(M, H, { skin });
    // hair: short dark sides, a thick wave swept up and back
    cap(M, H, [[0, 0.245], [30, 0.236], [48, 0.205], [66, 0.168], [80, 0.125], [92, 0.15], [108, 0.12], [135, 0.075], [180, 0.055]], { col: hair, g: 0.05, off: (h, q) => 0.004 + 0.011 * sm(0.05, 0.6, q), tint: (u, v) => mix(0.92, 1.1, v) });
    { const q = H.P(0.004, 0.296, 0.01), k = H.k; M.ball(q[0], q[1], q[2], 0.107 * k, 0.078 * k, 0.118 * k, { col: 'T', k: 2, w: 'head', part: 'head', nu: 18, nv: 9, tint: 0.55 }); }
    const go = (r, m, t, w, th, o) => lock(M, H, strand(H, [r, m, t].map(p => [...p, 1])), w, th, { col: 'T', dark: 0.56, hi: 1.1, nv: 10, pt: 1.9, prof: v => (0.72 + 0.28 * Math.sin(Math.min(1, v * 2.2) * 1.57)) * Math.pow(1 - Math.pow(v, 1.9), 0.8), c: H.P(0, 0.2, 0.01), ...o });
    for (const [x, tx, ty, tz, w] of [[-0.088, -0.118, 0.342, -0.07, 0.026], [-0.066, -0.05, 0.392, -0.1, 0.031], [-0.034, 0.018, 0.428, -0.112, 0.034], [0.0, 0.082, 0.432, -0.112, 0.035], [0.036, 0.134, 0.4, -0.098, 0.034], [0.066, 0.168, 0.35, -0.076, 0.03], [0.09, 0.166, 0.288, -0.05, 0.024]]) go([x, 0.258 - 1.6 * x * x, -0.092 + 5 * x * x], [mix(x, tx, 0.35), mix(0.258, ty, 0.62), -0.138 + 3 * x * x], [tx, ty, tz], w, 0.021); // the wave over the forehead
    for (const [x, tx, ty, w] of [[-0.028, -0.066, 0.192, 0.026], [0.03, 0.058, 0.2, 0.024]]) go([x, 0.318, -0.075], [mix(x, tx, 0.5), 0.29, -0.152], [tx, ty, -0.126 + 2.2 * tx * tx], w, 0.014, { nv: 11, dark: 0.85, pt: 2.4, prof: v => Math.pow(1 - Math.pow(v, 2.2), 0.8) });
    for (const [x, tx, ty, tz, w] of [[-0.078, -0.128, 0.366, 0.0, 0.034], [-0.034, -0.052, 0.43, -0.022, 0.038], [0.014, 0.05, 0.446, -0.02, 0.04], [0.06, 0.122, 0.402, -0.008, 0.036]]) go([x, 0.3, -0.045], [mix(x, tx, 0.4), mix(0.3, ty, 0.68), -0.062], [tx, ty, tz], w, 0.023);
    for (const [x, tx, ty, tz, w] of [[-0.056, -0.092, 0.41, 0.035, 0.036], [-0.004, 0.01, 0.448, 0.04, 0.04], [0.046, 0.094, 0.416, 0.04, 0.037]]) go([x, 0.33, -0.015], [mix(x, tx, 0.4), mix(0.33, ty, 0.7), -0.02], [tx, ty, tz], w, 0.024);
    for (const [x, tx, ty, tz, w] of [[-0.08, -0.12, 0.318, 0.078, 0.034], [-0.03, -0.05, 0.39, 0.088, 0.038], [0.022, 0.034, 0.404, 0.092, 0.038], [0.07, 0.112, 0.342, 0.082, 0.034]]) go([x, 0.31, 0.015], [mix(x, tx, 0.5), mix(0.31, ty, 0.75), 0.034], [tx, ty, tz], w, 0.022);
    for (const [x, tx, ty, w] of [[-0.07, -0.094, 0.228, 0.032], [-0.03, -0.04, 0.25, 0.036], [0.014, 0.016, 0.224, 0.036], [0.054, 0.07, 0.25, 0.034]]) go([x, 0.302, 0.07], [mix(x, tx, 0.6), 0.302, 0.138], [tx, ty, 0.172], w, 0.02);
    // shorts and legs
    const pel = L([[0.8, 0.06, 0.06, 0.07], [0.835, 0.13, 0.098, 0.112], [0.9, 0.148, 0.108, 0.122], [1.0, 0.142, 0.104, 0.108]]); torso(M, R, pel, { nv: 6, col: dk });
    for (const [S, s] of SIDES) { leg(M, R, S, s, { skin, to: 0.62, r: 1.02 }); leg(M, R, S, s, { skin, to: 0.335, r: 1.1, k: 0, cv: [0.78, 0.88], col: (u, v) => v > 0.78 && v < 0.88 ? 'T' : WHITE }); trouser(M, R, S, s, { col: dk, to: 0.512, rows: [[0.5, 0.092, 0.092, 0.098], [0.58, 0.092, 0.094, 0.1], [0.7, 0.092, 0.096, 0.104], [0.82, 0.08, 0.096, 0.108], [0.9, 0.066, 0.09, 0.098], [0.97, 0.05, 0.07, 0.07]], fold: (h, y, s) => 0.006 * bell(y - 0.6 - Math.cos(h + s) * 0.03, 0.02) + 0.005 * bell(y - 0.68 + Math.cos(h) * 0.03, 0.02) + 0.004 * Math.cos(h * 3 + s) * sm(0.62, 0.51, y), cargo: { y: 0.625, h: 0.052, w: 0.046, c: 0x363949, flap: 0x3d4052 }, spl: 0.55 }); trouser(M, R, S, s, { col: 'T', to: 0.512, edge: 0.008, rows: [[0.5, 0.0945, 0.0945, 0.1005], [0.527, 0.0943, 0.0945, 0.1005]].concat([[0.5271, 0.09, 0.09, 0.096]]), fold: (h, y, s) => 0.004 * Math.cos(h * 3 + s) });
      shoe(M, R, S, s, { upper: WHITE, toe: 0xe9e4da, panel: 'T', sole: 0xfbf8f2, mid2: 'T', tread: 0x2a2c38, lace: 0xfbf8f2, collar: dk, tongue: 'T', heel: dk }); }
    // the hoodie: heavy cloth that falls over a tight rib
    const B = L([[0.8, 0.172, 0.12, 0.134], [0.842, 0.181, 0.134, 0.146], [0.868, 0.191, 0.136, 0.148], [0.93, 0.182, 0.138, 0.146], [1.03, 0.175, 0.13, 0.134], [1.14, 0.176, 0.13, 0.138], [1.23, 0.188, 0.126, 0.14], [1.3, 0.201, 0.108, 0.126], [1.34, 0.186, 0.084, 0.104], [1.366, 0.122, 0.07, 0.084], [1.388, 0.075, 0.056, 0.064], [1.394, 0.058, 0.05, 0.056]], creases([[0.9, 0.012, 60, 0.012, 0.007], [0.93, -0.015, -50, 0.012, 0.0065], [0.965, 0.02, 100, 0.014, 0.007], [0.975, 0.02, -120, 0.013, 0.007], [1.02, -0.02, 190, 0.015, 0.006], [1.2, 0.05, 70, 0.016, 0.005, 1], [1.2, -0.05, -70, 0.016, 0.005, 1]])), W = wTorso(R);
    torso(M, R, B, { lo: 0.838, nu: 34, nv: 26, col: hood, s: -0.32, g: 0.06 }); band(M, R, B, 0.8, 0.85, WHITE, { off: -0.004 });
    // pouch
    M.surf({ nu: 14, nv: 8, w: W, part: 'torso', face: [0, 0, -1], col: hood, tint: 1.0, g: 0.06, f: (u, v) => { const y = 0.862 + v * 0.115, x = (u - 0.5) * 2 * (0.118 - 0.046 * sm(0.35, 1, v)), e = Math.min(1, Math.min(u, 1 - u) * 9, v * 7, (1 - v) * 7); return [x, y, B.z(x, y, 0.001 + 0.0115 * Math.sqrt(Math.max(0, e)))]; } });
    for (const [, s] of SIDES) M.tube([[0.863, 0.118], [0.9, 0.116], [0.94, 0.095], [0.976, 0.074]].map(([y, x]) => [s * x, y, B.z(x, y, 0.0075)]), () => 0.0042, { nu: 6, nv: 6, col: dk, w: W, part: 'torso', up: [0, 0, 1] });
    // the hood lies down the back: a thick rolled edge and a full bag
    ringOf(M, [[0.09, 0.075, 1.352, 0.012, 0.02], [0.112, 0.094, 1.362, 0.012, 0.024], [0.121, 0.106, 1.388, 0.016, 0.036], [0.115, 0.104, 1.416, 0.02, 0.046], [0.097, 0.09, 1.43, 0.022, 0.05], [0.076, 0.074, 1.42, 0.018, 0.046], [0.062, 0.058, 1.38, 0.012, 0.04]], { col: (u, v) => v > 0.72 ? dk : hood, nu: 32 });
    M.surf({ nu: 24, nv: 12, wrap: true, w: 'flap', part: 'torso', col: hood, g: 0.06, f: (u, v) => { const a = v * Math.PI, h = u * TAU, r = Math.sin(a), y = 1.292 - Math.cos(a) * 0.106; return [Math.sin(h) * r * (0.118 - 0.03 * sm(1.33, 1.2, y)), y + 0.012 * Math.cos(h) * r, 0.122 + 0.02 * sm(1.25, 1.38, y) + Math.cos(h) * r * 0.056 + 0.006 * r * Math.sin(y * 70)]; } });
    for (const [, s] of SIDES) { const p = [[s * 0.03, 1.318, B.z(0.03, 1.318, 0.012)], [s * 0.036, 1.27, B.z(0.036, 1.27, 0.009)], [s * 0.04, s > 0 ? 1.18 : 1.195, B.z(0.04, 1.19, 0.008)]]; M.tube(p, () => 0.0042, { nu: 6, nv: 7, col: WHITE, w: 'chest', part: 'torso' }); M.tube([p[2], [p[2][0], p[2][1] - 0.022, p[2][2]]], () => 0.0058, { nu: 6, nv: 1, col: dk, w: 'chest', part: 'torso', g: 0.6 }); }
    badge(M, B, 0, 1.115, 0.13, 0.13, false, W);
    for (const [S, s] of SIDES) arm(M, R, S, s, { cloth: hood, skin, r: 1.13, cuff: WHITE, cuffR: 0.0365, spl: -0.3, hand: { glove: s > 0 ? 0x2a2c38 : null, band: null } });
    harness(M, R, B, { off: 0.011 });
  },
};

// ---------------------------------------------------------------- سما: bomber jacket, joggers, high ponytail, goggles
const sama = {
  rig: { hip: 0.9, hipX: 0.076, thigh: 0.413, sh: [0.146, 1.3], arm: 0.246, fore: 0.226, neck: 1.352, chin: 1.372, head: 1.11, scale: 0.975, foot: 1.06 }, accent: 0x5b36ff,
  face: { skin: 0xc98d62, browC: 0x2c1a1c, iris: 0x7d6a2a, eyeW: 0.0325, eyeH: 0.025, tilt: 0.0045, lash: 1.5, browT: 0.0043, browY: 0.1785, arch: 0.008, browTilt: 0.003, blush: 0.35, lip: 0xb5524f, mouthW: 0.0255, smirk: 0.55 },
  badge(g, N, c) { g.translate(N / 2, N / 2); g.scale(N / 100, N / 100); g.fillStyle = c; g.beginPath(); g.roundRect(-46, -30, 92, 60, 30); g.fill(); g.fillStyle = '#f6f2ea'; g.beginPath(); for (const [x, y] of [[8, -24], [-20, 5], [-3, 5], [-9, 25], [21, -6], [4, -6]]) g.lineTo(x, y); g.fill(); },
  build(M, R, H) {
    const F = this.face, skin = F.skin, hair = 0x2c1f2b, dk = 0x40465f, W = wTorso(R);
    neck(M, R, skin, 0.043); skull(M, H, { skin });
    cap(M, H, [[0, 0.236], [28, 0.23], [48, 0.2], [66, 0.166], [82, 0.13], [92, 0.155], [104, 0.13], [135, 0.09], [180, 0.075]], { nu: 44, nv: 10, col: hair, g: 0.12, off: (h, q) => 0.0045 + 0.012 * sm(0, 0.5, q) + 0.0016 * Math.cos(h * 26), tint: (u, v) => 0.95 + 0.15 * v });
    // fringe swept to both sides and two long strands at the temples
    for (const [a0, a1, a2, y2, w, o] of [[14, -18, -44, 0.176, 0.026, 0.017], [6, -34, -62, 0.152, 0.024, 0.014], [20, 34, 56, 0.162, 0.024, 0.016], [24, 50, 70, 0.142, 0.02, 0.012], [10, 6, -10, 0.182, 0.017, 0.02]]) lock(M, H, strand(H, [[a0, 0.27, 0.008], [mix(a0, a1, 0.6), 0.245, o + 0.004], [a1, 0.215, o], [a2, y2, 0.009]]), w, 0.0115, { col: 'T', dark: 0.5, hi: 1.08 });
    for (const [, s] of SIDES) lock(M, H, strand(H, [[s * 60, 0.222, 0.01], [s * 70, 0.165, 0.015], [s * 70, 0.09, 0.012], [s * 62, 0.03, 0.016], [s * 54, -0.02, 0.01]]), 0.0165, 0.0095, { col: 'T', dark: 0.55, hi: 1.12, nv: 11 });
    // ponytail: thick, layered, with chopped ends
    M.lathe([[0.034, -0.014], [0.043, -0.012], [0.046, 0.0], [0.043, 0.012], [0.034, 0.014]], { m: (() => { const p = H.P(0, 0.288, 0.128); return M4(p[0], p[1], p[2], -0.95, 0, 0); })(), col: WHITE, w: 'head', part: 'head', nu: 18, g: 0.2 });
    const wt = (x, y, z) => { const q = R.CHIN + 0.2 * R.HK, k = sm(R.CHIN + 0.25 * R.HK, q - 0.06, y) * sm(0.13, 0.2, z); return [['tail', 1 - k], ['tail2', k]]; };
    // one full body of hair that swings as a whole and closes to a chopped end; broad locks only cut its surface
    const tailC = H.P(0, 0.14, 0.17), tail = (a, out, len, w, t, o) => lock(M, H, strand(H, [[a * 0.022, 0.294, 0.13, 1], [a * 0.062, 0.384 - Math.abs(a) * 0.024 + out * 0.4, 0.186 + out * 0.6, 1], [a * 0.094, 0.34 - 0.02 * Math.abs(a), 0.262 + out, 1], [a * 0.1, 0.2, 0.284 + out, 1], [a * 0.08, 0.075, 0.262 + out, 1], [a * 0.046 + 0.022, -0.04 - len, 0.272 + out * 0.6, 1]]), w, t, { col: 'T', dark: 0.6, hi: 1.08, nv: 17, w: wt, c: tailC, part: 'x', ...o });
    tail(0, -0.03, -0.02, 0.098, 0.05, { dark: 0.45, hi: 0.72, prof: v => (0.4 + 0.6 * sm(0, 0.3, v)) * Math.pow(1 - Math.pow(v, 3), 0.8) });
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2, r = wild(i + 2); tail(a, (i % 2 ? 0.016 : 0) + 0.012 * (1 - a * a), 0.02 * r - 0.035 * Math.abs(a), 0.045, 0.026, { prof: v => (0.5 + 0.5 * sm(0, 0.35, v)) * Math.pow(1 - Math.pow(v, 4), 0.75) }); }
    // goggles pushed up on the hair
    const bandPts = []; for (let i = 0; i < 24; i++) { const a = i * 15; bandPts.push(H.S(a - 180, 0.252 - 0.02 * Math.cos((a - 180) * D) * -1 - 0.012, 0.022)); } bandPts.push(bandPts[0]); M.tube(bandPts, () => 0.0125, { nu: 8, nv: 48, lv: 0.5, n: 3, flat2: 0.3, loop: true, open: true, up: p => [p[0], 0.0, p[2]], col: dk, w: 'head', part: 'head' });
    for (const [, s] of SIDES) { const p = H.S(s * 24, 0.247, 0.034), m = M4(p[0], p[1], p[2], 0.3, -s * 0.42, 0); M.lathe([[0.03, -0.018], [0.041, -0.016], [0.044, -0.002], [0.043, 0.012], [0.036, 0.016], [0.033, 0.012]], { m: m.clone().multiply(M4(0, 0, 0, -Math.PI / 2, 0, 0, [1.12, 1, 0.9])), col: [dk, dk, WHITE, WHITE, dk], w: 'head', part: 'head', nu: 24, g: 0.5 }); M.surf({ nu: 20, nv: 3, wrap: true, m, w: 'head', part: 'head', col: 'T', g: 1, face: [0, 0.3, -1], tint: (u, v) => mix(1.25, 0.72, v) * (Math.sin(u * TAU + 0.9) > 0.72 ? 1.5 : 1), f: (u, v) => [Math.sin(u * TAU) * 0.0375 * v, Math.cos(u * TAU) * 0.0302 * v, -0.0165 + 0.005 * v * v - 0.001] }); }
    const br = H.S(0, 0.243, 0.034); M.ball(br[0], br[1], br[2], 0.012, 0.0075, 0.006, { col: dk, w: 'head', part: 'head', nu: 8, nv: 5 });
    // joggers
    const pel = L([[0.795, 0.06, 0.06, 0.07], [0.83, 0.128, 0.094, 0.116], [0.89, 0.146, 0.1, 0.126], [0.925, 0.132, 0.09, 0.11]]); torso(M, R, pel, { nv: 8, col: dk });
    for (const [S, s] of SIDES) { leg(M, R, S, s, { skin, to: 0.22, k: 0, col: WHITE, r: 0.95 }); trouser(M, R, S, s, { col: dk, to: 0.205, stripe: 'T', cuff: 'T', cuffR: 0.047, cuffH: 0.044, spl: 0.6, rows: [[0.2, 0.052, 0.054, 0.056], [0.24, 0.066, 0.066, 0.072], [0.34, 0.067, 0.066, 0.076], [0.48, 0.068, 0.07, 0.07], [0.6, 0.078, 0.082, 0.084], [0.74, 0.085, 0.091, 0.1], [0.84, 0.074, 0.09, 0.108], [0.92, 0.062, 0.08, 0.09], [0.98, 0.04, 0.06, 0.06]] }); shoe(M, R, S, s, { upper: 'T', toe: WHITE, panel: WHITE, sole: 0xfbf8f2, mid2: 0xe3ddd0, tread: 0x2a2c38, lace: 0xfbf8f2, collar: WHITE, tongue: dk, heel: dk }); }
    // white tee, then the open bomber
    const tee = L([[0.886, 0.149, 0.11, 0.132], [0.95, 0.137, 0.103, 0.115], [1.03, 0.127, 0.1, 0.103], [1.12, 0.134, 0.116, 0.112], [1.18, 0.14, 0.12, 0.118], [1.25, 0.138, 0.1, 0.112], [1.3, 0.115, 0.076, 0.094], [1.335, 0.075, 0.058, 0.07], [1.35, 0.056, 0.05, 0.056]], creases([[0.94, 0.02, 20, 0.012, 0.004]])); torso(M, R, tee, { nu: 24, nv: 16, col: (u, v) => WHITE, edge: 0.005, ends: [1, 0] }); badge(M, tee, 0, 1.17, 0.085, 0.085, false, W, WHITE);
    const J = L([[0.925, 0.147, 0.12, 0.132], [0.965, 0.155, 0.126, 0.139], [0.985, 0.17, 0.134, 0.149], [1.04, 0.17, 0.136, 0.147], [1.13, 0.165, 0.137, 0.145], [1.21, 0.17, 0.136, 0.146], [1.275, 0.18, 0.106, 0.124], [1.315, 0.164, 0.082, 0.1], [1.34, 0.106, 0.068, 0.08], [1.356, 0.068, 0.058, 0.066]], creases([[1.0, 0.015, 90, 0.011, 0.007], [1.02, -0.02, -90, 0.012, 0.007], [1.045, 0.02, 180, 0.014, 0.006], [1.18, 0.05, 80, 0.015, 0.005, 1], [1.18, -0.05, -80, 0.015, 0.005, 1]])), a0 = 21 * D, a1 = 339 * D, open = { a0, a1, w: W, part: 'torso' };
    M.shell(J, { ...open, nu: 36, nv: 20, lo: 0.958, col: 'T', edge: 0.009, g: 0.42, s: -0.25 }); M.shell(J, { ...open, ...RIB, lu: 0.4, lo: 0.925, hi: 0.966, col: (u, v) => v > 0.3 && v < 0.62 ? 'T' : WHITE, cv: [0.3, 0.62], edge: 0.009 });
    for (const [, s] of SIDES) { M.tube([0.93, 0.98, 1.06, 1.15, 1.23, 1.3].map(y => J.pt(s * 20.5 * D, y, 0.002)), () => 0.0062, { nu: 8, nv: 14, flat2: 0.6, col: 0xd9dbe2, g: 0.8, w: W, part: 'torso', up: [0, 0, 1] }); M.tube([J.pt(s * 50 * D, 1.0, 0.004), J.pt(s * 44 * D, 1.05, 0.004), J.pt(s * 40 * D, 1.09, 0.004)], () => 0.007, { nu: 6, nv: 5, flat2: 0.5, n: 3, col: dk, w: W, part: 'torso', up: [0, 0, 1] }); }
    ringOf(M, [[0.074, 0.066, 1.332, 0.01, 0.02], [0.083, 0.076, 1.34, 0.01, 0.022], [0.08, 0.074, 1.364, 0.012, 0.03], [0.072, 0.067, 1.386, 0.014, 0.036], [0.063, 0.058, 1.384, 0.014, 0.034], [0.056, 0.05, 1.34, 0.012, 0.03]], { raw: true, nu: 40, lu: 0.45, col: (u, v) => v > 0.2 && v < 0.4 ? WHITE : dk, tint: RIB.tint });
    for (const [S, s] of SIDES) { arm(M, R, S, s, { cloth: WHITE, skin, r: 1.06, cuff: [WHITE, 'T'], cuffR: 0.0345, spl: 0.42, stripe: 'T', hand: { glove: dk, size: 1.0 } }); }
    harness(M, R, J, { off: 0.011, x: 0.08 });
  },
};

// ---------------------------------------------------------------- جاد: tall, track jacket, cargo joggers, cap turned back, bandana
const jad = {
  rig: { hip: 0.925, hipX: 0.082, thigh: 0.425, sh: [0.174, 1.348], arm: 0.258, fore: 0.24, neck: 1.402, chin: 1.424, head: 1.1, scale: 1.0, foot: 1.15 }, accent: 0x5b36ff,
  face: { skin: 0x8a5a3c, browC: 0x1a1214, iris: 0x4a2c18, eyeW: 0.0305, eyeH: 0.021, tilt: 0.002, lash: 0.6, browT: 0.0068, browY: 0.1715, arch: 0.003, blush: 0.2, stubble: 0.34, grin: true, mouthW: 0.029, smirk: 0.8, mouthY: 0.05 },
  badge(g, N, c) { g.translate(N / 2, N / 2); g.scale(N / 100, N / 100); g.strokeStyle = '#f6f2ea'; g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round'; for (const y of [-16, 12]) { g.beginPath(); g.moveTo(-32, y + 10); g.lineTo(0, y - 14); g.lineTo(32, y + 10); g.stroke(); } },
  build(M, R, H) {
    const F = this.face, skin = F.skin, hair = 0x211a20, dk = 0x343744, sand = 0xcbb58f, W = wTorso(R);
    neck(M, R, skin, 0.054); skull(M, H, { skin });
    cap(M, H, [[0, 0.246], [34, 0.236], [50, 0.206], [68, 0.17], [80, 0.115], [90, 0.115], [96, 0.15], [112, 0.12], [140, 0.075], [180, 0.055]], { col: hair, g: 0.03, off: (h, q) => 0.003 + 0.006 * sm(0.0, 0.4, q) });
    // thick curls on top, faded sides, a little higher in front; dark at the root and the team colour outside
    { const T0 = new Loft([[0.236, 0.113, 0.106, 0.118], [0.25, 0.121, 0.119, 0.13], [0.285, 0.13, 0.133, 0.139], [0.325, 0.135, 0.141, 0.141], [0.362, 0.128, 0.134, 0.132], [0.388, 0.106, 0.11, 0.108], [0.402, 0.072, 0.074, 0.072], [0.409, 0.034, 0.034, 0.034], [0.411, 0.0005, 0.0005, 0.0005]], { n: 2.35 }), nu = M.low ? 14 : 40, nv = M.low ? 7 : 20;
      const wave = (u, v) => { const a = u * TAU, r = v * 6.2; return Math.sin(a * 11 + Math.round(r) * 2.4) * Math.sin(r * Math.PI + 0.6 * Math.sin(a * 5)); }, lift = h => { const a = Math.abs((((h / D) % 360) + 540) % 360 - 180); return curve([[0, 0.012], [40, 0.004], [62, -0.028], [84, -0.05], [104, -0.03], [140, -0.045], [180, -0.055]], a, [])[1]; };
      M.surf({ raw: true, nu, nv, lu: 1, lv: 1, wrap: true, w: 'head', part: 'head', k: 0, g: 0.06, col: 'T', tint: (u, v) => mix(0.16, 1.05, sm(0.05, 0.42, v + 0.05 * Math.sin(u * 40))) * (M.low ? 1 : 0.94 + 0.13 * wave(u, v)), f: (u, v) => { const h = u * TAU + Math.PI, t = 1 - (1 - v) ** 1.45, y = mix(0.236, 0.411, t), p = T0.pt(h, y, M.low ? 0 : 0.0085 * wave(u, v) * sm(0, 0.08, v) * sm(1.0, 0.84, v)); p[1] += lift(h) * (1 - sm(0, 0.5, v)) + (p[0] * 0.14 - p[2] * 0.2) * sm(0.28, 0.39, y) + (M.low ? 0 : 0.006 * wave(u, v) * sm(0.6, 0.8, v)); return H.m(p); } }); }
    // cargo joggers
    const pel = L([[0.82, 0.06, 0.06, 0.07], [0.855, 0.138, 0.1, 0.116], [0.92, 0.154, 0.11, 0.125], [1.02, 0.146, 0.106, 0.11], [1.06, 0.14, 0.104, 0.106]]); torso(M, R, pel, { nv: 7, col: sand });
    for (const [S, s] of SIDES) { leg(M, R, S, s, { skin, to: 0.24, k: 0, col: WHITE }); trouser(M, R, S, s, { col: sand, to: 0.212, cuff: dk, cuffR: 0.052, cuffH: 0.044, spl: 0.75, folds: 1.15, rows: [[0.2, 0.06, 0.062, 0.066], [0.24, 0.078, 0.077, 0.084], [0.34, 0.081, 0.079, 0.088], [0.49, 0.082, 0.084, 0.084], [0.62, 0.09, 0.094, 0.096], [0.76, 0.088, 0.1, 0.108], [0.86, 0.079, 0.098, 0.112], [0.95, 0.068, 0.088, 0.094], [1.0, 0.04, 0.06, 0.06]], cargo: { y: 0.655, h: 0.064, w: 0.052, c: 0xc0a981, flap: 0xb59d74, btn: dk } }); shoe(M, R, S, s, { upper: dk, toe: 0x363946, panel: 'T', sole: 0xf2eee6, mid2: 'T', tread: 0x1c1d26, lace: 'T', collar: 0x363946, tongue: dk, heel: 'T' }, { fat: 1.03 }); }
    // the jacket: team colour above a light wedge
    const J = L([[0.87, 0.168, 0.118, 0.132], [0.905, 0.169, 0.121, 0.136], [0.93, 0.186, 0.132, 0.148], [1.0, 0.177, 0.134, 0.142], [1.1, 0.177, 0.133, 0.14], [1.2, 0.19, 0.138, 0.148], [1.27, 0.202, 0.13, 0.145], [1.33, 0.212, 0.106, 0.124], [1.366, 0.194, 0.084, 0.104], [1.39, 0.126, 0.07, 0.084], [1.41, 0.078, 0.058, 0.066], [1.415, 0.062, 0.054, 0.06]], creases([[0.955, 0.015, 70, 0.012, 0.007], [0.975, -0.018, -60, 0.013, 0.007], [1.01, 0.02, 170, 0.015, 0.007], [1.05, -0.02, -140, 0.014, 0.005], [1.23, 0.05, 75, 0.016, 0.005, 1], [1.23, -0.05, -75, 0.016, 0.005, 1]]));
    const edgeY = (h, k) => 1.105 + k + 0.05 * Math.abs(Math.cos(h)) - 0.055 * (1 - Math.abs(Math.cos(h))); // three layers that share a slanting line
    const seg = (lo, hi, col, o) => M.shell(J, { nu: 40, w: W, part: 'torso', lo, hi, col, g: 0.3, ...o }); seg(0.902, h => edgeY(h, 0), dk, { nv: 14, s: 0.5 }); seg(h => edgeY(h, 0), h => edgeY(h, 0.03), WHITE, { nv: 2, lv: 1 }); seg(h => edgeY(h, 0.03), J.y1, 'T', { nv: 14, s: -0.25 }); band(M, R, J, 0.87, 0.912, dk);
    M.tube([0.88, 0.95, 1.05, 1.15, 1.25, 1.32, 1.35].map(y => J.pt(0, y, 0.0025)), () => 0.0062, { nu: 8, nv: 16, flat2: 0.6, col: 0xe4e6ec, g: 0.8, w: W, part: 'torso', up: [0, 0, 1] }); badge(M, J, 0, 1.2, 0.15, 0.15, true, W);
    ringOf(M, [[0.09, 0.078, 1.378, 0.012, 0.015], [0.1, 0.092, 1.39, 0.013, 0.02], [0.097, 0.091, 1.42, 0.015, 0.028], [0.09, 0.085, 1.45, 0.017, 0.036], [0.079, 0.075, 1.448, 0.016, 0.034], [0.07, 0.064, 1.39, 0.012, 0.03]], { col: (u, v) => v > 0.6 ? WHITE : 'T', nu: 32, g: 0.3 });
    { const z = J.pt(0, 1.352, 0.006); M.tube([z, [z[0], z[1] - 0.026, J.z(0, 1.326, 0.007)]], () => 0.0085, { raw: true, nu: 6, nv: 2, flat2: 0.4, n: 3, up: [0, 0, 1], col: 'T', w: 'chest', part: 'torso', g: 0.6, tint: 1.2 }); }
    for (const [S, s] of SIDES) { arm(M, R, S, s, { cloth: 'T', skin, r: 1.14, cuff: dk, cuffR: 0.0385, spl: -0.3, stripe: WHITE, hand: { glove: dk, size: 1.13 } }); }
    harness(M, R, J, { off: 0.011, x: 0.095 });
  },
};

// ---------------------------------------------------------------- ديما: puffer vest over stripes, bob, headphones
const dima = {
  rig: { hip: 0.885, hipX: 0.074, thigh: 0.405, sh: [0.142, 1.276], arm: 0.24, fore: 0.222, neck: 1.33, chin: 1.35, head: 1.12, scale: 0.955, foot: 1.06 }, accent: 0xffa114,
  face: { skin: 0xf2c6a2, browC: 0x4a2f33, iris: 0x2f7f96, eyeW: 0.033, eyeH: 0.0265, tilt: 0.0015, lash: 1.2, browT: 0.0038, browY: 0.18, arch: 0.0065, blush: 0.45, freckles: true, lip: 0xd9736a, mouthW: 0.0235, smirk: 0.4,
    mark(g, X, Y, U, c) { g.fillStyle = c; g.save(); g.translate(X(0.066), Y(0.082)); g.rotate(-0.25); for (const [y, w] of [[-0.0045, 0.013], [0.0035, 0.0105]]) { g.beginPath(); g.roundRect(-U(w), U(y) - U(0.0024), U(w * 2), U(0.0048), U(0.0024)); g.fill(); } g.restore(); } },
  badge(g, N, c) { g.translate(N / 2, N / 2); g.scale(N / 100, N / 100); g.fillStyle = '#f6f2ea'; g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(-13, -7, 6, 0, 7); g.arc(13, -7, 6, 0, 7); g.fill(); g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(0, 2, 17, 0.35, Math.PI - 0.35); g.stroke(); },
  build(M, R, H) {
    const F = this.face, skin = F.skin, dk = 0x373a4c, W = wTorso(R), str = 0x2c3044;
    neck(M, R, skin, 0.0415); skull(M, H, { skin });
    // bob: one full shell with broad locks on it, straight fringe
    cap(M, H, [[0, 0.25], [40, 0.235], [58, 0.2], [70, 0.1], [82, 0.03], [120, 0.012], [180, 0.006]], { nu: 40, nv: 12, col: 'T', g: 0.12, off: (h, q) => 0.012 + 0.017 * sm(0, 0.4, q) - 0.004 * (1 - q), tint: (u, v) => mix(0.62, 0.8, v) });
    for (let i = 0; i < 17; i++) { if (M.low && i % 2 && i > 1 && i < 15) continue; const a = 66 + i * (228 / 16), r = wild(i), side = Math.min(i, 16 - i); const y1 = side === 0 ? -0.024 : side === 1 ? -0.014 : -0.002 - 0.012 * r; lock(M, H, strand(H, [[a * 0.96 + 7, 0.312, 0.012], [a, 0.272, 0.034], [a, 0.19, 0.041], [a, 0.1, 0.041], [a, 0.04, 0.034], [a + 3 * r - (side < 2 ? (i < 8 ? 9 : -9) : 0), y1, 0.014]]), M.low ? 0.05 : i % 2 ? 0.0325 : 0.036, 0.0125, { col: 'T', dark: 0.66, hi: 1.08, nv: 10, prof: v => (0.55 + 0.45 * sm(0, 0.3, v)) * Math.pow(1 - Math.pow(v, 5), 0.7) }); }
    [-44, -29, -14, 1, 16, 31, 46].forEach((a, i) => lock(M, H, strand(H, [[a * 0.5, 0.309, 0.016], [a * 0.8, 0.282, 0.031], [a, 0.235, 0.031], [a * 1.03 + 2, 0.186 + (i === 6 || i === 0 ? -0.016 : 0) + 0.005 * wild(i), 0.018]]), 0.0225, 0.0115, { col: 'T', dark: 0.68, hi: 1.12, nv: 8, prof: v => (0.6 + 0.4 * sm(0, 0.3, v)) * Math.pow(1 - Math.pow(v, 6), 0.7) }));
    lock(M, H, strand(H, [[-10, 0.306, 0.02], [-40, 0.285, 0.035], [-62, 0.23, 0.036], [-68, 0.16, 0.034], [-66, 0.09, 0.03]]), 0.018, 0.012, { col: WHITE, dark: 0.85, hi: 1, nv: 10 }); // the light streak
    // headphones
    const arc = []; for (let i = 0; i <= 10; i++) { const a = (-90 + i * 18) * D; arc.push(H.P(Math.sin(a) * 0.171, 0.165 + Math.cos(a) * 0.203, 0.012)); } M.tube(arc, () => 0.0165, { nu: 10, nv: 24, n: 3, flat2: 0.42, col: dk, w: 'head', part: 'x', g: 0.45, up: p => [p[0], p[1] - R.CHIN - 0.165, 0] }); M.tube(arc.slice(2, 9).map(p => [p[0] * 1.03, p[1] + 0.007, p[2]]), () => 0.011, { nu: 8, nv: 14, n: 3, flat2: 0.4, col: WHITE, w: 'head', part: 'x', g: 0.3, up: p => [p[0], p[1] - R.CHIN - 0.165, 0] });
    for (const [, s] of SIDES) { const p = H.P(s * 0.158, 0.128, 0.012), m = M4(p[0], p[1], p[2], 0, 0, -s * Math.PI / 2, [1.14, 1, 1]); M.lathe([[0.03, -0.012], [0.047, -0.012], [0.052, -0.004], [0.052, 0.006], [0.046, 0.01], [0.046, 0.014], [0.05, 0.018], [0.049, 0.03], [0.041, 0.038], [0.034, 0.039], [0.031, 0.035], [0, 0.036]], { m, nu: 26, w: 'head', part: 'x', g: 0.5, col: [dk, dk, dk, dk, dk, WHITE, WHITE, WHITE, WHITE, 'T', 'T'] }); }
    // leggings and wide shorts
    const pel = L([[0.785, 0.06, 0.06, 0.07], [0.815, 0.128, 0.094, 0.114], [0.88, 0.142, 0.098, 0.122], [0.915, 0.126, 0.086, 0.104]]); torso(M, R, pel, { nv: 8, col: WHITE });
    for (const [S, s] of SIDES) { leg(M, R, S, s, { skin, to: 0.62, k: 0, col: dk, r: 0.97 }); trouser(M, R, S, s, { col: WHITE, to: 0.575, edge: 0.009, spl: 0.75, rows: [[0.565, 0.098, 0.1, 0.104], [0.63, 0.094, 0.096, 0.104], [0.72, 0.09, 0.093, 0.106], [0.8, 0.084, 0.09, 0.108], [0.87, 0.068, 0.084, 0.1], [0.95, 0.045, 0.062, 0.07]], fold: (h, y, s) => 0.0065 * Math.cos(h * 5 + s) * sm(0.76, 0.575, y) }); trouser(M, R, S, s, { col: 'T', to: 0.575, edge: 0.01, rows: [[0.565, 0.1, 0.102, 0.106], [0.597, 0.0985, 0.1005, 0.1062], [0.5971, 0.094, 0.096, 0.1]], fold: (h, y, s) => 0.0065 * Math.cos(h * 5 + s) * sm(0.76, 0.575, y) });
      M.shell(new Loft([[0.16, 0.052, 0.05, 0.06], [0.2, 0.055, 0.052, 0.063], [0.235, 0.052, 0.049, 0.061]], { cx: s * R.HIP[0], n: 2.05 }), { raw: true, nu: 24, nv: 5, w: 'shi' + S, part: 'leg' + S + ' ', edge: 0.006, col: s > 0 ? 'T' : WHITE, tint: u => Math.round(u * 24) & 1 ? 0.84 : 1.04 });
      shoe(M, R, S, s, { upper: WHITE, toe: 'T', panel: dk, sole: 0xfbf8f2, mid2: 0xfbf8f2, tread: 'T', lace: dk, collar: 'T', tongue: WHITE, heel: 'T' }, { fat: 1.04 }); }
    // striped long sleeve
    const tee = L([[0.86, 0.15, 0.109, 0.131], [0.92, 0.143, 0.106, 0.12], [1.0, 0.13, 0.102, 0.106], [1.12, 0.138, 0.118, 0.114], [1.22, 0.138, 0.104, 0.114], [1.285, 0.1, 0.07, 0.088], [1.32, 0.062, 0.054, 0.062], [1.345, 0.05, 0.046, 0.05]]), sw = M.low ? 0.052 : 0.026, sy = y => Math.floor(y / sw) % 2 ? str : WHITE, cuts = (a, b) => { const o = []; for (let y = Math.ceil(a / sw) * sw; y < b; y += sw) o.push((y - a) / (b - a)); return o; };
    torso(M, R, tee, { nu: 26, nv: 6, lo: 0.86, col: (u, v) => sy(mix(0.86, tee.y1, v)), cv: cuts(0.86, tee.y1), edge: 0.005, ends: [1, 0] });
    // the vest: five fat rolls
    const rolls = [0.915, 0.978, 1.045, 1.112, 1.178, 1.243, 1.29], V0 = L([[0.915, 0.152, 0.122, 0.136], [1.0, 0.156, 0.126, 0.138], [1.1, 0.16, 0.136, 0.14], [1.19, 0.158, 0.132, 0.14], [1.25, 0.156, 0.106, 0.122], [1.29, 0.142, 0.082, 0.1], [1.312, 0.108, 0.068, 0.084], [1.33, 0.07, 0.058, 0.068]], (h, y) => { let i = 0; while (i < rolls.length - 2 && y > rolls[i + 1]) i++; const t = clamp((y - rolls[i]) / (rolls[i + 1] - rolls[i]), 0, 1), q = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.55); return 0.0225 * q * (1 + 0.1 * Math.sin(h * 9 + i * 2)); });
    M.shell(V0, { a0: 13 * D, a1: 347 * D, w: W, part: 'torso', nu: 34, nv: 42, lu: 0.5, lv: 0.45, col: 'T', edge: 0.014, g: 0.5, lo: 0.916, hi: 1.312, s: -0.22 });
    for (const [, s] of SIDES) M.tube([0.92, 0.99, 1.07, 1.15, 1.22, 1.27].map(y => V0.pt(s * 11.5 * D, y, 0.01 - (V0.bump(0, y)))), () => 0.0065, { nu: 8, nv: 12, flat2: 0.7, col: dk, w: W, part: 'torso', up: [0, 0, 1], g: 0.4 });
    ringOf(M, [[0.075, 0.068, 1.298, 0.01, 0.016], [0.1, 0.09, 1.302, 0.012, 0.02], [0.108, 0.1, 1.326, 0.015, 0.03], [0.1, 0.095, 1.353, 0.018, 0.04], [0.084, 0.08, 1.365, 0.018, 0.044], [0.068, 0.064, 1.355, 0.016, 0.042], [0.058, 0.054, 1.315, 0.012, 0.03]], { col: (u, v) => v > 0.62 ? dk : 'T', nu: 34, g: 0.5 });
    for (const [S, s] of SIDES) { const st = [], a = R.SH[1] - 0.42, b = R.SH[1] + 0.055; for (let y = Math.ceil(a / sw) * sw; y < b; y += sw) st.push(y); arm(M, R, S, s, { cloth: WHITE, skin, r: 1.04, cuff: str, cuffR: 0.0335, col: (u, v) => sy(mix(a, b, v)), cv: st.map(y => (y - a) / (b - a)), spl: 0, hand: { size: 0.98, band: null } }); }
    harness(M, R, L(V0.rows), { off: 0.029, x: 0.078 });
  },
};
export const CAST = [zain, sama, jad, dima];
export const rigs = CAST.map(c => rig(c.rig)), heads = CAST.map((c, i) => new Head(rigs[i], c.head || {}));
