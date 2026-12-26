import { Prof, T, sm, tab } from '../build.js';
import { HEAD, SH, HIP, SIDES, torsoRows, wTorso, arms, legs, shoes, overHead } from '../body.js';
import * as F from '../people.js';
import { D, W, torso, belt, strap, over, TAU, GOLD, METAL, LIGHT, PULSE, skirt, cape, T3, at, poly, disc, star, knit, stripes } from './kit.js';
// ---- Bibi
// the headscarf: over the head, round the neck, a point on the back. edge: the rim round the face
function scarf(M, H, P, { col, edge, pat, tip = 'T', end = 0.235, g }) {
  overHead(M, H, [[0, 0.312], [28, 0.297], [50, 0.25], [66, 0.18], [78, 0.1], [92, 0.03], [120, 0.0], [180, 0.0]], { rows: 8, seg: 25, off: (t, h) => 0.023 + 0.01 * Math.sin(Math.min(1, t * 1.3) * Math.PI) + 0.004 * Math.sin(h * 7 + t * 4) * (1 - t) + (Math.cos(h) < -0.2 ? 0.014 * (1 - t) : 0), rim: true, inner: 0.002, col: (r, k, h) => (r === 0 && Math.cos(h) > -0.2 ? edge : col), pat: { ...pat, only: (r, k, h) => r > 0 || Math.cos(h) <= -0.2 }, g });
  const wd = (x, y) => [['chest', 1 - sm(1.22, 1.38, y) + 1e-4], ['head', sm(1.24, 1.4, y) + 1e-4]], N = new Prof([[1.17, 0.205, 0.15, 0.165], [1.21, 0.2, 0.148, 0.165], [1.25, 0.165, 0.132, 0.155], [1.3, 0.132, 0.118, 0.145], [1.35, 0.128, 0.11, 0.15], [1.4, 0.15, 0.1, 0.16], [1.45, 0.16, 0.08, 0.165]], { cz: 0.004 });
  M.def = { w: wd, part: 'torso' }; M.shell(N, { rows: 6, seg: 25, lo: h => 1.195 - 0.02 * Math.cos(h * 2), hi: h => 1.362 + 0.07 * sm(0.75, 0.1, Math.cos(h)), rim: true, inner: -0.01, off: (t, h) => 0.005 * Math.sin(h * 9 + t * 7) * (1 - t * 0.5), col: r => (r === 0 ? tip : col), pat: { ...pat, only: r => r > 0 }, g });
  M.ball(0.004, 1.335, -0.122, 0.034, 0.027, 0.026, { col, seg: 9, rows: 6, g }); for (const s of [1, -1]) M.tube([[s * 0.012, 1.325, -0.13], [s * 0.045, 1.27, -0.158], [s * 0.052, 1.2, -0.172]], [0.016, 0.027, 0.034], { col: r => (r >= 2 ? tip : col), ...T3, g });
  M.grid(6, 9, (r, k) => { const t = r / 5, u = (k / 8) * 2 - 1, y = 1.235 - end * t, x = u * 0.19 * (1 - t * 0.93); return [x, y, P.back(x, Math.min(1.2, y)) + 0.032 + 0.006 * Math.sin(u * 8) - 0.02 * Math.abs(u) ** 3]; }, { w: 'chest', face: [0, 0, 1], col: (r, k) => (r === 4 || k === 0 || k === 7 ? tip : col), pat: { ...pat, only: (r, k) => r < 4 && k > 0 && k < 7 }, g });
}
const DRESS = [[0.26, 0.285, 0.262, 0.285], [0.4, 0.262, 0.238, 0.262], [0.55, 0.234, 0.205, 0.228], [0.7, 0.205, 0.172, 0.19], [0.82, 0.178, 0.148, 0.156], [0.9, 0.163, 0.14, 0.135], [0.97, 0.153, 0.14, 0.11]];
const bibiBody = () => new Prof(torsoRows({ w: 1.07, belly: 0.035, bust: 0.026, hip: 1.1 }));

