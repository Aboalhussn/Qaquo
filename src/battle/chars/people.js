// Six people. Each function lays one of them on the Clay. 'T' is the team colour (or their own accent when they play alone).
import { Prof, T, sm, tab } from './build.js';
import { HEAD, SH, SIDES, torsoRows, headProf, wTorso, skull, face, neck, arms, legs, shoes, overHead, skirtW } from './body.js';
// Heads and props are functions of their own, because the skins (skins.js) dress the same people in other clothes.
export const D = Math.PI / 180, W = { w: wTorso, part: 'torso' };
export const ACCENT = [0xe2483d, 0x18b7a6, 0xffb02e, 0x2d7ff9, 0xff6b57, 0x27d3e6], SCALE = [1.0, 0.985, 0.93, 1.02, 0.985, 0.965];
export const torso = (M, P, col, o = {}) => { M.def = W; M.shell(P, { ys: P.rows.map(r => r[0]).filter(y => y >= (o.lo ?? 0) && y <= (o.hi ?? 9)), seg: 21, off: (t, h, y) => (o.off || 0) + (o.fold ?? 1) * (0.0035 * Math.sin(y * 55 + Math.cos(h) * 2.2) * sm(1.14, 0.98, y) * sm(0.84, 0.92, y) + 0.002 * Math.sin(h * 5)), col, ...o.x }); };
export const belt = (M, P, y, col, buckle, off = 0.012, h = 0.036) => { M.def = W; M.shell(P, { ys: [y, y + 0.008, y + h - 0.008, y + h], rim: true, seg: 20, off: t => (t > 0.2 && t < 0.8 ? off + 0.004 : off), col, g: 0.45 }); if (buckle) M.ball(0, y + h / 2, P.z(0, y + h / 2) - off - 0.005, 0.026, 0.021, 0.008, { n: 4, col: buckle, g: 0.8, seg: 8, rows: 5 }); };
export const decal = (M, P, x0, x1, y0, y1, col, back, off = 0.007, o = {}) => { const n = 3; M.grid(n, 4, (r, k) => { const y = y0 + ((y1 - y0) * r) / (n - 1), x = x0 + ((x1 - x0) * k) / 3; return [x, y, back ? P.back(x, y) + off : P.z(x, y) - off]; }, { col, face: [0, 0, back ? 1 : -1], ...o }); };
export const buttons = (M, P, ys, x, col, off = 0.006, r = 0.0095) => { if (!M.low) for (const y of ys) M.ball(x, y, P.z(x, y) - off, r, r, 0.006, { col, g: 0.7, seg: 7, rows: 5 }); };
// cloth collar or neckerchief: a soft ring round the neck
export const ring = (M, y, r, h, col, o = {}) => M.lathe([[r * 0.8, -h * 0.5], [r * 1.06, -h * 0.55], [r * 1.14, -h * 0.05], [r * 0.98, h * 0.42], [r * 0.82, h * 0.5], [r * 0.7, h * 0.2]], { w: 'chest', part: 'torso', seg: 16, col, m: T(0, y, o.z || 0.01, o.tilt ?? 0.2, 0, 0, [1.12, 1, 1]), ...o });
export const strap = (M, pts, w, col, o = {}) => M.tube(pts, w, { flat2: 0.36, seg: 5, col, w: wTorso, part: 'torso', up: [0, 0, 1], ...o });
// strap from the front of the belt over the shoulder to the back
export const over = (P, s, x0, x1, x2, yb, off = 0.016) => { const o = [], X = (a, b, y) => a + (b - a) * sm(yb, 1.1, y); for (const y of [yb, 1.03, 1.12, 1.2, 1.24]) o.push([s * X(x0, x1, y), y, P.z(X(x0, x1, y), y) - off]); o.push([s * x1, 1.272, -0.01], [s * x1, 1.268, 0.045]); for (const y of [1.225, 1.16, 1.08, yb]) o.push([s * X(x2, x1, y), y, P.back(X(x2, x1, y), y) + off]); return o; };
// straps that cross on the back: front (x0, y0), over at x1, down to the other side (x2, y2)
export const cross = (P, s, x0, y0, x1, x2, y2, off = 0.012) => { const o = [[s * x0, y0, P.z(x0, y0) - off], [s * (x0 + x1) / 2, 1.2, P.z((x0 + x1) / 2, 1.2) - off], [s * x1, 1.245, P.z(x1, 1.245) - off], [s * x1, 1.272, 0.005]]; for (let i = 0; i <= 5; i++) { const t = i / 5, x = x1 + (x2 - x1) * t, y = 1.24 + (y2 - 1.24) * t; o.push([s * x, y, P.back(x, y) + off + (s > 0 ? 0.004 : 0)]); } return o; };
export const flour = q => 1 + 0.28 * Math.sin(q * 3 + 1) + 0.16 * Math.sin(q * 5);

