import * as THREE from 'three';
import * as L from '../../../shared/layout.js';
import { PAL } from './palette.js';
import { flatter } from './lod.js';
import { ARENAS } from '../../../shared/battle/config.js';
const FOOT = Object.values(ARENAS).filter(a => !a.own); // on foot one sees whether the shoes touch the ground
const C = h => new THREE.Color(h);
const base = { city: [PAL.grass, PAL.grassLight], oldtown: [PAL.path, PAL.dirt], meadow: [PAL.grassLight, PAL.grass], mountain: [PAL.moss, PAL.rockWarm], forest: [PAL.grassDeep, PAL.grass] };
export function buildTerrain(mats, group, quality = 'high') {
  const { step, nx, nz, h } = L.GRID, W = nx + 1, col = new Float32Array(h.length * 3), nor = new Float32Array(h.length * 3);
  const B = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v.map(C)])), sand = C(PAL.sand), rock = C(PAL.rock), rockL = C(PAL.rockLight), bed = C(0x3c8f9c), dirt = C(PAL.dirt), c = new THREE.Color(), t = new THREE.Color(), hx = new THREE.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const o = j * W + i, x = L.WORLD.minX + i * step, z = L.WORLD.minZ + j * step, y = h[o];
    const gx = (h[j * W + Math.min(nx, i + 1)] - h[j * W + Math.max(0, i - 1)]) / (2 * step), gz = (h[Math.min(nz, j + 1) * W + i] - h[Math.max(0, j - 1) * W + i]) / (2 * step), l = Math.hypot(gx, 1, gz);
    nor.set([-gx / l, 1 / l, -gz / l], o * 3); const slope = Math.hypot(gx, gz);
    const w = L.areaWeights(x, z), n = L.fbm(x / 26, z / 26, 3) + 0.5; c.setRGB(0, 0, 0);
    const q = L.TRACK.nearest(x, z), rd = Math.hypot(x - L.TRACK.x[q.i], z - L.TRACK.z[q.i]);
    for (const id of L.AREA_IDS) if (w[id] > 0.01) {
      t.copy(B[id][0]).lerp(B[id][1], Math.max(0, Math.min(1, n)));
      const own = L.AREAS[id].mod.tint?.(x, z, y, slope, rd); if (own !== undefined && own !== null) t.copy(hx.set(own)); else t.lerp(n > 0.5 ? rock : rockL, L.smooth(0.75, 1.15, slope));
      c.r += t.r * w[id]; c.g += t.g * w[id]; c.b += t.b * w[id];
    }
    c.lerp(sand, 1 - L.smooth(L.SEA_LEVEL + 1.6, L.SEA_LEVEL + 3, y)); // beach
    const r = L.riverDist(x, z), lk = L.lakeDist(x, z);
    if (r.d < 14) c.lerp(sand, (1 - L.smooth(8, 14, r.d)) * 0.75); if (lk < 1.35) c.lerp(sand, (1 - L.smooth(1.12, 1.35, lk)) * 0.8);
    if (r.d < 7 || lk < 0.92 || y < L.SEA_LEVEL - 0.6) c.lerp(bed, 0.75);
    if (rd < L.TRACK.wall + 6) c.lerp(dirt, 0.3 * (1 - L.smooth(L.TRACK.wall, L.TRACK.wall + 6, rd)));
    col.set([c.r, c.g, c.b], o * 3);
  }
  const n = 32; // pieces of 160 m
  for (let J = 0; J < nz; J += n) for (let I = 0; I < nx; I += n) {
    const ex = Math.min(nx, I + n), ez = Math.min(nz, J + n), w = ex - I + 1, d = ez - J + 1, p = new Float32Array(w * d * 3), nn = new Float32Array(w * d * 3), cc = new Float32Array(w * d * 3), id = []; let top = -99;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const o = (J + j) * W + I + i, k = (j * w + i) * 3; p[k] = L.WORLD.minX + (I + i) * step; p[k + 1] = h[o]; p[k + 2] = L.WORLD.minZ + (J + j) * step; top = Math.max(top, h[o]); for (let a = 0; a < 3; a++) { nn[k + a] = nor[o * 3 + a]; cc[k + a] = col[o * 3 + a]; } }
    if (top < L.SEA_LEVEL - 3) continue;
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, e = a + w, f = e + 1; id.push(a, e, b, b, e, f); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.setIndex(id);
    const y = i => p[i * 3 + 1], lighter = far => far.map(([from, tol, tint]) => { const q = g.clone(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(flatter(w, d, y, cc, tol, tint)); return [from, q]; }), FAR = [[120, 0.5, 0.2], [260, 1.3, 0.5]];
    let lod = null; if (quality === 'low') { g.setIndex(flatter(w, d, y, cc, 0.1, 0.08, m => FOOT.some(a => Math.hypot(p[m * 3] - a.x, p[m * 3 + 2] - a.z) < a.r + 8))); lod = lighter(FAR); }
    const m = new THREE.Mesh(g, mats.ground); m.receiveShadow = true; m.castShadow = top > 14; m.name = 'terrain'; m.userData.lod = lod; if (!lod) m.userData.lighter = () => lighter([[30, 0.1, 0.08], ...FAR]); m.matrixAutoUpdate = false; group.add(m);
  }
}
