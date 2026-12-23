import * as THREE from 'three';
// Collects raw triangles per material and per district, so the whole city ends up as a few merged meshes.
const _c = new THREE.Color(), cache = new Map();
const rgb = h => { let v = cache.get(h); if (!v) { _c.set(h); cache.set(h, v = [_c.r, _c.g, _c.b]); } return v; };
export const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
// Shade that leans to warm violet when it darkens, so yellow and cream never turn olive.
export const shade = (hex, k) => { _c.set(hex); if (k < 0) { const a = -k; _c.r *= 1 - a * 1.05; _c.g *= 1 - a * 1.5; _c.b *= 1 - a * 1.0; _c.b += a * 0.05; } else _c.lerp(new THREE.Color(0xffffff), k * 1.6); _c.r = Math.min(1, Math.max(0, _c.r)); _c.g = Math.min(1, Math.max(0, _c.g)); _c.b = Math.min(1, Math.max(0, _c.b)); return _c.getHex(); };
const DX = 125, DZ = 105;

// Rounded rectangle seen from above, front (+z) edge first, left to right for somebody standing outside.
export function rr(w, d, r = 0, seg = 2) {
  const a = w / 2, b = d / 2; if (r <= 0) return [[-a, b], [a, b], [a, -b], [-a, -b]];
  r = Math.min(r, a, b); const o = [];
  for (const [cx, cz, t0] of [[a - r, b - r, 0], [a - r, -b + r, 1], [-a + r, -b + r, 2], [-a + r, b - r, 3]]) for (let i = 0; i <= seg; i++) { const t = (t0 + i / seg) * Math.PI / 2; o.push([cx + Math.sin(t) * r, cz + Math.cos(t) * r]); }
  return o;
}
export const circle = (r, n) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * Math.PI * 2) * r, Math.cos((i / n) * Math.PI * 2) * r]);

