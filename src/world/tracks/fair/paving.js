// The painted road of the funfair: big quiet diamonds in the colour of each part of the park, pennants along the edges, stars and round
// medallions in the middle, small lamps set into the ground. Everything lies exactly on the road mesh, so nothing sinks in or floats.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { C } from './rides.js';
export function paving(k, glow) {
  const { T, L } = k, S = L.S, LEN = T.length, H = T.half, low = k.low, n = Math.max(1, Math.round(LEN / 4)), step = LEN / n; // the road mesh has a cross section every `step` metres
  const P = (s, d, y) => { const u = s / step, i = Math.floor(u), a = T.at(i * step, d), b = T.at((i + 1) * step, d), w = u - i, c = Math.abs(d); return [a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w + (c < H - 0.65 ? 0.03 - (0.02 * c) / (H - 0.65) : 0.01) + y, a.z + (b.z - a.z) * w]; };
  // one paint for everything: drawn after the road and before skid marks, without writing depth, so what is painted later simply covers what was painted before
  const paint = k.mats.road.clone(); paint.onBeforeCompile = k.mats.road.onBeforeCompile; paint.customProgramCacheKey = k.mats.road.customProgramCacheKey; paint.transparent = true; paint.depthWrite = false; paint.polygonOffsetFactor = paint.polygonOffsetUnits = -2;
  const c = new THREE.Color(), tris = (y, pts, col, lit) => { c.set(col).multiplyScalar(lit); const p = pts.flatMap(q => P(q[0], q[1], y)), g = new THREE.BufferGeometry(), m = pts.length; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: m }, () => [c.r, c.g, c.b]).flat(), 3)); return g; };
  const bags = [], put = (pts, col, lit = 1) => (bags[Math.floor(pts[0][0] / (low ? 270 : 150))] ??= []).push(tris(0.02, pts, col, lit));
  const quad = (s0, l0, r0, s1, l1, r1) => [[s0, r0], [s1, r1], [s0, l0], [s0, l0], [s1, r1], [s1, l1]]; // l < r, faces up
  // [from, diamonds, second diamonds, pennants, stars]
  const zones = [[0, 0x7a4c80, 0x66497f, [0xe0508f, 0xd9a24a], 0xe6b85a], [S(4.6), 0x4a5f90, 0x575a8c, [0x3fb4cc, 0xd96aa0], 0x7fd0e0], [S(14.4), 0x6e4688, 0x5a4a90, [0xe0508f, 0x3fb4cc], 0xf08fc0], [S(23), 0x45459a, 0x5a3f92, [0x8a5cf0, 0x3fb4cc], 0xc8a0ff], [S(26), 0x3f6c8c, 0x4c5c90, [0x43b890, 0xd9a24a], 0x8fe0c0], [S(33.6), 0x80486c, 0x5e4484, [0xd9a24a, 0x8a5cf0], 0xe6b85a]], zone = s => { let z = zones[0]; for (const q of zones) if (s >= q[0]) z = q; return z; };
  const D = LEN / Math.round(LEN / 12), W = H - 0.66, cut = low ? 2 : 3; // two diamonds side by side
  for (let a = 0, i = 0; a < LEN - 1; a += D, i++) { const z = zone(a + D / 2); for (const e of [-1, 1]) { const m = (e * W) / 2, w = t => (W / 2) * (1 - Math.abs(t * 2 - 1)); for (let j = 0; j < cut * 2; j++) { const t0 = j / (cut * 2), t1 = (j + 1) / (cut * 2), q = quad(a + t0 * D, m - w(t0), m + w(t0), a + t1 * D, m - w(t1), m + w(t1)); put(j === 0 ? q.slice(3) : j === cut * 2 - 1 ? q.slice(0, 3) : q, z[1 + ((i + (e > 0)) & 1)]); } } }
  const B = LEN / Math.round(LEN / 3); for (let a = 0, i = 0; a < LEN - 1; a += B, i++) for (const e of [-1, 1]) { const o = e * W, t = e * (W - 1.05), p = [[a + 0.12, o], [a + B - 0.12, o], [a + B / 2, t]]; put(e > 0 ? p : [p[1], p[0], p[2]], zone(a)[3][i & 1], 0.8); } // pennants
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const a = i * step, l = e * (H - 0.62), r = e * (H - 0.25); put(quad(a, Math.min(l, r), Math.max(l, r), a + step, Math.min(l, r), Math.max(l, r)), e > 0 ? 0xf0509a : 0x38cbe8, 1.35); } // the line at the edge: pink on the right, cyan on the left
  const busy = s => L.BOOSTS.some(b => Math.abs(b.d) < 3 && Math.abs(b.s - s) < b.len / 2 + 4) || L.RAMPS.some(r => r.cut === undefined && s > r.s - 5 && s < r.s + r.len + 3);
  const disc = (s, R, m, col) => { for (let i = 0; i < m; i++) { const a = (i / m) * 6.2832, b = ((i + 1) / m) * 6.2832; put([[s, 0], [s + Math.cos(b) * R, Math.sin(b) * R], [s + Math.cos(a) * R, Math.sin(a) * R]], col); } };
  const hoop = (s, R0, R1, m, cols) => { for (let i = 0; i < m; i++) { const a = (i / m) * 6.2832, b = ((i + 1) / m) * 6.2832, p = (R, t) => [s + Math.cos(t) * R, Math.sin(t) * R]; put([p(R0, a), p(R1, b), p(R1, a), p(R0, a), p(R0, b), p(R1, b)], cols[i % cols.length]); } };
  const star = (s, R, col, col2) => { for (let i = 0; i < 10; i++) { const p = j => { const t = (j / 10) * 6.2832, r = j % 2 ? R * 0.46 : R; return [s + Math.cos(t) * r, Math.sin(t) * r]; }; put([[s, 0], p(i + 1), p(i)], i % 2 ? col : col2); } }; // two tones, like a folded star
  const dim = h => c.set(h).multiplyScalar(0.62).getHex();
  const U = LEN / Math.round(LEN / 12); for (let a = 0, i = 0; a < LEN - 1; a += U, i++) { const z = zone(a), mid = a + 3; if (i % 6 === 3 && !busy(mid)) { disc(mid, 3, low ? 14 : 22, 0x3d2f72); hoop(mid, 2.5, 2.95, low ? 14 : 20, z[3]); star(mid, 2.15, z[4], dim(z[4])); } else if (i % 3 === 0 && !busy(mid)) star(mid, 1.35, z[4], dim(z[4])); else for (let j = 0; j < 2; j++) put(quad(a + j * 2.5, -0.15, 0.15, a + (j + 1) * 2.5, -0.15, 0.15), 0xb9a8f0);
    for (const o of [7.5, 9.5]) { const q = P(a + o, 0, 0.2); if (!busy(a + o)) glow.bulb(...q, z[4], 0.3, i / 5, 0.9); } }
  for (const l of bags) if (l) { const m = new THREE.Mesh(mergeGeometries(l), paint); m.name = 'fair:paint'; m.receiveShadow = true; m.renderOrder = -1; m.matrixAutoUpdate = false; m.userData.bystander = true; k.group.add(m); }
}
