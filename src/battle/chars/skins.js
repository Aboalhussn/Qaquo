// The skins of the six people: SKINS[id][n - 1](Clay) lays the person in other clothes, ART[id][n - 1] holds the drawings of that cloth (see cloth.js).
// The head and the props come from people.js, so everybody keeps their face. 'T' stays where it was, and where a coat hides it, it comes back on top: a team must be seen from every side.
import { Prof, T, sm, tab } from './build.js';
import { HEAD, SH, ELB, HIP, SIDES, torsoRows, headProf, wTorso, arms, legs, shoes, overHead, skirtW } from './body.js';
import * as F from './people.js';
const { D, W, torso, belt, decal, buttons, ring, strap, over, cross } = F, TAU = Math.PI * 2, GOLD = 0xf5b93a;
// gloss: 1.2 is metal, 2 shines, 3 breathes
const METAL = 1.2, LIGHT = 2, PULSE = 3;
// a flat piece on the body: rows [x left, x right, y]
const patch = (M, P, rows, col, o = {}) => { const c = o.cols || 3, f = o.off ?? 0.02; M.grid(rows.length, c, (r, k) => { const [a, b, y] = rows[r], x = a + ((b - a) * k) / (c - 1); return [x, y, o.back ? P.back(x, y) + f : P.z(x, y) - f]; }, { w: wTorso, part: 'torso', col, face: [0, 0, o.back ? 1 : -1], ...o }); };
// a wide piece that hangs from the hips and follows the legs
const skirt = (M, rows, o) => { const S = new Prof(rows, { n: o.n || 2.1 }), y0 = rows[0][0], y1 = rows[rows.length - 1][0], nr = o.rows || 7; M.shell(S, { w: skirtW, part: 'x', seg: 22, rim: true, inner: 0, ...(o.ys ? { ys: o.ys } : { lo: o.lo ?? y0, hi: o.hi ?? y1, rows: nr }), off: (t, h, y) => (o.fold ?? 0.009) * Math.sin(h * (o.waves || 8)) * sm(y1, y0, y), ...o }); return S; };
// a cloth that hangs down the back from the shoulders: w(t) half width, z(t, u) distance behind the body
const cape = (M, { y0 = 1.265, y1 = 0.3, top = 0.17, wide = 0.27, away = 0.05, flow = 0.12, col, inside, pat, rows = 9, cols = 13, hem, ripple = 0.014 }) => { const R = M.low ? 6 : rows, C = M.seg(cols) + 1, f = (r, k, d) => { const t = r / (R - 1), u = (k / (C - 1)) * 2 - 1, y = y0 + (y1 - y0) * t, x = u * (top + (wide - top) * sm(0, 0.8, t)); return [x, y - 0.05 * u * u * (1 - t) * 0 - 0.02 * Math.cos(u * 9) * sm(0.8, 1, t), 0.115 + away * sm(0, 0.18, t) + flow * t * t - 0.055 * u * u * (1 - 0.4 * t) + ripple * Math.cos(u * 10) * sm(0.05, 0.7, t) + d]; }, w = (x, y, z) => (y > 1.05 ? [['chest', 1]] : y > 0.78 ? [['chest', sm(0.8, 1.05, y) + 1e-4], ['hips', 1 - sm(0.8, 1.05, y) + 1e-4]] : skirtW(x, y, 0.4)); for (const d of [0, -0.012]) M.grid(R, C, (r, k) => f(r, k, d), { w, part: 'torso', limb: d < 0, face: [0, 0, d ? -1 : 1], col: (r, k) => (d ? inside ?? col : hem !== undefined && r >= R - 2 ? hem : col), pat: d ? undefined : pat }); };
const T3 = { flat2: 0.35, up: [0, 0, 1] };
// drawings. at(g, x, y, f): f drawn where it repeats over the edges
const at = (g, N, x, y, f, a = 0, k = 1) => { for (const X of [-N, 0, N]) for (const Y of [-N, 0, N]) { g.save(); g.translate(x + X, y + Y); g.rotate(a); g.scale(k, k); f(g); g.restore(); } };
const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }, disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const star = (g, n, a, b) => { poly(g, Array.from({ length: n * 2 }, (_, i) => [Math.sin((i / n) * Math.PI) * (i % 2 ? b : a), -Math.cos((i / n) * Math.PI) * (i % 2 ? b : a)])); };
const knit = n => (g, N) => { const c = N / n; g.lineWidth = c * 0.3; for (let i = 0; i < n; i++) for (let j = -1; j <= n; j++) { g.beginPath(); g.moveTo((i + 0.14) * c, (j + 0.1) * c); g.lineTo((i + 0.5) * c, (j + 0.72) * c); g.lineTo((i + 0.86) * c, (j + 0.1) * c); g.stroke(); } };
const stripes = (n, w) => (g, N) => { for (let i = 0; i < n; i++) g.fillRect(((i + 0.5) * N) / n - w / 2, 0, w, N); };
const lines = (n, w) => (g, N) => { for (let i = 0; i < n; i++) g.fillRect(0, ((i + 0.5) * N) / n - w / 2, N, w); };

