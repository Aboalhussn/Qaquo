// Things several war maps share. Every one is drawn at the size of its solid in the plan.
import * as THREE from 'three';
import { G, PAT, rng, shade } from './shapes.js';
const r = rng(4321);
export function palm(S, x, y, z, h = 6, { leaf = 0x5f9a3a, trunk = 0x8a6242, lean = 0.5, n = 11, ry = 0, dates = true } = {}) {
  const a0 = ry || r(0, 6.28), dx = Math.cos(a0) * lean, dz = Math.sin(a0) * lean, k = S.low ? 4 : 7; let p = [x, y, z];
  for (let i = 0; i < k; i++) { const t = (i + 1) / k, q = [x + dx * t * t * h * 0.2, y + h * t, z + dz * t * t * h * 0.2]; S.bar(p, q, 0.24 - 0.09 * t + 0.045, i % 2 ? trunk : shade(trunk, -0.14), { r1: 0.2 - 0.08 * t, seg: S.low ? 5 : 7 }); p = q; }
  const seg = S.low ? 3 : 5, L = h * 0.42 + 0.7; for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + r(-0.15, 0.15), up = (i % 2 ? 0.95 : 0.45) + r(-0.1, 0.1), c = Math.cos(a), s = Math.sin(a), col = shade(leaf, r(-0.18, 0.12)), pt = u => { const out = L * u, hy = up * out - 1.05 * u * u * L * (0.55 + (i % 2 ? 0 : 0.12)); return [p[0] + c * out, p[1] + 0.1 + hy, p[2] + s * out]; }, w = u => Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.93)) * 0.52;
    for (let q = 0; q < seg; q++) { const u0 = q / seg, u1 = (q + 1) / seg, A = pt(u0), B = pt(u1), w0 = w(u0), w1 = q === seg - 1 ? 0.02 : w(u1), side = (P, v, k) => [P[0] - s * v * k, P[1] - v * 0.42, P[2] + c * v * k]; S.poly([A, side(A, w0, 1), side(B, w1, 1), B], col, { mat: 'leafcard' }); S.poly([A, B, side(B, w1, -1), side(A, w0, -1)], shade(col, -0.1), { mat: 'leafcard' }); }
  }
  if (dates && !S.low) for (let i = 0; i < 4; i++) { const a = i * 1.57 + a0; S.add(G.ball(0.2, 1, 0xb5651d), { x: p[0] + Math.cos(a) * 0.32, y: p[1] - 0.25, z: p[2] + Math.sin(a) * 0.32, s: [1, 1.5, 1] }); }
}
// a wooden box with a frame, exactly as big as its solid
export function crate(S, b, wood = 0xb9834c, frame = 0x8a5a33) {
  const w = b.hx * 2, d = b.hz * 2, vis = b.vis ?? b.y1 - 1.2, h = b.y1 - vis, t = 0.1; S.box(0, vis, 0, w - 0.08, h - 0.04, d - 0.08, wood, { in: b, pat: PAT.boardsX });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.box(sx * (b.hx - t / 2), vis, sz * (b.hz - t / 2), t, h, t, frame, { in: b }); for (const y of [vis, b.y1 - t]) { for (const s of [-1, 1]) { S.box(0, y, s * (b.hz - t / 2), w - 2 * t, t, t, frame, { in: b }); S.box(s * (b.hx - t / 2), y, 0, t, t, d - 2 * t, frame, { in: b }); } }
}
export const jarShape = (r, h, color, seg) => G.lathe([[0, 0], [r * 0.5, 0], [r * 0.95, h * 0.3], [r, h * 0.52], [r * 0.82, h * 0.78], [r * 0.42, h * 0.88], [r * 0.4, h * 0.93], [r * 0.56, h], [r * 0.4, h * 0.99], [0, h * 0.9]], seg, color, shade(color, -0.25));
// Land around the arena out to the horizon. f(x, z, r) -> height, c(x, z, y, r) -> colour. It begins under the arena's own edge.
export function skirt(S, r0, r1, f, c, { rings = 14, seg = S.low ? 48 : 88, mat = 'stuff', pat = 0 } = {}) {
  const g = new THREE.BufferGeometry(), p = [], col = [], idx = [], k = new THREE.Color(); for (let i = 0; i <= rings; i++) { const R = r0 + (r1 - r0) * Math.pow(i / rings, 2.1); for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, x = Math.sin(a) * R, z = Math.cos(a) * R, y = f(x, z, R); p.push(x, y, z); k.set(c(x, z, y, R)); col.push(k.r, k.g, k.b); if (i && j) { const q = i * (seg + 1) + j, b = q - seg - 1; idx.push(b - 1, q - 1, b, b, q - 1, q); } } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); S.add(g, { mat, pat, cast: false });
}
export function rock(S, x, y, z, s, color, ry = r(0, 6)) { S.add(G.ball(1, S.low ? 0 : 1, color, shade(color, -0.25)), { x, y, z, ry, rx: r(-0.2, 0.2), s: Array.isArray(s) ? s : [s, s * 0.7, s * 0.9] }); }
// A flight of steps as one body, from the step items of a plan (k = 0 .. n-1)
export function step(S, b, color, o = {}) { const lip = o.lip; S.solid(b, b.k % 2 ? color : shade(color, 0.05), { bevel: 0.025, ...o }); if (lip) { const nose = 0.07; S.box(b.dir[0] ? -b.dir[0] * (b.hx - nose / 2) : 0, b.y1 - 0.06, b.dir[1] ? -b.dir[1] * (b.hz - nose / 2) : 0, b.dir[0] ? nose + 0.02 : b.hx * 2 + 0.02, 0.066, b.dir[1] ? nose + 0.02 : b.hz * 2 + 0.02, lip, { in: b, pat: o.pat && 0 }); } }
// Boards laid across a long flat solid, with beams below and (if wanted) posts down to y = foot
export function boards(S, b, color, { gap = 0.03, wide = 0.42, foot = null, beam = 0x6d4a2c, every = 3, pat = PAT.boardsZ } = {}) {
  const ax = b.hx >= b.hz, L = (ax ? b.hx : b.hz) * 2, W = (ax ? b.hz : b.hx) * 2, n = Math.max(1, Math.round(L / (S.low ? wide * 1.6 : wide))), w = L / n, h = b.y1 - b.y0;
  S.box(0, b.y0, 0, ax ? L - 0.06 : W - 0.16, h - 0.03, ax ? W - 0.16 : L - 0.06, shade(color, -0.45), { in: b });
  for (let k = 0; k < n; k++) { const u = (k + 0.5) * w - L / 2, o = r(-0.05, 0.05); S.box(ax ? u : o, b.y1 - 0.06, ax ? o : u, ax ? w - gap : W, 0.06, ax ? W : w - gap, shade(color, r(-0.13, 0.12)), { in: b, pat }); }
  for (const s of [-1, 1]) S.box(ax ? 0 : s * (W / 2 - 0.2), b.y0 - 0.12, ax ? s * (W / 2 - 0.2) : 0, ax ? L : 0.14, 0.12, ax ? 0.14 : L, beam, { in: b });
  if (foot !== null) for (let k = 0, m = Math.max(1, Math.round(L / every)); k <= m; k++) for (const s of [-1, 1]) { const u = (k / m - 0.5) * (L - 0.4); S.box(ax ? u : s * (W / 2 - 0.02), foot, ax ? s * (W / 2 - 0.02) : u, 0.15, b.y1 - foot + 0.1, 0.15, beam, { in: b }); }
}
