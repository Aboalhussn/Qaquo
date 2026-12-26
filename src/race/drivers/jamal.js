// نعسان (Naasan, "sleepy"): the most relaxed camel on the road. Half-closed eyes over low sunglasses,
// split lip with a side smile, curly tuft, summer shirt, and a hump under a woven blanket.
import * as THREE from 'three';
import { arm, torso } from '../karts/driver.js';
import { curve, patch } from '../karts/kit.js';

const COAT = 0xe2ab66, DEEP = 0xb5773c, CREAM = 0xf8dfb4, CURL = 0x8a5128, CURL2 = 0xa86a38, LASH = 0x2b1710, GOLD = 0xffb81f;
const TEAL = 0x12a5a0, TEAL2 = 0x0c7f80, PINK = 0xf0407e, SUN = 0xffcb3d, WHITE = 0xfff6e4, NAVY = 0x243a86, LENS = 0x12141f;

const st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (...d) => Math.exp(-d.reduce((s, [v, w]) => s + (v / w) ** 2, 0)); // soft blob: pairs of [distance, width]

// Paint soft light and shade on parts already added. fn(x, y, z) -> [hex, amount]
export function airbrush(b, from, fn) {
  const c = new THREE.Color(), k = new THREE.Color();
  for (const g of b.bins.trim.slice(from)) { const p = g.attributes.position, a = g.attributes.color; for (let i = 0; i < p.count; i++) { const [hex, amt] = fn(p.getX(i), p.getY(i), p.getZ(i)); c.fromBufferAttribute(a, i).lerp(k.set(hex), Math.min(1, Math.max(0, amt))); a.setXYZ(i, c.r, c.g, c.b); } }
}
const count = b => b.bins.trim?.length ?? 0;
// Drop faces nobody can see (backs of eyes and lamps, cloth lining). run() adds parts; drop(nx, ny, nz, x, y, z) picks faces by direction and centre.
export function trimmed(b, run, drop) {
  const before = Object.fromEntries(Object.entries(b.bins).map(([k, v]) => [k, v.length])), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
  run();
  for (const [k, gs] of Object.entries(b.bins)) for (const g of gs.slice(before[k] ?? 0)) {
    const p = g.attributes.position, ix = g.index.array, out = [];
    for (let i = 0; i < ix.length; i += 3) { A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]); C.fromBufferAttribute(p, ix[i + 2]); m.copy(A).add(B).add(C).divideScalar(3); n.crossVectors(B.sub(A), C.sub(A)).normalize(); if (!drop(n.x, n.y, n.z, m.x, m.y, m.z)) out.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setIndex(out);
  }
}

// Bend a flat patch over any surface. at(x, y, lift) -> [x, y, z]; out(p) -> outward direction.
function wrap(b, color, geo, at, out) {
  const g = geo.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i), p.getY(i), p.getZ(i)));
  g.computeVertexNormals(); const n = g.attributes.normal, o = out([p.getX(0), p.getY(0), p.getZ(0)]);
  if (n.getX(0) * o[0] + n.getY(0) * o[1] + n.getZ(0) * o[2] < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); }
  b.add(color, g);
}
// Flat fan with a free outline: discs and flowers.
export function disc(r, n, f = () => 1) { const p = [0, 0, 0], ix = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = r * f(a); p.push(Math.cos(a) * q, Math.sin(a) * q, 0); ix.push(0, 1 + i, 1 + (i + 1) % n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }
// Make sure every swept tube on this builder has its faces pointing out.
export function soundSweeps(b) {
  const sweep = b.sweep; b.sweep = function (...a) {
    const A0 = a[1][0], A1 = a[1].at(-1); if (!a[3]?.up && Math.abs(A1[1] - A0[1]) > Math.hypot(A1[0] - A0[0], A1[2] - A0[2]) * 0.8) a[3] = { ...a[3], up: [0, 0, 1] }; // upright tubes must not twist
    const from = count(this), r = sweep.apply(this, a);
    for (const g of this.bins.trim.slice(from)) {
      const p = g.attributes.position.array, ix = g.index.array; let v = 0;
      for (let i = 0; i < ix.length; i += 3) { const [A, B, C] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3]; v += p[A] * (p[B + 1] * p[C + 2] - p[B + 2] * p[C + 1]) - p[A + 1] * (p[B] * p[C + 2] - p[B + 2] * p[C]) + p[A + 2] * (p[B] * p[C + 1] - p[B + 1] * p[C]); }
      if (v < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); }
    }
    return r;
  };
  return b;
}
// A springy curl of wool. n = outward, s = the way it rolls.
function curl(b, color, at, n, s, R, r, turn = 4.4) {
  const pts = []; for (let i = 0; i <= 7; i++) { const k = i / 7, a = k * turn, q = R * (1 - 0.5 * k); pts.push(at.map((v, j) => v + n[j] * (R * 0.9 - q * Math.cos(a)) + s[j] * q * Math.sin(a))); }
  b.sweep(color, pts, [r * 0.8, r, r * 0.95, r * 0.75, r * 0.3], { segs: 7, sides: 5, up: [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]] });
}

