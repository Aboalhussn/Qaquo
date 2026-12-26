// A race track as numbers only, made from one data file (shared/race/tracks/<id>.js). It has the same shape as
// shared/layout.js (the island), so the race, the world and the rooms use either without knowing which. No three.js.
//
// Places along the lap are given as p = point number in `points` (12.5 = half way from point 12 to 13), so they stay
// where they belong when the road is moved. d = metres right (+) / left (-) of the centre.
//   points   [x, z, y]; the start line is at p = 0, driving toward point 1
//   decks    [[p0, p1]]     the road is a bridge there: the ground is not lifted up to it, and roads may pass below
//   surfaces [{ p0, p1, kind }]  another road surface (sim/config.js SURFACE), for example ice
//   boosts   { p, d, w, len }  ramps { p, d, w, len, h } or { cut, t, d, w, len, h }  rows [p]  lanes [d]
//   cuts     { id, pts: [[x, z]], half, wall, hump }
//   movers   { kind, r, hit: 'spin' | 'bump', ... } see movers.js
//   world    { minX, maxX, minZ, maxZ }, step = metres per ground square
//   height   (x, z, H) => natural ground height. water: height of the water, or null. ground: surface away from the road
import { buildTrack } from '../track.js';
import { buildCuts } from '../features.js';
import { smooth, noise, fbm, ridge } from '../layout.js';
import { buildMovers } from './movers.js';

