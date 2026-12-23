// The map as numbers only: road line, areas, water and ground height.
// No three.js here, so the rooms server can read it too. Metres, Y up, +x east, +z south.
import { buildTrack } from './track.js';
import { BOOSTS, RAMPS, buildCuts } from './features.js';
import * as city from '../src/world/areas/city.terrain.js';
import * as oldtown from '../src/world/areas/oldtown.terrain.js';
import * as meadow from '../src/world/areas/meadow.terrain.js';
import * as mountain from '../src/world/areas/mountain.terrain.js';
import * as forest from '../src/world/areas/forest.terrain.js';

export const TRACK = buildTrack({
  width: 15, shoulder: 3.5,
  // [x, z, height]; the start line is at the first point, driving toward +z
  points: [
    [-240, 62, 1.5], [-240, 118, 1.5], [-226, 172, 1.5], [-172, 190, 1.5], [-122, 172, 1.5], [-108, 118, 1.5], [-92, 66, 1.5], [-42, 50, 1.5],
    [-2, 84, 1.5], [6, 140, 1.5], [40, 190, 1.5], [96, 194, 1.8], [130, 150, 2.2], [160, 104, 3],
    [214, 108, 4], [258, 150, 4.5], [312, 134, 5], [328, 74, 6], [300, 22, 9], [244, -8, 14],
    [226, -62, 20], [262, -108, 25], [298, -160, 29], [270, -218, 31], [206, -228, 29], [160, -188, 25], [112, -156, 19],
    [58, -176, 13], [8, -214, 9], [-52, -210, 7], [-82, -160, 6.5], [-92, -104, 6.5], [-142, -84, 6], [-184, -116, 5], [-226, -96, 3.5], [-240, -40, 2], [-240, 10, 1.5],
  ],
});

export const CUTS = buildCuts(TRACK);
export const cutDist = (x, z) => { let d = Infinity; for (const c of CUTS) { const q = c.nearest(x, z); if (q) d = Math.min(d, q.dist); } return d; };

export const AREAS = {
  city: { name: 'المدينة', seeds: [[-240, 60], [-175, 130], [-120, 175], [-235, 170], [-170, 60], [-240, 0]], mod: city },
  oldtown: { name: 'الحي القديم', seeds: [[-45, 60], [20, 130], [70, 195], [-40, 140], [60, 80], [-30, 0]], mod: oldtown },
  meadow: { name: 'المروج', seeds: [[180, 120], [250, 110], [310, 90], [250, 190], [150, 30]], mod: meadow },
  mountain: { name: 'الجبال', seeds: [[240, -60], [290, -150], [210, -220], [200, -140], [320, -60], [150, -200]], mod: mountain },
  forest: { name: 'الغابة', seeds: [[50, -180], [-50, -200], [-90, -120], [-180, -110], [0, -110], [80, -90]], mod: forest },
};
export const AREA_IDS = Object.keys(AREAS);

// Water. River: [x, z] line from the mountain foot, through the forest, out to the sea.
export const RIVER = { pts: [[128, -92], [96, -104], [60, -116], [22, -138], [-18, -152], [-58, -148], [-92, -134], [-122, -148], [-146, -190], [-160, -236], [-172, -300]], half: 8, level: 1.2, top: 9 };
export const LAKE = { x: 248, z: 62, rx: 44, rz: 27, level: 2.2 };
export const SEA_LEVEL = -1.2;
export const ISLAND = { x: 42, z: -14, rx: 372, rz: 312 }; // rounded box; the beach starts near its edge
export const WORLD = { minX: -400, maxX: 480, minZ: -390, maxZ: 370 };

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); const l = (p, q, t) => p + (q - p) * t; return l(l(hash(X, Y), hash(X + 1, Y), a), l(hash(X, Y + 1), hash(X + 1, Y + 1), a), b) * 2 - 1; };
export const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
export const ridge = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(x * f, y * f))); a *= 0.5; f *= 2.1; } return s; }; // 0..~1

