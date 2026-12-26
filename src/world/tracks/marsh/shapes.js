// Small building blocks of the marsh: tubes, reed bundles, woven skins, cloth. Everything is bare geometry in vertex colours.
import * as THREE from 'three';
import { G, join, paint } from '../../core/kit.js';
export const C = { reed: 0xe2c06a, reedDark: 0xa87f3e, reedLight: 0xf7e3a4, straw: 0xefd48a, green: 0x5cab4c, greenLight: 0xa9d25c, greenDeep: 0x2f7d4c, mud: 0xc9ac78, wood: 0xb0794a, woodDark: 0x6e4a34, plank: 0xd8b98e, coral: 0xff6f59, teal: 0x17b3a6, tealDark: 0x0d7f86, cream: 0xfff3dc, gold: 0xffc64a, blue: 0x2f86d6, pink: 0xff8fb8, rose: 0xffc4d8, ink: 0x2c2a3e };
const V = (...a) => new THREE.Vector3(...a), a0 = new THREE.Color();
export const raw = (pos, col, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
export const rgb = h => { a0.set(h); return [a0.r, a0.g, a0.b]; };
// A tube through points. rad(i, u) = its thickness, col(i, j) = colour of a patch, squash = [across, up] for flat bodies.
export function tube(pts, rad, sides, col, { ref = [0, 0, 1], squash = [1, 1] } = {}) {
  const P = pts.map(p => V(...p)), n = P.length, R = V(...ref), ring = [], nor = [], pos = [], cc = [], nn = [];
  for (let i = 0; i < n; i++) { const t = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), N = t.clone().cross(R).normalize(), B = t.clone().cross(N), q = typeof rad === 'function' ? rad(i, i / (n - 1)) : rad; ring.push([]); nor.push([]); for (let j = 0; j <= sides; j++) { const a = (j / sides) * Math.PI * 2, d = N.clone().multiplyScalar(Math.cos(a) * squash[0]).addScaledVector(B, Math.sin(a) * squash[1]); ring[i].push(P[i].clone().addScaledVector(d, q)); nor[i].push(d.normalize()); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const c = rgb(typeof col === 'function' ? col(i, j) : col); for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) { pos.push(...ring[a][b].toArray()); nn.push(...nor[a][b].toArray()); cc.push(...c); } }
  return raw(pos, cc, nn);
}
// A bundle of reeds bent into a half ring, tied with bands.
export function arch(R, H, w, { seg = 14, sides = 7, tie = C.coral, a = C.reed, b = C.reedLight } = {}) {
  const pts = [], cut = []; for (let i = 0; i < seg; i++) for (const [u, k] of [[0, 1], [0.8, 1], [0.8, 1.14], [1, 1.14]]) { const t = ((i + u) / seg) * Math.PI; pts.push([Math.cos(t) * R, Math.sin(t) * H, 0]); cut.push(k * (1.2 - 0.38 * Math.sin(t))); }
  // two points in one place would leave the tube without a direction, so the band starts a hair further on
  for (let i = 2; i < pts.length; i += 4) { const t = ((Math.floor(i / 4) + 0.83) / seg) * Math.PI; pts[i] = [Math.cos(t) * R, Math.sin(t) * H, 0]; }
  return tube(pts, i => w * cut[i], sides, (i, j) => (i % 4 === 2 ? tie : j % 2 ? a : b));
}
export const beam = (a, b, r0, r1, col, bottom, sides = 6) => { const d = V(...b).sub(V(...a)), g = G.cyl(r0, r1, d.length(), sides, col, bottom); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(...a); };
export const ball = (r, s, p, c, b, detail = 1) => G.ball(r, detail, c, b).scale(...s).translate(...p);
// colour every triangle by where its middle is
export function dye(g, fn) { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const c = rgb(fn((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, i / 3)); for (let j = 0; j < 9; j++) col[i * 3 + j] = c[j % 3]; } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); return q; }
// a sheet given by at(u, v); both sides are seen only with the cloth or leafcard material, or with two = true
export function sheet(at, nu, nv, col, two = false) {
  const pos = [], cc = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = at(i / nu, j / nv), b = at((i + 1) / nu, j / nv), c = at(i / nu, (j + 1) / nv), d = at((i + 1) / nu, (j + 1) / nv), k = rgb(typeof col === 'function' ? col(i, j) : col), l = two ? [a, b, c, b, d, c, a, c, b, b, c, d] : [a, b, c, b, d, c]; for (const p of l) { pos.push(...p); cc.push(...k); } } return raw(pos, cc);
}
// Much lighter than core/lod.js for many small coloured things in one mesh: points in one box become one, whatever their colour or side. For far away only.
export function crude(g, size) {
  const P = g.attributes.position.array, src = g.index.array, n = P.length / 3, seen = new Map(), rep = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = (Math.round(P[i * 3] / size) + 2048) * 16777216 + (Math.round(P[i * 3 + 1] / size) + 512) * 4096 + Math.round(P[i * 3 + 2] / size) + 2048, r = seen.get(k); if (r === undefined) { seen.set(k, i); rep[i] = i; } else rep[i] = r; }
  const out = [], had = new Set(); for (let i = 0; i < src.length; i += 3) { const a = rep[src[i]], b = rep[src[i + 1]], c = rep[src[i + 2]]; if (a === b || b === c || a === c) continue; const x = Math.min(a, b, c), z = Math.max(a, b, c), y = a + b + c - x - z, h = (x * 1048576 + y) * 4096 + ((z * 2654435761) >>> 20); if (had.has(h)) continue; had.add(h); out.push(a, b, c); }
  if (!out.length) return null; const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(out), 1) : new THREE.BufferAttribute(new Uint16Array(out), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q;
}
// ---- plants
export function reedGeo(r, n, h, { tails = 2, plume = 1, far = false } = {}) { // a clump: broad bent blades, brown cattails, pale plumes
  const pos = [], col = [], nor = [], list = [], put = (p, c) => { pos.push(...p); col.push(...c); nor.push(0.25, 0.95, 0.1); };
  for (let i = 0; i < n; i++) { const t = (i / n) * 6.283 + r(-0.4, 0.4), d = r(0.1, far ? 2.6 : 0.8), x = Math.cos(t) * d, z = Math.sin(t) * d, H = h * r(0.6, 1.1), lean = r(0.1, 0.5) * H * 0.5, lx = Math.cos(t) * lean, lz = Math.sin(t) * lean, w = r(0.12, 0.2) * (far ? 2.4 : 1.15), px = -Math.sin(t + 0.7) * w, pz = Math.cos(t + 0.7) * w, base = rgb(C.greenDeep), top = rgb([C.greenLight, 0x7cc455, 0xd8dc6a, 0x55ab58][Math.floor(r(0, 4))]), mid = base.map((v, k) => v * 0.45 + top[k] * 0.55);
    const A = [x - px, 0, z - pz], B = [x + px, 0, z + pz], D = [x + lx * 0.3 - px, H * 0.6, z + lz * 0.3 - pz], E = [x + lx * 0.3 + px, H * 0.6, z + lz * 0.3 + pz], Q = [x + lx, H, z + lz]; for (const [p, c] of [[A, base], [B, base], [D, mid], [B, base], [E, mid], [D, mid], [D, mid], [E, mid], [Q, top]]) put(p, c); }
  const g = raw(pos, col, nor); list.push(g);
  for (let i = 0; i < tails; i++) { const a = r(0, 6.28), x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5, H = h * r(0.95, 1.2); list.push(G.cyl(0.03, 0.025, H, 3, C.green), G.cyl(0.11, 0.1, 0.75, 5, 0x8a5230, 0x5f3825).translate(0, H - 0.8, 0)); for (const q of list.slice(-2)) q.translate(x, 0, z); }
  for (let i = 0; i < plume; i++) { const a = r(0, 6.28); list.push(G.cone(0.2, 1.2, 4, C.cream, 0xe9cf97).translate(Math.cos(a) * 0.4, h * 1.02, Math.sin(a) * 0.4), G.cyl(0.03, 0.03, h * 1.05, 3, C.greenLight).translate(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4)); }
  return join(list);
}
export function palmGeo(r, H = 9.5, fronds = 11, nuts = true) {
  const pts = Array.from({ length: 7 }, (_, i) => { const u = i / 6; return [Math.sin(u * 1.5) * 1.3, u * H, 0]; }), list = [tube(pts, i => 0.46 - i * 0.03, 6, (i, j) => (i % 2 ? 0xa87f5a : 0x8a6446))], top = pts[6];
  for (let i = 0; i < fronds; i++) { const a = (i / fronds) * 6.283, len = r(4, 4.9), up = [2.3, 1.2, 1.8][i % 3], pos = [], col = [], n = 4, at = u => [Math.cos(a) * len * u, up * Math.sin(u * 2.4) - u * u * 1.9, Math.sin(a) * len * u], c0 = rgb(i % 3 ? 0x4f9e48 : 0x84c04e), c1 = rgb(i % 3 ? 0x3b8646 : 0x63ab49);
    for (let j = 0; j < n; j++) for (const e of [1, -1]) { const p = at(j / n), q = at((j + 1) / n), w = 0.95 * Math.sin(Math.PI * (0.12 + 0.86 * (j / n))), w1 = 0.95 * Math.sin(Math.PI * (0.12 + 0.86 * ((j + 1) / n))), sx = -Math.sin(a) * e, sz = Math.cos(a) * e, P = [p[0] + sx * w, p[1] - 0.45 * w, p[2] + sz * w], Q = [q[0] + sx * w1, q[1] - 0.45 * w1, q[2] + sz * w1]; for (const v of [p, q, P, q, Q, P]) { pos.push(...v); col.push(...(e > 0 ? c0 : c1)); } }
    list.push(raw(pos, col, pos.map((_, k) => (k % 3 === 1 ? 0.95 : 0.2))).translate(...top)); }
  if (nuts) for (let i = 0; i < 4; i++) list.push(ball(0.42, [1, 1.5, 1], [top[0] + Math.cos(i * 1.6) * 0.6, H - 0.7, Math.sin(i * 1.6) * 0.6], 0xf08a35, 0xb95a25, 0)); return join(list);
}
export function lilyPad(R = 1) { // a round leaf with a slit and a raised rim
  const n = 13, pos = [], col = [], c = rgb(0x6cc258), d = rgb(0x4aa65a), e = rgb(0xb9de74), P = (i, q, y) => { const a = 0.22 + (i / n) * 5.85; return [Math.cos(a) * R * q, y, Math.sin(a) * R * q]; };
  for (let i = 0; i < n; i++) { const A = P(i, 0.9, 0.05), B = P(i + 1, 0.9, 0.05), D = P(i, 1.02, 0.05 + 0.13 * R ** 0.7), E = P(i + 1, 1.02, 0.05 + 0.13 * R ** 0.7); pos.push(0, 0.05, 0, ...B, ...A, ...A, ...B, ...D, ...B, ...E, ...D); for (const q of [i % 2 ? c : d, i % 2 ? c : d, i % 2 ? c : d, e, e, e, e, e, e]) col.push(...q); } return raw(pos, col, pos.map((_, k) => (k % 3 === 1 ? 1 : 0)));
}
export function lotus(a = C.pink, b = C.rose, tall = 0) { // three rings of petals round a golden heart
  const pos = [], col = [], tip = rgb(a), foot = rgb(b); for (const [n, len, up, off, w] of [[8, 1.5, 0.32, 0, 0.42], [7, 1.3, 0.85, 0.4, 0.42], [5, 1.05, 1.35, 0.1, 0.36]]) for (let i = 0; i < n; i++) { const t = off + (i / n) * 6.283, cx = Math.cos(t), cz = Math.sin(t), cu = Math.cos(up), su = Math.sin(up), at = (u, v) => [cx * cu * len * u - cz * v, su * len * u + 0.12 * Math.abs(v) + u * u * 0.18, cz * cu * len * u + cx * v], A = at(0.05, 0), L = at(0.55, -w), R = at(0.55, w), T = at(1, 0), M = at(0.55, 0); M[1] -= 0.08; for (const [p, c] of [[A, foot], [M, foot], [L, foot], [A, foot], [R, foot], [M, foot], [L, foot], [M, foot], [T, tip], [M, foot], [R, foot], [T, tip]]) { pos.push(...p); col.push(...c); } }
  const list = [raw(pos, col, pos.map((_, k) => (k % 3 === 1 ? 0.95 : 0.2))).translate(0, tall, 0), G.cyl(0.3, 0.4, 0.4, 7, C.gold, 0xe59a2b).translate(0, tall + 0.1, 0)]; if (tall) list.push(G.cyl(0.13, 0.11, tall + 0.2, 5, 0x6fbf5a, C.greenDeep)); return join(list);
}
export function flowers(r, cols, n = 5) { const list = []; for (let i = 0; i < n; i++) { const a = r(0, 6.28), d = r(0.1, 0.85), h = r(0.5, 1.15), c = cols[i % cols.length], x = Math.cos(a) * d, z = Math.sin(a) * d; list.push(G.cyl(0.05, 0.03, h, 3, C.green, null, true).translate(x, 0, z), G.cone(0.25, 0.2, 5, C.gold, c).rotateX(Math.PI + r(-0.3, 0.3)).translate(x, h + 0.15, z), G.cone(0.42, 0.55, 3, C.greenLight, C.green).translate(x * 1.3, 0, z * 1.3)); } return join(list); }
export { G, join, paint };
