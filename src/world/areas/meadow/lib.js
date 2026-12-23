// Small building helpers for the meadow: place parts, loft surfaces, collect static things into few meshes.
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, join, paint, rng, shade } from '../../core/kit.js';
export { G, join, paint, rng, shade };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
export const mix = (a, b, t) => C.set(a).lerp(new THREE.Color(b), t).getHex();

// Move / turn / scale a part in place and hand it back.
export const at = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) => {
  E.set(rx, ry, rz, 'YXZ'); Array.isArray(s) ? S.set(...s) : S.setScalar(s);
  return g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E), S));
};
export const beam = (a, b, t, color, t2 = t) => { // box from point a to point b
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), g = G.box(t, l, t2, color);
  g.applyMatrix4(M.compose(A, Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), S.set(1, 1, 1))); return g;
};
// Roughly cut stone or block: a box whose top is pulled in, 10 triangles.
export const block = (w, h, d, color, bottom, top = 0.84) => { const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.5) p.setXYZ(i, p.getX(i) * top, p.getY(i), p.getZ(i) * (top + 0.06)); const id = [...g.index.array]; g.setIndex([...id.slice(0, 18), ...id.slice(24)]); g.computeVertexNormals(); return paint(g, color, bottom); };
// Surface through rows of points [x, y, z]. Faces up when each row runs from left to right of the walking direction.
export function loft(rows, color, flip = false) {
  const p = [], c = [], id = [], n = rows[0].length;
  rows.forEach((r, i) => r.forEach((q, j) => { p.push(q[0], q[1], q[2]); C.set(typeof color === 'function' ? color(i, j) : color); c.push(C.r, C.g, C.b); }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, d = a + n, e = d + 1; flip ? id.push(a, d, b, b, d, e) : id.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
// Lumpy rounded blob, smooth shaded. flat = true keeps facets (rocks).
export function blob(r, detail, seed, amt, color, bottom, sc = [1, 1, 1], flat = false) {
  let g = detail === 0 && r < 0.24 ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); if (!flat) g = mergeVertices(g, 1e-3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 3.1 + seed) * Math.sin(y * 2.7 + seed * 1.7) + Math.sin(z * 3.3 + seed * 2.3) * Math.cos(x * 2.2 - seed), k = r * (1 + amt * n);
    p.setXYZ(i, x * k * sc[0], y * k * sc[1], z * k * sc[2]);
  }
  g.computeVertexNormals(); return paint(g, color, bottom);
}
// Triangles given as [[ax,ay,az],[b],[c],color,(centre colour)], both faces if two = true, normals all up so they shade like the ground.
export function tris(list, normal = [0, 1, 0], two = false) {
  if (two) list = list.concat(list.map(([a, b, d, c, cb, cd]) => [b, a, d, cb ?? c, c, cd ?? cb ?? c]));
  const p = [], c = [], n = []; for (const [a, b, d, col, cb, cd] of list) { p.push(...a, ...b, ...d); for (const q of [col, cb ?? col, cd ?? cb ?? col]) { C.set(q); c.push(C.r, C.g, C.b); } for (let i = 0; i < 3; i++) n.push(...normal); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g;
}
export const merge = list => mergeGeometries(list);

// Static things of one material, merged into one mesh per zone so the area stays cheap to draw.
export class Bag {
  constructor(k, mat = 'solid', cast = true, zone = (x, z) => (x < 212 && z < 160 ? 0 : z > 150 && x < 325 ? 1 : 2)) { Object.assign(this, { k, mat, cast, zone, z: new Map() }); }
  put(g, x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.raw(at(g.clone(), x, y, z, ry, rx, rz, s), x, z); }
  raw(g, x, z) { const i = this.zone(x, z); if (!this.z.has(i)) this.z.set(i, []); this.z.get(i).push(g); }
  flush() { for (const [i, l] of this.z) { const o = i * 90 + 1; this.k.add(join(l).translate(-o, 0, 0), o, 0, 1 - 1, 0, this.mat, { cast: this.cast }); } this.z.clear(); }
}
