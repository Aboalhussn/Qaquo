// Ground and water of the race tracks made from shared/race (the island has its own terrain.js and water.js).
import * as THREE from 'three';
import { flatter } from './lod.js';
import { waterMaterial } from './water.js';

// tint(x, z, y, slope, road, L) -> colour (hex number). road = metres to the middle of the nearest road.
export function buildGround(mats, group, quality, L, tint) {
  const { step, nx, nz, h } = L.GRID, W = nx + 1, T = L.TRACK, col = new Float32Array(h.length * 3), nor = new Float32Array(h.length * 3), c = new THREE.Color();
  const near = new Float32Array(h.length).fill(1e9); // distance to the road, by stamping every piece of it on the squares around it
  const reach = Math.ceil(60 / step); for (let i = 0; i < T.N; i += 2) { const a = Math.round((T.x[i] - L.WORLD.minX) / step), b = Math.round((T.z[i] - L.WORLD.minZ) / step); for (let q = Math.max(0, b - reach); q <= Math.min(nz, b + reach); q++) for (let p = Math.max(0, a - reach); p <= Math.min(nx, a + reach); p++) { const d = Math.hypot(L.WORLD.minX + p * step - T.x[i], L.WORLD.minZ + q * step - T.z[i]), o = q * W + p; if (d < near[o]) near[o] = d; } }
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const o = j * W + i, gx = (h[j * W + Math.min(nx, i + 1)] - h[j * W + Math.max(0, i - 1)]) / (2 * step), gz = (h[Math.min(nz, j + 1) * W + i] - h[Math.max(0, j - 1) * W + i]) / (2 * step), l = Math.hypot(gx, 1, gz);
    nor.set([-gx / l, 1 / l, -gz / l], o * 3); c.set(tint(L.WORLD.minX + i * step, L.WORLD.minZ + j * step, h[o], Math.hypot(gx, gz), near[o], L)); col.set([c.r, c.g, c.b], o * 3);
  }
  const n = 32, hidden = L.WATER === null ? -Infinity : L.WATER - 2.6; // pieces of 32 squares; nothing where the water is deep
  for (let J = 0; J < nz; J += n) for (let I = 0; I < nx; I += n) {
    const ex = Math.min(nx, I + n), ez = Math.min(nz, J + n), w = ex - I + 1, d = ez - J + 1, p = new Float32Array(w * d * 3), nn = new Float32Array(w * d * 3), cc = new Float32Array(w * d * 3), id = []; let top = -99;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const o = (J + j) * W + I + i, k = (j * w + i) * 3; p[k] = L.WORLD.minX + (I + i) * step; p[k + 1] = h[o]; p[k + 2] = L.WORLD.minZ + (J + j) * step; top = Math.max(top, h[o]); for (let a = 0; a < 3; a++) { nn[k + a] = nor[o * 3 + a]; cc[k + a] = col[o * 3 + a]; } }
    if (top < hidden) continue;
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, e = a + w, f = e + 1; id.push(a, e, b, b, e, f); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.setIndex(id);
    const y = i => p[i * 3 + 1], lighter = far => far.map(([from, tol, t]) => { const q = g.clone(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(flatter(w, d, y, cc, tol, t)); return [from, q]; }), FAR = [[120, 0.5, 0.2], [260, 1.3, 0.5]];
    let lod = null; if (quality === 'low') { g.setIndex(flatter(w, d, y, cc, 0.1, 0.08)); lod = lighter(FAR); }
    const m = new THREE.Mesh(g, mats.ground); m.receiveShadow = true; m.castShadow = top > 14; m.name = 'terrain'; m.userData.lod = lod; if (!lod) m.userData.lighter = () => lighter([[30, 0.1, 0.08], ...FAR]); m.matrixAutoUpdate = false; group.add(m);
  }
}

// Still water at L.WATER over the whole map, with foam where it meets the land, and a wide skirt to the horizon.
export function buildPool(group, L, { col = 0x18a9cf, deep = 0x0e6fae, foam, sky, square = 10 } = {}) {
  const { minX, maxX, minZ, maxZ } = L.WORLD, y = L.WATER, nx = Math.round((maxX - minX) / square), nz = Math.round((maxZ - minZ) / square), pos = [], edge = [], flow = [], idx = [], far = 1600;
  const X = i => (i < 0 ? minX - far : i > nx ? maxX + far : minX + i * square), Z = j => (j < 0 ? minZ - far : j > nz ? maxZ + far : minZ + j * square), W = nx + 3;
  const depth = (x, z) => (x < minX || x > maxX || z < minZ || z > maxZ ? 9 : y - L.terrainY(x, z));
  for (let j = -1; j <= nz + 1; j++) for (let i = -1; i <= nx + 1; i++) { const x = X(i), z = Z(j); pos.push(x, y, z); flow.push(x, z); edge.push(i < 1 || j < 1 || i >= nx || j >= nz ? 0 : Math.max(0, Math.min(1, 1 - depth(x, z) / 3.2))); }
  for (let j = 0; j < nz + 2; j++) for (let i = 0; i < nx + 2; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if ([a, b, c, d].every(k => pos[k * 3] >= minX && pos[k * 3] <= maxX && pos[k * 3 + 2] >= minZ && pos[k * 3 + 2] <= maxZ && depth(pos[k * 3], pos[k * 3 + 2]) < -1.5)) continue; idx.push(a, c, b, b, c, d); } // none under dry land
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2)); g.setIndex(idx);
  const m = waterMaterial(col, deep, foam, sky), time = { value: 0 }; m.uniforms.t = time; const o = new THREE.Mesh(g, m); o.name = 'water:pool'; o.renderOrder = 2; group.add(o); return dt => { time.value += dt; };
}
