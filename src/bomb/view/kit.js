// Small modelling kit for the first person: rounded shapes with rings, soft shapes grown together from round ones, small sewn or riveted things. All end up in one
// skinned mesh. Hand space: wrist at the origin, fingers along -Z, back of the hand +Y, thumb towards -X; metres.
import * as THREE from 'three';
const c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), m3 = new THREE.Matrix3();
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
export const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How finely round things are cut: 1 as written, less for the medium quality. Set around a build with coarse(share, () => ...)
let FINE = 1; export const coarse = (share, f) => { const was = FINE; FINE = share; try { return f(); } finally { FINE = was; } };
export const corners = (n, least = 5) => (FINE === 1 ? n : Math.max(Math.min(n, least), Math.round(n * FINE)));
const smooth = g => { // soft normals out of the faces, weighted by their size
  const { pos, idx } = g, nor = g.nor = new Array(pos.length).fill(0);
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, d = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[d] - pos[a], wy = pos[d + 1] - pos[a + 1], wz = pos[d + 2] - pos[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const o of [a, b, d]) { nor[o] += x; nor[o + 1] += y; nor[o + 2] += z; } }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; } return g;
};
// Rings along -Z: { z, rx, ry, x, y, n (2 = round, 4 = rounded box), wave: [count, depth] }. from, to = part of the turn in radians (0 = +X, up through +Y), whole if left out.
export function loft(rings, seg = 12, { from = 0, to = 0, open = false } = {}) {
  if (!rings.some(r => r.wave)) seg = corners(seg); const pos = [], idx = [], arc = to > from, w = arc ? seg + 1 : seg;
  for (const r of rings) for (let i = 0; i < w; i++) { const a = arc ? from + (to - from) * i / seg : i / seg * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), e = 2 / (r.n || 2), k = r.wave ? 1 + r.wave[1] * Math.cos(a * r.wave[0]) : 1; pos.push((r.x || 0) + Math.sign(ca) * Math.abs(ca) ** e * r.rx * k, (r.y || 0) + Math.sign(sa) * Math.abs(sa) ** e * (r.ry ?? r.rx) * k, r.z); }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * w + i, b = j * w + (i + 1) % w, d = a + w, e = b + w; idx.push(a, b, d, b, e, d); }
  if (!open && !arc) for (const [j, flip] of [[0, 1], [rings.length - 1, 0]]) { const r = rings[j]; if (r.rx < 1e-4) continue; const o = pos.length / 3; pos.push(r.x || 0, r.y || 0, r.z); for (let i = 0; i < seg; i++) { const a = j * w + i, b = j * w + (i + 1) % w; flip ? idx.push(o, b, a) : idx.push(o, a, b); } }
  if (rings[0].z > rings[rings.length - 1].z) for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; }
  return smooth({ pos, idx });
}
// [radius, z] list from the wrist outwards
export const lathe = (pts, seg = 12, o) => loft(pts.map(([r, z]) => ({ z, rx: Math.max(r, 1e-5) })), seg, o);
export const ball = (r, seg = 10, rows = 6) => ((rows = corners(rows, 4)), lathe(Array.from({ length: rows + 1 }, (_, i) => { const a = i / rows * Math.PI; return [Math.sin(a) * r, Math.cos(a) * r]; }), seg));
export const dome = (r, h, seg = 7) => { const g = lathe([[r, 0], [r * 0.82, -h * 0.62], [r * 0.4, -h * 0.95], [0, -h]], seg, { open: true }); return g; }; // a rivet; looks along -Z
export const ring = (R, r, seg = 14, tube = 6, sy = 1) => { seg = corners(seg); tube = corners(tube, 4); const pos = [], idx = []; for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) { const a = i / seg * Math.PI * 2, b = j / tube * Math.PI * 2, q = R + r * Math.cos(b); pos.push(Math.cos(a) * q, Math.sin(a) * (q * sy), r * Math.sin(b)); const i2 = (i + 1) % seg, j2 = (j + 1) % tube; idx.push(i * tube + j, i2 * tube + j, i2 * tube + j2, i * tube + j, i2 * tube + j2, i * tube + j2); } return smooth({ pos, idx }); };
// A cord through points
export function cord(pts, r, seg = 5, { round = true, taper = 1, soft = 0 } = {}) {
  seg = corners(seg, 4); soft = corners(soft, 4);
  if (soft) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); pts = c.getPoints(soft).map(p => p.toArray()); }
  const pos = [], idx = [], P = pts.map(p => new THREE.Vector3(...p)), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0.21, 0.94, 0.27); let k = 0;
  const put = (p, s) => { for (let j = 0; j < seg; j++) { const q = j / seg * Math.PI * 2; pos.push(p.x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * s, p.y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * s, p.z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * s); } if (k++) for (let j = 0; j < seg; j++) { const o = (k - 2) * seg, x = o + j, y = o + (j + 1) % seg; idx.push(x, y, x + seg, y, y + seg, x + seg); } };
  for (let i = 0; i < P.length; i++) { t.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); a.crossVectors(t, i ? b : up).normalize(); if (i) a.crossVectors(b, t).normalize(); b.crossVectors(t, a).normalize(); const s = r * (1 + (taper - 1) * i / (P.length - 1)); if (!i && round) put(v.copy(P[0]).addScaledVector(t, -s * 0.6), s * 0.45); put(P[i], s); if (i === P.length - 1 && round) put(v.copy(P[i]).addScaledVector(t, s * 0.6), s * 0.45); }
  return smooth({ pos, idx });
}
// ---- soft shapes: how far a point is from the skin. Negative inside.
export const cone = (ax, ay, az, bx, by, bz, ra, rb) => { const x = bx - ax, y = by - ay, z = bz - az, l = x * x + y * y + z * z || 1e-9; return (px, py, pz) => { const u = Math.min(1, Math.max(0, ((px - ax) * x + (py - ay) * y + (pz - az) * z) / l)); return Math.hypot(px - ax - x * u, py - ay - y * u, pz - az - z * u) - ra - (rb - ra) * u; }; };
export const slab = (cx, cy, cz, hx, hy, hz, r) => (px, py, pz) => { const x = Math.abs(px - cx) - hx + r, y = Math.abs(py - cy) - hy + r, z = Math.abs(pz - cz) - hz + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; };
export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
// The skin of a soft shape as a net of even squares, pulled exactly onto it. box = [x0, y0, z0, x1, y1, z1]
export function grow(f, box, cell) {
  cell /= FINE < 1 ? 0.78 : 1; // a net with 0.6 of the squares
  const nx = Math.ceil((box[3] - box[0]) / cell) + 1, ny = Math.ceil((box[4] - box[1]) / cell) + 1, nz = Math.ceil((box[5] - box[2]) / cell) + 1, d = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => i + nx * (j + ny * k), pos = [], nor = [], idx = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[at(i, j, k)] = f(box[0] + i * cell, box[1] + j * cell, box[2] + k * cell);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = cell * 0.35;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = []; let inside = 0; for (let b = 0; b < 8; b++) { const w = d[at(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; q.push(w); if (w < 0) inside++; } if (!inside || inside === 8) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    x = box[0] + (i + x / m) * cell; y = box[1] + (j + y / m) * cell; z = box[2] + (k + z / m) * cell; let gx, gy, gz;
    for (let s = 0; s < 3; s++) { gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (s < 2) { const o = Math.max(-cell, Math.min(cell, f(x, y, z))) * 0.9; x -= gx * o; y -= gy * o; z -= gz * o; } }
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz);
  }
  const quad = (a, b, p, q, flip) => { if (a < 0 || b < 0 || p < 0 || q < 0) return; flip ? idx.push(a, p, b, b, p, q) : idx.push(a, b, p, b, q, p); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = d[at(i, j, k)] < 0; if (o !== d[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !o); if (o !== d[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], o); if (o !== d[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !o); }
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, p = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[p] - pos[a], wy = pos[p + 1] - pos[a + 1], wz = pos[p + 2] - pos[a + 2]; if ((uy * wz - uz * wy) * nor[a] + (uz * wx - ux * wz) * nor[a + 1] + (ux * wy - uy * wx) * nor[a + 2] < 0) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } }
  return { pos, nor, idx, f };
}
// A round or square patch lying on a soft shape f: from o, looking along w, half sizes a and b along u and v, h thick, n = roundness of its outline
const V3 = a => new THREE.Vector3(...a);
export function onSkin(f, p, w) { let q = V3(p), t = 0; const d = V3(w).normalize(); for (let i = 0; i < 40; i++) { const s = f(q.x, q.y, q.z); if (s < 1e-4) break; q.addScaledVector(d, s * 0.9); t += s; if (t > 0.3) break; } return q; }
export function patch(f, o, u, w, a, b, h, { n: N = 2, rows = 4, seg = 14 } = {}) {
  seg = corners(seg, 6); if (FINE < 1) rows = Math.min(rows, 2);
  const pos = [], idx = [], W = V3(w).normalize(), U = V3(u).addScaledVector(W, -V3(u).dot(W)).normalize(), X = new THREE.Vector3().crossVectors(W, U), O = V3(o), p = new THREE.Vector3(), e = 2 / N;
  const put = (r, t, up) => { const ca = Math.cos(t), sa = Math.sin(t); p.copy(O).addScaledVector(U, Math.sign(ca) * Math.abs(ca) ** e * r * a).addScaledVector(X, Math.sign(sa) * Math.abs(sa) ** e * r * b); const q = onSkin(f, p.toArray(), w); q.addScaledVector(W, -up); pos.push(q.x, q.y, q.z); };
  const ang = []; { const O2 = t => { const ca = Math.cos(t), sa = Math.sin(t); return [Math.sign(ca) * Math.abs(ca) ** e * a, Math.sign(sa) * Math.abs(sa) ** e * b]; }, L = [0]; for (let i = 1; i <= 128; i++) { const p0 = O2((i - 1) / 64 * Math.PI), p1 = O2(i / 64 * Math.PI); L.push(L[i - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1])); } for (let i = 0, j = 1; i < seg; i++) { while (L[j] < i / seg * L[128]) j++; ang.push((j - 1 + (i / seg * L[128] - L[j - 1]) / (L[j] - L[j - 1] || 1)) / 64 * Math.PI); } }
  put(0, 0, h); for (let j = 1; j <= rows + 1; j++) for (let i = 0; i < seg; i++) { const r = j > rows ? 1.03 : j / rows; put(r, ang[i], j > rows ? -0.002 : h * (1 - 0.45 * r ** 6)); }
  const at = (j, i) => 1 + (j - 1) * seg + (i + seg) % seg; for (let i = 0; i < seg; i++) { idx.push(0, at(1, i), at(1, i + 1)); for (let j = 1; j <= rows; j++) idx.push(at(j, i), at(j + 1, i), at(j, i + 1), at(j, i + 1), at(j + 1, i), at(j + 1, i + 1)); }
  const A = new THREE.Vector3().crossVectors(U, X); if (A.dot(W) > 0) for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } return smooth({ pos, idx });
}
// Stitches along the outline of such a patch, across = over the edge, otherwise running along it
export function stitches(f, o, u, w, a, b, count, len, r, { n: N = 2, across = true, h = 0.002, seg = 4 } = {}) {
  const W = V3(w).normalize(), U = V3(u).addScaledVector(W, -V3(u).dot(W)).normalize(), X = new THREE.Vector3().crossVectors(W, U), O = V3(o), e = 2 / N, all = { pos: [], nor: [], idx: [] }, out = t => { const ca = Math.cos(t), sa = Math.sin(t); return O.clone().addScaledVector(U, Math.sign(ca) * Math.abs(ca) ** e * a).addScaledVector(X, Math.sign(sa) * Math.abs(sa) ** e * b); };
  const way = [0], turn = i => i / 96 * Math.PI * 2; for (let i = 1; i <= 96; i++) way.push(way[i - 1] + out(turn(i)).distanceTo(out(turn(i - 1)))); const even = u => { let i = 1; while (i < 96 && way[i] < u * way[96]) i++; return turn(i - 1 + (u * way[96] - way[i - 1]) / (way[i] - way[i - 1] || 1)); };
  for (let i = 0; i < count; i++) { const t = even((i + 0.5) / count), p = out(t), d = across ? p.clone().sub(O).normalize() : out(t + 0.05).sub(out(t - 0.05)).normalize(), pts = [-1, -0.4, 0.4, 1].map(k => { const q = onSkin(f, p.clone().addScaledVector(d, k * len / 2).toArray(), w); return q.addScaledVector(W, -(h * (Math.abs(k) < 1 ? 1 : 0.2))).toArray(); }); join(all, cord(pts, r, seg, { round: false })); }
  return all;
}
export function join(a, b) { const k = a.pos.length / 3; for (const x of b.pos) a.pos.push(x); for (const x of b.nor) a.nor.push(x); for (const x of b.idx) a.idx.push(k + x); return a; }
// A flat thing with a soft edge from an outline in x, z (seen from above), top at y = h
export function badge(points, h, inset = 0.82) { const pos = [], idx = [], N = points.length; pos.push(0, h, 0); for (const [x, z] of points) pos.push(x * inset, h, z * inset); for (const [x, z] of points) pos.push(x, h * 0.25, z); for (const [x, z] of points) pos.push(x, -h, z); for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(0, 1 + j, 1 + i); for (const r of [0, 1]) { const a = 1 + r * N + i, b = 1 + r * N + j; idx.push(a, b, a + N, b, b + N, a + N); } } return smooth({ pos, idx }); }
export const starPoints = (R, r, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI, q = i & 1 ? r : R; return [Math.sin(a) * q, -Math.cos(a) * q]; });
// ---- everything into one mesh
export class Body {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.mat = []; this.rest = []; this.si = []; this.sw = []; this.idx = []; this.flip = false; this.lens = 1; this.base = 0; }
  // g = a shape, at = Matrix4 or null, o = { color, rough, metal, kind, bone (number) or weigh(x, y, z, out) , paint(x, y, z, nx, ny, nz, Color), shade: shape to take the darkness of creases from, rest: factor on the pattern }
  add(g, at, o) {
    const k0 = this.pos.length / 3, N = g.pos.length / 3, f = this.flip ? -1 : 1, w = [0, 1, 0, 0]; if (at) m3.getNormalMatrix(at); const mirror = at && at.determinant() < 0;
    for (let i = 0; i < N; i++) {
      v.fromArray(g.pos, i * 3); n.fromArray(g.nor, i * 3); if (at) { v.applyMatrix4(at); n.applyMatrix3(m3).normalize(); } c.set(o.color ?? 0xffffff); o.paint?.(v.x, v.y, v.z, n.x, n.y, n.z, c);
      if (o.shade) { const a = 0.006, b = 0.018, t = Math.min(1, Math.max(0, 0.5 * o.shade(v.x + n.x * a, v.y + n.y * a, v.z + n.z * a) / a + 0.5 * o.shade(v.x + n.x * b, v.y + n.y * b, v.z + n.z * b) / b)); c.multiplyScalar(0.5 + 0.5 * t); }
      this.pos.push(v.x * f, v.y, v.z); this.nor.push(n.x * f, n.y, n.z); this.col.push(c.r, c.g, c.b); this.mat.push(o.rough ?? 0.6, o.metal ?? 0, o.kind ?? 0, this.lens); const r = o.rest ?? 1; this.rest.push(v.x * r, v.y * r, v.z * r);
      if (o.weigh) o.weigh(v.x, v.y, v.z, w); else { w[0] = o.bone || 0; w[1] = 1; w[2] = 0; w[3] = 0; } this.si.push(w[0] + this.base, w[2] + this.base, 0, 0); this.sw.push(w[1], w[3], 0, 0);
    }
    const turn = this.flip !== !!mirror; for (let i = 0; i < g.idx.length; i += 3) { this.idx.push(k0 + g.idx[i], k0 + g.idx[i + (turn ? 2 : 1)], k0 + g.idx[i + (turn ? 1 : 2)]); } return this;
  }
  get tris() { return this.idx.length / 3; }
  build() { const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(this.pos, 3)); g.setAttribute('normal', F(this.nor, 3)); g.setAttribute('color', F(this.col, 3)); g.setAttribute('aMat', F(this.mat, 4)); g.setAttribute('aRest', F(this.rest, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.idx); return g; }
}