// ---- the tea seller
// Winter tea: checked coat with fleece, knitted cap and scarf
function winterTea(M) {
  const coat = 0xc08a4c, fleece = 0xfff0d6, navy = 0x2c3966, P = new Prof(torsoRows({ belly: 0.036, w: 1.09 })), H = F.chaiFace(M), check = { ch: 0, c: 0x7c4a26, size: 0.17 };
  // the hair below the cap, then the cap
  overHead(M, H, [[0, 0.292], [58, 0.235], [72, 0.2], [82, 0.135], [96, 0.13], [104, 0.2], [118, 0.13], [150, 0.075], [180, 0.065]], { hi: () => HEAD + 0.275, rows: 7, off: t => 0.005 + 0.009 * sm(0, 0.3, t), rim: true, inner: -0.002, col: (r, k, h) => (Math.abs(Math.cos(h)) < 0.42 ? 0x8b8587 : F.CHAI.hair), g: 0.3 });
  overHead(M, H, [[0, 0.268], [70, 0.24], [95, 0.222], [180, 0.17]], { rows: 7, seg: 24, off: t => 0.02 + 0.017 * Math.sin(Math.min(1, t * 1.1) * Math.PI), rim: true, inner: 0.004, col: navy, pat: { ch: 1, c: fleece, size: 0.2 } });
  M.shell(H, { rows: 4, seg: 24, lo: h => HEAD + tab([[0, 0.258], [70, 0.228], [95, 0.208], [180, 0.155]], Math.abs((((h / D + 540) % 360) - 180))), hi: h => HEAD + tab([[0, 0.31], [70, 0.285], [95, 0.27], [180, 0.225]], Math.abs((((h / D + 540) % 360) - 180))), rim: true, off: t => 0.034 + 0.013 * Math.sin(t * Math.PI), inner: 0.02, col: 'T', w: 'head', part: 'x', pat: { ch: 2, c: fleece, size: 0.13 } });
  M.grid(5, M.seg(12), (r, k) => { const f = (r / 4) * Math.PI, h = (k / M.seg(12)) * TAU, q = 0.045 * (1 + 0.16 * (k % 2 ? 1 : -1) * (r % 2 ? 1 : -1)); return [q * Math.sin(f) * Math.sin(h), HEAD + 0.41 - q * Math.cos(f), q * Math.sin(f) * Math.cos(h)]; }, { wrap: true, w: 'head', part: 'x', col: fleece });
  legs(M, { cloth: 0x5b3f34, flare: 1.2, r: 1.07, pat: { ch: 2, c: 0x43291f, size: 0.12 } }); shoes(M, { col: 0x6a3a2a, sole: 0x3a2622, lace: fleece, high: 0.15 });
  for (const [S, s] of SIDES) M.lathe([[0.062, 0.12], [0.084, 0.125], [0.092, 0.15], [0.083, 0.178], [0.06, 0.182]], { w: 'shi' + S, part: 'x', seg: 11, col: fleece, m: T(s * HIP[0], 0, 0.008) });
  torso(M, P, coat, { lo: 0.88, x: { pat: check } });
  skirt(M, [[0.56, 0.222, 0.196, 0.212], [0.7, 0.206, 0.176, 0.19], [0.84, 0.184, 0.158, 0.158], [0.93, 0.176, 0.158, 0.138]], { col: coat, pat: check, lining: 0x6b4426, seg: 22, rows: 5 });
  skirt(M, [[0.52, 0.226, 0.2, 0.216], [0.6, 0.216, 0.19, 0.206]], { ys: [0.535, 0.55, 0.585, 0.6], fold: 0, off: (t, h) => 0.012 + 0.006 * Math.sin(h * 16), col: fleece });
  patch(M, P, [[-0.03, 0.03, 0.9], [-0.03, 0.03, 1.0], [-0.03, 0.03, 1.1], [-0.028, 0.028, 1.21]], fleece, { off: 0.012 }); for (const y of [0.93, 1.02, 1.11]) for (const [, s] of SIDES) M.tube([[-0.05 * s, y, P.z(0.05, y) - 0.014], [0.05 * s, y + 0.004 * s, P.z(0.05, y) - 0.02]], [0.0085, 0.0085], { col: s > 0 ? 0x5a3426 : 0x8a5a34, seg: 5, w: wTorso });
  belt(M, P, 0.86, 0x5a3426, GOLD, 0.024, 0.044); ring(M, 1.272, 0.112, 0.07, fleece, { tilt: 0.2, seg: 18 });
  arms(M, { skin: F.CHAI.skin, cloth: coat, pat: check, sleeve: 0.415, cuff: fleece, cuffW: 0.05, loose: 1.75, r: 1.06 });
  // the scarf: twice round, one end in front, one on the back
  const wool = { ch: 2, c: fleece, size: 0.13 }; for (const [y, r, h] of [[1.302, 0.096, 0.06], [1.336, 0.084, 0.05]]) ring(M, y, r, h, 'T', { tilt: 0.24, seg: 18, pat: wool });
  M.tube([[0.03, 1.285, -0.125], [0.062, 1.2, -0.17], [0.07, 1.09, -0.178], [0.072, 0.97, -0.186]], [0.03, 0.042, 0.044, 0.046], { col: 'T', ...T3, w: wTorso, seg: 8, pat: { ...wool, n: 2 } }); if (!M.low) for (const x of [0.045, 0.072, 0.099]) M.tube([[x, 0.972, -0.186], [x + 0.002, 0.935, -0.19]], 0.008, { col: fleece, w: wTorso, seg: 4 });
  F.teaStand(M, P);
}
const winterArt = [
  (g, N) => { g.fillRect(0, 0, 26, N); g.fillRect(0, 0, N, 26); g.globalAlpha = 0.55; g.fillRect(N / 2 - 4, 0, 8, N); g.fillRect(0, N / 2 - 4, N, 8); for (let i = 0; i < N; i += 16) for (let j = 0; j < N; j += 16) if ((i + j) % 32 === 0) { g.globalAlpha = 0.12; g.fillRect(i, j, 16, 16); } },
  (g, N) => { const c = N / 16, m = ['1000100010001000', '0101010101010101', '0010001000100010', '0000000000000000', '0000000100000000', '0010001110001000', '0001001110010000', '0000101110100000', '0111111111111100', '0000101110100000', '0001001110010000', '0010001110001000', '0000000100000000', '0000000000000000', '0010001000100010', '0101010101010101']; m.forEach((r, y) => [...r].forEach((v, x) => { if (v === '1') { poly(g, [[x * c, y * c], [(x + 0.5) * c, (y + 0.35) * c], [(x + 1) * c, y * c], [(x + 1) * c, (y + 0.7) * c], [(x + 0.5) * c, (y + 1.05) * c], [x * c, (y + 0.7) * c]]); g.fill(); } })); },
  (g, N) => { g.globalAlpha = 0.6; g.lineWidth = 9; for (let i = 0; i < 4; i++) { const x = (i + 0.5) * N / 4; for (let j = -1; j < 9; j++) { g.beginPath(); g.moveTo(x - 24, j * 32); g.lineTo(x, j * 32 + 26); g.lineTo(x + 24, j * 32); g.stroke(); } } }];

