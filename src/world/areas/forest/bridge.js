// The stone river bridge under the road, and the timber footbridge upstream.
import { THREE, G, join, rng, shade, V, log, beam, lantern, rope } from './build.js';
const S0 = 1756, S1 = 1832, MID = 1797, SPRING = 1.9, FACE = 12.75;
const ARCH = [[MID - 13.4, 4.7, 2.9], [MID, 6.6, 3.55], [MID + 13.4, 4.7, 2.9]]; // centre s, half width, rise
export const BRIDGE = [S0, S1];

export function roadBridge(k, bag) {
  const { T, PAL } = k, r = rng(71), stone = 0xdcc6a0, pt = (s, d, y) => { const p = T.at(s, d); return V(p.x, y, p.z); }, yr = s => T.at(s).y;
  const arch = s => { for (const [c, h, u] of ARCH) if (Math.abs(s - c) < h) return SPRING + u * Math.sqrt(Math.max(0, 1 - ((s - c) / h) ** 2)); return null; };
  const quad = (a, b, c, d, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, c, b, d].flatMap(v => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); return paintFlat(g, col); };
  const paintFlat = (g, col) => { const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const out = [], cuts = [S0]; for (let s = S0; s < S1; s += 2) cuts.push(s); // columns: dense under the arches, sparse in the wing walls
  for (const [c, h] of ARCH) for (let i = 0; i <= (k.quality === 'low' ? 6 : 12); i++) cuts.push(c - h * Math.cos((i / (k.quality === 'low' ? 6 : 12)) * Math.PI)); cuts.push(S1);
  const cs = [...new Set(cuts.map(v => +v.toFixed(3)))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.05);
  for (let i = 0; i < cs.length - 1; i++) {
    const a = cs[i], b = cs[i + 1], m = (a + b) / 2, open = arch(m) !== null, base = d => Math.min(k.y(pt(a, d, 0).x, pt(a, d, 0).z), k.y(pt(b, d, 0).x, pt(b, d, 0).z), 6) - 1.2;
    for (const g of [1, -1]) {
      const d = g * FACE, ya = open ? arch(a) ?? SPRING : base(d * 1.02), yb = open ? arch(b) ?? SPRING : ya, ta = yr(a) - 0.5, tb = yr(b) - 0.5, rows = 3;
      for (let q = 0; q < rows; q++) { const u = q / rows, v = (q + 1) / rows, L = (x, y, t) => x + (y - x) * t; const p = [pt(a, d, L(ya, ta, u)), pt(b, d, L(yb, tb, u)), pt(a, d, L(ya, ta, v)), pt(b, d, L(yb, tb, v))]; const col = shade(stone, -(1 - v) * 0.2 + (q % 2 ? 0.03 : -0.03)); out.push(g > 0 ? quad(p[0], p[1], p[2], p[3], col) : quad(p[1], p[0], p[3], p[2], col)); }
    }
    if (open) { const ya = arch(a) ?? SPRING, yb = arch(b) ?? SPRING; out.push(quad(pt(a, -FACE, ya), pt(b, -FACE, yb), pt(a, FACE, ya), pt(b, FACE, yb), shade(0x9a8a80, r(-0.1, 0.05)))); }
  }
  bag.add(join(out));
  // arch rings of wedge stones
  for (const [c, h, u] of ARCH) for (const g of [1, -1]) { const n = (h > 5 ? 15 : 11) - (k.quality === 'low' ? 6 : 0); for (let i = 0; i < n; i++) { const a = Math.PI * (1 - (i + 0.5) / n), key = i === (n - 1) / 2, s = c + (h + 0.32) * Math.cos(a), y = SPRING + (u + 0.32) * Math.sin(a), p = pt(s, g * (FACE + 0.06), y), q = T.at(s), L = (Math.PI * (h + u) / 2) / n; bag.add(G.box(0.34, L * 1.12, key ? 1.15 : 0.8, i % 2 ? 0xe2d2b4 : 0xcdb894).translate(0, -L * 0.56, 0), p.x, p.y, p.z, q.h, { rx: -Math.atan2(Math.sin(a) / u, Math.cos(a) / h), cast: false }); } }
  // piers with pointed cutwaters, standing in the river bed
  for (const s of [MID - 7.65, MID + 7.65]) { const q = T.at(s); bag.add(G.box(FACE * 2 + 0.1, SPRING + 3.6, 2.12, stone, 0x7c7468), q.x, -3.6, q.z, q.h);
    bag.add(G.box(FACE * 2 + 0.5, 0.3, 2.5, 0xe2d2b4), q.x, SPRING - 0.12, q.z, q.h);
    for (const g of [1, -1]) { const p = pt(s, g * (FACE + 0.05), 0); bag.add(G.extrude([[-1.25, 0], [1.25, 0], [0, 1.7]], 6.2, stone, 0x7c7468).rotateX(-Math.PI / 2).translate(0, 3.1, 0), p.x, -3.6, p.z, q.h + (g > 0 ? Math.PI / 2 : -Math.PI / 2)); bag.add(G.cone(1.8, 1.2, 4, 0xe2d2b4).rotateY(Math.PI / 4), p.x, 2.55, p.z, q.h); } }
  // string course that hides the road's edge, parapet, coping
  const o = { step: 3 }; for (const g of [1, -1]) { const f = a => (g > 0 ? [...a].reverse() : a.map(([d, y]) => [-d, y]));
    k.along(S0, S1, f([[12.1, -0.95], [13.05, -0.75], [13.05, -0.38], [12.0, -0.2]].reverse()), 0xe2d2b4, o);
    const B0 = MID - 21, B1 = MID + 21, open = k.quality !== 'low'; // over the water the parapet opens into stone balusters
    if (open) { for (let s = B0 + 1.2; s < B1 - 1; s += 1.05) { if (Math.abs(Math.abs(s - MID) - 7.65) < 0.9) continue; const p = pt(s, g * 11.72, yr(s)), h = T.at(s).h; bag.add(G.cyl(0.2, 0.13, 0.36, 5, 0xd3bf9a, 0xb5a284, true), p.x, p.y + 0.18, p.z, h); bag.add(G.cyl(0.13, 0.2, 0.42, 5, 0xeadcc0, 0xd3bf9a, true), p.x, p.y + 0.54, p.z, h); }
      k.along(B0, B1, f([[11.36, -0.6], [11.36, 0.2], [12.1, 0.2], [12.1, -0.4]]), stone, o); k.along(B0, B1, f([[12.04, 0.94], [11.4, 0.94], [11.28, 0.95], [11.28, 1.14], [11.72, 1.24], [12.16, 1.14], [12.16, 0.95], [12.04, 0.94]]), 0xeadcc0, o); }
    for (const [a, b] of open ? [[S0, B0], [B1, S1]] : [[S0, S1]]) k.along(a, b, f([[11.4, -0.6], [11.4, 0.92], [11.28, 0.95], [11.28, 1.14], [11.72, 1.24], [12.16, 1.14], [12.16, 0.95], [12.04, 0.92], [12.04, -0.4]]), 0, { ...o, colors: [stone, 0xe2d2b4, 0xe2d2b4, 0xeadcc0, 0xeadcc0, 0xe2d2b4, 0xe2d2b4, stone].slice() });
    for (const s of [S0, MID - 21, MID - 7.65, MID + 7.65, MID + 21, S1]) { const p = pt(s, g * 11.95, yr(s)), h = T.at(s).h, tall = Math.abs(s - MID) > 20 && Math.abs(s - MID) < 22; bag.add(G.box(1.14, 1.75, 1.25, 0xd9c7a6, 0x9f8f80), p.x, p.y - 0.4, p.z, h); bag.add(G.box(1.28, 0.2, 1.42, 0xeadcc0), p.x, p.y + 1.35, p.z, h); if (!tall) { bag.add(G.cyl(0.07, 0.05, 0.7, 5, 0x4a3a35), p.x, p.y + 1.55, p.z, h); lantern(bag, p.x, p.y + 2.25, p.z, 1.5, h, false); } else bag.add(G.cone(0.75, 0.5, 4, 0xd9c7a6).rotateY(Math.PI / 4), p.x, p.y + 1.57, p.z, h); }
    for (let s = S0; s < S1 - 1; s += 3.8) { const p = pt(s + 1.9, g * 11.95, 0); k.solid(p.x, p.z, 0.8, 3.9, T.at(s + 1.9).h, yr(s) - 0.4, 1.6, 'wall'); }
    // raised stones for texture
    if (k.quality !== 'low') for (let i = 0; i < 24; i++) { const s = r(S0 + 1, S1 - 1), y = r(1, 5.4), hit = ARCH.some(([c, h, u]) => ((s - c) / (h + 1.3)) ** 2 + ((y - SPRING) / (u + 1.2)) ** 2 < 1 || (Math.abs(s - c) < h + 1.2 && y < SPRING + 0.4)); if (hit) continue; const p = pt(s, g * (FACE + 0.02), y); if (k.y(p.x, p.z) > y) continue; bag.add(G.box(0.12, r(0.26, 0.42), r(0.6, 1.1), shade(stone, r(-0.16, 0.14))), p.x, p.y, p.z, T.at(s).h, { cast: false }); } }
}
// Arched timber footbridge from (x, za) to (x, zb).
export function footBridge(k, bag, x, za, zb) {
  const ya = k.y(x, za) + 0.12, yb = k.y(x, zb) + 0.12, n = 14, W = 1.15, y = t => ya + (yb - ya) * t + Math.sin(Math.PI * t) * 1.5, P = (t, dx, up = 0) => V(x + dx, y(t) + up, za + (zb - za) * t), c = 0xb97b48, d = 0x7a4a2f, r = rng(5);
  for (let i = 0; i < n; i++) for (const e of [-W, W]) { bag.add(beam(P(i / n, e, -0.24), P((i + 1) / n, e, -0.24), 0.2, 0.34, d)); if (i % 2 === 0) bag.add(beam(P(i / n, e * 1.05, 1.02), P((i + 2) / n, e * 1.05, 1.02), 0.12, 0.12, 0xc98d58)); }
  const m = k.quality === 'low' ? 22 : 34; for (let i = 0; i < m; i++) { const a = P((i + 0.5) / m, 0), b = P((i + 1) / m, 0); bag.add(G.box(W * 2 + r(0.25, 0.45), 0.08, (Math.abs(zb - za) / m) * 0.86, shade(c, r(-0.15, 0.15))), a.x, a.y - 0.08, a.z, 0, { rx: -Math.atan2(b.y - a.y, b.z - a.z) }); }
  for (let i = 0; i <= n; i += 2) for (const e of [-W, W]) { const p = P(i / n, e * 1.05); bag.add(G.box(0.16, i % n ? 1.35 : 1.7, 0.16, c, d), p.x, p.y - 0.3, p.z); if (i < n) bag.add(beam(P(i / n, e * 1.05, 0.15), P((i + 2) / n, e * 1.05, 0.95), 0.06, 0.08, 0xc98d58)); if (i % n === 0) lantern(bag, p.x, p.y + 1.42, p.z, 1, 0, false); }
  for (const t of [0.3, 0.7]) for (const e of [-1.5, 1.5]) { const p = P(t, 0); bag.add(log(V(x + e * 1.25, p.y - 6.4, p.z), V(x + e * 0.7, p.y - 0.3, p.z), 0.2, 0.16, 6, d, null, 0x4a3426)); if (e > 0) bag.add(beam(V(x - 1.6, p.y - 1.9, p.z), V(x + 1.6, p.y - 1.9, p.z), 0.16, 0.2, d)); }
  k.spot('entrance', x, za - 1.5, 0); k.spot('lookout', x, zb + 1.5, 0);
}