// Soft membership of each area at a point; sums to 1.
export function areaWeights(x, z) {
  const w = {}; let sum = 0;
  for (const id of AREA_IDS) {
    let d = Infinity; for (const s of AREAS[id].seeds) d = Math.min(d, Math.hypot(x - s[0], z - s[1]));
    sum += w[id] = Math.exp(-d / 9);
  }
  if (sum < 1e-30) { w[areaAt(x, z)] = 1; return w; }
  for (const id of AREA_IDS) w[id] /= sum;
  return w;
}
export function areaAt(x, z) {
  let best = 'city', bd = Infinity;
  for (const id of AREA_IDS) for (const s of AREAS[id].seeds) { const d = Math.hypot(x - s[0], z - s[1]); if (d < bd) { bd = d; best = id; } }
  return best;
}
// Which stretches of road (metres along it) belong to an area: [[s0, s1], ...], s1 may exceed the length when wrapping.
export function roadRanges(id) {
  const T = TRACK, on = i => areaAt(T.x[i % T.N], T.z[i % T.N]) === id, out = [];
  let st = 0; while (st < T.N && on(st)) st++;
  if (st === T.N) return [[0, T.length]];
  for (let k = 0, a = -1; k <= T.N; k++) { const i = st + k; if (k < T.N && on(i)) { if (a < 0) a = i; } else if (a >= 0) { out.push([a * T.ds, i * T.ds]); a = -1; } }
  return out;
}
export function riverDist(x, z) { // distance to the river line and 0..1 along it
  let bd = Infinity, bt = 0; const P = RIVER.pts;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < bd) { bd = d; bt = (i + t) / (P.length - 1); }
  }
  return { d: bd, t: bt };
}
export const riverLevel = t => RIVER.level + (RIVER.top - RIVER.level) * Math.pow(1 - clamp(t / 0.55), 2) - smooth(0.8, 1, t) * (RIVER.level - SEA_LEVEL - 0.1);
export const lakeDist = (x, z) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz); // <1 in the water
// Bridges: road stretches where the river passes underneath.
export const BRIDGES = (() => {
  const T = TRACK, out = []; let a = -1;
  for (let i = 0; i < T.N; i++) { const on = riverDist(T.x[i], T.z[i]).d < RIVER.half + 9; if (on && a < 0) a = i; if (!on && a >= 0) { out.push([a * T.ds, i * T.ds]); a = -1; } }
  return out;
})();
export const onBridge = s => BRIDGES.some(([a, b]) => s >= a && s <= b);

