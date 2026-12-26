// The red canyon: layered walls on both sides, natural arches, rope bridges, a temple cut in the rock, and the table mountains around the map.
import * as THREE from 'three';
import { G, join, rng } from '../../core/kit.js';
import { C, Sheet, put, layer } from './shape.js';

const FACE = [[-1.6, 0], [1.6, 0.15], [4.2, 0.5], [4.9, 1.7], [8.2, 2.0], [11.6, 2.5], [12.3, 4.1], [16, 4.5], [19.4, 5.1], [20.1, 6.5], [22, 7.2]]; // height above the road, metres back
const calm = (a, i) => { let s = 0; for (let j = -3; j <= 3; j++) s += Math.min(a[i], a[i + j] ?? a[i]); return s / 7; }; // so the height does not jump from one piece to the next
const BACK = [[0.45, 0], [0.62, 0.04], [0.7, 0.42], [0.8, 0.48], [0.88, 0.85], [1, 1]];
export function canyon(k, s0, s1, bays) {
  const { L, T } = k, W = T.wall, n = L.noise ?? ((x, z) => L.fbm(x, z, 1)), step = k.quality === 'low' ? 4.5 : 3.2;
  const N = Math.round((s1 - s0) / step), sm = L.smooth, wide = (s, d, x, z) => L.cutDist(x, z) < 8.4 || k.roadDist(x, z) < Math.min(Math.abs(d), W + 6) - 0.6;
  for (const e of [1, -1]) {
    const g = [], at = [], rooms = [];
    for (const pass of [0, 1]) for (let i = 0; i <= N; i++) {
      const s = s0 + i * step, m = T.at(s), P = d => { const p = T.at(s, e * d); return p; }, end = Math.min(sm(0, 55, s - s0), sm(0, 45, s1 - s)); if (pass) at.push([m.x, m.y + 70, m.z]);
      let back = 0; for (const b of bays) if (b.side === e) back = Math.max(back, b.deep * (1 - sm(b.half, b.half + 7, Math.abs(s - b.s))));
      const w1 = L.fbm(s / 34 + e * 9, 3.3, 2), w2 = L.fbm(s / 9 + e * 5, 7.7, 2), front = W + 2 + back + (1 - end) * 9 + Math.max(0, w1 * 4.5 + w2 * 2.2 + 0.6), p0 = P(front);
      if (wide(s, front, p0.x, p0.z)) { pass ? g.push(null) : rooms.push(0); continue; }
      let room = 60; if (pass) room = calm(rooms, i); else for (let d = front; d < front + 60; d += 2) { const p = P(d); if (wide(s, d, p.x, p.z)) { room = d - front; break; } }
      if (!pass) { rooms.push(room); continue; } if (rooms[i] < 5) { g.push(null); continue; }
      const H = Math.min((17 + 15 * (L.fbm(s / 60 + e * 3, 1.1, 2) + 0.5)) * (0.12 + 0.88 * end), 2.5 + room * 1.15), f = H / 22, slim = Math.min(1, room / 20);
      const row = FACE.map(([y, b], j) => { const p = P(front + b * slim * (0.55 + 0.45 * f) + (j > 1 ? L.fbm(s / 6 + j * 4, y / 5 + e, 1) * 1.5 * slim : 0)); return [p.x, m.y + (y < 0 ? y - 1 : y * f), p.z]; });
      let cv = 0; for (let q = -12; q <= 12; q += 4) cv = Math.max(cv, -e * -T.curv[(Math.round((s + q) / T.ds) + T.N) % T.N]); // inside a bend there is less room behind the wall
      const fin = rooms[i] < 60, most = Math.max(FACE.at(-1)[1] * slim + 1.5, Math.min(room * 0.52, 34, cv > 0.004 ? 0.86 / cv - front : 99)), q = P(front + most), ty = L.terrainY(q.x, q.z) - 1.5, low = m.y + H;
      for (const [u, v] of BACK) { const d = Math.max(front + most * u, front + FACE.at(-1)[1] * slim), p = P(d); row.push([p.x, fin ? low * (1 - 0.03 * u) + slim * (1 - u) : low + (ty - low) * v + (v ? 0 : 1.2 * slim), p.z]); }
      g.push(row);
    }
    const sh = new Sheet(), last = FACE.length - 1; sh.grid(g, (i, j) => (j >= last ? [C.orange, 0xd98a4e, 0xb9583a, 0xe6a878, 0x9a4230, 0xcf7a4c][j - last] : [C.terraDark, 0xa9482e, 0xe8ab78, 0xb9583a, 0xcf7a4c, 0xf2cb9a, 0x9a4230, 0xc56a42, 0xe6a878, 0xb9583a][j % 10]), (i, j) => (j >= last ? [g[i][j][0], 9999, g[i][j][2]] : at[i])); put(k, sh, 'rock');
  }
  // the narrow shortcut has its own walls
  for (const c of L.CUTS) for (const e of [1, -1]) {
    const g = [], at = [], rooms = [], M = Math.round(c.length / 3.5);
    for (const pass of [0, 1]) for (let i = 0; i <= M; i++) {
      const t = i / M, m = c.at(t), P = d => c.at(t, e * d), front = c.wall + 2 + Math.max(0, L.fbm(i / 3 + e * 7, 2.2, 2) * 2.4 + 0.5), p0 = P(front); if (pass) at.push([m.x, m.y + 60, m.z]); const near = (x, z) => k.roadDist(x, z) < W + 1.6;
      if (near(p0.x, p0.z)) { pass ? g.push(null) : rooms.push(0); continue; } let room = 40; if (pass) room = calm(rooms, i); else for (let d = front; d < front + 40; d += 1.5) { const p = P(d); if (near(p.x, p.z)) { room = d - front; break; } }
      if (!pass) { rooms.push(room); continue; } if (rooms[i] < 4) { g.push(null); continue; } const H = Math.min(15 + 12 * (L.fbm(i / 8 + e, 5, 2) + 0.5), 2 + room * 1.1), slim = Math.min(1, room / 18), row = FACE.map(([y, b], j) => { const p = P(front + b * 0.8 * slim + (j > 1 ? L.fbm(i / 2 + j * 4, y / 5 + e, 1) * slim : 0)); return [p.x, m.y + (y < 0 ? y - 1 : (y * H) / 22), p.z]; });
      const p = P(front + Math.max(6 * slim, Math.min(room * 0.52, 22))); row.push([p.x, m.y + H * 0.97, p.z]); g.push(row);
    }
    const sh = new Sheet(); sh.grid(g, (i, j) => (j >= FACE.length - 1 ? C.orange : [C.terraDark, 0xb9583a, 0xe0986a, 0xa9482e, 0xcf7a4c, 0xf2cb9a, 0x9a4230, 0xc56a42, 0xe6a878, 0xb9583a][j % 10]), (i, j) => (j >= FACE.length - 1 ? [g[i][j][0], 9999, g[i][j][2]] : at[i])); put(k, sh, 'rock');
  }
}
// A natural arch over the road at s: thick at the feet, thin in the middle.
export function rockArch(k, s, { high = 13, rise = 6, deep = 6, seed = 1 } = {}) {
  const { L, T } = k, R = T.wall + 9, n = 18, ring = 9, g = [], mid = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, d = u * R, a = Math.abs(u), under = high * Math.sqrt(Math.max(0, 1 - (a / 0.88) ** 3.2)) - (a > 0.86 ? 3 : 0), top = high + 3.2 + rise * (0.25 + 0.75 * a * a) + L.fbm(i / 3, seed, 2) * 3, half = deep * (0.42 + 0.75 * a ** 1.6), row = [], m = [];
    for (let j = 0; j <= ring; j++) { const t = (j / ring) * 2 * Math.PI, cy = (under + top) / 2, ry = (top - under) / 2, sq = v => Math.sign(v) * Math.abs(v) ** 0.6, w = 1 + 0.28 * L.fbm(i / 2.5 + (j % ring) * 3, seed * 3, 2), p = T.at(s + sq(Math.cos(t)) * half * w, d); row.push([p.x, T.at(s).y + cy + sq(Math.sin(t)) * ry, p.z]); }
    g.push(row); const p = T.at(s, d); mid.push([p.x, T.at(s).y + (under + top) / 2, p.z]);
  }
  const sh = new Sheet(); for (let i = 0; i < n; i++) for (let j = 0; j < ring; j++) { const q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]], m = mid[i], x = (q[0][0] + q[2][0]) / 2, y = (q[0][1] + q[2][1]) / 2, z = (q[0][2] + q[2][2]) / 2; sh.quad(...q, layer(y + seed, seed), [x * 2 - m[0], y * 2 - m[1], z * 2 - m[2]].map((v, a) => v + (a === 1 ? 0 : 0))); } put(k, sh, 'rock');
}
// Line hung between two points of the road's cross direction, with little flags. y0, y1: heights at the ends.
export function bunting(k, s, D, y, sag, cols, { ds = 0, size = 1 } = {}) {
  const { T } = k, n = 18, P = u => { const p = T.at(s + ds * u, D * u); return [p.x, T.at(s).y + y - sag * (1 - u * u), p.z]; }, h = T.at(s).h; let a = P(-1);
  for (let i = 1; i <= n; i++) { const b = P((i / n) * 2 - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], f = Math.atan2(b[0] - a[0], b[2] - a[2]) - Math.PI / 2;
    k.add(new THREE.BoxGeometry(l, 0.09, 0.09), m[0], m[1], m[2], f, 'solid', { rz: Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])), cast: false }); k.add(G.extrude([[-0.5 * size, 0], [0.5 * size, 0], [0.42 * size, -1.05 * size], [0, -0.8 * size], [-0.42 * size, -1.05 * size]], 0.06, cols[i % cols.length]), m[0], m[1], m[2], f, 'solid', { cast: false }); a = b; }
}
export function ropeBridge(k, s, y, D = k.T.wall + 6) {
  const { T } = k, n = 22, base = T.at(s).y, P = u => { const p = T.at(s, D * u); return [p.x, base + y - 2.4 * (1 - u * u), p.z]; }, h = T.at(s).h;
  for (let i = 0; i < n; i++) { const p = P(((i + 0.5) / n) * 2 - 1); k.add(G.box((D * 2) / n - 0.28, 0.2, 2.6, [C.wood, 0xa36a3f, 0x7a4a2c][i % 3]), p[0], p[1], p[2], h);
    for (const e of [1, -1]) { const x = p[0] + Math.sin(h) * 1.35 * e, z = p[2] + Math.cos(h) * 1.35 * e; if (i % 2) k.add(G.box(0.1, 1.3, 0.1, C.boneDark), x, p[1], z, h, 'solid', { cast: false }); k.add(G.box((D * 2) / n + 0.05, 0.13, 0.13, C.bone), x, p[1] + 1.2, z, h, 'solid', { cast: false }); } }
  for (const u of [-1, 1]) for (const e of [1, -1]) { const p = P(u * 0.96); k.add(G.cyl(0.3, 0.24, 3, 7, C.woodDark), p[0] + Math.sin(h) * 1.5 * e, p[1] - 0.6, p[2] + Math.cos(h) * 1.5 * e); }
}
// A front carved out of the cliff, 28 wide and 27 high, facing +z.
export function carved(k, x, y, z, ry) {
  const a = 0xeba878, b = 0xf7cfa0, c = 0xc9764a, dark = 0x3a1a18, l = [], add = (g, X, Y, Z) => l.push(g.translate(X, Y, Z)), col = (X, Y, h, r, Z) => { add(G.cyl(r, r * 0.86, h, 10, b, c), X, Y, Z); add(G.round(r * 2.9, 0.7, r * 2.9, 0.12, a), X, Y + h, Z); add(G.round(r * 2.7, 0.6, r * 2.7, 0.12, c), X, Y - 0.2, Z); };
  add(G.box(30, 27, 7, 0xc06a44, 0x9a4a32), 0, -1, -5); add(G.box(33, 1.3, 9, b, c), 0, -0.9, -1); add(G.box(29, 1, 7, a, c), 0, 0, -0.6);
  for (const X of [-11.4, -6.8, 6.8, 11.4]) col(X, 1, 9.4, 0.95, 0.4); for (const X of [-3.4, 3.4]) col(X, 1, 9.4, 1.05, 1.2);
  add(G.box(27, 1.5, 3.4, a, c), 0, 11, 0.2); add(G.box(28.4, 0.6, 4.2, b), 0, 12.5, 0.3); for (let i = -8; i <= 8; i++) add(G.box(0.8, 0.7, 0.5, c), i * 1.6, 11.5, 2);
  add(G.box(5, 8.6, 0.6, dark), 0, 1, -1.6); add(G.extrude([[-3.3, 0], [-3.3, 9.6], [3.3, 9.6], [3.3, 0], [2.5, 0], [2.5, 8.7], [-2.5, 8.7], [-2.5, 0]], 1, b), 0, 1, -1.3); // the door
  for (const X of [-9.1, 9.1]) { add(G.box(2.4, 5, 0.5, dark), X, 2.6, -1.5); add(G.box(3.4, 0.6, 1, b), X, 7.7, -1.2); add(G.box(3.4, 0.6, 1, b), X, 2.1, -1.2); }
  for (const X of [-11.2, -7.4, 7.4, 11.2]) col(X, 13.1, 6.6, 0.7, -0.5); for (const X of [-9.3, 9.3]) { add(G.box(5.6, 1.1, 3, a, c), X, 20.4, -0.6); add(G.extrude([[-3.4, 0], [3.4, 0], [0, 2.6]], 3, b, c), X, 21.5, -0.6); add(G.box(1.7, 3.6, 0.5, dark), X, 14.4, -1.6); }
  add(G.cyl(3.9, 3.9, 7, 14, a, c), 0, 13, -1.2); for (let i = 0; i < 7; i++) { const t = (i / 6 - 0.5) * 2.7; add(G.cyl(0.42, 0.38, 6.4, 7, b), Math.sin(t) * 4, 13.1, -1.2 + Math.cos(t) * 4); } add(G.cyl(5, 5, 0.9, 14, b), 0, 20, -1.2); add(G.cone(4.8, 4, 14, a, c), 0, 20.9, -1.2); add(G.lathe([[0, 0], [1, 0.1], [1.25, 1], [0.7, 1.9], [0.45, 2.3], [0.75, 2.7], [0, 2.9]], 10, C.gold), 0, 24.6, -1.2); add(G.box(1.8, 3.4, 0.4, dark), 0, 14.2, 2.6);
  k.add(join(l), x, y, z, ry, 'solid');
  const w = (X, Z) => [x + Math.cos(ry) * X + Math.sin(ry) * Z, z - Math.sin(ry) * X + Math.cos(ry) * Z]; for (const X of [-9.1, 9.1]) { const q = w(X, -1.15); k.add(G.box(1.5, 3.6, 0.1, 0xffb347, 0xff7a2e), q[0], y + 3.2, q[1], ry, 'glow', { cast: false }); } { const q = w(0, -1.2); k.add(G.box(3.6, 6.4, 0.1, 0xffa03c, 0xc9481f), q[0], y + 1, q[1], ry, 'glow', { cast: false }); }
}
// A table mountain: steps of rock, seen from all sides.
export function butte(k, x, z, y, R, H, seed, far = false, into = null) {
  const { L } = k, n = far ? 14 : 20, rows = [[0, 1.5], [0.16, 1.22], [0.3, 1.06], [0.33, 0.96], [0.55, 0.9], [0.58, 0.82], [0.8, 0.78], [0.83, 0.7], [1, 0.66], [1.02, 0.4], [1.02, 0]], g = [], sh = into ?? new Sheet();
  for (let i = 0; i <= n; i++) { const a = ((i % n) / n) * 6.2832, w = 1 + 0.5 * L.fbm(Math.cos(a) * 1.6 + seed * 7, Math.sin(a) * 1.6 + seed, 2); g.push(rows.map(([h, r], j) => [x + Math.cos(a) * R * r * (w + (j % 2) * 0.03), y + H * h * (h === 1 ? 1 + 0.06 * L.fbm(i, seed, 1) : 1), z + Math.sin(a) * R * r * (w + (j % 2) * 0.03)])); }
  sh.grid(g, (i, j) => (j === 0 ? 0xcf7a45 : j > 7 ? 0xe39657 : [0, 0xa9482e, 0xe8ab78, 0xb9583a, 0xf2cb9a, 0x9a4230, 0xcf7a4c, 0xb9583a][j]), (i, j) => { const a = ((i + 0.5) / n) * 6.2832; return [x + Math.cos(a) * R * 9, y + (j > 7 ? H * 30 : H * 1.6), z + Math.sin(a) * R * 9]; }); if (!into) put(k, sh, 'rock', { cast: !far });
}
// Beyond the map: dunes that run on to the haze, with table mountains standing in them.
export function horizon(k, tint) {
  const { L } = k, w = L.WORLD, st = 30, ring = [], cx = (w.minX + w.maxX) / 2, cz = (w.minZ + w.maxZ) / 2; for (let x = w.minX; x < w.maxX; x += st) ring.push([x, w.minZ]); for (let z = w.minZ; z < w.maxZ - 5; z += st) ring.push([w.maxX, z]); for (let x = w.maxX; x > w.minX; x -= st) ring.push([x, w.maxZ]); for (let z = w.maxZ; z > w.minZ + 5; z -= st) ring.push([w.minX, z]); ring.push(ring[0]);
  const out = [0, 45, 110, 200, 330, 560, 1000, 1700], g = ring.map(([x, z]) => out.map((o, j) => { const f = 1 + o / Math.hypot(x - cx, z - cz), X = cx + (x - cx) * f, Z = cz + (z - cz) * f; return [X, j ? 6 + 20 * L.ridge(X / 210, Z / 170, 2) * Math.min(1, o / 200) + 6 : L.terrainY(x, z), Z]; }));
  const sh = new Sheet(); sh.grid(g, (i, j) => [C.sand, 0xe3a660, 0xe9b06c, 0xdf9f5a, 0xe6aa66][(i + j * 2) % 5], (i, j) => [g[i][j][0], 9999, g[i][j][2]]); 
  const r = rng(12); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + r(-0.09, 0.09), R = r(560, 900), x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; butte(k, x, z, 4, r(36, 84), r(48, 120), i + 3, true, sh); }
  const m = new THREE.Mesh(sh.geo(), k.mats.rock); m.name = 'desert:horizon'; m.matrixAutoUpdate = false; k.group.add(m); // one piece, always in sight
}
