// Repeated nature: pines, boulders, tufts, flowers.
import * as THREE from 'three';
import { G, join, paint, shade } from '../../core/kit.js';
import { h1, mix } from './surf.js';
// Lumpy faceted boulder, about 2 m wide, sitting a little into the ground.
export function rockGeo(seed, detail, flat = 0.8) {
  const g = new THREE.IcosahedronGeometry(1.1, detail), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = v => Math.round(v * 50), w = 0.76 + h1(q(x) + seed * 31, q(y), q(z)) * 0.42; p.setXYZ(i, x * w, Math.max(-0.35, Math.min(0.72, y * w)) * flat + 0.14, z * w); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) { const u = n.getY(i), k = h1(i, seed); c.set(u > 0.75 ? 0xcdc3c4 : u < -0.1 ? 0x6f6680 : mix(0x9c8fa2, 0xc2a08a, k)); for (let j = 0; j < 3; j++) { const d = 0.72 + 0.28 * Math.min(1, Math.max(0, p.getY(i + j) / 0.7)); col.set([c.r * d, c.g * d, c.b * d], (i + j) * 3); } }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
// Stone block with a chamfered top edge; bottom left open.
export const block = (w, h, d, c, b) => { const a = w / 2, e = d / 2, i = 0.09, P = [[-a, 0, -e], [a, 0, -e], [a, 0, e], [-a, 0, e], [-a, h - i, -e], [a, h - i, -e], [a, h - i, e], [-a, h - i, e], [-a + i, h, -e + i], [a - i, h, -e + i], [a - i, h, e - i], [-a + i, h, e - i]], v = [], q = (m, n, o, p) => { for (const t of [m, n, o, m, o, p]) v.push(...P[t]); }; for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; q(n, j, j + 4, n + 4); q(n + 4, j + 4, j + 8, n + 8); } q(11, 10, 9, 8); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return paint(g, c, b); };
// Alpine pine, 1 unit = 1 m, 9 m tall. snow = 0..1 on the tops of the branches.
export function pineGeo(P, { snow = 0, seg = 9, tiers = 5, seed = 1 } = {}) {
  const pos = [], col = [], idx = [], c = new THREE.Color(), deep = new THREE.Color(0x164f42), mid = new THREE.Color(P.pine), tip = new THREE.Color(P.pineLight), sn = new THREE.Color(P.snow);
  const V = (x, y, z, k) => { pos.push(x, y, z); col.push(k.r, k.g, k.b); return pos.length / 3 - 1; };
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1), y = 1.5 + 5.6 * f, R = 2.35 * Math.pow(1 - f * 0.78, 0.95), H = 2.7 - f * 0.65, ox = (h1(seed, t) - 0.5) * 0.25, oz = (h1(seed, t, 2) - 0.5) * 0.25, a0 = h1(t, seed) * 6, top = V(ox * 0.5, y + H, oz * 0.5, c.copy(snow ? sn : mid)), A = [], B = [];
    for (let i = 0; i < seg; i++) { const a = a0 + (i / seg) * 6.2832, l = i & 1 ? 0.76 : 1.04, r = R * l * (0.92 + h1(i, t, seed) * 0.18), C = Math.cos(a), S = Math.sin(a); A.push(V(ox + C * r * 0.52, y + H * 0.36, oz + S * r * 0.52, c.copy(mid).lerp(tip, 0.25).lerp(sn, snow * (i & 1 ? 0.55 : 0.9)))); B.push(V(ox + C * r, y - (i & 1 ? 0.05 : 0.4), oz + S * r, c.copy(tip).lerp(sn, snow * (i & 1 ? 0 : 0.35)))); }
    const u = V(ox, y + H * 0.22, oz, deep);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; idx.push(top, A[j], A[i], A[i], A[j], B[i], A[j], B[j], B[i], u, B[i], B[j]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return join([g, G.cyl(0.34, 0.2, 2.6, 5, P.trunk, shade(P.trunk, -0.35), true).translate(0, -0.6, 0)]);
}
const blade = (x, z, a, h, w, c0, c1) => { const g = new THREE.BufferGeometry(), C = Math.cos(a), S = Math.sin(a), l = h * 0.35; g.setAttribute('position', new THREE.Float32BufferAttribute([x - C * w, 0, z - S * w, x + C * w, 0, z + S * w, x - S * l, h, z + C * l], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); const a0 = new THREE.Color(c0), b = new THREE.Color(c1); g.setAttribute('color', new THREE.Float32BufferAttribute([a0.r, a0.g, a0.b, a0.r, a0.g, a0.b, b.r, b.g, b.b], 3)); return g; };
export const tuftGeo = P => join(Array.from({ length: 7 }, (_, i) => blade(Math.cos(i * 2.4) * 0.16, Math.sin(i * 2.4) * 0.16, i * 2.4, 0.38 + h1(i, 3) * 0.3, 0.06, P.grassLight, i % 3 ? 0xc6ec74 : 0xe8e08a)));
export const flowerGeo = (P, cols) => join([...Array.from({ length: 4 }, (_, i) => blade(Math.cos(i * 1.7) * 0.18, Math.sin(i * 1.7) * 0.18, i * 1.7, 0.3, 0.05, P.grassLight, 0xc6ec74)), ...Array.from({ length: 4 }, (_, i) => { const a = i * 1.571 + 0.4, r = 0.24; return paint(new THREE.CircleGeometry(0.1, 5).rotateX(-1.25).rotateY(a), cols[i % cols.length]).translate(Math.cos(a) * r, 0.3 + h1(i, 9) * 0.16, Math.sin(a) * r); })]);
// Rounded boxes cost 100 triangles: plain ones on phones and for thin parts.
export const lean = low => ({ ...G, round: (w, h, d, r, c, b) => (low || r <= 0.06 ? G.box(w, h, d, c, b) : G.round(w, h, d, r, c, b)) });