export const CHAI = { skin: 0xdca37a, hair: 0x3a3436 };
export function chaiFace(M) {
  const { skin, hair } = CHAI, H = headProf({ jaw: 0.08, wide: 1.02 });
  neck(M, skin); skull(M, H, { skin, stubble: 0.55 }); face(M, H, { skin, iris: 0x4a2c18, brow: { col: hair, thick: 0.0135, tilt: 0.12, len: 0.04 }, nose: 1.18, mouth: 'grin', my: 0.062, mw: 0.042 });
  M.def = { w: 'head', part: 'head' };
  for (const [, s] of SIDES) M.tube([[0, 0.103, 0.012], [0.024, 0.104, 0.017], [0.054, 0.093, 0.014], [0.078, 0.094, 0.009], [0.09, 0.112, 0.006]].map(([x, y, o]) => [s * x, HEAD + y, H.z(x, HEAD + y) - o]), [0.0145, 0.0185, 0.0165, 0.0095, 0.002], { col: hair, seg: 8, up: [0, 0, 1], flat2: 0.9 });
  return H;
}
export const BRASS = 0xf4bd45;
export function teaStand(M, P) {
  const wood = 0xa8683a, brass = BRASS, X = { w: 'prop', limb: true }; M.def = X;
  for (const [, s] of SIDES) { M.tube([[s * 0.1, 0.86, 0.15], [s * 0.115, 1.06, 0.152], [s * 0.12, 1.3, 0.165]], 0.0135, { col: wood, seg: 6 }); M.tube([[s * 0.105, 0.93, 0.155], [s * 0.11, 1.045, 0.27], [s * 0.1, 1.105, 0.33]], 0.009, { col: brass, g: 0.8, seg: 5 }); strap(M, over(P, s, 0.13, 0.108, 0.12, 0.93, 0.022), 0.02, 0x6b3d28); }
  for (const y of [0.92, 1.27]) M.tube([[-0.125, y, 0.158], [0.125, y, 0.158]], 0.012, { col: wood, seg: 6 }); M.ball(0, 1.03, 0.165, 0.1, 0.075, 0.018, { n: 4, col: 0xc94b3f, seg: 10, rows: 6 });
  teaTray(M);
}
export function teaTray(M, brass = BRASS, bD = 0xc98a24) {
  const t = T(0, 1.11, 0.335); M.lathe([[0, 0.004], [0.165, 0.004], [0.185, 0.026], [0.192, 0.026], [0.176, -0.008], [0, -0.012]], { m: t, col: [0xffd468, brass, 0xffe08a, bD, bD], g: 0.85, seg: 18 });
  for (let i = 0; i < 5; i++) { const h = (i / 5) * 6.283 + Math.PI, m = T(0.122 * Math.sin(h), 1.117, 0.335 + 0.122 * Math.cos(h)); M.lathe([[0.038, 0.0], [0.044, 0.006], [0.012, 0.007]], { m, col: 0xfffdf6, g: 0.7, seg: 9 }); M.lathe([[0.015, 0.006], [0.028, 0.026], [0.019, 0.05], [0.027, 0.072]], { m, col: [0xb23a12, 0xc9501a, 0xe9f6fb], g: 1, seg: 8 }); M.lathe([[0, 0.058], [0.021, 0.058]], { m, col: 0xd9621e, g: 1, seg: 8, face: [0, 1, 0] }); }
  const k = T(0, 1.117, 0.335); M.lathe([[0.04, 0], [0.062, 0.02], [0.066, 0.05], [0.05, 0.085], [0.028, 0.105], [0.034, 0.112], [0.03, 0.125], [0.012, 0.135], [0.015, 0.148], [0, 0.155]], { m: k, col: [bD, brass, brass, brass, bD, 0xffe08a, brass, 0x5a3426, 0x5a3426], g: 0.9, seg: 12 }); M.tube([[0.055, 1.15, 0.335], [0.09, 1.165, 0.335], [0.1, 1.2, 0.335], [0.122, 1.225, 0.335]], [0.017, 0.013, 0.01, 0.0085], { col: brass, g: 0.9, seg: 7 }); M.tube([[-0.052, 1.2, 0.335], [-0.098, 1.205, 0.335], [-0.1, 1.16, 0.335], [-0.06, 1.145, 0.335]], 0.0085, { col: 0x5a3426, seg: 6 });
}
function chaichi(M) {
  const { skin, hair } = CHAI, vest = 0x8e2f43, gold = 0xf2b43c, shirt = 0xfff4dd, P = new Prof(torsoRows({ belly: 0.03, w: 1.03 })), H = chaiFace(M);
  overHead(M, H, [[0, 0.292], [38, 0.285], [58, 0.235], [72, 0.2], [82, 0.135], [96, 0.13], [104, 0.2], [118, 0.13], [150, 0.075], [180, 0.065]], { off: (t, h) => 0.004 + 0.016 * sm(0, 0.35, t) + 0.0035 * Math.sin(h * 11 + t * 5), rim: true, inner: -0.002, col: (r, k, h) => (Math.abs(Math.cos(h)) < 0.42 && r < 3 ? 0x8b8587 : hair), g: 0.3 });
  torso(M, P, r => (r <= 2 ? 0x4d5468 : shirt)); buttons(M, P, [1.0, 1.07, 1.14], 0, 0xd9c7a4, 0.004);
  M.shell(P, { seg: 22, rows: 7, a0: 17 * D, a1: 343 * D, lo: h => 0.9 - 0.045 * Math.pow(Math.max(0, Math.cos(h)), 3), hi: h => 1.284 - 0.1 * sm(0.55, 0.95, Math.cos(h)), rim: true, off: (t, h) => 0.013 + 0.004 * (1 - t) + 0.002 * Math.sin(h * 6), inner: 0.001, col: (r, k, h) => vest });
  for (const [, s] of SIDES) M.tube([0.862, 0.9, 1.0, 1.08, 1.15, 1.2, 1.245].map(y => P.pt(s * 17 * D, y, 0.017)), 0.0062, { col: gold, seg: 5, g: 0.4 }); M.shell(P, { ys: [0.898, 0.91], seg: 20, a0: 24 * D, a1: 336 * D, off: 0.0195, col: gold, g: 0.4 });
  for (const [, s] of SIDES) { decal(M, P, s * 0.07, s * 0.125, 0.945, 0.962, gold, false, 0.0215); buttons(M, P, [0.93, 0.985, 1.04], s * 0.056, gold, 0.02); }
  arms(M, { skin, cloth: shirt, sleeve: 0.26, cuff: 0xf2e2c0, cuffW: 0.045, loose: 1.3, r: 1.04 }); legs(M, { cloth: 0x4d5468, flare: 1.12, r: 1.05 }); shoes(M, { col: 0x6a3a2a, sole: 0x3a2622, lace: null, high: 0.1 }); belt(M, P, 0.85, 0x5a3426, gold);
  M.def = W; ring(M, 1.292, 0.087, 0.062, (r, k) => (k % 2 ? 'T' : 'T'), { tilt: 0.28 }); if (!M.low) { ring(M, 1.297, 0.0885, 0.018, 0xfff4dd, { tilt: 0.28 }); }
  M.tube([[0.012, 1.262, -0.108], [0.03, 1.215, -0.142], [0.036, 1.165, -0.148]], [0.02, 0.026, 0.032], { col: 'T', flat2: 0.35, up: [0, 0, 1], w: 'chest' }); M.tube([[-0.006, 1.262, -0.108], [-0.022, 1.225, -0.139], [-0.034, 1.185, -0.144]], [0.02, 0.024, 0.028], { col: 'T', flat2: 0.35, up: [0, 0, 1], w: 'chest' });
  // the tea stand on the back
  teaStand(M, P);
}

