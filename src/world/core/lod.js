// Lighter copies of a geometry for when it is far away. Vertices that share a small box, facing and colour become one, and the
// triangles that close up are dropped. Only a new index is made: positions, normals and colours stay shared with the original.
import * as THREE from 'three';
export function lighter(g, size) {
  const P = g.attributes.position.array, N = g.attributes.normal?.array, C = g.attributes.color?.array, src = g.index?.array, n = P.length / 3; if (!src || !N || !C) return null;
  let bits = 1; while (1 << bits < n * 2) bits++; const mask = (1 << bits) - 1, slot = new Int32Array(mask + 1).fill(-1), ks = new Int32Array(n), kc = new Int32Array(n), rep = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const a = i * 3, x = Math.floor(P[a] / size + 0.5) | 0, y = Math.floor(P[a + 1] / size + 0.5) | 0, z = Math.floor(P[a + 2] / size + 0.5) | 0, nx = N[a], ny = N[a + 1], nz = N[a + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    const side = ax > ay && ax > az ? (nx > 0 ? 0 : 1) : ay > az ? (ny > 0 ? 2 : 3) : nz > 0 ? 4 : 5, col = side | (C[a] * 3.99) << 3 | (C[a + 1] * 3.99) << 5 | (C[a + 2] * 3.99) << 7;
    const k1 = (x & 0xffff) << 16 | (z & 0xffff), k2 = (y & 0x3ff) << 12 | col; let h = (Math.imul(k1, 0x9e3779b1) ^ Math.imul(k2, 0x85ebca6b)); h = (h ^ (h >>> 15)) & mask;
    for (;;) { const j = slot[h]; if (j < 0) { slot[h] = i; ks[i] = k1; kc[i] = k2; rep[i] = i; break; } if (ks[j] === k1 && kc[j] === k2) { rep[i] = j; break; } h = (h + 1) & mask; }
  }
  const out = new (n > 65535 ? Uint32Array : Uint16Array)(src.length); let m = 0;
  for (let i = 0; i < src.length; i += 3) { const a = rep[src[i]], b = rep[src[i + 1]], c = rep[src[i + 2]]; if (a !== b && b !== c && a !== c) { out[m] = a; out[m + 1] = b; out[m + 2] = c; m += 3; } }
  if (m > src.length * 0.85) return null; // hardly lighter: keep what we have
  const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(out.slice(0, m), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q;
}
// Only on low, so high looks exactly as it was built. [from how many metres, box size]: two or three pixels on a phone (a divided screen uses them on high too: split.js).
const STEPS = [[60, 0.3], [130, 0.7], [260, 1.5]];
const ROAD = [[200, 0.7]]; // only the thin painted lines go
const skip = /signs|glow/, made = new WeakMap();
export function levels(mesh, matName, quality, least = 240) { // -> [[distance, geometry], ...], nearest first
  const g = mesh.geometry; if (quality !== 'low' || skip.test(matName) || (g.index?.count || 0) < least) return null; if (made.has(g)) return made.get(g);
  let s = 1; if (mesh.isInstancedMesh) { const m = mesh.instanceMatrix.array; s = 0; for (let i = 0; i < Math.min(mesh.count, 12); i++) s = Math.max(s, Math.hypot(m[i * 16], m[i * 16 + 1], m[i * 16 + 2])); }
  const list = []; for (const [d, size] of matName === 'road' ? ROAD : STEPS) { const q = lighter(g, (size / (s || 1)) * (matName === 'leafcard' ? 0.5 : 1)); if (q) list.push([d, q]); }
  const r = list.length ? list : null; made.set(g, r); return r;
}

// The ground for low: 10 m squares where four 5 m squares lie flat enough and have nearly one colour. A square next to a fine one
// (or at the rim of the piece) keeps the point in the middle of that side, so no gaps open between pieces of different detail.
export function flatter(w, d, y, c, tol, tint, fine = null) { // fine(point) = true: people walk here, keep every square
  const bw = (w - 1) >> 1, bd = (d - 1) >> 1, flat = new Uint8Array(bw * bd), at = (i, j) => j * w + i, out = [];
  const near = (m, a, b) => Math.abs(y(m) - (y(a) + y(b)) / 2) < tol && Math.abs(c[m * 3] - (c[a * 3] + c[b * 3]) / 2) + Math.abs(c[m * 3 + 1] - (c[a * 3 + 1] + c[b * 3 + 1]) / 2) + Math.abs(c[m * 3 + 2] - (c[a * 3 + 2] + c[b * 3 + 2]) / 2) < tint;
  for (let j = 0; j < bd; j++) for (let i = 0; i < bw; i++) { const x = i * 2, z = j * 2, a = at(x, z), b = at(x + 2, z), e = at(x, z + 2), f = at(x + 2, z + 2), m = at(x + 1, z + 1); flat[j * bw + i] = near(at(x + 1, z), a, b) && near(at(x + 2, z + 1), b, f) && near(at(x + 1, z + 2), e, f) && near(at(x, z + 1), a, e) && near(m, b, e) && near(m, a, f) && !fine?.(m) ? 1 : 0; }
  for (let j = 0; j < bd; j++) for (let i = 0; i < bw; i++) {
    if (!flat[j * bw + i]) { for (let v = j * 2; v < j * 2 + 2; v++) for (let u = i * 2; u < i * 2 + 2; u++) out.push(at(u, v), at(u, v + 1), at(u + 1, v), at(u + 1, v), at(u, v + 1), at(u + 1, v + 1)); continue; } // the very triangles of terrainY(), so feet and wheels touch it
    const x = i * 2, z = j * 2, m = at(x + 1, z + 1), F = flat[j * bw + i], keep = (p, q) => !F || p < 0 || q < 0 || p >= bw || q >= bd || !flat[q * bw + p], ring = [at(x, z)];
    if (keep(i - 1, j)) ring.push(at(x, z + 1)); ring.push(at(x, z + 2)); if (keep(i, j + 1)) ring.push(at(x + 1, z + 2)); ring.push(at(x + 2, z + 2)); if (keep(i + 1, j)) ring.push(at(x + 2, z + 1)); ring.push(at(x + 2, z)); if (keep(i, j - 1)) ring.push(at(x + 1, z));
    if (ring.length === 4) out.push(ring[0], ring[1], ring[3], ring[3], ring[1], ring[2]); else for (let k = 0; k < ring.length; k++) out.push(m, ring[k], ring[(k + 1) % ring.length]);
  }
  return out;
}
