import { G, join, paint, rng, shade, at, blob, tris, merge, mix, beam } from './lib.js';

// Crown of a tree: balls whose surface is pushed out into puffs with darker creases between them, so it reads as masses of leaves.
function crown(balls, top, low, seed, fine = false, dark = 0.42) {
  const R = rng(Math.round(seed * 97) + 5), shadeOf = [], parts = balls.map(([x, y, z, r, sy = 0.88], i) => {
    const big = fine && !i, g = blob(1, big ? 2 : 1, 0, 0, top), p = g.attributes.position, n = big ? 17 : 8;
    const puffs = Array.from({ length: n }, (_, k) => { const u = 1 - 2 * (k + 0.5) / n, a = k * 2.4 + R(-0.3, 0.3) + i, q = Math.sqrt(1 - u * u); return [Math.cos(a) * q, u, Math.sin(a) * q]; });
    for (let v = 0; v < p.count; v++) {
      const d = [p.getX(v), p.getY(v), p.getZ(v)], best = Math.max(...puffs.map(c => c[0] * d[0] + c[1] * d[1] + c[2] * d[2])), edge = big ? 0.86 : 0.72, f = Math.max(0, Math.min(1, (best - edge) / (1 - edge))), k = r * (0.82 + 0.26 * Math.sqrt(f)) * R(0.985, 1.015);
      p.setXYZ(v, d[0] * k, d[1] * k * sy, d[2] * k); shadeOf.push(1 - dark * (1 - Math.sqrt(f)) + R(-0.04, 0.04));
    }
    g.computeVertexNormals(); return g.translate(x, y, z);
  });
  const g = paint(merge(parts), shade(top, 0.06), low), c = g.attributes.color; for (let v = 0; v < c.count; v++) c.setXYZ(v, c.getX(v) * shadeOf[v], c.getY(v) * shadeOf[v], c.getZ(v) * shadeOf[v]);
  return [g];
}
const stem = (r0, r1, h, seg, a, b) => G.cyl(r0, r1, h, seg, a, b, true);

export const roundTree = (P, hi, seed = 1, top = P.leafLight, low = P.leafDeep) => join([
  stem(0.42, 0.24, 3.4, 6, P.trunk, P.woodDark), beam([0, 2.2, 0], [1.3, 4, 0.5], 0.2, P.trunk), beam([0, 2.4, 0], [-1.1, 4, -0.6], 0.18, P.trunk),
  ...crown([[0.2, 5.2, 0, 2.6], [-1.5, 4.3, -0.6, 1.75]], top, low, seed, hi)]);
export const midTree = (P, hi, seed = 2, top = P.leafLight, low = P.leafDeep) => !hi ? farTree(P, top, low, seed) : join([stem(0.38, 0.24, 3.2, 5, P.trunk, P.woodDark), ...crown([[0.3, 5, 0, 2.5], [-1.3, 4.2, -0.5, 1.75]], top, low, seed)]);
export const farTree = (P, top = P.leaf, low = P.leafDeep, seed = 4) => join([stem(0.36, 0.24, 2.4, 5, P.trunk, P.woodDark), ...crown([[0, 4, 0, 2.4, 1.05]], top, low, seed)]);
export const poplar = (P, hi) => join([stem(0.34, 0.2, 2.6, 5, P.trunk, P.woodDark), ...crown(!hi ? [[0, 6.4, 0, 1.45, 3.1]] : [[0, 4.6, 0, 1.5, 1.9], [0.1, 8.2, 0, 1.12, 2.5]], mix(P.leaf, P.leafLight, 0.35), mix(P.leafDeep, P.leaf, 0.2), 7)]);
export const blossomTree = (P, hi) => join([
  stem(0.26, 0.17, 1.9, 5, P.trunk, P.woodDark), ...(hi ? [beam([0, 1.4, 0], [0.9, 2.7, 0.4], 0.15, P.trunk), beam([0, 1.5, 0], [-0.8, 2.8, -0.5], 0.14, P.trunk)] : []),
  ...crown(hi ? [[0.35, 3.6, 0.1, 1.55], [-0.85, 3.05, -0.35, 1.2]] : [[0.1, 3.4, 0, 1.75]], 0xffc9d6, 0xee7fa3, 9, false, 0.24)]);
export const appleTree = (P, hi) => { const g = [stem(0.26, 0.17, 1.9, 5, P.trunk, P.woodDark), beam([0, 1.4, 0], [0.9, 2.7, 0.4], 0.15, P.trunk), ...crown(hi ? [[0, 3.4, 0, 1.6], [0.9, 2.9, 0.5, 1.1]] : [[0, 3.4, 0, 1.7]], P.leafLight, P.leaf, 5)]; const R = rng(5); for (let i = 0; i < 9; i++) { const a = R(0, 6.28), u = R(-0.4, 0.5); g.push(blob(0.16, 0, i, 0, P.coral).translate(Math.cos(a) * 1.55, 3.3 + u * 1.3, Math.sin(a) * 1.55)); } return join(g); };
export const bush = (P, top = P.leaf, low = P.leafDeep) => join(crown([[0, 0.5, 0, 0.98, 0.76]], top, low, 3));

