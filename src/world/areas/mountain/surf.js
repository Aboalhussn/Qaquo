// The rock surface: ground grid + steep stepped cliffs beside the road + crags. One function, two meshes.
import * as THREE from 'three';
import * as M from '../mountain.terrain.js';
export const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const { noise, colour, mix } = M;
export const h1 = (a, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
export const S0 = 1050, S1 = 1538, TUN = [1186, 1254]; // road stretch, tunnel
// Collects flat-shaded triangles, coloured per face, and hands them over in map cells.
export class Facets {
  constructor() { this.c = new Map(); }
  tri(a, b, c, hex) {
    const k = Math.floor((a[0] + b[0] + c[0]) / 270) + '|' + Math.floor((a[2] + b[2] + c[2]) / 270); let o = this.c.get(k); if (!o) this.c.set(k, o = { p: [], c: [] });
    [a, b, c].forEach((v, i) => { const col = _c.set(hex.length ? hex[i] : hex); o.p.push(v[0], v[1], v[2]); o.c.push(col.r, col.g, col.b); });
  }
  // colour from the shared rock colours
  rock(a, b, c, dark = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3, j = h1(x, y, z) * 2 - 1;
    const f = colour(x, y, z, ny / l, j * 0.5); // half face colour (crisp facets), half corner colour (clean rock layers)
    this.tri(a, b, c, [a, b, c].map(v => { const h = mix(colour(v[0], v[1], v[2], ny / l, j * 0.4), f, 0.4); return dark ? mix(h, 0x4d4663, dark) : h; }));
  }
  flush(k, mat = 'ground', cast = true) {
    for (const o of this.c.values()) { const x = o.p[0], y = 0, z = o.p[2], p = o.p.map((v, i) => (i % 3 === 0 ? v - x : i % 3 === 2 ? v - z : v)), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.computeVertexNormals(); k.add(g, x, y, z, 0, mat, { cast }); }
    this.c.clear();
  }
}
const _c = new THREE.Color();
const LAYER = 4.4;
const stairs = v => { if (v <= 0) return v; const k = Math.floor(v / LAYER), f = v / LAYER - k; return LAYER * (k + sm(0, 0.4, f) * 0.8 + f * 0.2); };
export function makeSurf(k) {
  const { L, T } = k, slopeAt = (x, z) => Math.hypot(L.terrainY(x + 4, z) - L.terrainY(x - 4, z), L.terrainY(x, z + 4) - L.terrainY(x, z - 4)) / 8;
  const fade = s => sm(S0 + 6, S0 + 34, s) * (1 - sm(S1 - 26, S1 - 4, s));
  const base = (s, side) => 13 + 0.9 * (noise(s / 8, side * 7) + 1) + 0.6 * (noise(s / 3.3, side * 5 + 30) + 1);
  // height of the cliff at a road position, -Infinity where there is none
  function cliff(s, d, x, z, ry) {
    const ad = Math.abs(d); if (ad > 62) return -1e9;
    const g0 = L.terrainY(x, z), N = g0 + (M.height(x, z) - 0.4 - g0) * sm(0.8, 0.97, L.areaWeights(x, z).mountain), f = fade(s); let r = -1e9;
    const u = ad - base(s, Math.sign(d)); if (u > 0) r = stairs(u * 2.5 + noise(x / 7, z / 7) * 3 * cl(u / 2) + 0.4) * (0.4 + 0.6 * f) + noise(x / 3.7, z / 3.7) * 0.5;
    const inn = Math.min(s - TUN[0], TUN[1] - s); if (inn >= 0) r = Math.max(r, 12.6 + stairs(inn * 1.5 + 0.6 + noise(x / 8, z / 8) * 2.5) * 0.95 + noise(x / 5, z / 5) * 0.8);
    const room = N - ry; if (inn < 0) r *= sm(2, 6, room); if (r < 0.2) return -1e9;
    const y = Math.min(r, (N - ry) * (f > 0.98 ? 1 : f)); return ry + (inn >= 0 && ad < 19 ? Math.max(y, 12.3 + noise(x / 5, z / 5) * 0.5) : y);
  }
  function at(x, z, q = T.nearest(x, z)) {
    const t = L.terrainY(x, z), far = Math.hypot(x - T.x[q.i], z - T.z[q.i]), on = q.s > S0 - 4 && q.s < S1 + 4;
    const sl = slopeAt(x, z), m = Math.max(sm(0.62, 0.95, sl), sm(52, 60, t)) * sm(0.35, 0.7, L.areaWeights(x, z).mountain) * sm(17, 24, far);
    let y = t - 1 + m * (1.25 + (1 - Math.abs(noise(x / 9, z / 9))) * 3.2 * cl(sl) + noise(x / 4.2, z / 4.2) * 0.9 * cl(sl));
    if (on && Math.abs(q.along) < 8) { const c = cliff(q.s, q.d, x, z, T.at(q.s).y); if (c > t - 0.6) y = Math.max(y, c); }
    return y;
  }
  const side = (s, d) => { const p = T.at(s, d); return cliff(s, d, p.x, p.z, p.y); };
  // true where a rock wall stands beside the road
  const walled = (s, g) => { const p = T.at(s, g * 18); return side(s, g * 18) - p.y > 3.2; };
  const top = (x, z) => Math.max(L.terrainY(x, z), at(x, z));
  return { at, top, side, walled, slopeAt, base };
}
export function buildSurf(k, S) {
  const { T, L } = k, F = new Facets(), low = k.quality === 'low', ds = low ? 4 : 2.3;
  const D = low ? [12.6, 14, 15.5, 17.2, 19.5, 22.5, 26, 30, 35] : [12.6, 13.6, 14.5, 15.4, 16.4, 17.5, 18.8, 20.3, 22, 24, 26.3, 29, 32, 35.5];
  const lim = (s, g) => { let c = 0; for (let j = -8; j <= 8; j += 2) c = Math.max(c, g * T.curv[(Math.round(s / T.ds) + j + T.N) % T.N]); return Math.min(35.5, 0.8 / Math.max(0.001, c)); };
  const rows = []; for (const [a, b] of [[S0 + 4, TUN[0] - 0.01], [TUN[0], TUN[1]], [TUN[1] + 0.01, S1]]) { const n = Math.round((b - a) / ds); for (let i = 0; i <= n; i++) rows.push([a + ((b - a) * i) / n, a === TUN[0]]); }
  const pt = (s, d, i, j, roof) => {
    const js = roof && Math.min(s - TUN[0], TUN[1] - s) < 0.5 ? 0 : (h1(i, j, 3) - 0.5) * ds * 0.55, p = T.at(s + js, d + (j && j < D.length - 1 ? (h1(i, j, 8) - 0.5) * 0.5 * (D[Math.min(Math.abs(j) + 1, D.length - 1)] - D[Math.abs(j)] || 1) : 0));
    const q = { ...T.nearest(p.x, p.z), s: s + js }, y = S.at(p.x, p.z, roof || Math.abs(d) > 12 ? { ...q, d: T.nearest(p.x, p.z).d } : q), t = L.terrainY(p.x, p.z);
    return [p.x, j === 0 && !roof ? Math.min(y, p.y - 0.4) : y, p.z, y > t - 0.1];
  };
  for (const g of [1, -1]) for (let r = 0; r + 1 < rows.length; r++) {
    const [s, inA] = rows[r], [e, inB] = rows[r + 1], roof = inA && inB, li = Math.min(lim(s, g), lim(e, g));
    for (let j = 0; j + 1 < D.length; j++) {
      if (D[j + 1] > li + 2) break;
      const a = pt(s, g * D[j], r, j, inA), b = pt(e, g * D[j], r + 1, j, inB), c = pt(s, g * D[j + 1], r, j + 1, inA), d = pt(e, g * D[j + 1], r + 1, j + 1, inB);
      if (!(a[3] || b[3] || c[3] || d[3])) continue;
      const Q = (p, q, t) => (g > 0 ? F.rock(p, q, t) : F.rock(p, t, q)); // facing up
      if ((r + j) & 1) { Q(a, c, b); Q(b, c, d); } else { Q(a, c, d); Q(a, d, b); }
    }
    if (roof && g > 0) { const X = [-12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6]; for (let j = 0; j < 6; j++) { const q = (ss, jj, i) => (jj % 6 === 0 ? pt(ss, X[jj], i, 0, true) : pt(ss, X[jj], i, jj + 40, true)); const a = q(s, j, r), b = q(e, j, r + 1), c = q(s, j + 1, r), d = q(e, j + 1, r + 1); F.rock(a, c, b); F.rock(b, c, d); } }
  }
  // everything else that is steep or high
  const st = low ? 7 : 4, X0 = 84, Z0 = -325, nx = Math.ceil(320 / st), nz = Math.ceil(350 / st), V = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = X0 + (i + (j & 1) * 0.5 + (h1(i, j, 1) - 0.5) * 0.5) * st, z = Z0 + (j + (h1(i, j, 2) - 0.5) * 0.5) * st, w = L.areaWeights(x, z).mountain, t = L.terrainY(x, z);
    if (w < 0.3 || t < 2) { V.push(null); continue; } const q = T.nearest(x, z), y = S.at(x, z, q);
    V.push([x, y, z, y > t - 0.1, q.s > S0 + 4 && q.s < S1 && Math.abs(q.along) < 4 && Math.abs(q.d) < lim(q.s, Math.sign(q.d)) - 4.5]);
  }
  const W = nx + 1, tri = (a, b, c) => { a = V[a]; b = V[b]; c = V[c]; if (!a || !b || !c || !(a[3] || b[3] || c[3]) || (a[4] && b[4] && c[4])) return; F.rock(a, b, c); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (j & 1) { tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); } }
  F.flush(k);
}