// The Effendi: a gentleman of Baghdad in the thirties. Pinstripes, waistcoat with a chain, the boat-shaped sidara, a leather tea case
function effendi(M) {
  const suit = 0x3b4262, line = 0xaeb6d8, vest = 0xb9893f, lea = 0x8a4a26, P = new Prof(torsoRows({ belly: 0.03, w: 1.05 })), H = F.chaiFace(M), pin = { ch: 0, c: line, size: 0.16 };
  overHead(M, H, [[0, 0.292], [38, 0.285], [58, 0.235], [72, 0.2], [82, 0.135], [96, 0.13], [104, 0.2], [118, 0.13], [150, 0.075], [180, 0.065]], { off: t => 0.004 + 0.012 * sm(0, 0.35, t), rim: true, inner: -0.002, col: (r, k, h) => (Math.abs(Math.cos(h)) < 0.42 && r < 3 ? 0x8b8587 : F.CHAI.hair), g: 0.45 });
  // sidara: two cheeks of felt that meet in a ridge from front to back, the fold round it a little lighter
  const n = M.low ? 14 : 26, side = (rows, col, g, pat) => M.grid(rows.length, n, (r, k) => { const [w, y, zf, zb, dip] = rows[r], h = (k / n) * TAU, c = Math.cos(h), x = w * Math.sign(Math.sin(h)) * Math.pow(Math.abs(Math.sin(h)), 0.8); return [x, HEAD + y + (c > 0 ? 0.014 : 0.004) * c * c * (r > 1 ? 1 : 0.4) + dip * (1 - c * c), -(c > 0 ? zf : zb) * c]; }, { wrap: true, w: 'head', part: 'x', col, g, pat, m: T(0, 0, 0.002, 0, 0, 0) });
  side([[0.15, 0.25, 0.14, 0.15, 0], [0.17, 0.25, 0.166, 0.172, 0], [0.166, 0.32, 0.178, 0.178, 0.004], [0.132, 0.375, 0.182, 0.178, 0], [0.066, 0.415, 0.17, 0.165, -0.008], [0.014, 0.434, 0.15, 0.15, -0.012], [0.001, 0.412, 0.14, 0.14, 0]], 0x262a3e, 0.25);
  side([[0.158, 0.236, 0.15, 0.158, 0], [0.181, 0.24, 0.18, 0.184, 0], [0.18, 0.316, 0.19, 0.19, -0.02], [0.16, 0.322, 0.17, 0.17, -0.02]], 0x343a55, 0.3); side([[0.178, 0.246, 0.178, 0.181, 0], [0.1845, 0.25, 0.184, 0.187, 0], [0.1845, 0.268, 0.186, 0.188, 0], [0.178, 0.272, 0.181, 0.183, 0]], 'T', 0.4);
  // shirt, tie, waistcoat
  torso(M, P, r => (r <= 2 ? suit : 0xfffaf0)); M.shell(P, { seg: 20, rows: 6, a0: -100 * D, a1: 100 * D, lo: h => 0.875 - 0.025 * Math.cos(h * 3), hi: h => 1.262 - 0.14 * sm(0.55, 1, Math.cos(h)), off: 0.01, col: vest, g: 0.35, w: wTorso, part: 'torso', pat: { ch: 1, c: 0x7a3b24, size: 0.14 } });
  buttons(M, P, [0.9, 0.95, 1.0, 1.05, 1.1], 0, GOLD, 0.012, 0.0085); for (const [, s] of SIDES) patch(M, P, [[s * 0.004, s * 0.052, 1.2], [s * 0.022, s * 0.078, 1.262]], 0xffffff, { off: 0.016 });
  M.ball(0, 1.228, P.z(0, 1.228) - 0.014, 0.019, 0.017, 0.012, { col: 'T', seg: 8, rows: 5 }); patch(M, P, [[-0.004, 0.004, 1.09], [-0.027, 0.027, 1.112], [-0.021, 0.021, 1.17], [-0.012, 0.012, 1.222]], 'T', { off: 0.021, g: 0.4, pat: { ch: 2, c: 0xfffaf0, size: 0.07 } });
  // the watch chain
  const chain = (x0, x1, y, dip) => M.tube(Array.from({ length: 6 }, (_, i) => { const t = i / 5, x = x0 + (x1 - x0) * t, yy = y - dip * Math.sin(t * Math.PI); return [x, yy, P.z(x, yy) - 0.018]; }), 0.0052, { col: GOLD, g: METAL, seg: 5, up: [0, 0, 1], w: wTorso }); chain(0.004, 0.078, 0.985, 0.028); chain(-0.004, -0.078, 0.985, 0.028);
  // jacket with lapels
  M.shell(P, { seg: 26, rows: 8, a0: 25 * D, a1: 335 * D, lo: h => 0.8 - 0.012 * Math.cos(h) + 0.05 * sm(0.55, 0.9, Math.cos(h)), hi: h => 1.29 - 0.03 * sm(0.4, 0.9, Math.cos(h)), rim: true, off: (t, h) => 0.02 + 0.006 * (1 - t) + 0.0015 * Math.sin(h * 5), inner: 0.004, col: suit, pat: pin, g: 0.2, w: wTorso, part: 'torso' });
  for (const [, s] of SIDES) { patch(M, P, [[s * 0.07, s * 0.075, 0.99], [s * 0.052, s * 0.112, 1.07], [s * 0.045, s * 0.128, 1.15], [s * 0.05, s * 0.112, 1.165], [s * 0.05, s * 0.092, 1.235], [s * 0.052, s * 0.08, 1.27]], 0x2a2f49, { off: 0.032, g: 0.5 }); decal(M, P, s * 0.085, s * 0.14, 0.872, 0.892, 0x2a2f49, false, 0.031, W); }
  patch(M, P, [[-0.135, -0.093, 1.125], [-0.128, -0.1, 1.148], [-0.117, -0.111, 1.166]], 'T', { off: 0.034 }); buttons(M, P, [0.935], 0.072, 0x1c2036, 0.03, 0.011);
  ring(M, 1.292, 0.082, 0.05, 0xfffaf0, { tilt: 0.26 }); M.grid(4, M.seg(16) + 1, (r, k) => { const h = (0.24 + (k / M.seg(16)) * 0.52) * TAU, q = [0.088, 0.1, 0.113, 0.104][r]; return [q * 1.12 * Math.sin(h), [1.33, 1.336, 1.29, 1.255][r], 0.018 - q * Math.cos(h)]; }, { col: 0x2a2f49, face: [0, 0, 1], w: 'chest', part: 'torso', g: 0.4 });
  arms(M, { skin: F.CHAI.skin, cloth: suit, pat: pin, sleeve: 0.408, cuff: suit, cuffW: 0.034, loose: 1.4, r: 1.05 }); for (const [S, s] of SIDES) M.lathe([[0.034, -0.01], [0.043, -0.01], [0.043, 0.008], [0.034, 0.008]], { w: 'fore' + S, limb: true, seg: 11, col: 0xfffaf0, m: T(s * SH[0], SH[1] - 0.418, 0) });
  legs(M, { cloth: suit, pat: pin, flare: 1.18, r: 1.05, fold: 0.5, cuff: suit }); shoes(M, { col: 0xfff6e6, sole: 0x3a2622, toe: 0x6a3a2a, accent: 0x6a3a2a, lace: 0x3a2622, high: 0.105, g: 0.8 });
  // the tea case on the back: leather with straps of the team, a rolled paper under the lid, a glass and the pot beside it
  M.def = { w: 'prop', limb: true }; const z = 0.215; M.ball(0, 1.03, z, 0.142, 0.118, 0.06, { n: 5, col: lea, g: 0.5, seg: 16, rows: 9, pat: { ch: 2, c: 0x74391b, size: 0.06 } }); M.ball(0, 1.085, z + 0.012, 0.147, 0.064, 0.056, { n: 5, col: 0xa05a30, g: 0.6, seg: 16, rows: 7 });
  for (const [, s] of SIDES) { M.tube([[s * 0.075, 1.152, z], [s * 0.075, 1.15, z + 0.064], [s * 0.075, 1.09, z + 0.075], [s * 0.075, 0.96, z + 0.066]], 0.0165, { col: 'T', flat2: 0.4, up: [0, 0, 1], seg: 6 }); M.ball(s * 0.075, 1.035, z + 0.074, 0.021, 0.017, 0.008, { n: 4, col: GOLD, g: METAL, seg: 8, rows: 5 }); strap(M, over(P, s, 0.13, 0.108, 0.12, 0.95, 0.03), 0.018, 0x6b3a20); }
  M.tube([[-0.04, 1.148, z], [-0.036, 1.186, z], [0.036, 1.186, z], [0.04, 1.148, z]], 0.011, { col: 0x6b3a20, seg: 6 }); M.tube([[-0.165, 1.175, z - 0.002], [-0.06, 1.172, z - 0.002]], 0.026, { col: 0xf6ecd2, seg: 8, pat: { ch: 0, c: 0x9a927c, size: 0.03 } });
  M.lathe([[0.03, 0], [0.047, 0.016], [0.05, 0.04], [0.036, 0.064], [0.02, 0.074], [0.024, 0.08], [0.009, 0.092], [0.011, 0.102], [0, 0.107]], { col: [0xd99a2a, GOLD, GOLD, GOLD, 0xd99a2a, GOLD, 0x5a3426], g: METAL, seg: 12, m: T(0.098, 1.145, z) }); M.tube([[0.14, 1.17, z], [0.166, 1.185, z], [0.18, 1.215, z]], [0.012, 0.009, 0.007], { col: GOLD, g: METAL, seg: 6 });
}
const effendiArt = [stripes(4, 9),
  (g, N) => { for (const [x, y, a] of [[64, 64, 0.5], [192, 192, 0.5], [192, 64, 3.6], [64, 192, 3.6]]) at(g, N, x, y, g => { g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-46, 40, -40, -20, 0, -26); g.bezierCurveTo(22, -28, 30, -48, 12, -56); g.bezierCurveTo(60, -50, 46, 38, 0, 46); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(2, 12, 11, 17, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; disc(g, 2, 14, 5); }, a); },
  (g, N) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) disc(g, (i + 0.5) * N / 4, (j + 0.5) * N / 4, 13); }];

