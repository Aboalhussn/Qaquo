// The plan of a war map that is a place of its own: ground, solids, places to come back, crates. Plain numbers, no three.js:
// the room server walks and shoots on exactly what src/battle/maps draws, because both read the same plan.
//   const P = new Plan({ id, r }); P.height = (x, z) => metres; P.surface = (x, z) => 'ground' | 'water';
//   P.box(x, z, width along x, depth along z, bottom, height, { t: kind for the drawing, rot, ...anything the drawing needs })
//   P.pair(() => { ... }) runs twice, the second time turned half around the middle: the same chances for both sides.
const fract = v => v - Math.floor(v), hash = (i, j) => fract(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (hash(i, j) * (1 - p) + hash(i + 1, j) * p) * (1 - q) + (hash(i, j + 1) * (1 - p) + hash(i + 1, j + 1) * p) * q; };
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const RIM = 8; // metres of real ground outside the circle: cameras and shots get there
export class Plan {
  constructor({ id, r }) { this.id = id; this.r = r; this.items = []; this.spawns = []; this.crates = []; this.side = 1; this.height = () => 0; this.surface = () => 'ground'; this.extra = {}; }
  pair(f) { f(1); this.side = -1; f(-1); this.side = 1; return this; }
  box(x, z, w, d, y, h, o = {}) { const s = this.side, b = { t: 'wall', rot: 0, ...o, x: x * s, z: z * s, hx: w / 2, hz: d / 2, y0: y, y1: y + h, side: s, dir: [(o.dir?.[0] || 0) * s, (o.dir?.[1] || 0) * s] }; this.items.push(b); return b; }
  // Something round: a few boxes that together make its outline. The drawing gets one item with `round`, the others are `skip`.
  drum(x, z, r, y, h, o = {}) { const n = o.n || (r < 0.7 ? 2 : r < 2.6 ? 3 : 5), c = Math.PI / (2 * n), a = r * Math.cos(c), b = r * Math.sin(c); for (let k = 0; k < n; k++) this.box(x, z, a * 2 + (n < 3 ? 0 : r * 0.03), n < 3 ? a * 2 * 0.72 : b * 2 + r * 0.03, y, h, { ...o, rot: (o.rot || 0) + k * Math.PI / n, round: r, skip: k > 0 }); return this; }
  // Steps from the foot (x, z) going up towards dir ([1,0], [0,-1] ...). The last step is level with y1. Returns where the top ends.
  stairs(x, z, w, dir, y0, y1, o = {}) { const run = o.run || 0.38, n = Math.ceil((y1 - y0) / (o.rise || 0.32) - 1e-6), up = (y1 - y0) / n, base = o.base ?? y0 - 0.4;
    for (let k = 0; k < n; k++) { const m = (k + 0.5) * run, along = dir[0] ? run : w, across = dir[0] ? w : run, top = y0 + (k + 1) * up, lo = o.open ? Math.max(base, top - o.open) : base; this.box(x + dir[0] * m, z + dir[1] * m, along, across, lo, top - lo, { t: 'step', ...o, dir, k, n }); }
    return { x: x + dir[0] * run * n, z: z + dir[1] * run * n, len: run * n }; }
  spawn(x, z, yaw = Math.atan2(x, z), y = null) { const s = this.side; this.spawns.push({ x: x * s, z: z * s, y, yaw: s > 0 ? yaw : yaw + Math.PI }); return this; } // looks at the middle by itself
  crate(kind, x, z, y = null) { this.crates.push({ kind, x: x * this.side, z: z * this.side, y }); return this; }
  // Highest thing under a place, not above y + a step
  top(x, z, y) { let t = this.ground(x, z).y; if (y === null) return t; for (const b of this.items) { if (b.solid === false || b.y1 > y + 0.5 || b.y1 <= t) continue; const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z; if (Math.abs(c * dx - s * dz) <= b.hx && Math.abs(s * dx + c * dz) <= b.hz) t = b.y1; } return t; }
  finish() {
    const n = this.n = Math.ceil(this.r + RIM), w = 2 * n + 1, h = this.h = new Float32Array(w * w), out = { y: 0, surface: 'ground' }, surf = this.surface;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) h[j * w + i] = Math.round(this.height(i - n, j - n) * 100) / 100;
    // One metre squares, each cut from its corner with the smallest x and z to the opposite one, just as they are drawn
    this.ground = (x, z) => {
      const u = Math.max(0, Math.min(2 * n - 1e-4, x + n)), v = Math.max(0, Math.min(2 * n - 1e-4, z + n)), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, o = j * w + i, a = h[o], d = h[o + w + 1];
      if (p > q) { const b = h[o + 1]; out.y = a + (b - a) * p + (d - b) * q; } else { const c = h[o + w]; out.y = a + (c - a) * q + (d - c) * p; }
      out.surface = surf(x, z, out.y); return out;
    };
    const r2 = v => Math.round(v * 100) / 100;
    for (const s of this.spawns) s.y = r2(this.top(s.x, s.z, s.y)); this.crates.forEach((c, i) => { c.id = i; c.y = r2(this.top(c.x, c.z, c.y)); });
    return { own: true, x: 0, z: 0, r: this.r, plan: this, ground: this.ground, spawns: this.spawns, crates: this.crates.map(c => ({ id: c.id, kind: c.kind, x: c.x, y: c.y, z: c.z })), walls: this.items.filter(b => b.solid !== false).map(b => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz, rot: b.rot, y0: b.y0, y1: b.y1 })) };
  }
}