// Wedding day: violet with gold thread, coins on the brow and the chest, henna on the hands
function weddingDay(M) {
  const vio = 0x6d2c91, dk = 0x4a1a68, iv = 0xfff3e2, { skin } = F.BIBI, P = bibiBody(), H = F.bibiFace(M), thread = { ch: 0, c: 0xffcb55, size: 0.2, mode: 2 }, lace = { ch: 1, c: 0xf0b43c, size: 0.16, mode: 2 }, coin = (x, y, z, r, o) => M.ball(x, y, z, r, r, r * 0.38, { col: 0xffc83d, g: METAL, seg: M.low ? 9 : 8, rows: 5, ...o });
  scarf(M, H, P, { col: iv, edge: GOLD, pat: lace, end: 0.3 });
  M.def = { w: 'head', part: 'x' }; for (let i = -4; i <= 4; i++) { if (M.low && i % 2) continue; const h = i * 15.5 * D, y = HEAD + tab([[0, 0.3], [28, 0.288], [50, 0.245], [66, 0.18]], Math.abs(i * 15.5)), p = H.pt(h, y, 0.034); coin(p[0], y - 0.004, p[2], i ? 0.0165 : 0.026, { rot: [0, -h, 0] }); }
  M.ball(0, HEAD + 0.296, H.z(0, HEAD + 0.296) - 0.044, 0.011, 0.012, 0.008, { col: 'T', g: LIGHT, seg: 7, rows: 5 });
  torso(M, P, vio, { lo: 0.88, x: { pat: thread, g: 0.3 } });
  skirt(M, DRESS, { seg: M.low ? 30 : 25, rows: 8, col: vio, pat: { ...thread, size: 0.24 }, lining: dk, fold: 0.014, waves: 9, g: 0.3 });
  skirt(M, [[0.23, 0.29, 0.266, 0.29], [0.37, 0.27, 0.245, 0.27]], { ys: [0.24, 0.25, 0.262, 0.355, 0.367], seg: M.low ? 28 : 25, off: (t, h) => 0.006 + 0.014 * Math.sin(h * 9), col: r => (r === 2 ? dk : r < 2 ? 'T' : GOLD), g: 0.5, pat: { ch: 2, c: 0xffcb55, size: 0.115, mode: 2, only: r => r === 2 } });
  // little jacket of the team's colour with gold edges, a sash of coins
  M.def = W; const n = M.seg(22) - 1; M.shell(P, { seg: 22, rows: 6, a0: 30 * D, a1: 330 * D, lo: 0.945, hi: h => 1.25 - 0.08 * sm(0.5, 0.9, Math.cos(h)), rim: true, off: 0.017, inner: 0.002, col: (r, k) => (r === 0 || k === 0 || k === n ? GOLD : 'T'), g: 0.5, pat: { ch: 1, c: 0xffe09a, size: 0.13, mode: 2, only: (r, k) => r > 0 && k > 0 && k < n } });
  M.shell(P, { ys: [0.885, 0.893, 0.918, 0.926], rim: true, seg: 20, off: 0.018, inner: 0.002, col: GOLD, g: METAL }); if (!M.low) for (let i = 0; i < 14; i++) { const h = (i / 14) * TAU, p = P.pt(h, 0.872, 0.024); coin(p[0], 0.868, p[2], 0.0145, { rot: [0, -h, 0], w: 'hips' }); }
  for (const [y, a, m, r] of [[1.17, 0.085, 5, 0.017], [1.115, 0.105, 7, 0.02]]) { const on = u => { const x = u * a, yy = y - 0.045 * (1 - u * u) + 0.03; return [x, yy, P.z(x, yy) - 0.022]; }; M.tube(Array.from({ length: 9 }, (_, i) => on(i / 4 - 1)), 0.0045, { col: GOLD, g: METAL, seg: 4, up: [0, 0, 1] }); for (let i = 0; i < m; i++) { if (M.low && i % 2) continue; const q = on(((i + 0.5) / m) * 2 - 1); coin(q[0], q[1] - r * 0.8, q[2] - 0.006, r); } }
  arms(M, { skin, cloth: vio, pat: thread, sleeve: 0.4, cuff: GOLD, cuffW: 0.034, cuffPat: { ch: 2, c: dk, size: 0.07 }, loose: 1.6, r: 1.05, handS: 1.08, handPat: { ch: 2, c: 0x8d3a1c, size: 0.1, n: 2, sv: 1.1 } });
  for (const [S, s] of SIDES) for (const d of s > 0 ? [0.418, 0.431, 0.444] : [0.424, 0.438]) M.lathe([[0.034, -0.005], [0.041, -0.005], [0.041, 0.005], [0.034, 0.005]], { col: d === 0.431 ? 'T' : 0xffc531, g: METAL, seg: 11, w: 'fore' + S, limb: true, m: T(s * SH[0], SH[1] - d, 0) });
  legs(M, { cloth: iv, r: 0.95, fold: 0.5, cuff: GOLD }); shoes(M, { col: GOLD, sole: dk, accent: 'T', toe: 0xffd875, lace: 'T', high: 0.1, g: METAL });
}
const petals = (g, n, r, a, b) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); g.beginPath(); g.ellipse(0, -r, a, b, 0, 0, 7); g.fill(); g.restore(); } };
const weddingArt = [
  (g, N) => { g.lineWidth = 7; const bud = (x, y, a) => at(g, N, x, y, g => { petals(g, 6, 27, 10, 17); g.globalCompositeOperation = 'destination-out'; disc(g, 0, 0, 13); g.globalCompositeOperation = 'source-over'; disc(g, 0, 0, 7); g.beginPath(); g.arc(0, 0, 57, a, a + 4.4); g.stroke(); disc(g, Math.cos(a) * 57, Math.sin(a) * 57, 10); disc(g, Math.cos(a + 4.4) * 57, Math.sin(a + 4.4) * 57, 10); }); bud(64, 64, 0.4); bud(192, 192, 3.4); for (const [x, y] of [[192, 64], [64, 192]]) at(g, N, x, y, g => { star(g, 4, 20, 7); g.fill(); }); },
  (g, N) => { for (const [x, y] of [[64, 64], [192, 192]]) at(g, N, x, y, g => petals(g, 5, 18, 8, 13)); for (const [x, y] of [[192, 64], [64, 192]]) at(g, N, x, y, g => disc(g, 0, 0, 9)); },
  (g, N) => { g.lineWidth = 11; for (let i = 0; i < 2; i++) at(g, N, 64 + i * 128, 128, g => { g.beginPath(); g.moveTo(-64, 60); g.quadraticCurveTo(0, -120, 64, 60); g.stroke(); for (let q = -2; q <= 2; q++) { g.save(); g.translate(0, 34); g.rotate(q * 0.55); g.beginPath(); g.ellipse(0, -46, 9, 21, 0, 0, 7); g.fill(); g.restore(); } disc(g, 0, 34, 10); }); g.fillRect(0, 206, N, 12); for (let i = 0; i < 8; i++) disc(g, i * 32 + 16, 236, 8); }];

