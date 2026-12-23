// Small mesh builder: indexed quads with flat normals and painted colours, gathered per material, then handed to the kit in one go.
import * as THREE from 'three';
import { shade as light } from '../../core/kit.js';
// Like the kit's shade, but shadows of brick and wood go warm red-brown instead of olive.
export const shade = (hex, k) => { if (k >= 0) return light(hex, k); const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255, m = 1 + k, w = r > b ? -k : 0; return (Math.min(255, Math.round(r * (m + w * 0.22))) << 16) | (Math.round(g * (m - w * 0.06)) << 8) | Math.round(b * m); };
const cache = new Map(), lin = h => { let c = cache.get(h); if (!c) { const k = new THREE.Color(h); cache.set(h, c = [k.r, k.g, k.b]); } return c; };
export class Part {
  constructor(low = false) { this.low = low; this.m = {}; this.t = [0, 0, 0, 1, 0]; }
  // run fn in a frame moved to x, y, z and turned by ry (its +z looks along ry)
  at(x, y, z, ry, fn) { const o = this.t, [ox, oy, oz, c, s] = o, a = Math.cos(ry), b = Math.sin(ry); this.t = [ox + x * c + z * s, oy + y, oz - x * s + z * c, c * a - s * b, s * a + c * b]; fn(this); this.t = o; return this; }
  // convex polygon, counter-clockwise seen from outside. col: one colour, or one per corner
  poly(pts, col, mat = 'solid') {
    const b = (this.m[mat] ||= { p: [], n: [], c: [], i: [] }), [ox, oy, oz, c, s] = this.t, k = b.p.length / 3, w = pts.map(([x, y, z]) => [ox + x * c + z * s, oy + y, oz - x * s + z * c]);
    let nx = 0, ny = 0, nz = 0; for (let i = 0; i < w.length; i++) { const p = w[i], q = w[(i + 1) % w.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const l = Math.hypot(nx, ny, nz) || 1; w.forEach((p, i) => { b.p.push(...p); b.n.push(nx / l, ny / l, nz / l); b.c.push(...lin(Array.isArray(col) ? col[i] : col)); });
    for (let i = 1; i < w.length - 1; i++) b.i.push(k, k + i, k + i + 1); return this;
  }
  two(pts, col, mat) { return this.poly(pts, col, mat).poly([...pts].reverse(), Array.isArray(col) ? [...col].reverse() : col, mat); }
  // box with its base at y; faces: which of f(ront +z) b(ack) l(eft -x) r(ight) t(op) u(nder)
  box(x, y, z, w, h, d, col, { bot = col, mat = 'solid', faces = 'fblrt', top = col } = {}) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, g = y + h, c = [bot, bot, col, col];
    if (faces.includes('f')) this.poly([[a, y, f], [b, y, f], [b, g, f], [a, g, f]], c, mat); if (faces.includes('b')) this.poly([[b, y, e], [a, y, e], [a, g, e], [b, g, e]], c, mat);
    if (faces.includes('r')) this.poly([[b, y, f], [b, y, e], [b, g, e], [b, g, f]], c, mat); if (faces.includes('l')) this.poly([[a, y, e], [a, y, f], [a, g, f], [a, g, e]], c, mat);
    if (faces.includes('t')) this.poly([[a, g, f], [b, g, f], [b, g, e], [a, g, e]], top, mat); if (faces.includes('u')) this.poly([[a, y, e], [b, y, e], [b, y, f], [a, y, f]], bot, mat); return this;
  }
  // tapered round thing (r0 below, r1 above)
  cyl(x, y, z, r0, r1, h, n, col, { bot = col, mat = 'solid', cap = true, turn = 0, sy = 1 } = {}) {
    const q = (r, i, yy) => { const a = turn + (i / n) * Math.PI * 2; return [x + Math.sin(a) * r, yy, z + Math.cos(a) * r * sy]; };
    for (let i = 0; i < n; i++) r1 < 0.001 ? this.poly([q(r0, i, y), q(r0, i + 1, y), [x, y + h, z]], [bot, bot, col], mat) : this.poly([q(r0, i, y), q(r0, i + 1, y), q(r1, i + 1, y + h), q(r1, i, y + h)], [bot, bot, col, col], mat);
    if (cap && r1 > 0.001) this.poly(Array.from({ length: n }, (_, i) => q(r1, i, y + h)), col, mat); return this;
  }
  // stack of rings [[r, y], ...] from bottom to top
  lathe(x, y, z, prof, n, col, o = {}) { for (let i = 0; i < prof.length - 1; i++) { const [r0, a] = prof[i], [r1, b] = prof[i + 1]; if (r0 < 0.001) this.cyl(x, y + a, z, 0.002, r1, b - a, n, col, { ...o, cap: false }); else this.cyl(x, y + a, z, r0, r1, b - a, n, typeof o.pick === 'function' ? o.pick(i) : col, { ...o, bot: typeof o.pick === 'function' ? o.pick(i) : col, cap: false }); } return this; }
  build(k, x, y, z, ry, cast = true) { for (const [mat, b] of Object.entries(this.m)) k.add(geo(b), x, y, z, ry, mat, { cast: cast && mat !== 'signs' }); this.m = {}; return this; }
  // everything as one geometry, for scatter
  one() { const a = { p: [], n: [], c: [], i: [] }; for (const b of Object.values(this.m)) { const k = a.p.length / 3; for (const v of b.p) a.p.push(v); for (const v of b.n) a.n.push(v); for (const v of b.c) a.c.push(v); for (const v of b.i) a.i.push(v + k); } return geo(a); }
}
const geo = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); return g; };

