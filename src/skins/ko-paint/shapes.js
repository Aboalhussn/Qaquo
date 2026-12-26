// The pieces of the splat effects: a Kit collects shapes into one geometry; every shape belongs to a piece that is moved on its own by a matrix (see ../ko-paint.js), so a whole effect is one draw call.
import * as THREE from 'three';
export const TAU = Math.PI * 2, PI = Math.PI;
export const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v), seg = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, out = k => 1 - (1 - k) ** 3, soft = k => k * k * (3 - 2 * k), back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
// the colours that are not ink
export const C = { cream: 0xfff1d6, white: 0xffffff, gold: 0xf5bd3d, goldD: 0xb97a1c, navy: 0x1b2148, night: 0x11152f, green: 0x2f9a4c, greenD: 0x1c6b3a, wood: 0xb9804a, woodD: 0x6b3f22, steel: 0xb9c3d0, steelD: 0x5b6474, copper: 0xcf7a45, red: 0xe0323f, teal: 0x14b8b0, cat: 0x5b341f, straw: 0xe6c46c, mouth: 0x5a1030 };
const M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), V = new THREE.Vector3(), W = new THREE.Vector3(), U = new THREE.Vector3(), c = new THREE.Color(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), F = new THREE.Vector3();
export class Kit {
  constructor(low) { this.low = low; this.n = 0; this.P = []; this.N = []; this.C = []; this.K = []; this.D = []; this.I = []; }
  piece() { return this.n++; }
  many(n, f) { return Array.from({ length: n }, (_, i) => { const p = this.piece(); f(p, i); return p; }); }
  // o: c colour · t 0..1 how much of it is the ink of the team (then c only shades it) · g light of its own · w 0..1 how wet · at, r, s place of the shape in its piece ·
  // paint(x, y, z) -> [c, t] by place · shut(v) moves a point (THREE.Vector3) to where it is while the piece is closed (q = 0)
  add(i, geo, o = {}) {
    const p = geo.attributes.position, n = geo.attributes.normal, b = this.P.length / 3, s = o.s ?? 1; M.compose(V.set(...(o.at || [0, 0, 0])), Q.setFromEuler(E.set(...(o.r || [0, 0, 0]), 'YXZ')), Array.isArray(s) ? S.set(...s) : S.set(s, s, s)); N3.getNormalMatrix(M); const flip = M.determinant() < 0;
    for (let k = 0; k < p.count; k++) { V.fromBufferAttribute(p, k).applyMatrix4(M); U.fromBufferAttribute(n, k).applyMatrix3(N3).normalize(); const [col, t] = o.paint ? o.paint(V.x, V.y, V.z) : [o.c ?? C.white, o.t ?? 0]; c.set(col); W.copy(V); if (o.shut) o.shut(W); this.P.push(W.x, W.y, W.z); this.D.push(V.x - W.x, V.y - W.y, V.z - W.z); this.N.push(U.x, U.y, U.z); this.C.push(c.r, c.g, c.b); this.K.push(i, t, o.g ?? 0, o.w ?? (t > 0.5 ? 1 : 0.35)); }
    const ix = geo.index, m = ix ? ix.count : p.count; for (let k = 0; k < m; k += 3) { const q = j => b + (ix ? ix.getX(k + j) : k + j); this.I.push(q(0), q(flip ? 2 : 1), q(flip ? 1 : 2)); } geo.dispose(); return this;
  }
  geometry() { const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); f('position', this.P, 3); f('normal', this.N, 3); f('color', this.C, 3); f('aK', this.K, 4); f('aD', this.D, 3); g.setIndex(this.I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0), 4); return g; }
}
// ---- shapes
export const ball = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b), rod = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0) /* from 0 up */, donut = (r, th, a = 28, b = 8) => new THREE.TorusGeometry(r, th, b, a), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), turned = (pts, n) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
// a thick flat shape with a cut edge, from points round it; it looks to +z
export function slab(pts, d = 0.05, b = 0.02) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -d / 2); }
export const round = (r, n, f = () => 1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = r * f(a, i); return [Math.cos(a) * q, Math.sin(a) * q]; });
export const starPts = (r, k = 0.45, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * PI + PI / 2, q = i & 1 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
// a leaf that grows up from 0: width follows w(v), bends towards +z, its middle lies deeper by cup
export function blade(len, wide, { bend = 0, cup = 0.3, w = v => Math.sin(PI * Math.min(1, v * 0.92 + 0.08)) ** 0.8, a = 4, b = 8, tw = 0, tip = 1 /* > 1: more rows near the end */ } = {}) {
  const P = [], I = [], at = (u, v, o) => { const x = u * wide * w(v), z = bend * v * v + cup * wide * (u * u) * w(v), h = len * (v - 0.25 * (bend / len) ** 2 * v ** 3), q = tw * v; return o.set(x * Math.cos(q) - z * Math.sin(q) * 0.2, h, z + x * Math.sin(q)); }; const N = [], e = 0.01, p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(), s = new THREE.Vector3(), t = new THREE.Vector3();
  for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const u = (i / a) * 2 - 1, y = 1 - (1 - j / b) ** tip, v = Math.min(1 - e, Math.max(e, y)); at(u, y, p); P.push(p.x, p.y, p.z); at(0.9, v, q); at(-0.9, v, r); q.sub(r); at(u, v + e, s); at(u, v - e, t); s.sub(t); q.cross(s).normalize(); q.x -= u * 0.45 * (cup > 0 ? 1 : -1); q.normalize(); N.push(q.x, q.y, q.z); }
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const k = j * (a + 1) + i; I.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const hose = (pts, r, n = 14, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, k);
// a low wet pool of ink with an uneven edge, about 1 m wide in each direction
export function pool(low) { const g = new THREE.SphereGeometry(1, low ? 18 : 34, low ? 5 : 8, 0, TAU, 0, PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), k = 1 + r * (0.13 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5 + 2.4) + 0.05 * Math.sin(a * 8)); p.setXYZ(i, x * k, p.getY(i) * 0.075, z * k); } g.computeVertexNormals(); return g; }
export const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// height of something thrown up from y0 with speed v after t seconds; it bounces twice on the floor, lower each time
export function hop(t, v, y0 = 0, g = 9, keep = 0.42, rest = 0) { if (t <= 0) return y0; let y = y0 - rest, T = (v + Math.sqrt(v * v + 2 * g * Math.max(0, y))) / g; if (t < T) return rest + y + v * t - g * t * t / 2; t -= T; v = Math.sqrt(v * v + 2 * g * Math.max(0, y)) * keep; for (let i = 0; i < 2; i++) { T = 2 * v / g; if (t < T) return rest + v * t - g * t * t / 2; t -= T; v *= keep; } return rest; }
