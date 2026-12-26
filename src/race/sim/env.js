// Everything the rules need to know about the world, as plain numbers.
// Works in the browser (from createWorld) and in Node (from shared/layout.js alone).
import { FEATURES } from './features.js';

const plain = p => ({ x: p.x, y: p.y, z: p.z });

// track = world.track.data; the rest comes straight from createWorld's result (or shared/layout.js on a server).
// If the world has its own boost pads and ramps, those are used; otherwise the ones in features.js,
// and then `ownFeatures` is true and render/featureViews.js draws them.
export function createEnv({ track, groundAt = null, confine = null, walls = [], startSlots = null, pickupSpots = null, boosts = null, ramps = null, shortcuts = [], movers = [], features = FEATURES }) {
  const ownFeatures = !boosts && !ramps;
  const base = groundAt ?? ((x, z, hint = -1) => {
    const q = track.nearest(x, z, hint, 14), ad = Math.abs(q.d);
    return { y: track.at(q.s).y, surface: ad <= track.half ? 'road' : ad <= track.wall ? 'shoulder' : 'grass', s: q.s, d: q.d, i: q.i };
  });
  // The world's pads are centred on s; ours start at s.
  const worldRamps = (ramps ?? []).map(r => ({ s: r.s, d: r.d, length: r.len, width: r.w, height: r.h, cut: r.cut }));
  const list = ownFeatures ? features : {
    strips: (boosts ?? []).map(b => ({ s: track.wrap(b.s - b.len / 2), d: b.d, length: b.len, width: b.w })),
    ramps: worldRamps.filter(r => r.cut === undefined),
  };
  const inside = (f, s, d) => { const a = track.wrap(s - f.s); return a >= 0 && a <= f.length && Math.abs(d - f.d) <= f.width / 2; };
  // { y, surface, s, d, i, ramp, up, boost, cut }: y includes ramps, up = the ramp's part of it
  const ground = ownFeatures ? (x, z, hint = -1) => {
    const g = base(x, z, hint), r = features.ramps.find(f => inside(f, g.s, g.d)) ?? null;
    const up = r ? r.height * (track.wrap(g.s - r.s) / r.length) ** 1.35 : 0;
    return { y: g.y + up, surface: r ? 'road' : g.surface, s: g.s, d: g.d, i: g.i, ramp: r, up, boost: features.strips.some(f => inside(f, g.s, g.d)), cut: -1 };
  } : (x, z, hint = -1) => {
    const g = base(x, z, hint), r = g.ramp >= 0 ? worldRamps[g.ramp] : null; let up = 0;
    if (r) up = g.cut >= 0 ? g.y - shortcuts[g.cut].y(shortcuts[g.cut].nearest(x, z).t) : g.y - track.at(g.s).y;
    return { y: g.y, surface: r ? 'road' : g.surface, s: g.s, d: g.d, i: g.i, ramp: r, up, boost: !!g.boost, cut: g.cut ?? -1 };
  };
  // Keeps a kart on the road or a shortcut: null, or { x, z } corrected with (nx, nz) pointing outward.
  const keepIn = confine ?? ((x, z, hint, margin) => {
    const q = track.nearest(x, z, hint, 14), over = Math.abs(q.d) - (track.wall - margin); if (over <= 0) return null;
    const side = Math.sign(q.d), nx = -track.tz[q.i] * side, nz = track.tx[q.i] * side;
    return { x: x - nx * over, z: z - nz * over, nx, nz };
  });
  // Walls by 24 m squares, so a kart only looks at the few near it.
  const CELL = 24, cells = new Map(), none = [], key = (a, b) => a * 4096 + b;
  for (const w of walls) {
    const r = Math.hypot(w.hx, w.hz) + 1.5;
    for (let a = Math.floor((w.x - r) / CELL); a <= Math.floor((w.x + r) / CELL); a++) for (let b = Math.floor((w.z - r) / CELL); b <= Math.floor((w.z + r) / CELL); b++) { const k = key(a, b); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(w); }
  }
  const wallsNear = (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? none;
  const slots = (startSlots ?? Array.from({ length: 8 }, (_, k) => { const p = track.grid(k); return { position: p, heading: Math.atan2(-Math.sin(p.h), -Math.cos(p.h)) }; }))
    .map(s => ({ ...plain(s.position), heading: s.heading }));
  const spots = (pickupSpots ?? Array.from({ length: 36 }, (_, i) => { const p = track.at(track.length * ((Math.floor(i / 4) + 0.6) / 9), [-4.8, -1.6, 1.6, 4.8][i % 4]); return { x: p.x, y: p.y + 1, z: p.z }; })).map(plain);
  return { track, ground, keepIn, walls, wallsNear, slots, spots, features: list, ownFeatures, movers };
}
// The rules' view of a track from shared/race alone, without a drawn world (tests, tools).
export const envOfLayout = (L, walls = []) => createEnv({ track: L.TRACK, groundAt: L.groundAt, confine: L.confine, walls, boosts: L.BOOSTS, ramps: L.RAMPS, shortcuts: L.CUTS, movers: L.movers,
  pickupSpots: L.ITEM_ROWS.flatMap(s => L.ITEM_LANES.map(d => { const p = L.TRACK.at(s, d); return { x: p.x, y: p.y + 1, z: p.z }; })) });
// Kart heading (0 = -Z, + = left) of the road direction at lap distance s.
export function roadHeading(track, s) { const h = track.at(s).h; return Math.atan2(-Math.sin(h), -Math.cos(h)); }
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