export const GOAL = { skin: 0xe9b287, hair: 0x2b1d1a };
export function goalFace(M) {
  const { skin, hair } = GOAL, H = headProf({ jaw: -0.03 });
  neck(M, skin, 0.052); skull(M, H, { skin, blush: 0.8 }); face(M, H, { skin, iris: 0x6b4222, lid: 36, brow: { col: hair, thick: 0.0098, tilt: -0.05, y: 0.246 }, nose: 0.92, mouth: 'grin', mw: 0.047 });
  // curls below the cap
  overHead(M, H, [[0, 0.275], [50, 0.262], [66, 0.2], [80, 0.15], [92, 0.17], [102, 0.215], [116, 0.13], [150, 0.06], [180, 0.045]], { hi: () => HEAD + 0.292, rows: 5, off: (t, h) => 0.003 + 0.02 * sm(0, 0.3, t) + 0.006 * Math.sin(h * 9) * Math.sin(t * 14), rim: true, inner: -0.002, col: hair, g: 0.25 });
  if (!M.low) for (const [h, y, r] of [[100, 0.2, 0.023], [122, 0.11, 0.026], [142, 0.085, 0.029], [163, 0.068, 0.03], [180, 0.064, 0.031], [160, 0.125, 0.034]]) for (const [, s] of SIDES) { if (h === 180 && s < 0) continue; const p = H.pt(s * h * D, HEAD + y, 0.013); M.ball(...p, r, r * 0.9, r * 0.85, { col: hair, seg: 7, rows: 5, g: 0.25, w: 'head', part: 'x' }); }
  return H;
}
function goalie(M) {
  const { skin, hair } = GOAL, jer = 0xffc531, navy = 0x2a3160, P = new Prof(torsoRows({ w: 0.97, sh: 1.03 })), H = goalFace(M);
  // cap
  const c = [[0, 0.262], [60, 0.25], [90, 0.23], [180, 0.19]]; overHead(M, H, c, { rows: 7, seg: 25, off: (t) => 0.023 + 0.016 * Math.sin(Math.min(1, t * 1.15) * Math.PI) + 0.004, rim: true, inner: 0.004, col: (r, k, h) => (r === 0 ? 'T' : Math.cos(h) > 0.55 ? 0xfff6e6 : navy) });
  M.def = { w: 'head', part: 'x' }; M.ball(0, HEAD + 0.386, 0.002, 0.014, 0.008, 0.014, { col: 'T', seg: 8, rows: 5 }); M.grid(5, M.seg(12) + 1, (r, k) => { const u = (k / M.seg(12)) * 2 - 1, h = u * 62 * D, p = H.pt(h, HEAD + 0.265 - 0.008 * u * u, 0.018), q = [0, 1, 1.03, 1, 0][r], e = Math.sqrt(Math.max(0, 1 - u * u)) * 0.105; return [p[0] * (1 + 0.04 * q), p[1] - q * e * 0.28 - (r > 2 ? 0.007 : 0) - (r === 2 ? 0.003 : 0), p[2] - q * e]; }, { col: r => (r >= 2 ? 0x1c2145 : navy) });
  M.spot(H, Math.PI, HEAD + 0.232, 0.042, 0.03, { off: 0.0375, col: hair, seg: 10, w: 'head' }); M.spot(H, Math.PI, HEAD + 0.205, 0.05, 0.008, { off: 0.036, col: 'T', seg: 8, w: 'head' });
  torso(M, P, (r, k, h, t) => (r <= 2 ? navy : Math.abs(Math.sin(h)) > 0.86 && r < 9 ? navy : jer), { x: { seg: 24 } });
  M.shell(P, { ys: [0.875, 0.885, 0.91], rim: true, seg: 22, off: 0.014, col: jer, inner: 0.002 }); M.def = W;
  for (const b of [0, 1]) { if (b) { decal(M, P, -0.013, 0.021, 0.965, 1.165, navy, 1); decal(M, P, -0.045, 0.053, 0.955, 0.985, navy, 1, 0.0072); M.tube([[-0.006, 1.155, P.back(0, 1.155) + 0.004], [-0.044, 1.118, P.back(0.04, 1.118) + 0.004]], 0.013, { flat2: 0.35, up: [0, 0, 1], col: navy, seg: 5 }); } else { M.spot(P, 26 * D, 1.135, 0.027, 0.03, { col: 'T', off: 0.007 }); decal(M, P, -0.095, 0.02, 1.02, 1.045, 'T', false, 0.006); } }
  ring(M, 1.284, 0.076, 0.044, 'T', { tilt: 0.24 });
  arms(M, { skin, cloth: jer, sleeve: 0.4, cuff: 'T', loose: 1.25, stripe: navy, glove: { col: 0xfdfbf4, s: 1.24, tips: 'T', cuff: navy, pad: 0x39c06b } });
  for (const [S, s] of SIDES) M.ball(s * (SH[0] + 0.004), SH[1] - 0.235, 0.032, 0.036, 0.048, 0.022, { col: navy, w: 'fore' + S, limb: true, seg: 8, rows: 6 });
  legs(M, { cloth: navy, skin, to: 0.53, flare: 1.75, cuff: 'T', sock: 0xfff6e6, sockTo: 0.375, fold: 0.6 }); shoes(M, { col: 0xf2553d, sole: 0xffffff, toe: 0xffffff, accent: 0xffffff, high: 0.105, tread: navy });
}