export const HELP = { smooth, noise, fbm, ridge };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function makeLayout(def) {
  const T = buildTrack({ width: def.width, shoulder: def.shoulder ?? 3.5, points: def.points }), n = def.points.length, id = def.id;
  const S = p => { const q = ((p % n) + n) % n, i = Math.floor(q), a = T.knots[i], b = i + 1 < n ? T.knots[i + 1] : T.length; return a + (b - a) * (q - i); };
  const spans = list => (list ?? []).map(([a, b]) => { const s0 = S(a); let s1 = S(b); if (s1 < s0) s1 += T.length; return [s0, s1]; });
  const within = (list, s) => list.some(([a, b]) => (s >= a && s <= b) || (s + T.length >= a && s + T.length <= b));
  const DECKS = spans(def.decks), SURF = (def.surfaces ?? []).map(f => ({ kind: f.kind, span: spans([[f.p0, f.p1]]) }));
  const put = ({ p, ...f }) => ({ d: 0, ...f, ...(p === undefined ? {} : { s: S(p) }) });
  const BOOSTS = def.boosts.map(b => put({ w: 4.5, len: 7, ...b })), RAMPS = def.ramps.map(put), CUTS = buildCuts(T, def.cuts ?? []);
  const ITEM_ROWS = def.rows.map(S), ITEM_LANES = def.lanes ?? [-5, -1.7, 1.7, 5];
  const cutDist = (x, z) => { let d = Infinity; for (const c of CUTS) { const q = c.nearest(x, z); if (q) d = Math.min(d, q.dist); } return d; };
  const onDeck = s => within(DECKS, s), surfaceAt = s => SURF.find(f => within(f.span, s))?.kind ?? 'road';
  const WORLD = def.world, WATER = def.water ?? null;

  // ---- the ground
  const low = [], high = []; for (let i = 0; i < T.N; i++) (onDeck(i * T.ds) ? high : low).push(i);
  function rawHeight(x, z) {
    let h = def.height(x, z, HELP);
    let hd = Infinity, hy = 0; for (const i of high) { const dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz; if (d < hd) { hd = d; hy = T.y[i]; } }
    hd = Math.sqrt(hd); if (hd < T.wall + 14) h += (Math.min(h, hy - 3.2) - h) * (1 - smooth(T.wall + 3, T.wall + 14, hd)); // room under a bridge
    // height of the road nearby; between two roads at different heights the ground runs smoothly from one to the other
    let best = Infinity, sum = 0, ys = 0; for (const i of low) { const dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz; if (d < best) best = d; const e = d + 2, w = 1 / (e * e * e * e); sum += w; ys += w * T.y[i]; }
    const ry = ys / sum, dist = Math.max(0, Math.sqrt(best) - 1), flat = 1 - smooth(T.wall + 4, T.wall + (def.verge ?? 22) + Math.abs(h - ry) * 0.45, dist);
    for (const c of CUTS) { const k = c.nearest(x, z); if (k) h += (c.y(k.t) - 0.6 - h) * (1 - smooth(c.wall + 5, c.wall + 13, k.dist)); }
    return h + (ry - 0.45 - h) * flat;
  }
  let grid = null; const step = def.step ?? 5;
  const bake = () => {
    const nx = Math.round((WORLD.maxX - WORLD.minX) / step), nz = Math.round((WORLD.maxZ - WORLD.minZ) / step), h = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) h[j * (nx + 1) + i] = rawHeight(WORLD.minX + i * step, WORLD.minZ + j * step);
    return { step, nx, nz, h };
  };
  function terrainY(x, z) {
    const { nx, nz, h } = L.GRID, fx = clamp((x - WORLD.minX) / step, 0, nx - 1e-4), fz = clamp((z - WORLD.minZ) / step, 0, nz - 1e-4), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * (nx + 1) + i;
    const a = h[o], b = h[o + 1], c = h[o + nx + 1], d = h[o + nx + 2];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  // ---- driving: the same answers as groundAt and confine in shared/layout.js
  const rampUp = (r, along, side) => (Math.abs(side) <= r.w / 2 && along >= 0 && along <= r.len ? (r.h * along) / r.len : 0);
  function groundAt(x, z, hint = -1) {
    const q = T.nearest(x, z, hint, 14), ad = Math.abs(q.d);
    if (ad <= T.wall && Math.abs(q.along) < 4) {
      let up = 0, ramp = -1, boost = false;
      for (let k = 0; k < RAMPS.length; k++) if (RAMPS[k].cut === undefined) { const u = rampUp(RAMPS[k], T.wrap(q.s - RAMPS[k].s), q.d - RAMPS[k].d); if (u > 0) { up = u; ramp = k; } }
      for (const b of BOOSTS) if (Math.abs(q.d - b.d) <= b.w / 2 && Math.abs(T.wrap(q.s - b.s)) <= b.len / 2) boost = true;
      return { y: T.at(q.s).y + up, surface: ad <= T.half ? surfaceAt(q.s) : 'shoulder', s: q.s, d: q.d, i: q.i, boost, ramp, cut: -1 };
    }
    for (let m = 0; m < CUTS.length; m++) {
      const c = CUTS[m], k = c.nearest(x, z); if (!k || k.dist > c.wall) continue;
      let up = 0, ramp = -1; for (let r = 0; r < RAMPS.length; r++) if (RAMPS[r].cut === m) { const u = rampUp(RAMPS[r], (k.t - RAMPS[r].t) * c.length, k.d - RAMPS[r].d); if (u > 0) { up = u; ramp = r; } }
      const s = (c.s0 + k.t * (c.s1 - c.s0)) % T.length;
      return { y: c.y(k.t) + up, surface: 'path', s, d: k.d, i: Math.floor(s / T.ds) % T.N, boost: false, ramp, cut: m };
    }
    const y = terrainY(x, z);
    return { y, surface: WATER !== null && y < WATER ? 'water' : def.ground ?? 'sand', s: q.s, d: q.d, i: q.i, boost: false, ramp: -1, cut: -1 };
  }
  function confine(x, z, hint = -1, margin = 0.9) {
    const q = T.nearest(x, z, hint, 14), over = Math.abs(q.d) - (T.wall - margin); if (over <= 0) return null;
    let best = over, nx = -T.tz[q.i] * Math.sign(q.d), nz = T.tx[q.i] * Math.sign(q.d);
    for (const c of CUTS) { const k = c.nearest(x, z); if (!k) continue; const o = k.dist - (c.wall - margin); if (o <= 0) return null; if (o < best) { best = o; nx = k.rx * Math.sign(k.d); nz = k.rz * Math.sign(k.d); } }
    return { x: x - nx * best, z: z - nz * best, nx, nz };
  }

  const L = {
    id, def, TRACK: T, S, BOOSTS, RAMPS, CUTS, ITEM_ROWS, ITEM_LANES, DECKS, SURFACES: SURF, WORLD, WATER, SEA_LEVEL: WATER ?? -999, AREA_IDS: [id],
    get GRID() { return (grid ??= bake()); }, rawHeight, terrainY, groundAt, confine, cutDist, onDeck, surfaceAt, areaAt: () => id, roadRanges: () => [[0, T.length]], ...HELP,
    movers: buildMovers(def.movers ?? [], T, S),
  };
  return L;
}
