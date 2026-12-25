// Roadside barrier, crop rows, paths and shore of the meadow.
import * as THREE from 'three';
import { block as cut, G, rng, shade, at, beam, loft, blob, mix } from './lib.js';

export function barrier(k, bag, addFlower) {
  const { T, PAL: P } = k, R = rng(21), lite = k.quality === 'low';
  const strip = (s0, s1, d, y0, y1, t, col, step = lite ? 6 : 4) => { const n = Math.max(1, Math.round((s1 - s0) / step)), rows = []; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, a = T.at(s, d - t / 2), b = T.at(s, d + t / 2); rows.push([[a.x, a.y + y0, a.z], [a.x, a.y + y1, a.z], [b.x, b.y + y1, b.z], [b.x, b.y + y0, b.z], [a.x, a.y + y0, a.z]]); } const m = T.at((s0 + s1) / 2, d); bag.raw(loft(rows, col), m.x, m.z); };
  const chunks = (s0, s1, len, fn) => { const n = Math.max(1, Math.round((s1 - s0) / len)); for (let i = 0; i < n; i++) fn(s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n, i); };
  const block = (s0, s1, d, th, h) => chunks(s0, s1, 8, (a, b) => { const p = T.at((a + b) / 2, d); k.solid(p.x, p.z, th, b - a, p.h, p.y, h, 'wall'); });
  const white = (s0, s1, g) => {
    const d = g * 11.7; for (const y of [0.32, 0.66, 1.0]) chunks(s0, s1, 40, (a, b) => strip(a, b, d, y, y + 0.13, 0.07, P.white));
    chunks(s0, s1, lite ? 4 : 2.4, (a, b, i) => { for (const s of b >= s1 - 0.01 ? [a, b] : [a]) { const p = T.at(s, d); bag.raw(at(cut(0.18, 1.6, 0.18, P.white, 0xe3d6c4, 0.72), p.x, p.y - 0.35, p.z, p.h), p.x, p.z); } }); block(s0, s1, d, 0.35, 1.2);
  };
  const wood = (s0, s1, g) => { // split rails, slightly crooked
    const d = g * 11.7; chunks(s0, s1, lite ? 4.4 : 3.2, (a, b) => {
      for (const s of b >= s1 - 0.01 ? [a, b] : [a]) { const p = T.at(s, d); bag.raw(at(G.cyl(0.15, 0.12, 1.65, 5, P.wood, P.woodDark), p.x, p.y - 0.4, p.z, R(0, 6), R(-0.04, 0.04), R(-0.04, 0.04)), p.x, p.z); }
      const e = 0.12 / 3.2, p = T.at(a - e, d - g * 0.1), q = T.at(b + e, d - g * 0.1); for (const y of [0.45, 0.88]) bag.raw(beam([p.x, p.y + y + R(-0.06, 0.06), p.z], [q.x, q.y + y + R(-0.06, 0.06), q.z], 0.12, R(0, 1) < 0.5 ? P.trunkLight : P.wood), p.x, p.z);
    }); block(s0, s1, d, 0.35, 1.1);
  };
  const hedge = (s0, s1, g, flower = null) => {
    const d = g * 12.05, w = 0.7; chunks(s0, s1, 40, (a, b) => {
      const n = Math.round((b - a) / (lite ? 2.3 : 1.15)), rows = []; for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n, end = s < s0 + 0.1 || s > s1 - 0.1 ? 0.55 : 1, u = 1 + 0.12 * Math.sin(s * 1.9) + 0.07 * Math.sin(s * 4.3), h = (1.02 + 0.11 * Math.sin(s * 1.3 + 2) + 0.06 * Math.sin(s * 3.7)) * (end < 1 ? 0.75 : 1); rows.push([[-0.86, -0.4], [-1, 0.42], [-0.74, 0.86], [0, 1], [0.74, 0.86], [1, 0.42], [0.86, -0.4]].map(([q, y]) => { const p = T.at(s, d + q * w * u * end); return [p.x, p.y + y * h, p.z]; })); }
      const m = T.at((a + b) / 2, d); bag.raw(loft(rows, (i, j) => (j === 0 || j === 6 ? P.leafDeep : j === 3 ? mix(P.leafLight, P.leaf, (i % 3) * 0.3) : j === 2 || j === 4 ? P.leaf : 0x3f943c)), m.x, m.z);
    });
    for (const s of [s0, s1]) { const p = T.at(s, d); bag.raw(at(blob(0.62, 1, s, 0.08, P.leaf, P.leafDeep, [1, 1.05, 1]), p.x, p.y + 0.42, p.z), p.x, p.z); }
    if (flower) for (let s = s0 + 0.5; s < s1; s += k.quality === 'low' ? 3 : 1.15) { const p = T.at(s, d - g * R(0.1, 0.72)); bag.raw(at(blob(R(0.12, 0.19), 0, s, 0, flower[Math.floor(R(0, flower.length))]), p.x, p.y + R(0.45, 1.05), p.z), p.x, p.z); }
    block(s0, s1, d, 1.35, 1.1);
  };
  const bed = (s0, s1, g, cols) => { // raised flower bed with a round stone edge
    const d = g * 12.15; for (const e of [-0.72, 0.72]) for (let s = s0; s <= s1; s += lite ? 1.6 : 0.8) { const p = T.at(s, d + e); bag.raw(at(cut(0.34, 0.64, lite ? 1.55 : 0.78, R(0, 1) < 0.5 ? P.rockLight : P.cream, P.rock), p.x, p.y - 0.16 + R(-0.03, 0.03), p.z, p.h + R(-0.08, 0.08)), p.x, p.z); }
    strip(s0, s1, d, -0.3, 0.34, 1.3, P.woodDark); for (let s = s0 + 0.4, i = 0; s < s1; s += k.quality === 'low' ? 0.95 : 0.6, i++) for (const e of [-0.32, 0.32]) { const p = T.at(s, d + e); addFlower(cols[(i + (e > 0 ? 1 : 0)) % cols.length], p.x, p.y + 0.3, p.z, 0.85); } block(s0, s1, d, 1.7, 0.6);
  };
  const stones = (s0, s1, g) => { // low wall of field stones toward the mountains
    let i = 0; const C = [P.rockLight, 0xc9a98f, 0xcfc6c4, 0xa79ea6, 0xd9cfc2];
    for (let j = 0; j < 2; j++) for (let s = s0 + (j ? 0.4 : 0); s < s1 - 0.4; i++) { const l = R(1.0, 1.6) * (lite ? 1.8 : 1), p = T.at(s + l / 2, g * 12); bag.raw(at(cut(0.86 - j * 0.12, 0.52, l * 0.98, C[Math.floor(R(0, 5))], 0x9a929c, 0.93), p.x, p.y - 0.12 + j * 0.44 + R(-0.03, 0.03), p.z, p.h + R(-0.06, 0.06), 0, R(-0.05, 0.05)), p.x, p.z); s += l; }
    for (let s = s0 + 1; s < s1; s += R(2.2, 4.4)) { const q = T.at(s, g * 12); bag.raw(at(blob(R(0.34, 0.5), 0, s, 0.08, C[Math.floor(R(0, 5))], P.rock, [1, 0.75, 1.2], true), q.x, q.y + 0.98, q.z, s), q.x, q.z); }
    block(s0, s1, g * 12, 1.0, 1.0);
  };
  return { white, wood, hedge, bed, stones };
}