// Granny of the marshes: woven stripes, a hat of reeds, the basket with today's fish
function marshBibi(M) {
  const ind = 0x34406f, dk = 0x222b52, red = 0x93305c /* berry: a true red would read as the red team */, och = 0xf0ab35, cr = 0xfff0d2, reed = 0xdcb566, grn = 0x5f8f3e, { skin } = F.BIBI, P = bibiBody(), H = F.bibiFace(M), dots = { ch: 1, c: 0xf2c777, size: 0.15 };
  scarf(M, H, P, { col: ind, edge: cr, pat: dots, end: 0.24 });
  // hat of reeds
  const o0 = { m: T(0, HEAD + 0.29, 0.012, 0.1, 0, 0.04), w: 'head', part: 'x' }, S = 34, wv = { ch: 2, c: 0xa87b34, size: 0.1, n: 14 }; for (const f of M.low ? [1] : [1, -1]) M.lathe([[0.166, 0.012], [0.2, 0.0], [0.255, -0.016], [0.305, -0.04]], { ...o0, seg: S, col: f > 0 ? reed : 0xb98f48, face: [0, f, 0], pat: wv, limb: f < 0 });
  if (!M.low) M.lathe([[0.3, -0.046], [0.312, -0.042], [0.31, -0.032], [0.3, -0.034]], { ...o0, seg: S, col: 0xb98f48 }); M.lathe([[0.168, 0.006], [0.166, 0.05], [0.146, 0.1], [0.09, 0.122], [0, 0.126]], { ...o0, seg: 24, col: reed, pat: { ...wv, n: 8 } }); M.lathe([[0.168, 0.01], [0.177, 0.012], [0.174, 0.05], [0.165, 0.052]], { ...o0, seg: 24, col: 'T' });
  torso(M, P, ind, { lo: 0.88, x: { pat: dots } });
  // the skirt is a carpet: bands of weaving, one under the other
  const bands = ['T', cr, red, cr, grn, cr, ind, ind, ind]; skirt(M, DRESS, { ys: [0.26, 0.285, 0.31, 0.405, 0.43, 0.525, 0.55, 0.7, 0.86, 0.97], seg: M.low ? 30 : 25, lining: dk, fold: 0.012, waves: 9, col: r => bands[r], pat: { ch: 0, c: cr, size: 0.13, only: r => r === 2 || r === 4 } });
  if (!M.low) skirt(M, [[0.55, 0.234, 0.205, 0.228], [0.7, 0.205, 0.172, 0.19], [0.97, 0.153, 0.14, 0.11]], { ys: [0.575, 0.6, 0.685, 0.71], off: (t, h, y) => 0.005 + 0.012 * Math.sin(h * 9) * sm(0.97, 0.26, y), rim: false, seg: 25, col: r => (r === 1 ? och : red), pat: { ch: 0, c: red, size: 0.11, only: r => r === 1 } });
  const n = M.seg(22) - 1; M.def = W; M.shell(P, { seg: 22, rows: 7, a0: 24 * D, a1: 336 * D, lo: 0.86, hi: h => 1.255 - 0.08 * sm(0.5, 0.9, Math.cos(h)), rim: true, off: (t, h) => 0.016 + 0.0025 * Math.sin(h * 11), inner: 0.002, col: (r, k) => (r === 0 || k === 0 || k === n ? cr : 'T'), pat: { ch: 0, c: och, size: 0.21, only: (r, k) => r > 0 && k > 0 && k < n } });
  belt(M, P, 0.89, 'T', null, 0.026, 0.045); arms(M, { skin, cloth: ind, pat: dots, sleeve: 0.33, cuff: red, cuffPat: { ch: 0, c: cr, size: 0.09 }, cuffW: 0.055, loose: 1.6, r: 1.05, handS: 1.08 });
  M.def = { w: 'foreR', limb: true }; for (const [d, c] of [[0.424, 'T'], [0.41, 0xffc531], [0.438, 0xffc531]].slice(0, M.low ? 1 : 3)) M.lathe([[0.034, -0.005], [0.043, -0.005], [0.043, 0.005], [0.034, 0.005]], { col: c, g: 0.9, seg: 11, m: T(SH[0], SH[1] - d, 0) });
  // the basket: round, woven, the team's cloth at the rim, the catch looks out
  const bz = 0.255, o = { w: 'prop', limb: true }, b = { ...o, m: T(0, 0.87, bz) }; M.lathe([[0, 0], [0.09, 0], [0.12, 0.06], [0.137, 0.14], [0.132, 0.215], [0.142, 0.235]], { ...b, seg: 18, col: reed, pat: { ch: 2, c: 0x8f6528, size: 0.09, n: 7 } }); M.lathe([[0.142, 0.222], [0.154, 0.23], [0.153, 0.252], [0.138, 0.256], [0.128, 0.24]], { ...b, seg: 18, col: 'T' }); M.lathe([[0.132, 0.236], [0, 0.23]], { ...b, seg: 12, col: 0x5a3f1e, face: [0, 1, 0] });
  const fish = (x, z, l, a, c) => { const m = T(x, 1.09, bz + z, a[0], 0, a[1]); M.tube([[0, -0.02, 0], [0, l * 0.35, 0], [0, l * 0.62, 0], [0, l * 0.75, 0]], [0.036, 0.034, 0.016, 0.01], { ...o, m, col: c, flat2: 0.55, up: [0, 0, 1], seg: 8, g: 0.9 }); for (const q of [1, -1]) M.tube([[0, l * 0.72, 0], [q * 0.022, l * 0.9, 0], [q * 0.045, l * 1.05, 0]], [0.01, 0.02, 0.004], { ...o, m, col: 0xe9824a, ...T3, seg: 5 }); };
  fish(-0.055, 0.02, 0.17, [0.15, 0.32], 0xa9c3cf); fish(0.05, -0.02, 0.2, [0.05, -0.2], 0xc9d6c0); if (!M.low) fish(0.005, 0.055, 0.15, [0.35, 0.05], 0x8fb0c4); for (const [, s] of SIDES) strap(M, over(P, s, 0.135, 0.108, 0.12, 0.93, 0.032), 0.019, 0x8f6528);
  legs(M, { cloth: 0x8a4a2e, r: 0.95, fold: 0.5 }); shoes(M, { col: 0x9b6a3a, sole: 0x5b3a20, accent: red, toe: 0x9b6a3a, lace: cr, high: 0.1 });
}
const marshArt = [
  (g, N) => { for (let i = 0; i < 2; i++) at(g, N, 64 + i * 128, 72, g => { poly(g, [[0, -58], [46, 0], [0, 58], [-46, 0]]); g.fill(); g.globalCompositeOperation = 'destination-out'; poly(g, [[0, -34], [27, 0], [0, 34], [-27, 0]]); g.fill(); g.globalCompositeOperation = 'source-over'; poly(g, [[0, -15], [12, 0], [0, 15], [-12, 0]]); g.fill(); }); g.lineWidth = 15; g.beginPath(); for (let i = -1; i <= 9; i++) g.lineTo(i * 32, 196 + (i % 2 ? 26 : -26)); g.stroke(); },
  (g, N) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) at(g, N, i * 64 + (j % 2 ? 32 : 0) + 16, j * 64 + 32, g => g.fillRect(-9, -9, 18, 18), Math.PI / 4); },
  (g, N) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let q = 0; q < 3; q++) { const x = i * 64, y = j * 64; (i + j) % 2 ? g.fillRect(x + 4, y + 8 + q * 20, 56, 8) : g.fillRect(x + 8 + q * 20, y + 4, 8, 56); } }];

