// What the skins of all people are made of: pieces of cloth, metal and light, and the drawings on them (see ../cloth.js).
import { Prof, sm } from '../build.js';
import { HEAD, wTorso, overHead, skirtW } from '../body.js';
import * as F from '../people.js';
export const { D, W, torso, belt, decal, buttons, ring, strap, over, cross } = F, TAU = Math.PI * 2, GOLD = 0xf5b93a;
// gloss: 1.2 is metal, 2 shines, 3 breathes
export const METAL = 1.2, LIGHT = 2, PULSE = 3;
// a flat piece on the body: rows [x left, x right, y]
export const patch = (M, P, rows, col, o = {}) => { const c = o.cols || 3, f = o.off ?? 0.02; M.grid(rows.length, c, (r, k) => { const [a, b, y] = rows[r], x = a + ((b - a) * k) / (c - 1); return [x, y, o.back ? P.back(x, y) + f : P.z(x, y) - f]; }, { w: wTorso, part: 'torso', col, face: [0, 0, o.back ? 1 : -1], ...o }); };
// a wide piece that hangs from the hips and follows the legs
export const skirt = (M, rows, o) => { const S = new Prof(rows, { n: o.n || 2.1 }), y0 = rows[0][0], y1 = rows[rows.length - 1][0], nr = o.rows || 7; M.shell(S, { w: skirtW, part: 'x', seg: 22, rim: true, inner: 0, ...(o.ys ? { ys: o.ys } : { lo: o.lo ?? y0, hi: o.hi ?? y1, rows: nr }), off: (t, h, y) => (o.fold ?? 0.009) * Math.sin(h * (o.waves || 8)) * sm(y1, y0, y), ...o }); return S; };
// a cloth that hangs down the back from the shoulders: w(t) half width, z(t, u) distance behind the body
export const cape = (M, { y0 = 1.265, y1 = 0.3, top = 0.17, wide = 0.27, away = 0.05, flow = 0.12, col, inside, pat, rows = 9, cols = 13, hem, ripple = 0.014 }) => { const R = M.low ? 6 : rows, C = M.seg(cols) + 1, f = (r, k, d) => { const t = r / (R - 1), u = (k / (C - 1)) * 2 - 1, y = y0 + (y1 - y0) * t, x = u * (top + (wide - top) * sm(0, 0.8, t)); return [x, y - 0.05 * u * u * (1 - t) * 0 - 0.02 * Math.cos(u * 9) * sm(0.8, 1, t), 0.115 + away * sm(0, 0.18, t) + flow * t * t - 0.055 * u * u * (1 - 0.4 * t) + ripple * Math.cos(u * 10) * sm(0.05, 0.7, t) + d]; }, w = (x, y, z) => (y > 1.05 ? [['chest', 1]] : y > 0.78 ? [['chest', sm(0.8, 1.05, y) + 1e-4], ['hips', 1 - sm(0.8, 1.05, y) + 1e-4]] : skirtW(x, y, 0.4)); for (const d of [0, -0.012]) M.grid(R, C, (r, k) => f(r, k, d), { w, part: 'torso', limb: d < 0, face: [0, 0, d ? -1 : 1], col: (r, k) => (d ? inside ?? col : hem !== undefined && r >= R - 2 ? hem : col), pat: d ? undefined : pat }); };
export const T3 = { flat2: 0.35, up: [0, 0, 1] };
// drawings. at(g, x, y, f): f drawn where it repeats over the edges
export const at = (g, N, x, y, f, a = 0, k = 1) => { for (const X of [-N, 0, N]) for (const Y of [-N, 0, N]) { g.save(); g.translate(x + X, y + Y); g.rotate(a); g.scale(k, k); f(g); g.restore(); } };
export const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }, disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const star = (g, n, a, b) => { poly(g, Array.from({ length: n * 2 }, (_, i) => [Math.sin((i / n) * Math.PI) * (i % 2 ? b : a), -Math.cos((i / n) * Math.PI) * (i % 2 ? b : a)])); };
export const knit = n => (g, N) => { const c = N / n; g.lineWidth = c * 0.3; for (let i = 0; i < n; i++) for (let j = -1; j <= n; j++) { g.beginPath(); g.moveTo((i + 0.14) * c, (j + 0.1) * c); g.lineTo((i + 0.5) * c, (j + 0.72) * c); g.lineTo((i + 0.86) * c, (j + 0.1) * c); g.stroke(); } };
export const stripes = (n, w) => (g, N) => { for (let i = 0; i < n; i++) g.fillRect(((i + 0.5) * N) / n - w / 2, 0, w, N); };
export const lines = (n, w) => (g, N) => { for (let i = 0; i < n; i++) g.fillRect(0, ((i + 0.5) * N) / n - w / 2, N, w); };

export const fullHair = (M, H, hair, line, o = {}) => overHead(M, H, line, { rows: 7, off: (t, h) => 0.006 + 0.02 * sm(0, 0.3, t) + 0.006 * Math.sin(h * 9) * Math.sin(t * 14), rim: true, inner: -0.002, col: hair, g: 0.25, ...o });
export const feather = (M, a, b, r, col, o = {}) => { const m = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * 0.55 + (o.bend ? o.bend[i] : 0)); M.tube([a, m, b], [r * 0.45, r, r * 0.12], { seg: 6, flat2: 0.28, ...o, col }); };