function islandEdge(x, z) { // metres-ish inside the coast, negative outside
  const dx = Math.abs(x - ISLAND.x) / ISLAND.rx, dz = Math.abs(z - ISLAND.z) / ISLAND.rz;
  return (1 - Math.pow(dx ** 3.4 + dz ** 3.4, 1 / 3.4)) * 300 + fbm(x / 70 + 9, z / 70, 3) * 22;
}
// Exact ground height (without the road surface).
export function rawHeight(x, z) {
  const w = areaWeights(x, z); let h = 0;
  for (const id of AREA_IDS) if (w[id] > 0.002) h += w[id] * AREAS[id].mod.height(x, z);
  const T = TRACK, q = T.nearest(x, z), ry = T.at(q.s).y, ad = Math.abs(q.d);
  const far = Math.hypot(x - T.x[q.i], z - T.z[q.i]), dist = Math.max(ad, far - 2);
  const flat = 1 - smooth(T.wall + 5, T.wall + 5 + 20 + Math.abs(h - ry) * 0.45, dist);
  for (const c of CUTS) { const k = c.nearest(x, z); if (k) h += (c.y(k.t) - 0.3 - h) * (1 - smooth(c.wall + 5, c.wall + 13, k.dist)); }
  h += (ry - 0.35 - h) * flat;
  const e = islandEdge(x, z);
  h = h * smooth(2, 46, e) + (SEA_LEVEL + 1.6) * (smooth(-14, 14, e) - smooth(2, 46, e)) + (SEA_LEVEL - 9) * (1 - smooth(-14, 14, e));
  const L = lakeDist(x, z); if (L < 1.6) h += (Math.min(h, LAKE.level - 3.2 + 4 * smooth(0.55, 1.12, L)) - h) * (1 - smooth(1.1, 1.6, L));
  const r = riverDist(x, z);
  if (r.d < 34) { const lv = riverLevel(r.t), bed = lv - 2.4 + 3.2 * smooth(RIVER.half * 0.45, RIVER.half + 2.5, r.d); h += (Math.min(h, bed) - h) * (1 - smooth(RIVER.half + 2.5, RIVER.half + 20, r.d)); }
  return h;
}
// Baked grid. The ground mesh uses the same grid and the same triangles, so feet and wheels touch what is drawn.
export const GRID = (() => {
  const step = 5, nx = Math.round((WORLD.maxX - WORLD.minX) / step), nz = Math.round((WORLD.maxZ - WORLD.minZ) / step);
  const h = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) h[j * (nx + 1) + i] = rawHeight(WORLD.minX + i * step, WORLD.minZ + j * step);
  return { step, nx, nz, h };
})();
export function terrainY(x, z) {
  const { step, nx, nz, h } = GRID, fx = clamp((x - WORLD.minX) / step, 0, nx - 1e-4), fz = clamp((z - WORLD.minZ) / step, 0, nz - 1e-4), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * (nx + 1) + i;
  const a = h[o], b = h[o + 1], c = h[o + nx + 1], d = h[o + nx + 2];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const surfOf = { city: 'grass', oldtown: 'dirt', meadow: 'grass', mountain: 'rock', forest: 'grass' };
// Extra height of a ramp at a point given in that ramp's own along/side metres.
const rampUp = (r, along, side) => (Math.abs(side) <= r.w / 2 && along >= 0 && along <= r.len ? (r.h * along) / r.len : 0);
const onPad = (b, s, d) => Math.abs(d - b.d) <= b.w / 2 && Math.abs(TRACK.wrap(s - b.s)) <= b.len / 2;
// The one call driving and walking need. Pass the last result's i as hint every frame.
// { y, surface, s, d, i, boost, ramp, cut } ; surface: road | shoulder | path (shortcut dirt) | grass | dirt | rock | sand | water
// s is lap progress in metres, also on a shortcut. y includes ramps. cut is the shortcut's index or -1.
export function groundAt(x, z, hint = -1) {
  const T = TRACK, q = T.nearest(x, z, hint, 14), ad = Math.abs(q.d);
  if (ad <= T.wall && Math.abs(q.along) < 4) {
    let up = 0, ramp = -1, boost = false;
    for (let k = 0; k < RAMPS.length; k++) if (RAMPS[k].cut === undefined) { const u = rampUp(RAMPS[k], T.wrap(q.s - RAMPS[k].s), q.d - RAMPS[k].d); if (u > 0) { up = u; ramp = k; } }
    for (const b of BOOSTS) if (onPad(b, q.s, q.d)) boost = true;
    return { y: T.at(q.s).y + up, surface: ad <= T.half ? 'road' : 'shoulder', s: q.s, d: q.d, i: q.i, boost, ramp, cut: -1 };
  }
  for (let n = 0; n < CUTS.length; n++) {
    const c = CUTS[n], k = c.nearest(x, z);
    if (k && k.dist <= c.wall) {
      let up = 0, ramp = -1; for (let r = 0; r < RAMPS.length; r++) if (RAMPS[r].cut === n) { const u = rampUp(RAMPS[r], (k.t - RAMPS[r].t) * c.length, k.d - RAMPS[r].d); if (u > 0) { up = u; ramp = r; } }
      const s = (c.s0 + k.t * (c.s1 - c.s0)) % T.length;
      return { y: c.y(k.t) + up, surface: 'path', s, d: k.d, i: Math.floor(s / T.ds) % T.N, boost: false, ramp, cut: n };
    }
  }
  const y = terrainY(x, z), r = riverDist(x, z);
  const wet = lakeDist(x, z) < 1.1 ? y < LAKE.level : r.d < RIVER.half + 3 ? y < riverLevel(r.t) : y < SEA_LEVEL;
  return { y, surface: wet ? 'water' : y < SEA_LEVEL + 2 ? 'sand' : surfOf[areaAt(x, z)], s: q.s, d: q.d, i: q.i, boost: false, ramp: -1, cut: -1 };
}
// Keeps a car on the road or a shortcut. margin = half the car's width.
// null while inside; otherwise { x, z } is the corrected place and nx, nz points outward (into the barrier).
export function confine(x, z, hint = -1, margin = 0.9) {
  const T = TRACK, q = T.nearest(x, z, hint, 14), over = Math.abs(q.d) - (T.wall - margin); if (over <= 0) return null;
  let best = over, nx = -T.tz[q.i] * Math.sign(q.d), nz = T.tx[q.i] * Math.sign(q.d);
  for (const c of CUTS) { const k = c.nearest(x, z); if (!k) continue; const o = k.dist - (c.wall - margin); if (o <= 0) return null; if (o < best) { best = o; nx = k.rx * Math.sign(k.d); nz = k.rz * Math.sign(k.d); } }
  return { x: x - nx * best, z: z - nz * best, nx, nz };
}
