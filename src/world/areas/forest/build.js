// Small building helpers for the forest: tubes, logs, beams, ropes, and a bag that merges everything into three big regions.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, paint, join, rng, shade } from '../../core/kit.js';
export { G, paint, join, rng, shade, THREE };
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const move = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => { _e.set(rx, ry, rz, 'YXZ'); return g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s))); };
export const LOD = { low: false }; // 'low' trims round things
export const region = x => (x < -112 ? 0 : x < -14 ? 1 : 2);

export class Bag {
  constructor(k) { this.k = k; this.b = new Map(); }
  add(g, x = 0, y = 0, z = 0, ry = 0, { rx = 0, rz = 0, s = 1, mat = 'solid', cast = true } = {}) {
    move(g, x, y, z, ry, rx, rz, s); g.computeBoundingBox(); const c = g.boundingBox.getCenter(_p), key = `${mat}|${region(c.x)}|${cast ? 1 : 0}`;
    let a = this.b.get(key); if (!a) this.b.set(key, a = []); a.push(g); return this;
  }
  flush() {
    const mid = [-200, -60, 50];
    for (const [key, list] of this.b) { const [mat, r, c] = key.split('|'), x = mid[r]; this.k.add(join(list).translate(-x, 0, 135), x, 0, -135, 0, mat, { cast: c === '1' }); }
    this.b.clear();
  }
}
// Round bar between two points (radius r0 at a, r1 at b); ends get their own colour (cut wood).
export function log(a, b, r0, r1 = r0, seg = 6, color = 0x7d5238, end = null, bottom = null) {
  if (LOD.low) seg = Math.min(seg, r0 > 0.45 ? 6 : r0 > 0.15 ? 5 : 3); const d = b.clone().sub(a), L = d.length(), g = paint(new THREE.CylinderGeometry(r1, r0, L, seg, 1, end === null), color, bottom);
  if (end !== null) { const c = g.attributes.color, n = g.attributes.normal, e = new THREE.Color(end); for (let i = 0; i < c.count; i++) if (Math.abs(n.getY(i)) > 0.9) c.setXYZ(i, e.r, e.g, e.b); }
  return g.translate(0, L / 2, 0).applyMatrix4(_m.compose(a, _q.setFromUnitVectors(UP, d.normalize()), _s.setScalar(1)));
}
// Square beam between two points: w sideways, h upright.
export function beam(a, b, w, h, color, bottom = null) {
  const d = b.clone().sub(a), L = d.length(); d.normalize(); const x = Math.abs(d.y) > 0.98 ? V(1, 0, 0) : V(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x);
  return paint(new THREE.BoxGeometry(w, h, L), color, bottom).applyMatrix4(new THREE.Matrix4().makeBasis(x, y, d).setPosition(a.clone().add(b).multiplyScalar(0.5)));
}
// Tapered tube through points. lobes: bark ridges / buttresses, amplitude per ring.
export function tube(pts, radii, seg, color, bottom = null, { lobes = 0, amp = null, twist = 0, cap = false } = {}) {
  const pos = [], id = [], n = pts.length, t = V(0, 0, 0), x = V(0, 0, 0), z = V(0, 0, 0);
  for (let i = 0; i < n; i++) {
    t.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); x.set(1, 0, 0); if (Math.abs(t.x) > 0.85) x.set(0, 1, 0); z.copy(x).cross(t).normalize(); x.copy(t).cross(z).normalize();
    for (let j = 0; j < seg; j++) { const a = (j / seg) * 6.28318 + twist * i, r = radii[i] * (1 + (amp ? amp[i] * Math.max(0, Math.cos(lobes * (j / seg) * 6.28318)) : 0)), c = Math.cos(a) * r, s = Math.sin(a) * r; pos.push(pts[i].x + x.x * c + z.x * s, pts[i].y + x.y * c + z.y * s, pts[i].z + x.z * c + z.z * s); }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; id.push(a, c, b, b, c, d); }
  if (cap) { pos.push(pts[n - 1].x, pts[n - 1].y, pts[n - 1].z); const o = (n - 1) * seg, m = n * seg; for (let j = 0; j < seg; j++) id.push(o + j, m, o + (j + 1) % seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(id); g.computeVertexNormals();
  // make sure it faces outward
  const N = g.attributes.normal, c0 = pts[0]; let o = 0; for (let j = 0; j < seg; j++) o += (pos[j * 3] - c0.x) * N.getX(j) + (pos[j * 3 + 1] - c0.y) * N.getY(j) + (pos[j * 3 + 2] - c0.z) * N.getZ(j);
  if (o < 0) { for (let i = 0; i < id.length; i += 3) { const q = id[i]; id[i] = id[i + 1]; id[i + 1] = q; } g.setIndex(id); g.computeVertexNormals(); }
  return paint(g, color, bottom);
}
// Hanging rope: thin 3-sided tube with sag.
export const rope = (a, b, sag, r = 0.05, color = 0xd8b27c, n = 6) => tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return a.clone().lerp(b, t).add(V(0, -4 * sag * t * (1 - t), 0)); }), Array(n + 1).fill(r), 3, color);
// Lantern: little roof, warm glass, base. Origin at the hook on top.
export function lantern(bag, x, y, z, s = 1, ry = 0, hang = true) {
  const m = 0x4a3a35, y0 = hang ? y - 0.62 * s : y;
  bag.add(G.cone(0.24 * s, 0.2 * s, 4, m), x, y0 + 0.42 * s, z, ry); bag.add(G.box(0.3 * s, 0.07 * s, 0.3 * s, m), x, y0 - 0.02 * s, z, ry + 0.785);
  bag.add(G.cyl(0.13 * s, 0.17 * s, 0.38 * s, LOD.low ? 4 : 6, 0xffdf8a, 0xffb84a, true), x, y0 + 0.04 * s, z, ry, { mat: 'glow' });
}
// Deck of planks (each a thin box with its own tone) along local z, centred.
export function planks(w, len, n, c, r, th = 0.09, gap = 0.04) { const out = []; for (let i = 0; i < n; i++) out.push(G.box(w * r(0.97, 1.03), th, len / n - gap, shade(c, r(-0.14, 0.14))).translate(r(-0.03, 0.03), 0, -len / 2 + (i + 0.5) * (len / n))); return join(out); }
// Stone post with a mossy top, base at y = 0.
export function post(h, r0, r1, seg = 5) { const g = tube([V(0, 0, 0), V(0, h, 0), V(0, h + 0.02, 0)], [r0, r1, r1], seg, 0xb8b0b6, 0x7c7684, { cap: true }); const c = g.attributes.color, m = new THREE.Color(0x86a854); for (let i = seg * 2; i < c.count; i++) c.setXYZ(i, m.r, m.g, m.b); g.attributes.position.setY(c.count - 1, h + 0.12); g.computeVertexNormals(); return g; }