// Crop rows on a tilted patch. cb(u, v, x, z, rowIndex) can add plants along each row.
export function field(k, bag, f, { gap, w, h, color, low, soil = f.soil, step = 2.5, skip = 5, jitter = 0.06, plant, every = 1 }) {
  if (k.quality === 'low') { step *= 1.5; if (w && gap < 1.4) { gap *= 2; w *= 2; } }
  const c = Math.cos(f.rot), s = Math.sin(f.rot), W = (u, v) => [f.x + u * c + v * s, f.z - u * s + v * c], ok = (x, z) => k.free(x, z, skip);
  const nu = Math.round(f.w / step), nv = Math.round(f.l / step), id = [], pos = [], col = [], C = new THREE.Color(soil), key = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, z] = W(-f.w / 2 + f.w * i / nu, -f.l / 2 + f.l * j / nv); pos.push(x, k.y(x, z) + 0.1, z); key.push(ok(x, z)); C.set(shade(soil, ((i * 7 + j * 3) % 5 - 2) * 0.018)); col.push(C.r, C.g, C.b); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + 1, d = a + nv + 1, e = d + 1; if (key[a] && key[b] && key[d] && key[e]) id.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(id); g.computeVertexNormals(); bag.raw(g, f.x, f.z);
  const rows = Math.floor(f.w / gap); let n = 0;
  for (let r = 0; r < rows; r++) {
    const u = -f.w / 2 + gap * (r + 0.5); let run = []; const flush = () => { if (run.length > 1 && w) bag.raw(loft(run, (i, j) => (j === 0 || j === 3 ? low(r) : color(r, i))), f.x, f.z); run = []; };
    const m = Math.round(f.l / step); if (w) for (let j = 0; j <= m; j++) { const v = -f.l / 2 + 0.4 + (f.l - 0.8) * j / m, [x, z] = W(u, v); if (!ok(x, z)) { flush(); continue; } const y = k.y(x, z), hh = h * (1 + jitter * 2 * Math.sin(j * 2.3 + r * 1.7)) * (j === 0 || j === m ? 0.6 : 1), ww = w * (1 + jitter * Math.sin(j * 1.7 + r)); run.push([[1, -0.15], [0.62, hh], [-0.62, hh], [-1, -0.15]].map(([q, yy]) => { const [a, b] = W(u + q * ww / 2, v); return [a, y + yy, b]; })); } flush();
    if (plant) for (let v = -f.l / 2 + 0.6; v < f.l / 2 - 0.4; v += every) { const [x, z] = W(u, v); if (ok(x, z)) plant(x, z, r, n++, v); }
  }
}
export function ribbon(k, bag, pts, width, color, { step = 1.3, lift = 0.13 } = {}) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = Math.max(2, Math.round(cv.getLength() / (k.quality === 'low' ? 3.2 : step))), rows = [];
  for (let i = 0; i <= n; i++) { const p = cv.getPointAt(i / n), t = cv.getTangentAt(i / n), w = width * (1 + 0.1 * Math.sin(i * 0.37) + 0.05 * Math.sin(i * 0.9)); rows.push([-1, -0.35, 0.35, 1].map(q => { const x = p.x - t.z * q * w / 2, z = p.z + t.x * q * w / 2; return [x, k.y(x, z) + (Math.abs(q) === 1 ? lift * 0.4 : lift), z]; })); }
  const zones = 24; for (let a = 0; a < rows.length - 1; a += zones) { const part = rows.slice(a, a + zones + 1); if (part.length > 1) bag.raw(loft(part, (i, j) => (j === 0 || j === 3 ? shade(color, -0.08) : shade(color, 0.04 * Math.sin(i * 1.9)))), part[0][1][0], part[0][1][2]); }
  return cv;
}
