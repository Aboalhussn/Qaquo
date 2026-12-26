// Colours and small tools for the snow mountain.
import * as THREE from 'three';
import { G as G0, join, paint, rng } from '../../core/kit.js';
// The same building bricks, but on low small rounded boxes are plain boxes and small balls have fewer sides.
let low = false; export const simple = v => { low = v; };
export const G = { ...G0, round: (w, h, d, r, c, b, seg) => (low && r < 0.3 ? G0.box(w, h, d, c, b) : G0.round(w, h, d, r, c, b, seg)), ball: (r, n, c, b) => G0.ball(r, low ? (n === 1 && r < 0.5 ? 0 : Math.min(n, r < 1.3 ? 1 : 2)) : n, c, b) };
export const C = { snow: 0xf3f8ff, snowMid: 0xd3e2fb, snowBlue: 0xa9c3f0, bank: 0x6f97de, ice: 0xaee6f6, iceMid: 0x6cc2ea, iceDeep: 0x2f7fcb, violet: 0x8f7bee, violetDeep: 0x5a4bc4, rock: 0x7079a2, rockDark: 0x454b78, rockLight: 0x959dc4, wood: 0xa9683f, woodDark: 0x5f3a2c, woodLight: 0xcf8f55, stone: 0x8e95b4, stoneDark: 0x6a7096, red: 0xe5414f, white: 0xfdfeff, navy: 0x27356e, gold: 0xffc24a, lamp: 0xffb347, window: 0xffcf70, teal: 0x1fa3a3, pine: 0x2f8580, pineDark: 0x1c4c63 };
const c0 = new THREE.Color(), c1 = new THREE.Color(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vn = new THREE.Vector3();
export const mix = (a, b, t) => c0.set(a).lerp(c1.set(b), Math.max(0, Math.min(1, t))).getHex();
export const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Loose triangles with one colour each. quad(..., want) turns the face so that it looks toward `want`.
export class Faces {
  constructor() { this.pos = []; this.col = []; }
  tri(a, b, c, col, want = null) {
    va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); vb.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); vn.crossVectors(va, vb); if (want && vn.x * want[0] + vn.y * want[1] + vn.z * want[2] < 0) { const t = b; b = c; c = t; vn.negate(); }
    c0.set(typeof col === 'function' ? col(vn.normalize()) : col); this.pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.col.push(c0.r, c0.g, c0.b);
  }
  quad(a, b, c, d, col, want) { this.tri(a, b, c, col, want); this.tri(a, c, d, col, want); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.computeVertexNormals(); return g; }
}
// Like k.along, but the profile may change on the way: prof(s, i) -> [[d, y], ...] listed from the road outward, side e = +1 right / -1 left.
export function ribbon(k, s0, s1, e, prof, color, { mat = 'solid', step = 4, cast = true, gaps = null } = {}) {
  const n = Math.max(1, Math.round((s1 - s0) / step)), F = new Faces(); let was = null;
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n, c = k.T.at(s), row = gaps && gaps(s) ? null : prof(s, i).map(([d, y]) => [c.x - Math.cos(c.h) * d * e, c.y + y, c.z + Math.sin(c.h) * d * e]);
    if (row && was) for (let j = 0; j < row.length - 1; j++) { const col = color(s, i, j); e > 0 ? (F.tri(was[j], was[j + 1], row[j], col), F.tri(row[j], was[j + 1], row[j + 1], col)) : (F.tri(was[j], row[j], was[j + 1], col), F.tri(row[j], row[j + 1], was[j + 1], col)); }
    was = row;
  }
  if (F.pos.length) k.add(F.geo(), 0, 0, 0, 0, mat, { cast });
}
// A round bent body through points [x, y, z, r]. col(u, v) with u along it and v = 0..1 around it (0.25 = top)
export function tube(P, seg, col, cap = true) {
  const n = P.length, pos = [], cc = [], idx = [], t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[Math.max(0, i - 1)], w = P[Math.min(n - 1, i + 1)]; t.set(w[0] - q[0], w[1] - q[1], w[2] - q[2]).normalize(); up.set(0, 1, 0); if (Math.abs(t.y) > 0.95) up.set(0, 0, 1); a.crossVectors(up, t).normalize(); b.crossVectors(t, a);
    for (let j = 0; j <= seg; j++) { const f = (j / seg) * Math.PI * 2, x = Math.cos(f) * p[3], y = Math.sin(f) * p[3] * (p[4] ?? 1); pos.push(p[0] + a.x * x + b.x * y, p[1] + a.y * x + b.y * y, p[2] + a.z * x + b.z * y); c0.set(col(i / (n - 1), j / seg)); cc.push(c0.r, c0.g, c0.b); }
  }
  const W = seg + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const q = i * W + j; idx.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); }
  if (cap) for (const [i, s] of [[0, 1], [n - 1, -1]]) { const m = pos.length / 3; pos.push(P[i][0], P[i][1], P[i][2]); cc.push(...cc.slice(i * W * 3, i * W * 3 + 3)); for (let j = 0; j < seg; j++) s > 0 ? idx.push(m, i * W + j + 1, i * W + j) : idx.push(m, i * W + j, i * W + j + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// One six-sided crystal, every face with its own shade so that it reads as cut ice even when it glows.
export function crystal(r, h, a, b, seed = 1) {
  const F = new Faces(), n = 6, ring = (R, y, w = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.283 + w; return [Math.cos(t) * R, y, Math.sin(t) * R]; }), lo = ring(r * 0.78, 0), hi = ring(r, h * 0.7), tip = [r * 0.25 * (hash(seed) - 0.5), h, r * 0.25 * (hash(seed, 2) - 0.5)];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, m = [(lo[i][0] + lo[j][0]) / 2, 0, (lo[i][2] + lo[j][2]) / 2], u = [0.1, 0.55, 0.85, 0.35, 0.7, 0.25][(i + Math.floor(seed)) % 6]; F.quad(lo[i], lo[j], hi[j], hi[i], mix(b, a, u), m); F.tri(hi[i], hi[j], tip, mix(mix(b, a, u + 0.25), 0xffffff, 0.35), [m[0], r, m[2]]); }
  return F.geo();
}
export function cluster(n, r, h, a, b, seed) { // several crystals leaning out of one foot
  const q = rng(seed), l = [crystal(r, h, a, b, seed)]; for (let i = 1; i < n; i++) { const t = (i / (n - 1)) * 6.283 + q(-0.3, 0.3), s = q(0.35, 0.7), lean = q(0.3, 0.75); l.push(crystal(r * s * 1.1, h * s, i % 3 ? a : mix(a, C.violet, 0.5), b, seed + i).rotateZ(-lean).rotateY(t).translate(Math.cos(t) * r * 0.7, -0.2, -Math.sin(t) * r * 0.7)); }
  return join(l);
}
export function rock(w, h, d, seed, cap = true) { // a broken block: grey-violet sides, snow on what looks up
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, F = new Faces(), V = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.78 + 0.42 * hash(Math.round(x * 50), Math.round(y * 50) + seed, Math.round(z * 50)), sq = 1 / Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) ** 0.5; V.push([x * k * sq * w / 2, (y * k * sq * 0.5 + 0.42) * h, z * k * sq * d / 2]); }
  for (let i = 0; i < V.length; i += 3) F.tri(V[i], V[i + 1], V[i + 2], n => (cap && n.y > 0.5 ? C.snow : mix(C.rockDark, hash(i, seed) < 0.5 ? C.rock : C.rockLight, clamp(0.25 + n.y * 0.6 + hash(i, seed, 3) * 0.5))));
  return F.geo();
}
export const icicle = (r, h, a = C.ice, b = C.white) => paint(new THREE.ConeGeometry(r, h, 5).rotateX(Math.PI).translate(0, -h / 2, 0), b, a);
export { join, paint, rng, THREE };