const ring = (R, n, r) => Array.from({ length: n }, (_, i) => { const a = (i + R(0, 0.8)) / n * 6.283, d = Math.sqrt(R(0.05, 1)) * r; return [Math.cos(a) * d, Math.sin(a) * d]; });
// A handful of flowers about 1.2 m across.
export function flowers(col, col2, P, seed = 1, h = 0.52, size = 0.165) {
  const R = rng(seed), t = [];
  for (const [x, z] of ring(R, 5, 0.6)) {
    const y = h * R(0.75, 1.25), s = size * R(0.85, 1.25), a = R(0, 2), c = R(0, 1) < 0.72 ? col : col2, tx = R(-0.35, 0.35), tz = R(-0.35, 0.35); // two crossed triangles read as six petals
    for (const [o, e, cc] of [[0, 0, shade(c, -0.12)], [1.047, 0.025, c]]) { const q = [0, 1, 2].map(i => { const u = Math.cos(a + o + i * 2.094) * s, v = Math.sin(a + o + i * 2.094) * s; return [x + u, y + e + u * tx + v * tz, z + v]; }); t.push([q[0], q[2], q[1], cc]); }
  }
  const b = []; for (const [x, z] of ring(R, 1, 0.3)) { const a = R(0, 6.28), w = 0.09; b.push([[x - Math.cos(a) * w, 0, z - Math.sin(a) * w], [x + Math.cos(a) * w, 0, z + Math.sin(a) * w], [x + R(-0.15, 0.15), h * 0.95, z + R(-0.15, 0.15)], P.grass, P.grass, P.grassLight]); }
  return merge([tris(t), tris(b, [0, 1, 0], true)]);
}
export function tuft(P, h = 0.55, n = 3, seed = 3) {
  const R = rng(seed), t = []; for (const [x, z] of ring(R, n, 0.38)) { const a = R(0, 6.28), w = 0.045; t.push([[x - Math.cos(a) * w, -0.05, z - Math.sin(a) * w], [x + Math.cos(a) * w, -0.05, z + Math.sin(a) * w], [x * 1.7, h * R(0.7, 1.2), z * 1.7], 0x7cc043, 0x7cc043, 0xb9e36a]); } return tris(t, [0, 1, 0], true);
}
export function lavender(P, seed = 5) {
  const R = rng(seed), t = []; for (const [x, z] of ring(R, 5, 0.5)) { const a = R(0, 6.28), w = 0.05, y = R(0.75, 1.05); t.push([[x * 1.5 - Math.cos(a) * w, y * 0.62, z * 1.5 - Math.sin(a) * w], [x * 1.5 + Math.cos(a) * w, y * 0.62, z * 1.5 + Math.sin(a) * w], [x * 1.8, y + 0.12, z * 1.8], 0x8f6cf5, 0x8f6cf5, 0xc4a6ff]); } return tris(t, [0, 1, 0], true);
}
export function reeds(P) {
  const R = rng(8), t = []; for (const [x, z] of ring(R, 5, 0.6)) { const a = R(0, 6.28), w = 0.07; t.push([[x - Math.cos(a) * w, -0.5, z - Math.sin(a) * w], [x + Math.cos(a) * w, -0.5, z + Math.sin(a) * w], [x * 1.5, R(1.2, 2.1), z * 1.5], P.leafDeep, P.leafDeep, P.leafLight]); }
  const g = [tris(t, [0, 1, 0], true)]; for (let i = 0; i < 1; i++) { const x = R(-0.4, 0.4), z = R(-0.4, 0.4); g.push(G.cyl(0.02, 0.02, 1.5, 3, P.leaf, null, true).translate(x, 0, z), G.cyl(0.075, 0.06, 0.38, 3, P.woodDark).translate(x, 1.45, z)); } return join(g);
}
// Sunflower about 2 m tall; the head looks toward +z.
export function sunflower(P, hi) {
  const g = [G.cyl(0.05, 0.035, 1.75, 3, P.leaf, P.leafDeep, true)], t = [], n = 8, tip = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283, r = i % 2 ? 0.29 : 0.6; tip.push([Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 0.04 : 0]); }
  for (let i = 0; i < n; i++) { const j = i * 2; t.push([tip[(j + 1) % (n * 2)], tip[(j + n * 2 - 1) % (n * 2)], tip[j], 0xffb81f, 0xffb81f, 0xffdf4a]); }
  const c = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283; c.push([[0, 0, 0.12], [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.05], [Math.cos(b) * 0.25, Math.sin(b) * 0.25, 0.05], 0x8a5226, 0x5b3418]); }
  const head = join([tris(t, [0, 0.35, 0.94]), tris(c, [0, 0.35, 0.94]), tris([[[-0.4, -0.4, -0.02], [-0.4, 0.4, -0.02], [0.4, 0.4, -0.02], P.leaf], [[-0.4, -0.4, -0.02], [0.4, 0.4, -0.02], [0.4, -0.4, -0.02], P.leaf]], [0, 0.6, -0.8])]); at(head, 0, 1.82, 0.08, 0, -0.32); g.push(head);
  if (hi) g.push(tris([[[0, 0.75, 0], [0.32, 0.95, 0.16], [0.55, 0.72, 0.02], P.leaf, P.leafLight], [[0, 1.05, 0], [-0.3, 1.27, 0.12], [-0.55, 1.05, -0.04], P.leaf, P.leafLight]]));
  return join(g);
}