export class Mesher {
  constructor(k) { this.k = k; this.bins = new Map(); this.low = k.quality === 'low'; this.set(0, 0, 0, 0); }
  set(x, y, z, ry = 0) { this.o = [x, y, z]; this.ry = ry; this.c = Math.cos(ry); this.s = Math.sin(ry); this.cell = `${Math.floor((x + 300) / DX)}|${Math.floor((z + 70) / DZ)}`; return this; }
  world(x, y, z) { return [this.o[0] + x * this.c + z * this.s, this.o[1] + y, this.o[2] - x * this.s + z * this.c]; }
  bin(mat) { const key = mat + '|' + this.cell; let b = this.bins.get(key); if (!b) this.bins.set(key, b = { p: [], n: [], c: [] }); return b; }
  tri(a, b, c, ca, cb, cc, mat = 'solid', normals = null) {
    const B = this.bin(mat), P = [a, b, c].map(p => this.world(...p)); let N;
    if (normals) N = normals.map(n => [n[0] * this.c + n[2] * this.s, n[1], -n[0] * this.s + n[2] * this.c]);
    else { const [p, q, r] = P, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); N = [n, n, n]; }
    P.forEach((p, i) => { B.p.push(...p); B.n.push(...N[i]); }); B.c.push(...rgb(ca), ...rgb(cb), ...rgb(cc));
  }
  // corners counter-clockwise for the viewer: bottom left, bottom right, top right, top left
  quad(a, b, c, d, col, top = col, mat = 'solid', ns = null) { this.tri(a, b, c, col, col, top, mat, ns && [ns[0], ns[1], ns[1]]); this.tri(a, c, d, col, top, top, mat, ns && [ns[0], ns[1], ns[0]]); }
  // faces: f(ront +z) b(ack) r(ight) l(eft) t(op) u(nder)
  box(x0, y0, z0, x1, y1, z1, col, bottom = col, faces = 'fbrlt', mat = 'solid') {
    for (const f of faces) {
      if (f === 'f') this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], bottom, col, mat);
      if (f === 'b') this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], bottom, col, mat);
      if (f === 'r') this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], bottom, col, mat);
      if (f === 'l') this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], bottom, col, mat);
      if (f === 't') this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, col, mat);
      if (f === 'u') this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], bottom, bottom, mat);
    }
  }
  // walls around a plan. smooth = rounded shading
  prism(plan, y0, y1, col, bottom = col, mat = 'solid', smooth = false, x = 0, z = 0) {
    const n = plan.length, en = plan.map((p, i) => { const q = plan[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l]; });
    for (let i = 0; i < n; i++) {
      const p = plan[i], q = plan[(i + 1) % n]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-4) continue; let ns = null;
      if (smooth) { const av = (a, b) => { const v = [a[0] + b[0], 0, a[2] + b[2]], l = Math.hypot(v[0], v[2]) || 1; return a[0] * b[0] + a[2] * b[2] > 0.45 ? [v[0] / l, 0, v[2] / l] : null; }; ns = [av(en[(i + n - 1) % n], en[i]) || en[i], av(en[i], en[(i + 1) % n]) || en[i]]; }
      this.quad([p[0] + x, y0, p[1] + z], [q[0] + x, y0, q[1] + z], [q[0] + x, y1, q[1] + z], [p[0] + x, y1, p[1] + z], bottom, col, mat, ns);
    }
  }
  cap(plan, y, col, mat = 'solid', down = false, x = 0, z = 0) { for (let i = 1; i < plan.length - 1; i++) { const a = plan[0], b = plan[i], c = plan[i + 1], t = p => [p[0] + x, y, p[1] + z]; down ? this.tri(t(a), t(c), t(b), col, col, col, mat) : this.tri(t(a), t(b), t(c), col, col, col, mat); } }
  // the underside is painted cool, because warm light bounced from the ground would turn it olive
  slab(plan, y0, y1, col, bottom = col, { mat = 'solid', under = true, smooth = false, x = 0, z = 0 } = {}) { this.prism(plan, y0, y1, col, bottom, mat, smooth, x, z); this.cap(plan, y1, col, mat, false, x, z); if (under) this.cap(plan, y0, mix(bottom, 0xa9b0ff, 0.55), mat, true, x, z); }
  // Any simple outline on the ground (world coordinates, y fixed).
  ground(pts, y, col, mat = 'road') {
    const v = pts.map(p => new THREE.Vector2(p[0], p[1])); this.set(0, y, 0); const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length; this.cell = `${Math.floor((cx + 300) / DX)}|${Math.floor((cz + 70) / DZ)}`;
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v, [])) { const A = pts[a], B = pts[b], C = pts[c], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0, t = p => [p[0], 0, p[1]]; up ? this.tri(t(A), t(B), t(C), col, col, col, mat) : this.tri(t(A), t(C), t(B), col, col, col, mat); }
  }
  rod(a, b, r, col, n = 4, mat = 'solid') { // thin bar between two points
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(d.y) > 0.9) u.set(1, 0, 0); const s = d.clone().cross(u).normalize(), t = s.clone().cross(d);
    const ring = P => Array.from({ length: n }, (_, i) => { const an = (i + 0.5) / n * Math.PI * 2, v = P.clone().addScaledVector(s, Math.cos(an) * r).addScaledVector(t, Math.sin(an) * r); return [v.x, v.y, v.z]; });
    const p = ring(A), q = ring(B); for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(p[j], p[i], q[i], q[j], col, col, mat); }
  }
  geo(g, x, y, z, ry = 0, mat = 'solid') { // a painted three.js geometry
    const h = g.index ? g.toNonIndexed() : g, P = h.attributes.position, N = h.attributes.normal, C = h.attributes.color, B = this.bin(mat), c = Math.cos(ry), s = Math.sin(ry);
    for (let i = 0; i < P.count; i++) { const X = P.getX(i), Z = P.getZ(i), a = N.getX(i), b = N.getZ(i), nx = a * c + b * s, nz = -a * s + b * c; B.p.push(...this.world(X * c + Z * s + x, P.getY(i) + y, -X * s + Z * c + z)); B.n.push(nx * this.c + nz * this.s, N.getY(i), -nx * this.s + nz * this.c); B.c.push(C.getX(i), C.getY(i), C.getZ(i)); }
  }
  flush() {
    const k = this.k;
    for (const [key, b] of this.bins) {
      const [mat, i, j] = key.split('|'), cx = +i * 90 + 45, cz = +j * 90 + 45, g = new THREE.BufferGeometry(); if (!b.p.length) continue; // one 90 m kit bin per district
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.translate(-cx, 0, -cz);
      k.add(g, cx, 0, cz, 0, mat, { cast: mat === 'solid' || mat === 'leafcard' });
    }
    this.bins.clear();
  }
}