// Pointed arch, left spring to right spring: [[x, y], ...]
export const arch = (w, h, rise, low = false) => { const t = low || w < 1.12 ? [1, 0.72, 0] : w < 3.2 ? [1, 0.86, 0.48, 0] : [1, 0.95, 0.78, 0.45, 0], y = v => h - rise + rise * (0.72 * Math.sqrt(1 - v * v) + 0.28 * (1 - v)); return [...t.map(v => [-v * w / 2, y(v)]), ...t.slice(0, -1).reverse().map(v => [v * w / 2, y(v)])]; };
// Flat arched panel facing +z
export const panel = (P, x, y, z, w, h, rise, col, bot = col, mat = 'solid') => { const c = arch(w, h, rise, P.low).reverse(), pts = [[x - w / 2, y, z], [x + w / 2, y, z], ...c.map(p => [x + p[0], y + p[1], z])]; P.poly(pts, pts.map((_, i) => (i < 2 ? bot : col)), mat); };
// Raised arched frame round an opening, standing out by dep
export const ring = (P, x, y, z, w, h, rise, t, dep, col, mat = 'solid', bot = col) => {
  const a = [[-w / 2, 0], ...arch(w, h, rise, P.low), [w / 2, 0]], b = [[-w / 2 - t, 0], ...arch(w + 2 * t, h + t * 1.25, rise + t * 0.6, P.low), [w / 2 + t, 0]], f = z + dep, n = a.length;
  for (let i = 0; i < n - 1; i++) {
    const p = a[i], q = a[i + 1], r = b[i + 1], s = b[i], cc = v => (v[1] < 0.01 ? bot : col);
    P.poly([[x + p[0], y + p[1], f], [x + s[0], y + s[1], f], [x + r[0], y + r[1], f], [x + q[0], y + q[1], f]].reverse(), [cc(q), cc(r), cc(s), cc(p)], mat);
    P.poly([[x + s[0], y + s[1], z], [x + r[0], y + r[1], z], [x + r[0], y + r[1], f], [x + s[0], y + s[1], f]].reverse(), col, mat);
    if (dep > 0.12) P.poly([[x + p[0], y + p[1], f], [x + q[0], y + q[1], f], [x + q[0], y + q[1], z], [x + p[0], y + p[1], z]].reverse(), bot, mat);
  }
};
// Wall from x0 to x1, y0 to y1, thickness t round z, with arched holes [{ x, w, h, rise }] that start at y0
export function archWall(P, x0, x1, y0, y1, z, t, holes, col, { bot = col, mat = 'brick', inner = bot, ends = true, top = true, back = true, spring = 0 } = {}) {
  const f = z + t / 2, b = z - t / 2, rect = (a, c) => { if (c - a < 0.01) return; P.poly([[a, y0, f], [c, y0, f], [c, y1, f], [a, y1, f]], [bot, bot, col, col], mat); if (back) P.poly([[c, y0, b], [a, y0, b], [a, y1, b], [c, y1, b]], [bot, bot, col, col], mat); };
  let x = x0;
  for (const o of holes) {
    rect(x, o.x - o.w / 2); x = o.x + o.w / 2; const c = arch(o.w, o.h, o.rise, P.low).map(p => [o.x + p[0], y0 + spring + p[1]]), all = [[o.x - o.w / 2, y0], ...c, [x, y0]];
    for (let i = 0; i < c.length - 1; i++) { const p = c[i], q = c[i + 1]; P.poly([[p[0], p[1], f], [q[0], q[1], f], [q[0], y1, f], [p[0], y1, f]], col, mat); if (back) P.poly([[q[0], q[1], b], [p[0], p[1], b], [p[0], y1, b], [q[0], y1, b]], col, mat); }
    for (let i = 0; i < all.length - 1; i++) { const p = all[i], q = all[i + 1]; P.poly([[p[0], p[1], b], [q[0], q[1], b], [q[0], q[1], f], [p[0], p[1], f]], inner, mat); }
  }
  rect(x, x1);
  if (ends) { P.poly([[x1, y0, f], [x1, y0, b], [x1, y1, b], [x1, y1, f]], [bot, bot, col, col], mat); P.poly([[x0, y0, b], [x0, y0, f], [x0, y1, f], [x0, y1, b]], [bot, bot, col, col], mat); }
  if (top) P.poly([[x0, y1, f], [x1, y1, f], [x1, y1, b], [x0, y1, b]], col, mat);
}
