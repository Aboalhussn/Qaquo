// How people move in the bomb mode: running, jumping, sliding, catching edges, tyres that throw. Plain maths, the same in Node and in the browser.
// stepRunner(w, input, dt, yard, shape) ; shape = shape(left) from config.js, null while the map is whole. See README.md.
import { BODY, BF } from './config.js';
const R = BODY.radius, STEP = 1 / 60, SKIN = 0.004, CELL = 4;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), num = v => (Number.isFinite(v) ? v : 0);
const ctxs = new WeakMap();
function ctxOf(yard) {
  let c = ctxs.get(yard); if (c) return c; const n = Math.ceil((yard.r + 3) * 2 / CELL), o = -(yard.r + 3), cells = Array.from({ length: n * n }, () => []);
  const boxes = yard.solids.map(b => ({ ...b, c: Math.cos(b.rot), s: Math.sin(b.rot), rad: Math.hypot(b.hx, b.hz) }));
  for (const b of boxes) { const ex = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz + 1, ez = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz + 1, i0 = Math.max(0, Math.floor((b.x - ex - o) / CELL)), i1 = Math.min(n - 1, Math.floor((b.x + ex - o) / CELL)), j0 = Math.max(0, Math.floor((b.z - ez - o) / CELL)), j1 = Math.min(n - 1, Math.floor((b.z + ez - o) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[j * n + i].push(b); }
  ctxs.set(yard, c = { n, o, cells, boxes }); return c;
}
const NONE = [], near = (c, x, z) => { const i = Math.floor((x - c.o) / CELL), j = Math.floor((z - c.o) / CELL); return i < 0 || j < 0 || i >= c.n || j >= c.n ? NONE : c.cells[j * c.n + i]; };
const gone = (b, sh) => sh !== null && b.wave > 0 && b.wave <= sh.fallen;
// The nearest place of a box to a point, seen from above, and how high the box is there (ramps rise along one side)
const at = { d: 0, nx: 0, nz: 0, y: 0, u: 0, q: 0 };
function meet(b, x, z) {
  const dx = x - b.x, dz = z - b.z, u = b.c * dx - b.s * dz, q = b.s * dx + b.c * dz, cu = clamp(u, -b.hx, b.hx), cq = clamp(q, -b.hz, b.hz), nu = u - cu, nq = q - cq;
  at.u = u; at.q = q; at.d = Math.sqrt(nu * nu + nq * nq); at.nx = nu; at.nz = nq; at.y = b.tilt ? b.y1 + b.tilt * b.sign * (b.along === 'x' ? cu / b.hx : cq / b.hz) : b.y1; return at;
}
const under = (b, y) => (b.tilt ? y - (b.y1 - b.y0) + b.tilt : b.y0); // the lower side of a ramp runs along with its top
const fl = { y: 0, box: null };
// The highest thing feet at height y can stand on here
function floorAt(c, x, z, y, sh, foot = 0.12, lift = BODY.step) {
  fl.y = 0; fl.box = null; const l = near(c, x, z); for (let k = 0; k < l.length; k++) { const b = l[k]; if (gone(b, sh)) continue; const m = meet(b, x, z); if (m.d < foot && m.y > fl.y && m.y <= y + lift) { fl.y = m.y; fl.box = b; } } return fl.y;
}
function free(c, x, y, z, h, sh, r = R - SKIN) { const l = near(c, x, z); for (let k = 0; k < l.length; k++) { const b = l[k]; if (gone(b, sh)) continue; const m = meet(b, x, z); if (m.d < r && m.y > y + BODY.step && under(b, m.y) < y + h) return false; } return true; }
function room(c, x, y, z, h, sh) { let d = R; for (const b of near(c, x, z)) { if (gone(b, sh)) continue; const m = meet(b, x, z); if (m.d < d && m.y > y + BODY.step && under(b, m.y) < y + h) d = m.d; } return d; } // how far the nearest wall is, at most R
export const floorOf = (yard, x, z, y, sh = null) => floorAt(ctxOf(yard), x, z, y, sh);
export function standAt(yard, x, z, y, sh = null) { if (Math.hypot(x, z) > (sh ? sh.r : yard.r) - R) return null; const c = ctxOf(yard), f = floorAt(c, x, z, y, sh); return free(c, x, f, z, BODY.height, sh) ? f : null; }
export const isFree = (yard, x, y, z, h = BODY.height, sh = null, r = R - SKIN) => free(ctxOf(yard), x, y, z, h, sh, r);
export const headRoom = (yard, w, sh = null) => free(ctxOf(yard), w.x, w.y, w.z, BODY.height, sh);

export const newRunner = (s = {}) => ({ x: s.x || 0, y: s.y || 0, z: s.z || 0, vx: 0, vy: 0, vz: 0, yaw: s.yaw || 0, pitch: 0, ground: true, low: false, flags: 0, slide: 0, slideAt: 9, boostAt: 9, air: 0, buf: 0, held: false, slideBuf: 0, climb: null, left: 0, thrown: 0, land: 0 });
export function push(w, x, y, z) { w.climb = null; w.vx = clamp(w.vx + num(x), -30, 30); w.vz = clamp(w.vz + num(z), -30, 30); w.vy = clamp(w.vy + num(y), -30, 30); if (w.vy > 0.5) { w.ground = false; w.thrown = 0.5; } w.slide = 0; }
export function spring(w, v) { w.climb = null; w.vy = v; w.ground = false; w.thrown = 1; w.slide = 0; w.air = 1; }
const P = { x: 0, z: 0 };
function resolve(w, c, y, h, lim, sh) {
  for (let it = 0; it < 4; it++) {
    let moved = false; const l = near(c, P.x, P.z);
    for (let k = 0; k < l.length; k++) {
      const b = l[k]; if (gone(b, sh)) continue; const m = meet(b, P.x, P.z); if (m.d >= R || m.y <= y + BODY.step || under(b, m.y) >= y + h) continue; let d = m.d, nu = m.nx, nq = m.nz;
      if (d > 1e-6) { nu /= d; nq /= d; } else { const pu = b.hx - Math.abs(m.u), pq = b.hz - Math.abs(m.q); if (pu < pq) { nu = m.u < 0 ? -1 : 1; nq = 0; d = -pu; } else { nu = 0; nq = m.q < 0 ? -1 : 1; d = -pq; } }
      const nx = b.c * nu + b.s * nq, nz = -b.s * nu + b.c * nq, o = R - d + 0.0005; P.x += nx * o; P.z += nz * o; moved = true; const into = w.vx * nx + w.vz * nz; if (into < 0) { w.vx -= nx * into; w.vz -= nz * into; }
    }
    const e = Math.hypot(P.x, P.z); if (e > lim) { const nx = P.x / e, nz = P.z / e; P.x = nx * (lim - 0.001); P.z = nz * (lim - 0.001); const out = w.vx * nx + w.vz * nz; if (out > 0) { w.vx -= nx * out; w.vz -= nz * out; } moved = true; }
    if (!moved) return true;
  }
  return false;
}
// Is there an edge in front that hands can catch? fx, fz: the way the person wants to go.
function edge(w, c, fx, fz, sh) {
  for (const far of [0.5, 0.75]) {
    const x = w.x + fx * far, z = w.z + fz * far; let top = -1; const l = near(c, x, z); for (let k = 0; k < l.length; k++) { const b = l[k]; if (gone(b, sh) || b.t === 'rim') continue; const m = meet(b, x, z); if (m.d < 0.02 && m.y > top && m.y > w.y + BODY.step && m.y <= w.y + BODY.grab) top = m.y; }
    if (top < 0) continue; const tx = w.x + fx * (far + 0.3), tz = w.z + fz * (far + 0.3), y = floorAt(c, tx, tz, top, sh, 0.3); if (Math.abs(y - top) > 0.3 || !free(c, tx, y, tz, BODY.low, sh) || !free(c, w.x, Math.max(w.y, y - 0.3), w.z, BODY.low, sh, R * 0.6)) continue; return { x: tx, y, z: tz };
  }
  return null;
}
// input = { mx, mz, yaw, pitch, jump, slide, haste } ; mx right, mz forward (-1..1), jump and slide = the button is down, haste = 1 or a holder's factor, still = true: no legs (stunned)
export function stepRunner(w, input, dt, yard, sh = null) { dt = Math.min(num(dt), 0.3) + (w.left || 0); const n = Math.floor(dt / STEP + 1e-6); w.left = dt - n * STEP; for (let k = 0; k < n; k++) tick(w, input, ctxOf(yard), yard, sh); return w; }
function tick(w, input, c, yard, sh) {
  const h = STEP, lim = (sh ? Math.min(sh.r, yard.r) : yard.r) - R; w.yaw = num(input.yaw ?? w.yaw); w.pitch = clamp(num(input.pitch ?? w.pitch), -1.5, 1.5); w.land = 0;
  let mx = input.still ? 0 : num(input.mx), mz = input.still ? 0 : num(input.mz); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const sy = Math.sin(w.yaw), cy = Math.cos(w.yaw), ux = -sy * mz + cy * mx, uz = -cy * mz - sy * mx, go = Math.min(1, l), haste = input.haste || 1;
  const jump = !!input.jump && !input.still, slide = !!input.slide && !input.still; if (jump && !w.held) w.buf = BODY.buffer; else w.buf = Math.max(0, w.buf - h); w.held = jump; if (slide && !w.slideHeld) w.slideBuf = 0.35; else w.slideBuf = Math.max(0, w.slideBuf - h); w.slideHeld = slide; w.slideAt += h; w.boostAt += h; w.thrown = Math.max(0, w.thrown - h);
  if (w.climb) { // hands on the edge: up first, then over it
    const e = w.climb; e.t += h; const u = Math.min(1, e.t / e.d), up = Math.min(1, u * 1.35), on = Math.max(0, (u - 0.45) / 0.55); w.y = e.y0 + (e.y - e.y0) * (1 - (1 - up) * (1 - up)); w.x = e.x0 + (e.x - e.x0) * on * on * (3 - 2 * on); w.z = e.z0 + (e.z - e.z0) * on * on * (3 - 2 * on);
    if (u >= 1) { w.climb = null; w.ground = true; w.air = 0; w.vy = 0; const s = BODY.run * haste * 0.75 * go; w.vx = ux * s; w.vz = uz * s; w.low = !free(c, w.x, w.y, w.z, BODY.height, sh); } return flags(w);
  }
  // sliding
  let sp = Math.hypot(w.vx, w.vz);
  if (w.slide > 0) { w.slide += h; const roof = !free(c, w.x, w.y, w.z, BODY.height, sh); if (w.ground && !roof && ((sp < BODY.slideEnd && w.slide > BODY.slideMin) || (!slide && w.slide > BODY.slideMin))) { w.slide = 0; w.slideAt = 0; } else if (roof && sp < BODY.crawl) w.slide = 0; }
  else if (w.slideBuf > 0 && w.ground && sp > BODY.slideFrom) { w.slide = h; w.slideBuf = 0; if (w.boostAt > BODY.slideRest) { const to = Math.max(sp, BODY.slide * Math.min(haste, 1.05)); w.vx *= to / sp; w.vz *= to / sp; w.boostAt = 0; } }
  w.low = w.slide > 0 || !free(c, w.x, w.y, w.z, BODY.height, sh); const tall = w.low ? BODY.low : BODY.height;
  // legs
  if (w.slide > 0 && w.ground) {
    sp = Math.hypot(w.vx, w.vz) || 1; let dx = w.vx / sp, dz = w.vz / sp; if (go > 0.2) { const a = Math.atan2(dx * uz - dz * ux, dx * ux + dz * uz), t = clamp(a, -BODY.slideTurn * h, BODY.slideTurn * h), ca = Math.cos(t), sa = Math.sin(t), x = dx * ca - dz * sa; dz = dx * sa + dz * ca; dx = x; }
    const b = w.on; let hill = 0; if (b && b.tilt) { const g = b.tilt * b.sign / (b.along === 'x' ? b.hx : b.hz); const lx = b.c * dx - b.s * dz, lz = b.s * dx + b.c * dz; hill = -(b.along === 'x' ? lx : lz) * g; } sp = clamp(sp + (hill * BODY.gravity * 0.9 - BODY.slideDrag * (hill > 0.05 ? 0.35 : 1)) * h, 0, Math.max(BODY.slideTop, sp)); w.vx = dx * sp; w.vz = dz * sp;
  } else {
    const top = (w.low && w.ground ? BODY.crawl : BODY.run * haste) * (mz < -0.2 ? BODY.back : 1), tx = ux * top, tz = uz * top, dx = tx - w.vx, dz = tz - w.vz, d = Math.hypot(dx, dz), fast = sp > top * 1.06 && ux * w.vx + uz * w.vz > 0.3 * sp;
    const a = (w.ground ? (fast ? 16 : go > 0.05 ? BODY.accel : BODY.stop) : w.thrown > 0 ? 7 : go > 0.05 ? (fast ? 5 : BODY.airAccel) : 2.5) * h; if (d <= a) { w.vx = tx; w.vz = tz; } else { w.vx += dx / d * a; w.vz += dz / d * a; }
  }
  // jumping: a little early or a little late still counts
  if (w.buf > 0 && (w.ground || w.air < BODY.coyote) && w.vy <= 0.01 && (!w.low || w.slide > 0) && free(c, w.x, w.y + 0.25, w.z, BODY.low, sh)) { w.vy = BODY.jump; w.ground = false; w.air = BODY.coyote; w.buf = 0; w.slide = 0; w.cut = true; }
  if (!w.ground) { w.air += h; if (w.vy < 0) w.cut = false; const g = BODY.gravity * (w.vy < 0 ? BODY.fall : w.cut && !jump && w.thrown <= 0 ? BODY.cut : 1); w.vy = Math.max(-28, w.vy - g * h); }
  // catching an edge: in the air, or on the ground with a press of the jump button
  if (go > 0.3 && mz > -0.1 && !w.ground && w.vy < 5.5) { const e = edge(w, c, ux / go, uz / go, sh); if (e) { const up = e.y - w.y; w.climb = { x0: w.x, y0: w.y, z0: w.z, x: e.x, y: e.y, z: e.z, t: 0, d: BODY.climb + BODY.climbPer * up, up }; w.slide = 0; w.vx = w.vz = w.vy = 0; return flags(w); } }
  // one step
  const ox = w.x, oz = w.z; P.x = ox + w.vx * h; P.z = oz + w.vz * h; const fits = resolve(w, c, w.y, tall, lim, sh); let x = P.x, z = P.z; if (!fits && !free(c, x, w.y, z, tall, sh)) { x = ox; z = oz; w.vx = w.vz = 0; if (go > 0.1 && !free(c, ox, w.y, oz, tall, sh)) { const tx = ox + ux * 2 * h, tz = oz + uz * 2 * h; if (room(c, tx, w.y, tz, tall, sh) >= room(c, ox, w.y, oz, tall, sh) - 1e-4) { x = tx; z = tz; } } /* fell into a gap too narrow for a body: squeeze along it */ if (Math.hypot(x, z) > lim) { const k = lim / Math.hypot(x, z); x *= k; z *= k; } }
  let y = w.y + w.vy * h; const f = floorAt(c, x, z, w.y, sh);
  if (w.ground) { if (w.y - f <= 0.45) y = f; else { w.ground = false; w.air = 0; w.vy = 0; y = w.y; } }
  else {
    if (w.vy > 0) { const list = near(c, x, z); for (const b of list) { if (gone(b, sh)) continue; const m = meet(b, x, z), lo = under(b, m.y); if (m.d < R - SKIN && lo >= w.y + tall - 0.05 && y + tall > lo) { y = Math.max(w.y, lo - tall - 0.001); w.vy = 0; } } }
    if (w.vy <= 0 && y <= f) { w.land = -w.vy; y = f; w.vy = 0; w.ground = true; w.air = 0; w.thrown = 0; } else if (w.vy > 0 && y < f) y = f; // over a kerb while going up
  }
  w.x = x; w.y = y; w.z = z; w.on = w.ground ? fl.box : null;
  if (w.ground) for (const p of yard.pads) if (Math.abs(w.y - p.y) < 0.1 && Math.hypot(x - p.x, z - p.z) < p.r && !(sh && p.wave && p.wave <= sh.fallen)) { spring(w, p.v); break; }
  flags(w);
}
function flags(w) { w.flags = (w.flags & ~15) | (w.ground || w.climb ? 0 : BF.AIR) | (w.slide > 0 || w.low ? BF.SLIDE : 0) | (w.climb ? BF.CLIMB : 0) | (w.thrown > 0 ? BF.BOUNCE : 0); return w; }

// ---------- what is in sight ----------
// The first solid on a straight way (unit direction), or null. Ramps count as the box around their middle height.
export function rayHit(yard, ox, oy, oz, dx, dy, dz, max = 60, sh = null) {
  const c = ctxOf(yard); let best = max, hit = null; if (dy < -1e-6 && -oy / dy < best) { best = -oy / dy; hit = { nx: 0, ny: 1, nz: 0, box: null }; }
  for (const b of c.boxes) {
    if (gone(b, sh)) continue; const ex = ox - b.x, ez = oz - b.z, p = [b.c * ex - b.s * ez, oy, b.s * ex + b.c * ez], d = [b.c * dx - b.s * dz, dy, b.s * dx + b.c * dz], lo = [-b.hx, b.y0, -b.hz], hi = [b.hx, b.y1, b.hz]; let t0 = 0, t1 = best, ax = -1, sg = 0, miss = false;
    for (let a = 0; a < 3 && !miss; a++) { if (Math.abs(d[a]) < 1e-9) { if (p[a] < lo[a] || p[a] > hi[a]) miss = true; continue; } let u = (lo[a] - p[a]) / d[a], v = (hi[a] - p[a]) / d[a], s = -1; if (u > v) { const q = u; u = v; v = q; s = 1; } if (u > t0) { t0 = u; ax = a; sg = s; } if (v < t1) t1 = v; if (t0 > t1) miss = true; }
    if (miss || t0 >= best) continue; best = t0; hit = { nx: ax === 0 ? b.c * sg : ax === 2 ? b.s * sg : 0, ny: ax === 1 ? sg : 0, nz: ax === 0 ? -b.s * sg : ax === 2 ? b.c * sg : 0, box: b };
  }
  return hit ? Object.assign(hit, { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best }) : null;
}
export function sees(yard, ax, ay, az, bx, by, bz, sh = null) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return l < 0.01 || !rayHit(yard, ax, ay, az, dx / l, dy / l, dz / l, l - 0.01, sh); }
export function rng(seed) { let a = (seed ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
