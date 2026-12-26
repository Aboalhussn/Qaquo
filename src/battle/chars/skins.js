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
  overHead(M, H, [[0, 0.292], [58, 0.235], [72, 0.2], [82, 0.135], [96, 0.13], [104, 0.2], [118, 0.13], [150, 0.075], [180, 0.065]], { hi: () => HEAD + 0.27, rows: 4, off: 0.007, rim: true, inner: -0.002, col: (r, k, h) => (Math.abs(Math.cos(h)) < 0.42 ? 0x8b8587 : F.CHAI.hair), g: 0.3 });
  overHead(M, H, [[0, 0.268], [70, 0.24], [95, 0.222], [180, 0.17]], { rows: 7, seg: 24, off: t => 0.02 + 0.017 * Math.sin(Math.min(1, t * 1.1) * Math.PI), rim: true, inner: 0.004, col: navy, pat: { ch: 1, c: fleece, size: 0.2 } });
  M.shell(H, { rows: 4, seg: 24, lo: h => HEAD + tab([[0, 0.258], [70, 0.228], [95, 0.208], [180, 0.155]], Math.abs((((h / D + 540) % 360) - 180))), hi: h => HEAD + tab([[0, 0.31], [70, 0.285], [95, 0.27], [180, 0.225]], Math.abs((((h / D + 540) % 360) - 180))), rim: true, off: t => 0.034 + 0.013 * Math.sin(t * Math.PI), inner: 0.02, col: 'T', w: 'head', part: 'x', pat: { ch: 2, c: fleece, size: 0.13 } });
  M.grid(5, M.seg(12), (r, k) => { const f = (r / 4) * Math.PI, h = (k / M.seg(12)) * TAU, q = 0.045 * (1 + 0.16 * (k % 2 ? 1 : -1) * (r % 2 ? 1 : -1)); return [q * Math.sin(f) * Math.sin(h), HEAD + 0.424 - q * Math.cos(f), q * Math.sin(f) * Math.cos(h)]; }, { wrap: true, w: 'head', part: 'x', col: fleece });
  legs(M, { cloth: 0x5b3f34, flare: 1.2, r: 1.07, pat: { ch: 2, c: 0x43291f, size: 0.12 } }); shoes(M, { col: 0x6a3a2a, sole: 0x3a2622, lace: fleece, high: 0.15 });
  for (const [S, s] of SIDES) M.lathe([[0.056, 0.125], [0.072, 0.13], [0.078, 0.15], [0.07, 0.172], [0.054, 0.175]], { w: 'shi' + S, part: 'x', seg: 11, col: fleece, m: T(s * HIP[0], 0, 0.008) });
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

export const SKINS = [[winterTea], [], [], [], [], []];
export const ART = [[winterArt], [], [], [], [], []];