// Three thick fingers and a thumb around the wheel, with darker tips.
function mitt(t, color, tip, [x, y, z]) {
  t.ball(color, 0.05, 0.054, 0.05, x, y, z, { both: true, segs: 9 });
  for (let i = 0; i < 3; i++) { const v = y + 0.036 - i * 0.036; t.sweep(color, [[x + 0.034, v, z - 0.018], [x + 0.016, v, z - 0.074], [x - 0.036, v - 0.002, z - 0.064], [x - 0.048, v, z - 0.022]], [0.016, 0.0235, 0.0225, 0.013], { segs: 5, sides: 6, both: true, color: i => i > 3 ? tip : color }); }
  t.sweep(color, [[x - 0.008, y + 0.036, z + 0.016], [x - 0.045, y + 0.058, z - 0.012], [x - 0.064, y + 0.044, z - 0.046]], [0.023, 0.022, 0.014], { segs: 4, sides: 5, both: true });
}

// ---- the long head: rings along Z, so the muzzle can be shaped and painted freely
const smirk = x => st(-0.02, 0.05, x); // the smile climbs on one side
const lipLine = (x, z) => -0.134 + 1.1 * x * x + 0.026 * st(0.01, 0.115, x) + (0.016 + 0.05 * smirk(x)) * st(-0.36, -0.17, z) ** 1.3;
const lipEnd = x => -0.245 + 0.05 * smirk(x);
function camelHead(low) {
  const zb = 0.185, zf = -0.41, rb = 0.13, rf = 0.085, N = low ? 23 : 28, M = low ? 20 : 30;
  const W = curve([-0.41, 0.108], [-0.33, 0.12], [-0.24, 0.101], [-0.16, 0.112], [-0.06, 0.15], [0.05, 0.152], [0.185, 0.12]);
  const T = curve([-0.41, 0.0], [-0.32, 0.018], [-0.25, 0.018], [-0.19, 0.045], [-0.11, 0.12], [-0.03, 0.185], [0.05, 0.205], [0.185, 0.15]);
  const B = curve([-0.41, -0.155], [-0.32, -0.182], [-0.22, -0.166], [-0.1, -0.142], [0.03, -0.12], [0.185, -0.05]);
  const zs = []; const cb = 6, cf = 9;
  for (let i = 0; i < cb; i++) { const a = i / cb * Math.PI / 2; zs.push([zb - rb * (1 - Math.cos(a)), Math.sin(a)]); }
  for (let i = 0, n = N - cb - cf; i <= n; i++) zs.push([zb - rb + (zf + rf - zb + rb) * i / n, 1]);
  for (let i = cf - 1; i >= 0; i--) { const a = i / cf * Math.PI / 2; zs.push([zf + rf * (1 - Math.cos(a)), Math.sin(a)]); }
  const p = [], uv = [], ix = [], R = zs.length, S = M + 1;
  zs.forEach(([z, k], i) => {
    for (let j = 0; j <= M; j++) {
      const a = j / M * Math.PI * 2, t = T(z), b = B(z), m = (t + b) / 2, h = (t - b) / 2, sx = -Math.sin(a), sy = -Math.cos(a);
      let x = Math.sign(sx) * Math.abs(sx) ** 0.88 * W(z) * k, y = m + Math.sign(sy) * Math.abs(sy) ** 0.94 * h * k, Z = z; if (Math.abs(x) < 1e-6) x = 0;
      if (y > m) x *= 1 - 0.16 * ((y - m) / h) ** 2 * st(-0.14, -0.2, z); // muzzle narrows toward the bridge
      const ax = Math.abs(x), fr = st(-0.24, -0.36, z);
      const up = bell([ax - 0.056, 0.05], [y + 0.082, 0.045]) * fr; Z -= up * 0.034; x += Math.sign(x) * up * 0.012; y -= up * 0.01;   // two soft lip lobes
      Z += bell([x, 0.016], [y + 0.07, 0.05]) * fr * 0.03 * st(-0.122, -0.108, y);                                                                  // the split
      const ns = bell([ax - 0.056, 0.026], [y + 0.012, 0.022]) * st(-0.28, -0.35, z); Z -= ns * 0.012; y += ns * 0.012;          // nostril rims
      const L = lipLine(x, z), in_ = st(lipEnd(x) + 0.02, lipEnd(x) - 0.03, z), d = y - L; const g = in_ * bell([d, 0.011]); x *= 1 - g * 0.07; Z += g * fr * 0.022;
      const lo = in_ * bell([d + 0.034, 0.024]) * fr; Z -= lo * 0.004; y -= lo * 0.012;                                     // hanging lower lip
      const ch = bell([ax - 0.118, 0.05], [y + 0.045, 0.045], [z + 0.155, 0.05]) * (x > 0 ? 1.1 : 0.55); x += Math.sign(x) * ch * 0.018; // cheek pushed up by the smile
      p.push(x, y, Z); uv.push(j / M, i / (R - 1));
    }
  });
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < M; j++) { const a = i * S + j, b = a + 1, c = a + S, d = c + 1; ix.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < R; i++) { const a = i * S, b = a + M, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  // Every pixel is painted from its place on the head, so nothing stretches along the muzzle.
  const res = low ? 384 : 768, cv = document.createElement('canvas'); cv.width = cv.height = res; const q = cv.getContext('2d'), im = q.createImageData(res, res);
  const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255], C = { coat: rgb(COAT), deep: rgb(DEEP), cream: rgb(CREAM), dark: rgb(0x5a2a1c), blush: rgb(0xe0683f), night: rgb(0x3a1a14), lite: rgb(0xf6cd90) };
  const c = [0, 0, 0], mix = (k, a) => { a = Math.min(1, Math.max(0, a)); for (let i = 0; i < 3; i++) c[i] += (k[i] - c[i]) * a; };
  for (let r = 0; r < res; r++) for (let s = 0; s < res; s++) {
    const fi = (1 - (r + 0.5) / res) * (R - 1), fj = (s + 0.5) / res * M, i = Math.min(R - 2, Math.floor(fi)), j = Math.min(M - 1, Math.floor(fj)), u = fi - i, v = fj - j, A = (i * S + j) * 3, D = A + S * 3;
    const P = o => (p[A + o] * (1 - v) + p[A + 3 + o] * v) * (1 - u) + (p[D + o] * (1 - v) + p[D + 3 + o] * v) * u, x = P(0), y = P(1), z = P(2), ax = Math.abs(x);
    c[0] = C.coat[0]; c[1] = C.coat[1]; c[2] = C.coat[2];
    mix(C.lite, 0.55 * bell([ax, 0.05], [z + 0.2, 0.13]) * st(0, 0.03, y));                       // light bridge
    mix(C.deep, 0.5 * st(-0.06, -0.15, y) * st(-0.2, -0.05, z));                                  // under the jaw
    mix(C.deep, 0.6 * bell([ax - 0.085, 0.07], [y - 0.125, 0.06], [z + 0.12, 0.08]));             // eye sockets
    mix(C.cream, 0.92 * st(-0.18, -0.36, z + 0.25 * Math.max(0, y + 0.02)) * st(0.012, -0.045, y)); // pale muzzle
    mix(C.blush, 0.34 * bell([ax - 0.12, 0.05], [y + 0.03, 0.035], [z + 0.15, 0.05]));
    mix(C.deep, 0.55 * bell([x, 0.008], [y + 0.07, 0.045]) * st(-0.28, -0.36, z));                 // split of the lip
    const e = lipEnd(x), L = lipLine(x, z), on = st(e + 0.006, e - 0.006, z); mix(C.deep, 0.65 * on * bell([y - L + 0.012, 0.016])); mix(C.dark, on * st(0.0062, 0.0035, Math.abs(y - L)));
    mix(C.dark, 0.75 * bell([z - e - 0.002, 0.006], [y - lipLine(x, e) - 0.004, 0.014]) * st(0.04, 0.06, x));                   // dimple
    const a = 0.75, nx = ax - 0.056, ny = y + 0.012, na = nx * Math.cos(a) + ny * Math.sin(a), nb = -nx * Math.sin(a) + ny * Math.cos(a); if (z < -0.3) { mix(C.deep, 0.6 * bell([na, 0.034], [nb, 0.02])); mix(C.night, st(1.1, 0.8, Math.hypot(na / 0.023, (nb + na * na * 9) / 0.0085))); }
    if (z < -0.29 && y < 0 && y > L + 0.018) for (const [fx, fy] of [[0.062, -0.075], [0.08, -0.092], [0.052, -0.098], [0.092, -0.066]]) mix(C.deep, 0.7 * st(0.0042, 0.0022, Math.hypot(ax - fx, y - fy))); // whisker dots
    const o = (r * res + s) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255;
  }
  q.putImageData(im, 0, 0); const texture = new THREE.CanvasTexture(cv); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return { geometry: g, texture };
}