// Super Bibi: she knitted the suit herself. Goggles, needles in the bun, a cape cut from her old headscarf, a ball of wool that glows on the chest
function superBibi(M) {
  const suit = 0xffc233, sh = 0xe79a1e, plum = 0x4d2a86, dk = 0x38206a, rose = 0xe8437a, sil = 0xd9d3d6, { skin } = F.BIBI, P = bibiBody(), H = F.bibiFace(M, { glasses: 0, silver: 0 }), wool = { ch: 0, c: sh, size: 0.17 }, roses = { ch: 2, size: 0.2 };
  // silver hair, combed back into a bun with two needles
  overHead(M, H, [[0, 0.29], [30, 0.272], [55, 0.225], [72, 0.16], [88, 0.12], [110, 0.1], [150, 0.07], [180, 0.06]], { rows: 8, seg: 24, off: (t, h) => 0.006 + 0.024 * sm(0, 0.35, t) + 0.004 * Math.sin(h * 14), rim: true, inner: -0.002, col: sil, g: 0.5 });
  M.def = { w: 'head', part: 'x' }; M.ball(0, HEAD + 0.375, 0.068, 0.074, 0.062, 0.07, { col: 0xc9c2c8, seg: 12, rows: 8, g: 0.5 }); M.lathe([[0.05, -0.03], [0.066, -0.026], [0.066, -0.006], [0.05, 0]], { col: 'T', seg: 12, m: T(0, HEAD + 0.345, 0.055, -0.35) });
  for (const [, s] of SIDES) { M.tube([[s * -0.095, HEAD + 0.315, 0.06], [s * 0.1, HEAD + 0.425, 0.085]], 0.0065, { col: 0x8fe0ff, g: 0.9, seg: 6 }); M.ball(s * 0.106, HEAD + 0.43, 0.086, 0.015, 0.015, 0.015, { col: rose, g: 0.8, seg: 7, rows: 5 }); }
  // goggles
  for (const [, s] of SIDES) { const pts = Array.from({ length: 15 }, (_, i) => { const h = (i / 14) * TAU; return [s * 0.06 + Math.cos(h) * 0.05, HEAD + 0.186 + Math.sin(h) * 0.047, -0.15 + Math.max(0, Math.cos(h) * s) * 0.026]; }); M.tube(pts, 0.0125, { col: 'T', g: 0.8, seg: 7, open: true, up: [0, 0, 1] }); if (!M.low) M.tube(pts.map(([x, y, z]) => [x, y, z - 0.011]), 0.004, { col: 0xfff3c4, g: METAL, seg: 5, open: true, up: [0, 0, 1] }); }
  M.ball(0, HEAD + 0.192, -0.158, 0.02, 0.011, 0.01, { col: 'T', g: 0.8, seg: 7, rows: 5 }); M.shell(H, { ys: [0.17, 0.176, 0.206, 0.212].map(y => HEAD + y), a0: 56 * D, a1: 304 * D, seg: 20, rim: true, off: 0.036, inner: 0.02, col: plum, w: 'head', part: 'x' });
  // knitted suit
  legs(M, { cloth: suit, r: 0.97, fold: 0.5, pat: wool }); torso(M, P, suit, { x: { pat: wool, seg: 22 } });
  skirt(M, [[0.56, 0.222, 0.194, 0.214], [0.7, 0.2, 0.17, 0.186], [0.84, 0.176, 0.15, 0.152], [0.92, 0.163, 0.146, 0.13]], { rows: 5, seg: M.low ? 28 : 25, col: r => (r === 0 ? 'T' : plum), pat: { ch: 0, c: dk, size: 0.17, only: r => r > 0 }, lining: dk, fold: 0.016, waves: 9 });
  belt(M, P, 0.885, 'T', null, 0.02, 0.046); M.ball(0, 0.908, P.z(0, 0.908) - 0.034, 0.036, 0.03, 0.012, { n: 3, col: GOLD, g: METAL, seg: 10, rows: 6 }); for (const [, s] of SIDES) M.ball(s * 0.095, 0.9, P.z(0.095, 0.9) - 0.03, 0.028, 0.032, 0.02, { n: 4, col: plum, g: 0.4, seg: 8, rows: 6 });
  // the sign: a ball of wool with its needles
  M.spot(P, 0, 1.09, 0.077, 0.077, { off: 0.012, col: plum, seg: 18, w: wTorso, part: 'torso' }); const zc = P.z(0, 1.09) - 0.016; for (const [, s] of SIDES) M.tube([[s * -0.058, 1.135, zc - 0.004], [s * 0.05, 1.045, zc - 0.004]], 0.0055, { col: GOLD, g: METAL, seg: 5, w: wTorso }); M.ball(0, 1.09, zc, 0.042, 0.042, 0.022, { col: 'T', g: PULSE, seg: 12, rows: 8, w: wTorso, pat: { ch: 1, c: 0xffffff, n: 2, size: 0.1, mode: 3 } });
  arms(M, { skin, cloth: suit, pat: wool, sleeve: 0.33, cuff: 'T', loose: 1.3, r: 1.02, glove: { col: plum, s: 1, tips: plum, cuff: plum, g: 0.4 } }); for (const [S, s] of SIDES) M.lathe([[0.042, 0.055], [0.066, 0.06], [0.068, 0.045], [0.05, -0.045], [0.04, -0.05]], { w: 'fore' + S, limb: true, seg: 12, col: r => (r < 2 ? 'T' : plum), g: 0.4, m: T(s * SH[0], 0.815, 0) });
  // cape: the team's colour with the roses of the headscarf
  M.def = {}; cape(M, { y0: 1.275, y1: 0.36, top: 0.165, wide: 0.29, away: 0.055, flow: 0.13, col: 'T', inside: plum, hem: plum, pat: { ...roses, c: 0xfff3d9, size: 0.25, only: r => r < (M.low ? 4 : 7) } });
  M.grid(5, M.seg(18), (r, k) => { const f = (r / 4) * TAU, h = (k / M.seg(18)) * TAU, q = 0.03 - 0.01 * Math.cos(h), e = 0.095 + q * Math.cos(f); return [e * 1.2 * Math.sin(h), 1.282 - 0.02 * Math.cos(h) + q * Math.sin(f), 0.012 - e * Math.cos(h)]; }, { wrap: true, w: 'chest', part: 'torso', col: 'T', pat: { ...roses, c: 0xfff3d9 } }); M.ball(0, 1.258, -0.125, 0.024, 0.024, 0.014, { col: GOLD, g: METAL, seg: 9, rows: 6, w: 'chest' });
  shoes(M, { col: plum, sole: 'T', accent: 'T', toe: 0x6a3fb0, lace: null, high: 0.17, g: 0.5 }); for (const [S, s] of SIDES) M.lathe([[0.05, 0.12], [0.074, 0.13], [0.086, 0.3], [0.092, 0.325], [0.092, 0.35], [0.06, 0.352]], { w: 'shi' + S, part: 'x', seg: 12, col: r => (r > 1 ? 'T' : plum), g: 0.4, m: T(s * HIP[0], 0, 0.004) });
}
const superArt = [knit(7),
  (g, N) => { g.lineWidth = 11; for (let q = 0; q < 2; q++) at(g, N, 64 + q * 128, 128, g => { const d = q ? 30 : -30; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-58, i * 34 + d); g.quadraticCurveTo(0, i * 34, 58, i * 34 - d); g.stroke(); } }); },
  (g, N) => { for (const [x, y] of [[64, 64], [192, 192]]) at(g, N, x, y, g => { petals(g, 5, 20, 17, 17); g.globalCompositeOperation = 'destination-out'; disc(g, 0, 0, 11); }); for (const [x, y] of [[192, 64], [64, 192]]) at(g, N, x, y, g => { for (const s of [1, -1]) { g.beginPath(); g.ellipse(s * 12, 0, 8, 19, -s * 0.7, 0, 7); g.fill(); } }); }];
export default [[weddingDay, weddingArt], [marshBibi, marshArt], [superBibi, superArt]];