export const BIBI = { skin: 0xecbd98 };
export function bibiFace(M, { glasses = 1, silver = 1 } = {}) {
  const { skin } = BIBI, H = headProf({ wide: 1.05, jaw: 0.12, chin: -0.02 });
  neck(M, skin, 0.054); skull(M, H, { skin, blush: 1.15, ears: 0 }); face(M, H, { skin, iris: 0x5b3a22, lid: 26, brow: { col: 0xb9aeb0, thick: 0.0095, tilt: 0.05, y: 0.243 }, nose: 1.05, mouth: 'grin', lip: 0xcf6468, mw: 0.047, my: 0.07 });
  M.def = { w: 'head', part: 'x' };
  // round glasses, low on the nose
  if (glasses) { for (const [, s] of SIDES) { const pts = []; for (let i = 0; i <= 14; i++) { const h = (i / 14) * 6.283; pts.push([s * 0.06 + Math.cos(h) * 0.044, HEAD + 0.18 + Math.sin(h) * 0.042, -0.153 + Math.abs(Math.cos(h) * 0.5 + s * 0.5) * (Math.cos(h) * s > 0 ? 0.016 : 0)]); } M.tube(pts, 0.0042, { col: 0xe9b13c, g: 0.9, seg: 5, open: true, up: [0, 0, 1] }); M.tube([[s * 0.102, HEAD + 0.185, -0.14], [s * 0.15, HEAD + 0.19, -0.06]], 0.0035, { col: 0xe9b13c, g: 0.9, seg: 4 }); } M.tube([[-0.017, HEAD + 0.186, -0.153], [0, HEAD + 0.192, -0.158], [0.017, HEAD + 0.186, -0.153]], 0.004, { col: 0xe9b13c, g: 0.9, seg: 5 }); }
  // silver hair at the front, then the scarf
  if (silver) overHead(M, H, [[0, 0.292], [30, 0.272], [55, 0.225], [70, 0.18], [100, 0.18]], { rows: 4, off: t => 0.012 * sm(0, 0.3, t) + 0.001, rim: true, col: 0xd9d3d6, g: 0.4 });
  return H;
}
function bibi(M) {
  const { skin } = BIBI, dress = 0x1c8f8a, dk = 0x14706f, rose = 0xe8437a, cream = 0xffeccb, sun = 0xffb02e, P = new Prof(torsoRows({ w: 1.07, belly: 0.035, bust: 0.026, hip: 1.1 })), H = bibiFace(M);
  const pat = (r, k) => ((k + (r % 2) * 2) % 4 === 0 && r > 0 ? sun : (k + (r % 2) * 2) % 4 === 2 && r % 2 === 0 && r > 0 ? 0xffd9e4 : rose), line = [[0, 0.312], [28, 0.297], [50, 0.25], [66, 0.18], [78, 0.1], [92, 0.03], [120, 0.0], [180, 0.0]];
  overHead(M, H, line, { rows: 8, seg: 25, off: (t, h) => 0.023 + 0.01 * Math.sin(Math.min(1, t * 1.3) * Math.PI) + 0.004 * Math.sin(h * 7 + t * 4) * (1 - t) + (Math.cos(h) < -0.2 ? 0.014 * (1 - t) : 0), rim: true, inner: 0.002, col: (r, k, h) => (r === 0 && Math.cos(h) > -0.2 ? cream : pat(r, k)) });
  const wd = (x, y) => [['chest', 1 - sm(1.22, 1.38, y) + 1e-4], ['head', sm(1.24, 1.4, y) + 1e-4]], N = new Prof([[1.17, 0.205, 0.15, 0.165], [1.21, 0.2, 0.148, 0.165], [1.25, 0.165, 0.132, 0.155], [1.3, 0.132, 0.118, 0.145], [1.35, 0.128, 0.11, 0.15], [1.4, 0.15, 0.1, 0.16], [1.45, 0.16, 0.08, 0.165]], { cz: 0.004 });
  M.def = { w: wd, part: 'torso' }; M.shell(N, { rows: 6, seg: 25, lo: h => 1.195 - 0.02 * Math.cos(h * 2), hi: h => 1.362 + 0.07 * sm(0.75, 0.1, Math.cos(h)), rim: true, inner: -0.01, off: (t, h) => 0.005 * Math.sin(h * 9 + t * 7) * (1 - t * 0.5), col: (r, k) => (r === 0 ? 'T' : pat(r, k)) });
  M.ball(0.004, 1.335, -0.122, 0.034, 0.027, 0.026, { col: rose, seg: 9, rows: 6 }); for (const s of [1, -1]) M.tube([[s * 0.012, 1.325, -0.13], [s * 0.045, 1.27, -0.158], [s * 0.052, 1.2, -0.172]], [0.016, 0.027, 0.034], { col: r => (r >= 2 ? 'T' : rose), flat2: 0.35, up: [0, 0, 1] });
  // the scarf's point on the back
  M.grid(6, 9, (r, k) => { const t = r / 5, u = (k / 8) * 2 - 1, y = 1.235 - 0.235 * t, x = u * 0.19 * (1 - t * 0.93); return [x, y, P.back(x, Math.min(1.2, y)) + 0.032 + 0.006 * Math.sin(u * 8) - 0.02 * Math.abs(u) ** 3]; }, { w: 'chest', face: [0, 0, 1], col: (r, k) => (r === 4 || k === 0 || k === 7 ? 'T' : pat(r, k)) });
  // dress
  torso(M, P, dress, { lo: 0.88 }); const S = new Prof([[0.26, 0.285, 0.262, 0.285], [0.4, 0.262, 0.238, 0.262], [0.55, 0.234, 0.205, 0.228], [0.7, 0.205, 0.172, 0.19], [0.82, 0.178, 0.148, 0.156], [0.9, 0.163, 0.14, 0.135], [0.97, 0.153, 0.14, 0.11]], { n: 2.1 });
  M.def = { w: skirtW, part: 'x' }; M.shell(S, { ys: [0.26, 0.285, 0.315, 0.36, 0.385, 0.46, 0.55, 0.64, 0.74, 0.84, 0.92, 0.97], seg: M.low ? 26 : M.dens < 0.75 ? 24 : 25, rim: true, inner: 0, lining: dk, off: (t, h, y) => 0.013 * Math.sin(h * 9) * sm(0.92, 0.3, y), col: (r, k) => (r === 0 ? 'T' : r === 1 ? cream : r === 2 ? (k % 2 ? rose : sun) : r === 3 ? cream : r < 9 && (k + r * 2) % 4 === 0 && r % 2 ? 0xffc85a : r < 9 && (k + r * 2) % 4 === 2 && r % 2 === 0 ? 0x7fe0d2 : dress) });
  M.def = W; // knitted vest
  M.shell(P, { seg: 22, rows: 7, a0: 24 * D, a1: 336 * D, lo: 0.86, hi: h => 1.255 - 0.08 * sm(0.5, 0.9, Math.cos(h)), rim: true, off: (t, h) => 0.016 + 0.0035 * Math.sin(h * 22), inner: 0.002, col: (r, k) => (r === 0 || k === 0 || k === M.seg(22) - 1 ? 0xb8483f : r % 2 ? 0xf08a3c : 0xe87a33) });
  arms(M, { skin, cloth: dress, sleeve: 0.405, cuff: cream, cuffW: 0.026, loose: 1.45, r: 1.05, handS: 1.08 }); M.def = { w: 'foreR', limb: true }; for (const d of [0.424, 0.437]) M.lathe([[0.034, -0.005], [0.041, -0.005], [0.041, 0.005], [0.034, 0.005]], { col: 0xffc531, g: 0.9, seg: 11, m: T(SH[0], SH[1] - d, 0) });
  legs(M, { cloth: 0x4b3a6b, r: 0.95, fold: 0.5 }); shoes(M, { col: 0xffffff, sole: 0xff7fb0, accent: rose, toe: 0xffe1ec, lace: rose, high: 0.112, tread: 0xffb02e });
}

