// Clay for people: every piece is a grid of points with a colour per cell. Pieces are merged into one skinned geometry.
import * as THREE from 'three';
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
const sp = (v, n) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n), lerp = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// table of [x, value...] with smooth steps between
export const tab = (rows, x) => { if (x <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) { const a = rows[i - 1], b = rows[i], t = (x - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], t * t * (3 - 2 * t)); } return rows[rows.length - 1][1]; };
// A body shape: rows [y, halfWidth, front, back], angle 0 = front (-Z), +90deg = right (+X)
export class Prof {
  constructor(rows, { n = 2.3, cx = 0, cz = 0 } = {}) { this.rows = rows; this.n = n; this.cx = cx; this.cz = cz; }
  at(y) { const R = this.rows; if (y <= R[0][0]) return R[0]; for (let i = 1; i < R.length; i++) if (y <= R[i][0]) { const a = R[i - 1], b = R[i], t = (y - a[0]) / (b[0] - a[0]); return [y, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; } return R[R.length - 1]; }
  pt(th, y, off = 0) { const [, rx, f, b] = this.at(y), s = Math.sin(th), c = Math.cos(th); return [this.cx + (rx + off) * sp(s, this.n), y, this.cz - ((c > 0 ? f : b) + off) * sp(c, this.n)]; }
  z(x, y) { const [, rx, f] = this.at(y), u = Math.min(1, Math.abs((x - this.cx) / rx)); return this.cz - f * Math.pow(1 - Math.pow(u, this.n), 1 / this.n); }
  back(x, y) { const [, rx, , b] = this.at(y), u = Math.min(1, Math.abs((x - this.cx) / rx)); return this.cz + b * Math.pow(1 - Math.pow(u, this.n), 1 / this.n); }
}
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), e1 = V(), e2 = V(), col = new THREE.Color();
export class Clay {
  constructor(low, bones, team, dens = 0.8) { this.low = low; this.dens = dens; this.bones = bones; this.team = team; this.P = []; this.N = []; this.C = []; this.G = []; this.J = []; this.W = []; this.I = []; this.def = {}; }
  seg(n) { return this.low ? Math.max(4, Math.round(n * 0.46)) : n < 7 ? n : Math.round(n * this.dens); }
  // rows x cols points, f(r, c) -> [x,y,z]; o: wrap, col (hex | 'T' | (r,c)=>), g gloss, w weights (x,y,z)=>[[bone,k]..] | bone name, m matrix, tint (x,y,z)=>[r,g,b], face [x,y,z]
  grid(rows, cols, f, o = {}) {
    o = { ...this.def, ...o }; const pos = [], n = o.wrap ? cols : cols, m = o.m; for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) { const p = f(r, k); a.set(p[0], p[1], p[2]); if (m) a.applyMatrix4(m); pos.push(a.x, a.y, a.z); }
    const tri = [], cc = o.wrap ? cols : cols - 1, colf = typeof o.col === 'function' ? o.col : () => o.col, gf = typeof o.g === 'function' ? o.g : () => o.g || 0;
    for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cc; k++) { const c0 = colf(r, k); if (c0 == null) continue; const g = gf(r, k), i = r * n + k, j = r * n + (k + 1) % n; tri.push([i, i + n, j, c0, g], [j, i + n, j + n, c0, g]); }
    this.emit(pos, tri, o);
  }
  emit(pos, tri, o) {
    const nV = pos.length / 3, key = new Map(), weld = new Int32Array(nV), nor = new Float32Array(nV * 3); let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < nV; i++) { const k = `${Math.round(pos[i * 3] * 5e3)},${Math.round(pos[i * 3 + 1] * 5e3)},${Math.round(pos[i * 3 + 2] * 5e3)}`; if (!key.has(k)) key.set(k, i); weld[i] = key.get(k); cx += pos[i * 3] / nV; cy += pos[i * 3 + 1] / nV; cz += pos[i * 3 + 2] / nV; }
    let vol = 0; const keep = []; for (const t of tri) { const [i, j, k] = [weld[t[0]], weld[t[1]], weld[t[2]]]; if (i === j || j === k || i === k) continue; a.fromArray(pos, i * 3); b.fromArray(pos, j * 3); c.fromArray(pos, k * 3); e1.subVectors(b, a); e2.subVectors(c, a); e1.cross(e2); if (e1.lengthSq() < 1e-14) continue; vol += o.face ? e1.dot(e2.fromArray(o.face)) : e1.x * (a.x - cx) + e1.y * (a.y - cy) + e1.z * (a.z - cz); for (const q of [i, j, k]) { nor[q * 3] += e1.x; nor[q * 3 + 1] += e1.y; nor[q * 3 + 2] += e1.z; } keep.push([i, j, k, t[3], t[4]]); }
    const s = (vol < 0 ? -1 : 1) * (o.flip ? -1 : 1), out = new Map(), wf = typeof o.w === 'function' ? o.w : () => [[o.w || 'hips', 1]];
    const vert = (i, cl, g) => { const k = `${i}|${cl}|${g}`; let v = out.get(k); if (v !== undefined) return v; v = this.P.length / 3; out.set(k, v); const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; a.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]).multiplyScalar(s).normalize(); this.P.push(x, y, z); this.N.push(a.x, a.y, a.z);
      col.setHex(cl === 'T' ? this.team : cl); const sh = o.flat ? 1 : this.shade(x, y, z, a, o), t = o.tint ? o.tint(x, y, z) : null; let R = col.r * lerp(0.5, 1, sh), Gg = col.g * lerp(0.42, 1, sh), B = col.b * lerp(0.56, 1, sh); if (t) { R *= t[0]; Gg *= t[1]; B *= t[2]; } this.C.push(R, Gg, B); this.G.push(g || 0);
      const w = wf(x, y, z), J = [0, 0, 0, 0], W = [0, 0, 0, 0]; let sum = 0; w.slice(0, 4).forEach((q, n) => { J[n] = this.bones[q[0]]; W[n] = q[1]; sum += q[1]; }); for (let n = 0; n < 4; n++) W[n] /= sum; this.J.push(...J); this.W.push(...W); return v; };
    for (const t of keep) { const i = vert(t[0], t[3], t[4]), j = vert(t[1], t[3], t[4]), k = vert(t[2], t[3], t[4]); s > 0 ? this.I.push(i, j, k) : this.I.push(i, k, j); }
  }
  // soft shade from a few big round occluders in the rest pose
  shade(x, y, z, n, o) { let k = 0; if (!o.limb) for (const [sx, sy, sz, r, no] of OCC) { if (o.part && no === o.part) continue; const dx = sx - x, dy = sy - y, dz = sz - z, d = Math.hypot(dx, dy, dz) + 1e-5, f = (n.x * dx + n.y * dy + n.z * dz) / d; if (f > 0) k += f * Math.min(1, (r * r) / (d * d)); } return Math.max(0.05, 1 - k * (o.part === 'head' ? 0.3 : 0.8) - (n.y < 0 ? -n.y * 0.16 : 0) - (1 - sm(0, 0.5, y)) * 0.14); }
  // a skin or cloth layer over a Prof. ys: explicit heights, or lo/hi(th) + rows. a0..a1 for open pieces, rim folds the edges inward
  shell(p, o) {
    if (this.low && o.ys && o.ys.length >= 7 && typeof o.col !== 'function') o = { ...o, ys: o.ys.filter((y, i, A) => i < 1 || i >= A.length - 2 || i % 2 === 0) };
    const full = o.a1 === undefined, seg = this.seg(o.seg || 16), nR = o.ys ? o.ys.length : (this.low ? Math.max(3, Math.ceil((o.rows || 6) * 0.7)) : o.rows || 6), offF = typeof o.off === 'function' ? o.off : () => o.off || 0, rim = o.rim ? 1 : 0, lo = typeof o.lo === 'function' ? o.lo : () => o.lo, hi = typeof o.hi === 'function' ? o.hi : () => o.hi;
    const nc = full ? seg : seg + 1, C = nc + (full ? 0 : 2 * rim), R = nR + 2 * rim, th = k => { const q = full ? k : Math.min(seg, Math.max(0, k - rim)); return full ? (q / seg) * Math.PI * 2 : lerp(o.a0, o.a1, q / seg); };
    const { col: cf, g: gf } = o, row = r => Math.min(nR - 1, Math.max(0, r - rim)), info = (r, k) => { const kk = full ? k : Math.min(seg - 1, Math.max(0, k - rim)), t = (kk + 0.5) / seg, rr = Math.min(nR - 2, Math.max(0, r - rim)); return [rr, kk, full ? t * Math.PI * 2 : lerp(o.a0, o.a1, t), (rr + 0.5) / (nR - 1), r < rim || r > nR - 1 + rim - 1 + 0]; };
    this.grid(R, C, (r, k) => { const h = th(k), q = row(r), t = o.pole ? 1 - Math.pow(1 - q / (nR - 1), 1.7) : q / (nR - 1), y = o.ys ? o.ys[q] : lerp(lo(h), hi(h), t), edge = rim && (r === 0 || (r === R - 1 && !o.pole) || (!full && (k === 0 || k === C - 1))); if (o.pole && r >= R - 1 - rim) return [p.cx, y + offF(1, h, y) * 0.22, p.cz]; return p.pt(h, y, edge ? (o.inner ?? 0) : offF(t, h, y)); }, { ...o, wrap: full, col: typeof cf === 'function' ? (r, k) => cf(...info(r, k)) : cf, g: typeof gf === 'function' ? (r, k) => gf(...info(r, k)) : gf });
    if (o.lining !== undefined) this.shell(p, { ...o, ys: undefined, lo: o.ys ? o.ys[0] + 0.004 : h => lo(h) + 0.004, hi: o.ys ? o.ys[o.ys.length - 1] - 0.05 : hi, rows: 4, rim: false, off: (t, h, y) => offF(t, h, y) - 0.008, col: o.lining, lining: undefined, flip: true });
  }
  // ball or, with n > 2, a rounded box; centre and half sizes
  ball(x, y, z, rx, ry, rz, o = {}) { const S = this.seg(o.seg || 10), R = Math.max(4, this.seg(o.rows || 7)), n = o.n || 2, m = T(x, y, z, ...(o.rot || [0, 0, 0])); if (o.m) m.premultiply(o.m); this.grid(R, S, (r, k) => { const f = (r / (R - 1)) * Math.PI, h = (k / S) * Math.PI * 2, s = sp(Math.sin(f), n); return [rx * s * sp(Math.sin(h), n), -ry * sp(Math.cos(f), n), rz * s * sp(Math.cos(h), n)]; }, { ...o, wrap: true, m }); }
  lathe(pts, o = {}) { const S = this.seg(o.seg || 12); this.grid(pts.length, S, (r, k) => { const h = (k / S) * Math.PI * 2; return [pts[r][0] * Math.sin(h), pts[r][1], pts[r][0] * Math.cos(h)]; }, { ...o, wrap: true, col: typeof o.col === 'function' ? o.col : Array.isArray(o.col) ? r => o.col[Math.min(r, o.col.length - 1)] : o.col }); }
  // round or flat strand along points; r: number | [per point] ; flat: second radius share along `up`
  tube(pts, r, o = {}) {
    const S = this.seg(o.seg || 6), n = pts.length, rad = i => Array.isArray(r) ? r[i] : r, fl = o.flat2 ?? 1, up = new THREE.Vector3(...(o.up || [0, 1, 0])), fr = pts.map((p, i) => { const q = new THREE.Vector3(...pts[Math.min(n - 1, i + 1)]).sub(new THREE.Vector3(...pts[Math.max(0, i - 1)])).normalize(), s = V().crossVectors(q, up); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize(); return [s, V().crossVectors(s, q).normalize()]; }), cap = o.open ? 0 : 1, R = n + 2 * cap;
    this.grid(R, S, (ri, k) => { const i = Math.min(n - 1, Math.max(0, ri - cap)), p = pts[i]; if (cap && (ri === 0 || ri === R - 1)) return p; const h = (k / S) * Math.PI * 2, q = rad(i), x = Math.cos(h) * q, y = Math.sin(h) * q * fl, [s, u] = fr[i]; return [p[0] + s.x * x + u.x * y, p[1] + s.y * x + u.y * y, p[2] + s.z * x + u.z * y]; }, { ...o, wrap: true });
  }
  // a spot lying on a Prof surface: centre angle, height, half sizes; edge(h) wobble
  spot(p, th, y, w, h, o = {}) { const S = this.seg(o.seg || 9), R = 3, y0 = p.at(y), rr = Math.max(0.03, y0[1]); this.grid(R, S, (r, k) => { const q = (k / S) * Math.PI * 2, e = (r / (R - 1)) * (o.edge ? o.edge(q) : 1); return p.pt(th + (Math.cos(q) * w * e) / rr, y + Math.sin(q) * h * e, (o.off ?? 0.004) - (r === 2 ? 0.003 : 0)); }, { ...o, wrap: true, face: o.m ? undefined : [Math.sin(th), 0, -Math.cos(th)] }); }
  geometry() { const g = new THREE.BufferGeometry(), A = (n, d, s, C = Float32Array) => g.setAttribute(n, new THREE.BufferAttribute(new C(d), s)); A('position', this.P, 3); A('normal', this.N, 3); A('color', this.C, 3); A('gloss', this.G, 1); A('skinIndex', this.J, 4, Uint8Array); A('skinWeight', this.W, 4); g.setIndex(this.I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.2, -1), new THREE.Vector3(1, 2.2, 1)); return g; }
}
const OCC = [[0, 1.52, 0, 0.17, 'head'], [0, 1.12, 0, 0.13, 'torso'], [0, 0.86, 0, 0.11, 'torso']];