// The sultan of tea: a long robe, a great turban, and the golden samovar with its glowing coals
function teaSultan(M) {
  const robe = 0x33307e, deep = 0x231f5c, ivory = 0xfff3da, P = new Prof(torsoRows({ belly: 0.034, w: 1.07 })), H = F.chaiFace(M), gold = { ch: 0, c: 0xffc94d, size: 0.24, mode: 2 }, trim = { ch: 1, c: 0x8a3d10, size: 0.075 };
  overHead(M, H, [[0, 0.292], [58, 0.235], [72, 0.2], [82, 0.135], [96, 0.13], [104, 0.2], [118, 0.13], [150, 0.075], [180, 0.065]], { hi: () => HEAD + 0.275, rows: 7, off: t => 0.005 + 0.009 * sm(0, 0.3, t), rim: true, inner: -0.002, col: (r, k, h) => (Math.abs(Math.cos(h)) < 0.42 ? 0x8b8587 : F.CHAI.hair), g: 0.3 });
  // turban: folds that run round and climb to the front, a red heart on top, the jewel with its feather
  const tm = T(0, HEAD + 0.262, 0.004, 0.1, 0, 0), S = M.low ? 18 : 30, rowsT = M.low ? 9 : 15; M.grid(rowsT, S, (r, k) => { const t = r / (rowsT - 1), a = -0.5 + t * 2.55, h = (k / S) * TAU, c = Math.cos(h), fold = 0.009 * Math.sin(t * 26 + c * 2.4 + Math.sin(h) * 1.5), q = 0.127 + 0.088 * Math.cos(a) + fold * (t < 0.92 ? 1 : 0); return [q * Math.sin(h) * 1.02, 0.05 + 0.1 * Math.sin(a) + 0.014 * c * sm(0.1, 0.6, t), -q * c]; }, { wrap: true, m: tm, w: 'head', part: 'x', col: r => (r / rowsT > 0.32 && r / rowsT < 0.44 ? 'T' : ivory), pat: { ch: 2, c: 0xf0b645, size: 0.16, only: r => r / rowsT < 0.3 || r / rowsT > 0.45 } });
  M.lathe([[0.1, 0.12], [0.085, 0.16], [0.045, 0.18], [0, 0.185]], { m: tm, w: 'head', part: 'x', col: 'T', seg: 12 });
  M.def = { w: 'head', part: 'x' }; const jz = -0.222; M.ball(0, HEAD + 0.335, jz, 0.036, 0.042, 0.014, { col: GOLD, g: METAL, seg: 12, rows: 6 }); M.ball(0, HEAD + 0.335, jz - 0.012, 0.022, 0.027, 0.013, { col: 'T', g: PULSE, seg: 8, rows: 6 }); for (const [, s] of SIDES) M.ball(s * 0.05, HEAD + 0.326, jz + 0.006, 0.012, 0.012, 0.01, { col: 0xfffaf0, g: 0.9, seg: 7, rows: 5 });
  M.tube([[0, HEAD + 0.37, jz - 0.002], [0.004, HEAD + 0.42, jz - 0.014], [0.016, HEAD + 0.458, jz - 0.004], [0.034, HEAD + 0.474, jz + 0.02]], [0.007, 0.022, 0.026, 0.002], { col: 0xfffaf0, flat2: 0.35, up: [0, 0, 1], seg: 7 }); M.ball(0.018, HEAD + 0.45, jz - 0.013, 0.011, 0.014, 0.005, { col: 'T', g: LIGHT, seg: 7, rows: 5 });
  // robe
  legs(M, { cloth: ivory, flare: 1.35, r: 1.05 }); shoes(M, { col: GOLD, sole: 0x7a3b16, toe: GOLD, lace: null, high: 0.1, g: METAL }); for (const [S, s] of SIDES) M.tube([[0, 0.05, -0.185], [0, 0.066, -0.215], [0, 0.1, -0.222], [0, 0.112, -0.2]], [0.026, 0.017, 0.012, 0.012], { col: GOLD, g: METAL, seg: 7, w: 'foot' + S, m: T(s * HIP[0], 0, 0, 0, -s * 0.1, 0) });
  torso(M, P, ivory, { lo: 0.88 }); M.shell(P, { seg: 24, rows: 7, a0: 15 * D, a1: 345 * D, lo: 0.86, hi: h => 1.288 - 0.06 * sm(0.6, 0.98, Math.cos(h)), rim: true, off: 0.012, inner: 0.002, col: robe, pat: gold, w: wTorso, part: 'torso' });
  skirt(M, [[0.17, 0.282, 0.258, 0.292], [0.4, 0.252, 0.226, 0.255], [0.6, 0.222, 0.194, 0.215], [0.8, 0.186, 0.158, 0.158], [0.92, 0.168, 0.154, 0.128]], { a0: 11 * D, a1: 349 * D, seg: 26, rows: 7, col: robe, pat: gold, lining: deep, fold: 0.012, waves: 9 });
  skirt(M, [[0.19, 0.276, 0.25, 0.28], [0.8, 0.18, 0.15, 0.15], [0.92, 0.163, 0.148, 0.122]], { a0: -16 * D, a1: 16 * D, seg: 5, rows: 6, col: ivory, off: -0.004, fold: 0, pat: { ch: 1, c: 0xe9b04a, size: 0.12 } });
  skirt(M, [[0.16, 0.286, 0.262, 0.296], [0.245, 0.274, 0.25, 0.284]], { ys: [0.165, 0.175, 0.235, 0.245], a0: 11 * D, a1: 349 * D, seg: 26, fold: 0, off: (t, h) => 0.004 + 0.012 * Math.sin(h * 9), col: GOLD, g: 0.6, pat: trim });
  for (const [, s] of SIDES) M.tube([0.9, 1.0, 1.08, 1.15, 1.2, 1.25].map(y => P.pt(s * 15 * D, y, 0.02)), 0.017, { col: GOLD, ...T3, g: 0.6, seg: 5, w: wTorso, pat: { ...trim, n: 1 } });
  // sash of the team with its ends
  M.def = W; M.shell(P, { ys: [0.835, 0.85, 0.88, 0.91, 0.925], rim: true, seg: 22, off: (t, h) => 0.034 + 0.005 * Math.sin(t * 9 + h * 2), inner: 0.01, col: 'T', g: 0.3, pat: { ch: 2, c: 0xffe1a0, size: 0.15 } }); M.ball(0.07, 0.88, P.z(0.07, 0.88) - 0.045, 0.03, 0.03, 0.02, { col: 'T', seg: 8, rows: 6 }); for (const [x, y, w] of [[0.055, 0.62, 0.03], [0.095, 0.56, 0.034]]) M.tube([[0.07, 0.875, -0.2], [(x + 0.07) / 2, 0.77, -0.218], [x, y, -0.238]], [0.016, w * 0.8, w], { col: 'T', ...T3, w: skirtW, seg: 6 });
  M.grid(5, M.seg(18), (r, k) => { const f = (r / 4) * TAU, h = (k / M.seg(18)) * TAU, q = 0.026; return [(0.1 + q * Math.cos(f)) * 1.12 * Math.sin(h), 1.29 + 0.02 * -Math.cos(h) + q * Math.sin(f), 0.012 - (0.1 + q * Math.cos(f)) * Math.cos(h)]; }, { wrap: true, w: 'chest', part: 'torso', col: 'T', pat: { ch: 2, c: 0xffe1a0, size: 0.15 } });
  arms(M, { skin: F.CHAI.skin, cloth: robe, pat: gold, sleeve: 0.4, cuff: GOLD, cuffW: 0.05, cuffPat: trim, loose: 2.0, r: 1.05 });
  // samovar
  M.def = { w: 'prop', limb: true }; for (const [, s] of SIDES) strap(M, over(P, s, 0.13, 0.108, 0.12, 0.93, 0.03), 0.022, 'T'); M.ball(0, 1.02, 0.172, 0.115, 0.12, 0.03, { n: 4, col: 0x6b3a20, seg: 10, rows: 6 });
  const z = 0.292, m = T(0, 0.9, z), big = M.low ? 14 : 22, b = GOLD, bd = 0xd88f22, bl = 0xffd980; M.lathe([[0, 0], [0.085, 0], [0.09, 0.022], [0.052, 0.038], [0.045, 0.06], [0.078, 0.085], [0.112, 0.125], [0.122, 0.175], [0.112, 0.225], [0.088, 0.25], [0.094, 0.262], [0.09, 0.275], [0.06, 0.292], [0.044, 0.3]], { m, seg: big, g: r => (r === 3 ? PULSE : METAL), col: r => [bd, b, b, 0xff7a1e, bd, b, b, bl, b, bd, bl, bd, b][r], pat: { ch: 0, c: 0xb8661a, n: 4, size: 0.1, sv: 0.75, only: r => r >= 5 && r <= 8 } });
  M.lathe([[0.044, 0.3], [0.056, 0.31], [0.058, 0.345], [0.04, 0.375], [0.022, 0.388], [0.026, 0.396], [0.01, 0.408], [0.013, 0.418], [0, 0.426]], { m, g: METAL, col: [0xfffaf0, 0xfffaf0, 0xfffaf0, 'T', b, b, b, b], seg: 12 });
  for (const [, s] of SIDES) M.tube([[s * 0.1, 1.1, z], [s * 0.15, 1.12, z], [s * 0.168, 1.075, z], [s * 0.125, 1.045, z]], 0.0105, { col: bd, g: METAL, seg: 6 }); M.tube([[0, 0.998, z + 0.09], [0, 0.99, z + 0.135], [0, 0.968, z + 0.146]], [0.013, 0.011, 0.009], { col: bd, g: METAL, seg: 6 }); M.tube([[-0.022, 1.012, z + 0.124], [0.022, 1.012, z + 0.124]], 0.007, { col: 'T', seg: 5 });
  M.lathe([[0, 0.028], [0.155, 0.028], [0.172, 0.046], [0.178, 0.044], [0.164, 0.014], [0, 0.012]], { m: T(0, 0.868, z), seg: 20, g: METAL, col: [bl, b, bl, bd, bd] }); for (const h of M.low ? [0.9, -0.9] : [0.75, -0.75, 1.6, -1.6]) { const t = T(0.134 * Math.sin(h), 0.898, z + 0.134 * Math.cos(h)); M.lathe([[0.016, 0], [0.027, 0.02], [0.018, 0.042], [0.026, 0.062], [0, 0.056]], { m: t, col: [0xb23a12, 0xd9621e, 0xe9f6fb, 0xd9621e], g: 1, seg: 8 }); }
}
const sultanArt = [
  (g, N) => { g.lineWidth = 7; const s = (x, y, R) => at(g, N, x, y, g => { for (const a of [0, Math.PI / 4]) { g.save(); g.rotate(a); g.strokeRect(-R, -R, R * 2, R * 2); g.restore(); } star(g, 8, R * 0.62, R * 0.32); g.fill(); }); s(128, 128, 52); s(0, 0, 52); for (const [x, y] of [[128, 0], [0, 128]]) at(g, N, x, y, g => { star(g, 4, 34, 12); g.fill(); }); },
  (g, N) => { for (let i = 0; i < 2; i++) at(g, N, 64 + i * 128, 128, g => { poly(g, [[0, -70], [44, 0], [0, 70], [-44, 0]]); g.lineWidth = 12; g.stroke(); disc(g, 0, 0, 16); }); for (let i = 0; i < 2; i++) { disc(g, i * 128, 40, 13); disc(g, i * 128, 216, 13); disc(g, N, 40, 13); disc(g, N, 216, 13); } },
  (g, N) => { g.globalAlpha = 0.9; for (const [x, y] of [[64, 64], [192, 192]]) at(g, N, x, y, g => { star(g, 6, 26, 10); g.fill(); }); g.globalAlpha = 0.45; g.fillRect(0, 122, N, 8); g.fillRect(0, 250, N, 6); }];

export const SKINS = [[winterTea, effendi, teaSultan], [], [], [], [], []];
export const ART = [[winterArt, effendiArt, sultanArt], [], [], [], [], []];