export const BAKE = { skin: 0xf0be98, hair: 0x4a2d20 };
export function bakeFace(M) {
  const { skin, hair } = BAKE, wh = 0xfffaf0, H = headProf({ wide: 1.05, jaw: 0.14 });
  neck(M, skin, 0.062); skull(M, H, { skin, blush: 1.0, stubble: 0.35 }); face(M, H, { skin, iris: 0x3f5a34, brow: { col: hair, thick: 0.0125, y: 0.247, tilt: -0.02 }, nose: 1.22, mouth: 'grin', mw: 0.045, my: 0.07 });
  M.def = { w: 'head', part: 'head' }; M.spot(H, 38 * D, HEAD + 0.118, 0.022, 0.014, { col: wh, edge: flour, seg: 11, off: 0.002 }); M.spot(H, -14 * D, HEAD + 0.275, 0.014, 0.008, { col: wh, edge: flour, seg: 9, off: 0.002 });
  // short beard
  M.shell(H, { seg: 18, rows: 5, a0: -98 * D, a1: 98 * D, lo: h => H.rows[0][0] + 0.002, hi: h => HEAD + tab([[0, 0.028], [14, 0.032], [30, 0.066], [50, 0.09], [70, 0.105], [84, 0.17], [98, 0.19]], Math.abs(h / D)), off: (t, h) => 0.003 + 0.012 * Math.sin(Math.min(1, t * 1.4 + 0.25) * Math.PI) * 0.9 + 0.002 * Math.sin(h * 14), rim: true, inner: -0.003, col: hair, w: 'head', part: 'head' });
  for (const [, s] of SIDES) M.tube([[0, 0.102, 0.009], [0.028, 0.101, 0.011], [0.054, 0.085, 0.007], [0.062, 0.062, 0.003]].map(([x, y, o]) => [s * x, HEAD + y, H.z(x, HEAD + y) - o]), [0.0105, 0.0125, 0.0105, 0.005], { col: hair, seg: 6, up: [0, 0, 1] });
  overHead(M, H, [[0, 0.28], [55, 0.25], [70, 0.19], [84, 0.15], [97, 0.15], [106, 0.2], [120, 0.12], [180, 0.07]], { rows: 6, off: (t, h) => 0.008 + 0.012 * sm(0, 0.4, t) + 0.002 * Math.sin(h * 12), rim: true, inner: -0.002, col: hair });
  return H;
}
export const loaf = (M, m, w, crust = 0xe09a45) => { M.grid(7, M.seg(10), (r, k) => { const t = r / 6, q = Math.pow(Math.sin(t * Math.PI), 0.9), h = (k / M.seg(10)) * 6.283, y = (t - 0.5) * 0.27; return [0.062 * q * Math.sin(h), y, 0.036 * q * Math.cos(h) * (1 + 0.1 * Math.cos(h))]; }, { wrap: true, m, w, limb: true, g: 0.35, tint: () => [1, 1, 1], col: (r) => (r === 0 || r === 5 ? 0xb96a28 : crust) }); if (!M.low) for (const y of [-0.045, 0, 0.045]) M.tube([[-0.026, y - 0.014, 0.036], [0.026, y + 0.014, 0.036]], [0.006, 0.006], { m, w, limb: true, col: 0xffdf9e, flat2: 0.5, up: [0, 0, 1], seg: 5 }); };
function baker(M) {
  const { skin } = BAKE, wh = 0xfffaf0, ap = 0xd9743f, P = new Prof(torsoRows({ w: 1.12, belly: 0.05, sh: 1.0 }));
  bakeFace(M);
  M.def = { w: 'head', part: 'x' }; // puffed hat
  const hm = T(0, HEAD + 0.262, 0.008, 0.1, 0, 0.05, [1.03, 1, 1]), hs = M.low ? 26 : 30; M.lathe([[0.15, 0.0], [0.166, 0], [0.168, 0.012], [0.166, 0.062]], { m: hm, col: ['T', 'T', wh], seg: 24 }); M.grid(8, M.seg(hs), (r, k) => { const [q, y] = [[0.158, 0.06], [0.196, 0.085], [0.212, 0.118], [0.2, 0.15], [0.158, 0.172], [0.1, 0.182], [0.04, 0.176], [0.001, 0.174]][r], h = (k / M.seg(hs)) * 6.283, f = 1 + (M.low || r > 5 || M.seg(hs) % 2 ? 0 : 0.03 * (k % 2 ? 1 : -1)); return [q * f * Math.sin(h), y, q * f * Math.cos(h)]; }, { wrap: true, m: hm, col: wh });
  torso(M, P, r => (r <= 2 ? 0x6d7f9e : wh), { x: { seg: 22 } }); ring(M, 1.29, 0.094, 0.062, 'T', { tilt: 0.28 }); M.tube([[0.01, 1.255, -0.115], [0.034, 1.2, -0.155]], [0.02, 0.032], { col: 'T', flat2: 0.35, up: [0, 0, 1], w: 'chest' }); M.tube([[-0.01, 1.255, -0.115], [-0.03, 1.215, -0.15]], [0.02, 0.03], { col: 'T', flat2: 0.35, up: [0, 0, 1], w: 'chest' });
  // apron: bib on the chest, skirt over the thighs
  const A = new Prof([[0.44, 0.215, 0.19, 0.19], [0.6, 0.2, 0.178, 0.18], [0.75, 0.186, 0.168, 0.16], [0.85, 0.182, 0.172, 0.15], [0.93, 0.18, 0.176, 0.13], [1.0, 0.176, 0.166, 0.125]]);
  M.def = { w: skirtW, part: 'x' }; M.shell(A, { rows: 7, seg: 16, a0: -74 * D, a1: 74 * D, lo: h => 0.45 + 0.05 * sm(0.4, -0.2, Math.cos(h)), hi: 0.935, rim: true, inner: 0.004, lining: 0xb95a2c, off: (t, h) => 0.012 + 0.007 * Math.sin(h * 7) * (1 - t), col: r => (r === 0 ? 0xffe3b5 : ap) });
  M.def = W; M.shell(P, { rows: 5, seg: 10, a0: -50 * D, a1: 50 * D, lo: 0.92, hi: 1.175, rim: true, off: 0.012, inner: 0.003, col: r => (r === 3 ? 0xffe3b5 : ap) }); M.shell(P, { ys: [0.915, 0.925, 0.945, 0.955], rim: true, seg: 22, off: 0.031, inner: 0.006, col: 0xb95a2c });
  M.shell(new Prof(P.rows), { ys: [0.985, 1.0, 1.06, 1.065], rim: true, seg: 9, a0: -24 * D, a1: 24 * D, off: 0.02, inner: 0.01, col: r => (r >= 1 && r < 3 ? 0xe88a52 : 0xffe3b5) });
  for (const [, s] of SIDES) strap(M, cross(P, s, 0.1, 1.165, 0.095, -0.085, 0.94), 0.017, 0xb95a2c);
  // bow and samoon at the back
  const bz = P.back(0, 0.935) + 0.03; for (const [, s] of SIDES) { M.tube([[0, 0.937, bz], [s * 0.035, 0.96, bz + 0.012], [s * 0.066, 0.952, bz + 0.006], [s * 0.06, 0.925, bz + 0.004], [s * 0.01, 0.93, bz]], [0.01, 0.016, 0.017, 0.016, 0.009], { col: 0xb95a2c, flat2: 0.4, up: [0, 0, 1] }); M.tube([[s * 0.008, 0.93, bz], [s * 0.025, 0.87, bz + 0.012], [s * 0.036, 0.8, bz + 0.012]], [0.008, 0.015, 0.018], { col: 0xb95a2c, flat2: 0.35, up: [0, 0, 1], w: 'hips' }); } M.ball(0, 0.937, bz + 0.004, 0.017, 0.016, 0.014, { col: 0xb95a2c, seg: 7, rows: 5 });
  loaf(M, T(0.1, 1.0, P.back(0.1, 0.96) + 0.05, 0.1, 0.25, -0.35), 'prop'); loaf(M, T(0.148, 0.985, P.back(0.14, 0.96) + 0.035, 0.1, 0.7, -0.62), 'prop');
  arms(M, { skin, cloth: wh, sleeve: 0.235, cuff: wh, cuffW: 0.04, loose: 1.35, r: 1.13, handS: 1.16 }); legs(M, { cloth: 0x6d7f9e, flare: 1.15, r: 1.08 }); shoes(M, { col: 0x34406e, sole: 0xfff6e6, high: 0.115, toe: 0x34406e, lace: 0xfff6e6 });
  M.def = { w: skirtW, part: 'x' }; M.spot(A, 22 * D, 0.7, 0.045, 0.034, { col: 0xfff3dd, edge: flour, off: 0.021, seg: 12 }); M.spot(A, -34 * D, 0.6, 0.026, 0.022, { col: 0xfff3dd, edge: flour, off: 0.023, seg: 10 });
}

