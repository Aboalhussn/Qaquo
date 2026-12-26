// The workshop of the knock-out effects: puts painted shapes together into one geometry whose parts can be moved one by one (32 at most),
// and the small curves of time that the acts use. Front is -Z, metres, the ground is y = 0.
import * as THREE from 'three';
export const PARTS = 32, METAL = 1.2, LIGHT = 2, HP = Math.PI / 2, TAU = Math.PI * 2, S = [-1, 1];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a)), soft = (t, a, b) => { const q = seg(t, a, b); return q * q * (3 - 2 * q); }, out = (t, a, b) => 1 - (1 - seg(t, a, b)) ** 3, into = (t, a, b) => seg(t, a, b) ** 3;
export const over = (t, a, b, k = 1.7) => { const q = seg(t, a, b) - 1; return 1 + (k + 1) * q * q * q + k * q * q; }; // shoots a little past its end and comes back
export const beat = (t, at, len) => (t < at || t > at + len ? 0 : Math.sin((t - at) / len * Math.PI)); // 0 -> 1 -> 0
const a = new THREE.Color(), b = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), v = new THREE.Vector3(), w = new THREE.Vector3();
export class Kit {
  constructor(high) { this.high = high; this.P = []; this.N = []; this.C = []; this.T = []; this.M = []; this.I = []; }
  n(high, low) { return this.high ? high : low; }
  // st: c colour, lo colour at its foot, b brighter than its picture, g gloss (0..1, METAL, LIGHT), a alpha (glass; below 0: only the painted light is there), t picture, k size of the picture (tiles per metre, or [u, v]),
  //     at [u, v], map 'keep' (own uv) | 'fit' (the whole picture, or uv: [u0, v0, u1, v1]) | 'box', lit = how strong its painted light is, grow (x, y, z, u, v) -> 0..1
  add(part, geo, st, o = {}) {
    if (st.flat) { geo = geo.index ? geo.toNonIndexed() : geo; geo.computeVertexNormals(); } else if (!geo.attributes.normal) geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, at = this.P.length / 3; geo.computeBoundingBox(); const { min, max } = geo.boundingBox, tall = Math.max(1e-5, max.y - min.y), wide = Math.max(1e-5, max.x - min.x), k = Array.isArray(st.k) ? st.k : [st.k ?? 1, st.k ?? 1], [ox, oy] = st.at || [0, 0], f = st.uv || [0, 0, 1, 1];
    a.set(st.c ?? 0xffffff); b.set(st.lo ?? st.c ?? 0xffffff); const br = st.b ?? 1, s = o.s ?? 1; M.compose(v.set(o.x || 0, o.y || 0, o.z || 0), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), Array.isArray(s) ? w.set(...s) : w.set(s, s, s)); const nm = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), h = (y - min.y) / tall; let U = 0, V = 0;
      if (st.map === 'keep') { U = uv.getX(i) * k[0] + ox; V = uv.getY(i) * k[1] + oy; } else if (st.map === 'fit') { const q = st.mirror && nz > 0 ? max.x - x : x - min.x; U = mix(f[0], f[2], q / wide); V = mix(f[1], f[3], h); } else if (Math.abs(ny) > 0.75) { U = x * k[0] + ox; V = z * k[1] + oy; } else { U = (Math.abs(nz) > Math.abs(nx) ? x : z) * k[0] + ox; V = y * k[1] + oy; }
      const c = st.by ? a.set(st.by(x, y, z, h)) : null; this.C.push(...(c ? [c.r, c.g, c.b] : [mix(b.r, a.r, h) * br, mix(b.g, a.g, h) * br, mix(b.b, a.b, h) * br]));
      this.T.push(U, V, st.t ?? -1, st.lit ?? 0); this.M.push(st.g ?? 0.3, st.a ?? 1, part, st.grow ? st.grow(x, y, z, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0) : 0.5);
      v.set(x, y, z).applyMatrix4(M); this.P.push(v.x, v.y, v.z); v.set(nx, ny, nz).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.I.push(at + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) this.I.push(at + i); return this;
  }
  done() { const g = new THREE.BufferGeometry(), put = (k, l, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); put('position', this.P, 3); put('normal', this.N, 3); put('color', this.C, 3); put('aT', this.T, 4); put('aM', this.M, 4); g.setIndex(this.I); return g; }
  // shapes
  lathe(part, rows, seg, st, o) { return this.add(part, new THREE.LatheGeometry(rows.map(p => new THREE.Vector2(...p)), seg), { map: st.t === undefined ? undefined : 'keep', ...st }, o); }
  box(part, x, y, z, st, o) { return this.add(part, new THREE.BoxGeometry(x, y, z), st, o); }
  ball(part, r, st, o, d = this.n([14, 10], [8, 6])) { return this.add(part, new THREE.SphereGeometry(r, ...d), st, o); }
  rock(part, r, st, o, d = 0) { return this.add(part, new THREE.IcosahedronGeometry(r, d), { flat: true, ...st }, o); }
  gem(part, r, st, o) { return this.add(part, new THREE.OctahedronGeometry(r, 0), { flat: true, ...st }, o); }
  cone(part, r, h, n, st, o) { return this.add(part, new THREE.ConeGeometry(r, h, n, 1).translate(0, h / 2, 0), { flat: n < 7, ...st }, o); }
  tube(part, r0, r1, h, n, st, o) { return this.add(part, new THREE.CylinderGeometry(r1, r0, h, n, 1, !!st.open).translate(0, h / 2, 0), { flat: n < 7, ...st }, o); }
  ring(part, R, r, st, o, d = this.n([6, 20], [4, 12])) { return this.add(part, new THREE.TorusGeometry(R, r, ...d), st, o); }
  board(part, pts, thick, st, o, bevel = 0) { return this.add(part, new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -thick / 2), st, o); } // seen from the front
  // a flat piece between two rows of points, f(u, v) -> [x, y, z]; u runs along it (grow follows u)
  sheet(part, nu, nv, f, st, o) { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); if (i < nu && j < nv) { const q = j * (nu + 1) + i; I.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return this.add(part, g, { map: 'keep', grow: (x, y, z, u) => u, ...st }, o); }
  // a feather or leaf: root at 0, tip up, fold along the middle
  leaf(part, wide, tall, st, o, fold = 0.25, belly = 0.45) { const n = this.n(5, 3), at = t => wide * 0.5 * Math.sin(Math.PI * t ** (Math.log(0.5) / Math.log(belly))) * (1 - 0.25 * t) + 0.002; return this.sheet(part, n, 2, (t, s) => { const q = s * 2 - 1; return [q * at(t), t * tall, -Math.abs(q) * at(t) * fold * 2]; }, st, o); }
}