const SEAT = [0, 0.82, 0.0], SCALE = 1.1;
export const jamal = {
  neck: [0, 0.86, -0.1], seat: SEAT, scale: SCALE,
  head(h) {
    const low = h.quality === 'low'; soundSweeps(h);
    // eyes: heavy lids, long lashes, looking lazily to one side
    h.mark('eyes'); for (const s of [-1, 1]) {
      const E = [s * 0.08, 0.142, -0.108], r = 0.062, q = (x, y, z) => [E[0] + x, E[1] + y, E[2] + z];
      trimmed(h, () => {
      h.ball(0xfffdf6, r, r, r, ...E, { segs: 12 });
      h.ball(0x7a4216, 0.034, 0.036, 0.016, ...q(0.01, -0.012, -0.05), { segs: 11 }); h.ball(0x140a08, 0.019, 0.022, 0.01, ...q(0.012, -0.014, -0.061), { segs: 10 });
      h.ball(0xffffff, 0.0075, 0.0075, 0.004, ...q(0.024, -0.007, -0.068), { segs: 6 });
      }, (x, y, z) => z > 0.35 || y > 0.75);
      const tilt = s * -0.14, open = s > 0 ? 0.06 : -0.05, lid = new THREE.SphereGeometry(r * 1.1, low ? 10 : 16, low ? 4 : 5, 0, Math.PI * 2, 0, Math.PI / 2 - 0.02); lid.rotateX(open); lid.rotateZ(tilt); lid.translate(...E); h.add(0xc98c4c, lid);
      const edge = a => { const R = r * 1.115, v = new THREE.Vector3(Math.sin(a) * R, 0, -Math.cos(a) * R).applyEuler(new THREE.Euler(open, 0, 0)).applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt); return q(v.x, v.y, v.z); };
      h.sweep(LASH, [-1.25, -0.7, 0, 0.7, 1.25].map(edge), [0.004, 0.0085, 0.009, 0.0085, 0.004], { segs: 10, sides: 5 });
      for (const a of low ? [0.98, 1.26] : [0.7, 0.98, 1.26]) { const e = edge(s * a), l = edge(s * (a + 0.16)); h.sweep(LASH, [e, [l[0] + s * 0.014, l[1] - 0.004, l[2] - 0.016], [l[0] + s * 0.032, l[1] + 0.014, l[2] - 0.022]], [0.0065, 0.005, 0.001], { segs: 4, sides: 4 }); }
      // brows: one lifted
      const up = s > 0 ? 0.022 : 0; h.sweep(CURL, [q(s * -0.052, 0.056 + up * 0.3, -0.045), q(s * -0.01, 0.076 + up, -0.044), q(s * 0.042, 0.066 + up, -0.022), q(s * 0.074, 0.036 + up * 0.6, 0.004)], [0.009, 0.016, 0.014, 0.003], { segs: 8, sides: 6 });
    }
    // sunglasses, low on the nose
    h.mark('glasses'); const Z = -0.212, lens = (a, b) => patch({ a, b, n: 3.2, dome: 0.012, segs: 22, rings: 2 });
    h.mark('glasses'); for (const s of [-1, 1]) {
      const put = (g, z) => { g.scale(1, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = 1 - 0.13 * (y < 0 ? -y / 0.04 : 0); p.setXYZ(i, s * 0.083 + x * k + s * 0.004, 0.064 + y + s * x * 0.1, Z - z - p.getZ(i) + Math.abs(s * 0.083 + x) * 0.22); } const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); return g; };
      h.add(LENS, put(lens(0.061, 0.04), 0.006)); h.add(0x3d4a78, put(patch({ a: 0.05, b: 0.012, n: 2.4, segs: 14, rings: 1 }).translate(0, 0.02, 0.011), 0.006));
      h.add(0xe8f4ff, put(patch({ a: 0.0055, b: 0.016, n: 3, rot: -0.5, segs: 8, rings: 1 }).translate(-0.028, 0.008, 0.013), 0.007));
      const loop = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** 0.625 * 0.063, y = Math.sign(n) * Math.abs(n) ** 0.625 * 0.042, k = 1 - 0.13 * (y < 0 ? -y / 0.04 : 0); return [s * 0.087 + x * k, 0.064 + y + s * x * 0.1, Z + Math.abs(s * 0.083 + x) * 0.22]; });
      h.tube(GOLD, loop, 0.0068, { segs: 18, sides: 4, closed: true });
      h.tube(GOLD, [[s * 0.148, 0.078, Z + 0.032], [s * 0.164, 0.088, -0.12], [s * 0.166, 0.11, -0.02], [s * 0.15, 0.125, 0.05]], 0.0065, { segs: 8, sides: 4 });
    }
    h.tube(GOLD, [[-0.026, 0.07, Z + 0.004], [0, 0.079, Z - 0.004], [0.026, 0.07, Z + 0.004]], 0.007, { segs: 6, sides: 5 });
    // ears: small, turned out, with a pale inside
    h.mark('ears'); const ear = (w, o) => (u, v) => { const k = Math.max(0.1, Math.sin(Math.min(1, u * 0.86 + 0.14) * Math.PI)) ** 0.7 * w, a = (v - 0.5) * 2, n = 1 - a * a; return [0.125 + u * 0.12 + a * k * 0.12, 0.155 + u * 0.045 + a * k, 0.075 + u * 0.03 + n * 0.022 - o]; };
    h.sheet(COAT, ear(0.036, 0), { nu: low ? 4 : 5, nv: 3, thick: 0.009, both: true }); trimmed(h, () => h.sheet(0xf0b089, (u, v) => ear(0.024, 0.013)(0.1 + u * 0.74, v), { nu: 4, nv: 2, thick: 0.004, both: true }), (x, y, z) => z > 0);
    // curls: a high fluffy tuft that rolls to one side
    h.mark('curls'); const top = [[-0.075, 0.18, -0.045, CURL2], [-0.03, 0.2, -0.062, CURL], [0.02, 0.2, -0.062, CURL2], [0.07, 0.185, -0.045, CURL], [-0.095, 0.185, 0.02, CURL], [-0.045, 0.215, 0.005, CURL2], [0.05, 0.215, 0.0, CURL2], [0.095, 0.185, 0.02, CURL2], [-0.07, 0.195, 0.075, CURL2], [0.04, 0.21, 0.07, CURL], [0.08, 0.18, 0.085, CURL], [-0.04, 0.17, 0.13, CURL], [0.03, 0.17, 0.135, CURL2], [0.0, 0.12, 0.17, CURL]];
    trimmed(h, () => h.ball(CURL, 0.105, 0.075, 0.1, 0, 0.17, 0.035, { segs: 12 }), (x, y) => y < 0);
    trimmed(h, () => top.forEach(([x, y, z, col], i) => { if (low && i % 3 === 2) return; const n = new THREE.Vector3(x * 3.2, 0.9 - Math.max(0, z) * 3, (z - 0.02) * 4).normalize(); curl(h, col, [x, y, z], n.toArray(), [i % 3 ? 0.95 : -0.85, 0.1, i % 2 ? -0.35 : 0.3], (low ? 0.044 : 0.036) + (i % 3) * 0.004, low ? 0.028 : 0.0225); }), (x, y) => y < -0.6);
    curl(h, CURL2, [0.01, 0.262, -0.02], [0, 1, -0.2], [0.95, 0, -0.2], 0.036, 0.022); curl(h, CURL, [-0.035, 0.255, 0.03], [-0.2, 1, 0], [0.9, 0, 0.3], 0.034, 0.022); curl(h, CURL2, [0.04, 0.25, 0.035], [0.2, 1, 0], [0.9, 0, 0.3], 0.032, 0.021);
    h.mark('nape'); [[0.13, 0.168, 0], [0.04, 0.192, 1]].forEach(([y, z, i]) => trimmed(h, () => h.sweep(i ? CURL2 : CURL, [[0, y + 0.05, z - 0.02], [0, y - 0.02, z + 0.004], [i ? -0.024 : 0.024, y - 0.11, z + (i ? -0.012 : 0.022)]], [0.034, 0.056, 0.002], { segs: 5, sides: 6, flat: 0.5 }), (x, y, z) => z < -0.3));
    // little beard under the chin
    h.mark('beard'); for (const [x, z, l, c] of [[-0.036, -0.27, 0.06, CURL2], [0.036, -0.27, 0.06, CURL], [0, -0.29, 0.08, CURL], [0, -0.23, 0.09, CURL2]]) h.sweep(c, [[x, -0.155, z], [x * 1.3, -0.17 - l * 0.4, z - 0.004], [x * 0.9, -0.17 - l * 0.8, z + 0.012], [x * 0.4, -0.17 - l, z + 0.03]], [0.02, 0.024, 0.014, 0.001], { segs: 5, sides: 5 });
    return camelHead(low);
  },
  body(t) {
    const low = t.quality === 'low'; soundSweeps(t); const i0 = count(t);
    t.mark('torso'); trimmed(t, () => torso(t, { color: COAT, w: 0.19, depth: 0.135, waist: 0.145 }), (x, y, z, X, Y, Z) => Z > 0.02 && Y < 0.3 || y < -0.9);
    // the long neck: dips forward from the chest, then climbs to the head
    t.mark('neck'); t.sweep(COAT, [[0, 0.2, 0.0], [0, 0.29, -0.095], [0, 0.41, -0.18], [0, 0.56, -0.195], [0, 0.72, -0.135], [0, 0.85, -0.055]], [0.14, 0.135, 0.114, 0.096, 0.09, 0.098], { segs: 12, sides: 13 });
    airbrush(t, i0, (x, y, z) => y > 0.24 ? [z < -0.13 - Math.max(0, y - 0.62) * -0.35 ? CREAM : DEEP, z < -0.13 + Math.max(0, y - 0.62) * 0.35 ? 0.32 : 0.28 * st(-0.12, 0.0, z)] : [CREAM, 0.35]);
    // throat wool
    t.mark('wool'); const H = [];
    for (let r = 0; r < 5; r++) for (const x of r % 2 ? [-0.034, 0.034] : low ? [0] : [-0.062, 0, 0.062]) H.push([x, 0.7 - r * 0.07, r]);
    const front = curve([0.3, -0.235], [0.41, -0.29], [0.56, -0.288], [0.72, -0.222]);
    trimmed(t, () => H.forEach(([x, y, r], i) => { const z = front(y) + x * x * 7; t.sweep(i % 2 ? CURL : CURL2, [[x, y + 0.05, z + 0.012], [x * 1.1, y - 0.01, z - 0.008], [x * 1.05, y - 0.07, z - 0.022], [x * 0.6 + 0.012, y - 0.135, z - 0.034]], [0.022, 0.046, 0.036, 0.001], { segs: 5, sides: 5 }); }), (x, y, z) => z > 0.45);

    // short mane down the back of the neck
    t.mark('mane'); [[0.8, 0.02], [0.72, -0.018], [0.64, -0.052], [0.56, -0.078], [0.48, -0.07]].forEach(([y, z], i) => t.sweep(i % 2 ? CURL : CURL2, [[0, y + 0.045, z - 0.014], [0, y - 0.01, z + 0.004], [i % 2 ? 0.022 : -0.022, y - 0.075, z + 0.02]], [0.03, 0.052, 0.002], { segs: 4, sides: 6, flat: 0.55 }));

    // hump
    t.mark('hump'); const HC = [0, 0.29, 0.165], HR = [0.175, 0.225, 0.155], i1 = count(t);
    trimmed(t, () => t.ball(COAT, ...HR, ...HC, { segs: 14 }), (x, y, z, X, Y, Z) => Z < 0.075 && Y < 0.4); airbrush(t, i1, (x, y) => [DEEP, 0.45 * st(0.34, 0.12, y)]);
    t.mark('tuft'); [[0, 0.51, 0.15], [-0.05, 0.5, 0.135], [0.05, 0.5, 0.135], [0, 0.505, 0.195], [-0.085, 0.475, 0.16], [0.085, 0.475, 0.16]].slice(low ? 2 : 0).forEach(([x, y, z], i) => curl(t, i % 2 ? CURL : CURL2, [x, y, z], new THREE.Vector3(x * 5, 1, (z - 0.15) * 5).normalize().toArray(), [i % 2 ? 0.9 : -0.9, 0, 0.35], 0.028, 0.0185));
    // woven blanket hanging down the back of the hump
    t.mark('blanket'); const drape = (x, f, g = 0.012) => { const k = Math.sqrt(Math.max(0.05, 1 - (x / (HR[0] + g)) ** 2)), a = 0.42 + f * 1.42; return [x, HC[1] + (HR[1] + g) * Math.cos(a) * k, HC[2] + (HR[2] + g) * Math.sin(a) * k + 0.03 * Math.max(0, f - 0.8)]; };
    const nx = 13, ny = 11, weave = (i, j) => { const m = Math.abs(j - 6), r = i; if (m === 6 || r === 0 || r === ny - 1) return GOLD; if (m === 5) return NAVY; if (r === 1 || r === ny - 2) return r % 2 ? PINK : WHITE; const d = Math.abs(((r - 2) % 6) - 2.5) * 1 + Math.abs(m % 6 - 0) * 0.9; return d < 1.2 ? SUN : d < 2.3 ? PINK : d < 3.3 ? WHITE : d < 4.4 ? TEAL : 0xc8243e; };
    trimmed(t, () => t.sheet(PINK, (u, v) => drape((v - 0.5) * 0.29, u), { nu: ny, nv: nx, thick: 0.008, color: (i, j, back) => back ? NAVY : weave(i, j) }), (x, y, z) => z < -0.3 || y < -0.7);
    for (let i = 0; i < 7; i++) { const x = -0.132 + i * 0.044, b = drape(x, 1.02, 0.016), c = [SUN, PINK, TEAL][i % 3]; t.add(GOLD, new THREE.OctahedronGeometry(0.015, 0).translate(...b)); t.add(c, new THREE.ConeGeometry(0.019, 0.09, 5, 1, true).translate(b[0], b[1] - 0.048, b[2] + 0.002)); }

    // open summer shirt
    t.mark('shirt'); const w = curve([-0.04, 0.163], [0.12, 0.175], [0.245, 0.212], [0.3, 0.188], [0.35, 0.135]), body = (a, y, g = 0) => [Math.sin(a) * (w(y) + g), y, -Math.cos(a) * (w(y) * 0.735 + g) + 0.006];
    const gap = y => 0.62 - 0.32 * st(0.25, 0.0, y) + 0.25 * st(0.24, 0.34, y);
    trimmed(t, () => t.sheet(TEAL, (u, v) => { const y = -0.03 + v * 0.375, g = gap(y); return body(g + u * (Math.PI * 2 - 2 * g), y); }, { nu: 17, nv: 4, thick: 0.007 }), (x, y, z, X, Y, Z) => x * X + z * Z < 0 && Z > -0.05);
    t.mark('flowers'); const outward = p => [p[0], 0, p[2]], onShirt = (a0, y0, col, geo, g = 0.013) => wrap(t, col, geo, (x, y, z) => body(a0 + x / 0.17, y0 + y, g + z), outward);
    const sunny = (a, y, s, col, mid) => { onShirt(a, y, col, disc(s, low ? 12 : 18, a => 0.62 + 0.38 * Math.cos(a * 6))); onShirt(a, y, mid, disc(s * 0.36, 7), 0.018); };
    for (const s of [-1, 1]) { sunny(s * 0.98, 0.2, 0.042, SUN, PINK); sunny(s * 0.72, 0.09, 0.034, WHITE, SUN); sunny(s * 1.4, 0.07, 0.036, PINK, SUN); sunny(s * 2.05, 0.09, 0.036, SUN, PINK); sunny(s * 2.5, 0.275, 0.034, PINK, SUN); }
    t.mark('collar'); t.sweep(TEAL2, [[-0.062, 0.1, -0.158], [-0.112, 0.24, -0.152], [-0.128, 0.335, -0.09], [-0.122, 0.375, 0.01], [0, 0.39, 0.082], [0.122, 0.375, 0.01], [0.128, 0.335, -0.09], [0.112, 0.24, -0.152], [0.062, 0.1, -0.158]], [0.012, 0.036, 0.036, 0.034, 0.036, 0.034, 0.036, 0.036, 0.012], { segs: 16, sides: 6, flat: 0.34, up: [0, 0.35, -1] });
    // gold chain
    t.mark('chain'); trimmed(t, () => { const chain = Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.7; return [Math.sin(a) * 0.118, 0.345 - Math.cos(a) * 0.055, -0.1 - Math.cos(a) * 0.112]; }); t.tube(GOLD, chain, 0.0085, { segs: 12, sides: 4 }); t.ball(GOLD, 0.021, 0.024, 0.009, 0, 0.262, -0.222, { segs: 9 }); t.ball(0x2f7bff, 0.011, 0.012, 0.007, 0, 0.262, -0.23, { segs: 7 }); }, (x, y, z) => z > 0.3);

    // arms: loose sleeves, woolly forearms, hands on the wheel
    t.mark('arms'); const A = { shoulder: [0.175, 0.265, 0.005], elbow: [0.295, 0.125, -0.105], wrist: [0.192, 0.25, -0.33] }, i2 = count(t);
    trimmed(t, () => arm(t, { ...A, color: COAT, radii: [0.07, 0.062, 0.058, 0.06, 0.044], segs: 8 }), (x, y, z, X, Y, Z) => Z > -0.055); airbrush(t, i2, (x, y, z) => [CREAM, 0.4 * st(-0.18, -0.32, z)]);
    t.mark('sleeves'); t.sweep(TEAL, [[0.13, 0.285, 0.008], [0.19, 0.258, -0.002], [0.245, 0.205, -0.04], [0.285, 0.155, -0.082]], [0.062, 0.081, 0.083, 0.09], { segs: 7, sides: 10, both: true, color: (i, j) => i === 6 ? SUN : i === 5 ? TEAL2 : i > 1 && (i + j * 2) % 5 === 0 ? WHITE : (i + j * 2) % 5 === 3 && i > 1 ? PINK : TEAL });
    t.mark('arms'); if (!low) for (const [k, a, c] of [[0.12, 0.2, CURL2], [0.62, 0.6, CURL2]]) { const p = A.elbow.map((v, i) => v + (A.wrist[i] - v) * k), ox = Math.cos(a), oy = -Math.sin(a) * 0.6 - 0.25, r = 0.046; t.sweep(c, [[p[0] + ox * r * 0.8, p[1] + oy * r * 0.8, p[2]], [p[0] + ox * r * 1.25, p[1] + oy * r * 1.25 - 0.008, p[2] + 0.028], [p[0] + ox * r * 1.35, p[1] + oy * r * 1.35 - 0.02, p[2] + 0.066]], [0.012, 0.018, 0.001], { segs: 4, sides: 4, both: true }); }
    t.mark('hands'); mitt(t, 0xc4884a, 0x7a4a26, [0.182, 0.285, -0.372]);
    // simple wooden bead bracelet on one wrist, gold on the other
    t.mark('beads'); if (!low) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; t.add(i % 3 ? 0x8a3f1f : 0x2fb8c9, new THREE.IcosahedronGeometry(0.0175, 0).translate(0.2 + Math.cos(a) * 0.047, 0.238 + Math.sin(a) * 0.045, -0.312 - Math.sin(a) * 0.014)); }
    t.tube(GOLD, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [-0.2 + Math.cos(a) * 0.05, 0.238 + Math.sin(a) * 0.05, -0.312 - Math.sin(a) * 0.014]; }), 0.0095, { segs: 14, sides: 5, closed: true });
  },
};