export const MECH = { skin: 0xe0a880, hair: 0x3b211c };
export function mechFace(M, { skin, hair, iris = 0x7a4a20, smudge = 0x6b4a40, bare } = MECH) {
  const H = headProf({ jaw: -0.07, chin: 0.0, wide: 0.99 });
  neck(M, skin, 0.047); skull(M, H, { skin, blush: 0.8 }); face(M, H, { skin, iris, lash: 0x1c1012, lashes: 1, lid: 34, brow: { col: hair, thick: 0.0082, tilt: 0.03, y: 0.25, arch: 0.014 }, nose: 0.82, mouth: 'grin', mw: 0.043, lip: 0xc95a58 });
  M.def = { w: 'head', part: 'head' }; M.spot(H, 40 * D, HEAD + 0.122, 0.024, 0.0085, { col: smudge, edge: flour, off: 0.002, seg: 11 }); M.spot(H, -30 * D, HEAD + 0.288, 0.016, 0.007, { col: smudge, edge: flour, off: 0.002 });
  if (bare) return H;
  overHead(M, H, [[0, 0.3], [18, 0.292], [40, 0.262], [60, 0.215], [74, 0.13], [84, 0.08], [94, 0.15], [106, 0.205], [122, 0.14], [150, 0.085], [180, 0.075]], { rows: 8, seg: 23, off: (t, h) => 0.004 + 0.02 * sm(0, 0.35, t) + 0.0035 * Math.sin(h * 13), rim: true, inner: -0.002, col: hair, g: 0.5 });
  M.tube([[-0.02, 0.33, 0.028], [-0.06, 0.3, 0.018], [-0.095, 0.25, 0.012], [-0.118, 0.185, 0.008]].map(([x, y, o]) => [x, HEAD + y, H.z(x, HEAD + y) - o]), [0.012, 0.021, 0.018, 0.003], { col: hair, g: 0.5, seg: 6, up: [0, 0, 1], flat2: 0.6 });
  return H;
}
export function mechTail(M, hair = MECH.hair, tie = 0xffb84a) {
  M.def = { w: 'tail', limb: true }; M.tube([[0, 0.3, 0.12], [0, 0.345, 0.185], [0.004, 0.33, 0.245], [0.008, 0.25, 0.285], [0.004, 0.14, 0.285], [0, 0.04, 0.262], [0, -0.03, 0.275]].map(p => [p[0], HEAD + p[1], p[2]]), [0.026, 0.04, 0.054, 0.062, 0.056, 0.036, 0.003], { col: hair, g: 0.5, seg: 9 }); M.ball(0, HEAD + 0.335, 0.165, 0.036, 0.034, 0.02, { col: tie, seg: 9, rows: 5, rot: [-0.5, 0, 0] });
}
export function wrench(M, steel = 0xc6d0de, grip = 0xf2553d, gl = 0.8) {
  // the big wrench across the back
  const w = T(-0.005, 1.07, 0.178, 0.0, 0, -0.66), o = { w: 'prop', limb: true, m: w, g: gl, seg: 10 }, me = steel; M.tube([[0, -0.2, 0], [0, 0, 0], [0, 0.19, 0]], [0.022, 0.018, 0.024], { ...o, col: r => me, flat2: 0.6, up: [0, 0, 1] }); M.tube([[0, -0.13, 0], [0, 0.03, 0]], 0.0235, { ...o, col: grip, flat2: 0.72, up: [0, 0, 1], g: 0.4 });
  for (const [y, r, op, dir] of [[0.235, 0.05, 48, 1], [-0.235, 0.042, 0, -1]]) { const pts = [], n = 10; for (let i = 0; i <= n; i++) { const h = (90 + op + ((360 - 2 * op) * i) / n) * D; pts.push([Math.cos(h) * r, y + dir * Math.sin(h) * r, 0]); } M.tube(pts, 0.019, { ...o, col: me, flat2: 0.9, up: [0, 0, 1], seg: 7 }); }
}
function mechanic(M) {
  const { skin } = MECH, den = 0x2f6fc4, dk = 0x24539a, st = 0xffb84a, tee = 0xfff1d6, P = new Prof(torsoRows({ w: 0.93, bust: 0.02, hip: 1.1, sh: 0.95 })), H = mechFace(M);
  // bandana band with a knot, ponytail
  M.shell(H, { ys: [0, 1, 2, 3].map(i => HEAD + 0.262 + i * 0.013), seg: 24, rim: true, inner: 0.01, off: (t, h) => 0.029 + (t > 0.1 && t < 0.9 ? 0.004 : 0), col: 'T' }); for (const s of [1, -1]) M.tube([[0.0, HEAD + 0.28, 0.175], [s * 0.035, HEAD + 0.262, 0.2], [s * 0.052, HEAD + 0.215, 0.205]], [0.012, 0.019, 0.022], { col: 'T', flat2: 0.35, up: [0, 0, 1] });
  mechTail(M);
  torso(M, P, (r) => (r < 5 ? den : tee)); M.def = W;
  M.shell(P, { ys: [0.945, 0.955, 0.985, 0.995], rim: true, seg: 22, off: 0.014, col: r => (r === 1 ? dk : st), inner: 0.004 });
  M.shell(P, { rows: 5, seg: 12, a0: -52 * D, a1: 52 * D, lo: 0.985, hi: h => 1.172, rim: true, off: 0.013, inner: 0.003, col: (r, k) => (r === 3 ? st : den) }); M.shell(P, { rows: 4, seg: 12, a0: 122 * D, a1: 238 * D, lo: 0.985, hi: h => 1.115 - 0.05 * Math.abs(h - Math.PI), rim: true, off: 0.013, inner: 0.003, col: r => (r === 2 ? st : den) });
  M.shell(P, { ys: [1.03, 1.04, 1.105, 1.115], rim: true, seg: 8, a0: -25 * D, a1: 25 * D, off: 0.022, inner: 0.01, col: r => (r === 2 ? st : dk) }); M.tube([[0.028, 1.09, P.z(0.028, 1.1) - 0.024], [0.03, 1.15, P.z(0.03, 1.15) - 0.024]], 0.008, { col: 0xf2553d, g: 0.6, seg: 6 });
  for (const [, s] of SIDES) { strap(M, cross(P, s, 0.092, 1.155, 0.095, -0.055, 1.05, 0.015), 0.0185, den); M.ball(s * 0.092, 1.15, P.z(0.092, 1.15) - 0.024, 0.017, 0.019, 0.007, { col: 0xffd468, g: 0.9, n: 3, seg: 8, rows: 5 }); }
  const Q = new Prof(torsoRows({ w: 0.93, hip: 1.1 })); for (const [, s] of SIDES) { decal(M, Q, s * 0.03, s * 0.115, 0.79, 0.865, dk, 1, 0.012, { w: 'hips' }); decal(M, Q, s * 0.028, s * 0.117, 0.86, 0.873, st, 1, 0.0135, { w: 'hips' }); } M.tube([[0.07, 0.875, 0.135], [0.075, 0.82, 0.155], [0.068, 0.74, 0.158]], [0.024, 0.026, 0.034], { col: 0xe2483d, flat2: 0.35, up: [0, 0, 1], w: 'hips' });
  arms(M, { skin, cloth: tee, sleeve: 0.15, cuff: st, cuffW: 0.02, loose: 1.45, r: 0.93, handS: 1.08, band: null }); M.def = { w: 'armL', limb: true }; M.lathe([[0.05, -0.018], [0.058, -0.018], [0.06, 0], [0.058, 0.018], [0.05, 0.018]], { col: 'T', seg: 12, m: T(-SH[0], SH[1] - 0.175, 0) });
  for (const [S, s] of SIDES) { M.lathe([[0.038, -0.012], [0.045, -0.012], [0.044, 0.02], [0.038, 0.02]], { col: s > 0 ? 0x5b3a2a : 'T', w: 'fore' + S, limb: true, seg: 11, m: T(s * SH[0], SH[1] - 0.405, 0) }); M.ball(s * (SH[0] + 0.036), SH[1] - 0.3, -0.012, 0.007, 0.03, 0.017, { col: 0x6b4a40, w: 'fore' + S, limb: true, seg: 7, rows: 5 }); }
  legs(M, { cloth: den, flare: 1.18, r: 0.97, cuff: 0x9cc4f2, knee: dk, to: 0.135 }); M.def = { part: 'x' }; shoes(M, { col: 0xb8743a, sole: 0x5b3a2a, toe: 0x9a5c2c, lace: 0xffe3b5, high: 0.165 });
  wrench(M);
}

export const GAME = { skin: 0xf3c6a2, hair: 0x241a22 };
export function gameFace(M, { skin, hair, tufts = 1, tip = hair } = GAME) {
  const H = headProf({ jaw: -0.05 });
  neck(M, skin, 0.05); skull(M, H, { skin, blush: 0.9, ears: 0 }); face(M, H, { skin, iris: 0x3f6a4a, lid: 22, brow: { col: hair, thick: 0.0095, tilt: 0.0, y: 0.243, arch: 0.008 }, nose: 0.88, mouth: 'smirk', mw: 0.05 });
  M.def = { w: 'head', part: 'head' };
  overHead(M, H, [[0, 0.285], [50, 0.255], [68, 0.19], [84, 0.11], [100, 0.11], [130, 0.07], [180, 0.04]], { rows: 7, seg: 22, off: (t, h) => 0.005 + 0.028 * sm(0, 0.35, t) + 0.006 * Math.sin(h * 8 + t * 6), rim: true, inner: -0.002, col: hair, g: 0.45 });
  const tuft = (x0, y0, x1, y1, o0, o1, r) => M.tube([[x0, HEAD + y0, H.z(Math.min(0.14, Math.max(-0.14, x0)), HEAD + y0) - o0], [(x0 + x1) / 2 + 0.006, HEAD + (y0 + y1) / 2 + 0.006, H.z((x0 + x1) / 2, HEAD + (y0 + y1) / 2) - (o0 + o1) / 2 - 0.013], [x1, HEAD + y1, H.z(x1, HEAD + y1) - o1]], [r * 0.7, r, 0.002], { col: r => (r >= 2 ? tip : hair), g: 0.45, seg: 6, flat2: 0.6, up: [0, 0, 1] });
  tuft(0.03, 0.335, -0.03, 0.235, 0.02, 0.01, 0.026); tuft(-0.02, 0.33, -0.088, 0.225, 0.02, 0.01, 0.026); tuft(0.06, 0.32, 0.03, 0.243, 0.018, 0.008, 0.023); tuft(0.09, 0.3, 0.098, 0.215, 0.015, 0.008, 0.021);
  if (!M.low) for (const [h, y, l, r] of [[180, 0.08, 0.05, 0.03], [150, 0.09, 0.05, 0.028], [-150, 0.09, 0.05, 0.028], [165, 0.2, 0.035, 0.03], [-160, 0.22, 0.04, 0.03], [128, 0.13, 0.04, 0.026], [-128, 0.13, 0.04, 0.026]]) { const p = H.pt(h * D, HEAD + y, 0.018), q = H.pt(h * D, HEAD + y - l, 0.036), z = H.pt(h * D, HEAD + y - l * 1.9, 0.046); M.tube([p, q, z], [r * 0.8, r * 0.75, 0.002], { col: r => (r >= 2 ? tip : hair), g: 0.45, seg: 6, flat2: 0.6 }); }
  if (tufts) M.tube([[0.0, HEAD + 0.37, 0.0], [0.025, HEAD + 0.41, 0.012], [0.055, HEAD + 0.425, 0.0]], [0.028, 0.018, 0.002], { col: hair, g: 0.45, seg: 6 });
  return H;
}
export function headset(M, { shell = 0xf7f7fb, pad = 0x3c3f58 } = {}) {
  // headphones
  M.def = { w: 'head', part: 'x' }; const band = []; for (let i = 0; i <= 12; i++) { const h = (-12 + (204 * i) / 12) * D; band.push([Math.cos(h) * 0.192, HEAD + 0.2 + Math.sin(h) * 0.208, 0.018]); } M.tube(band, 0.02, { col: shell, g: 0.55, seg: 8, flat2: 0.55, up: [0, 0, 1] }); M.tube(band.slice(3, 10).map(p => [p[0] * 0.965, HEAD + 0.2 + (p[1] - HEAD - 0.2) * 0.965, p[2]]), 0.021, { col: pad, seg: 6, flat2: 0.5, up: [0, 0, 1] });
  for (const [, s] of SIDES) { const m = T(s * 0.158, HEAD + 0.168, 0.012, 0, 0, -s * Math.PI / 2, [1.0, 1, 0.92]); M.lathe([[0.0, -0.006], [0.056, -0.006], [0.066, 0.008], [0.06, 0.026], [0.062, 0.03], [0.06, 0.048], [0.044, 0.058], [0.04, 0.054], [0.03, 0.056], [0, 0.058]], { m, seg: 16, col: [pad, pad, pad, shell, shell, shell, 'T', 'T', 'T'], g: r => (r >= 6 ? 1.8 : 0.5) }); }
  M.tube([[-0.2, HEAD + 0.14, -0.03], [-0.17, HEAD + 0.075, -0.1], [-0.095, HEAD + 0.05, -0.15]], [0.006, 0.0055, 0.0055], { col: pad, seg: 5 }); M.ball(-0.085, HEAD + 0.05, -0.156, 0.016, 0.011, 0.011, { col: 0x24263a, seg: 7, rows: 5 });
}
function gamer(M) {
  const { skin } = GAME, hood = 0x7a5cff, dk = 0x5a3fd0, lite = 0xa993ff, pack = 0x2a3160, P = new Prof(torsoRows({ w: 1.02, sh: 0.97 }).map(([y, x, f, b]) => [y, x + 0.012, f + 0.012, b + 0.01]));
  gameFace(M); headset(M);
  torso(M, P, r => (r <= 1 ? 0x4a4d66 : hood), { fold: 1.5, x: { seg: 22 } }); M.def = W; M.shell(P, { ys: [0.825, 0.84, 0.885, 0.895], rim: true, seg: 22, off: (t, h) => 0.018 + 0.002 * Math.sin(h * 24), inner: 0.0, col: dk }); M.shell(P, { rows: 4, seg: 10, a0: -46 * D, a1: 46 * D, lo: 0.915, hi: h => 1.025 - 0.055 * Math.pow(Math.abs(h) / (46 * D), 2), rim: true, off: 0.017, inner: 0.004, col: r => (r === 2 ? lite : dk) });
  M.shell(P, { ys: [1.055, 1.065, 1.11, 1.12], rim: true, seg: 22, off: 0.006, inner: 0.0, col: r => (r === 1 ? 0xffffff : lite) }); if (!M.low) { const y = 1.088, z = P.z(0, y) - 0.012; }
  // hood lying on the shoulders
  M.def = { w: 'chest', part: 'torso' }; M.grid(7, M.seg(20), (r, k) => { const h = (k / M.seg(20)) * 6.283, f = (r / 6) * 6.283, b = sm(0.3, -0.8, Math.cos(h)), q = 0.026 + 0.026 * b, R = 0.082 + 0.035 * b; const e = R + q * Math.cos(f); return [e * 1.15 * Math.sin(h), 1.272 + 0.022 * b - 0.03 * (1 - b) + q * 1.25 * Math.sin(f), -e * Math.cos(h) * (Math.cos(h) > 0 ? 1.12 : 1.05) + 0.008]; }, { wrap: true, col: r => (r < 3 ? hood : dk) });
  for (const [, s] of SIDES) { M.tube([[s * 0.03, 1.235, -0.125], [s * 0.034, 1.18, -0.152], [s * 0.032, 1.125, -0.158]], 0.005, { col: 0xffffff, seg: 5 }); M.ball(s * 0.032, 1.118, -0.158, 0.008, 0.012, 0.008, { col: 'T', seg: 6, rows: 5 }); }
  // backpack
  M.def = { w: 'prop', limb: true }; const bz = 0.215; M.ball(0, 1.055, bz, 0.142, 0.185, 0.085, { n: 3.6, col: pack, seg: 14, rows: 9 }); M.ball(0, 0.965, bz + 0.075, 0.108, 0.075, 0.034, { n: 3.6, col: 0x3d4788, seg: 12, rows: 7 }); M.tube([[-0.1, 1.012, bz + 0.108], [0, 1.017, bz + 0.112], [0.1, 1.012, bz + 0.108]], 0.0065, { col: 'T', seg: 5 }); M.tube([[-0.035, 1.232, bz], [-0.03, 1.265, bz], [0.03, 1.265, bz], [0.035, 1.232, bz]], 0.0095, { col: 'T', seg: 6 });
  M.tube([[-0.141, 0.95, bz + 0.012], [-0.146, 1.06, bz + 0.012], [-0.128, 1.19, bz + 0.012], [-0.06, 1.243, bz + 0.012], [0.06, 1.243, bz + 0.012], [0.128, 1.19, bz + 0.012], [0.146, 1.06, bz + 0.012], [0.141, 0.95, bz + 0.012]], 0.0085, { col: 'T', seg: 5, up: [0, 0, 1] });
  // a game pad drawn on the pack
  const pz = bz + 0.086; M.ball(0, 1.128, pz, 0.066, 0.034, 0.012, { n: 2.6, col: 0xffffff, seg: 12, rows: 6 }); for (const [, s] of SIDES) M.ball(s * 0.052, 1.108, pz, 0.024, 0.036, 0.012, { col: 0xffffff, seg: 8, rows: 6, rot: [0, 0, s * 0.4] }); if (!M.low) { M.ball(-0.036, 1.13, pz + 0.01, 0.017, 0.0058, 0.005, { n: 4, col: pack, seg: 8, rows: 4 }); M.ball(-0.036, 1.13, pz + 0.01, 0.0058, 0.017, 0.005, { n: 4, col: pack, seg: 8, rows: 4 }); for (const [x, y, c] of [[0.036, 1.146, 0xffc531], [0.036, 1.114, 0x39c06b], [0.021, 1.13, 0x2d7ff9], [0.051, 1.13, 0xff5a4d]]) M.ball(x, y, pz + 0.01, 0.0075, 0.0075, 0.005, { col: c, g: 0.6, seg: 7, rows: 4 }); }
  for (const [, s] of SIDES) strap(M, over(P, s, 0.135, 0.108, 0.12, 0.96, 0.016), 0.021, 0x3d4788);
  arms(M, { skin, cloth: hood, sleeve: 0.425, cuff: dk, cuffW: 0.038, loose: 1.65, r: 1.0 }); legs(M, { cloth: 0x4a4d66, flare: 1.35, r: 1.02, side: lite, to: 0.115, cuff: 0x3a3c54 }); shoes(M, { col: 0xffffff, sole: 0xffffff, toe: 0xdfe5ff, accent: 'T', high: 0.15, lace: 0x3c3f58, tread: 0x27d3e6 });
}
export const PEOPLE = [chaichi, goalie, bibi, baker, mechanic, gamer];
