// War mode physics: walking, shots, damage. Plain maths, the same in Node and in the browser. See README.md for the contract.
import { groundAt } from '../layout.js';
import { BODY, SLIDE, BALLOON, STEADY, WF, shotSpec, tallOf } from './config.js';

export const SHOT_GRAVITY = 12;                 // m/s2 for a shot with drop 1
const R = BODY.radius, H = BODY.height, FOOT = 0.3; // FOOT: how far from the middle a solid's top still carries you
const LIFT = BODY.step, SNAP = 0.5, PROBE = 0.5, RISE = BODY.maxSlope * PROBE, SKIN = 0.004, MAXV = 45;
const TICK = 0.02, HEAD_Y = 1.32, HIT_R = R + 0.06;          // people are hit a little outside their body, kind to thumbs on glass
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), num = v => (Number.isFinite(v) ? v : 0);

// ---------- what an arena needs besides its plain data (kept apart, so arenas stay plain) ----------
const CELL = 4, HS = 0.5, PAD = 30, ctxs = new WeakMap();
function ctxOf(arena) {
  let c = ctxs.get(arena); if (c) return c;
  const n = Math.ceil((arena.r + 2) * 2 / CELL), x0 = arena.x - arena.r - 2, z0 = arena.z - arena.r - 2, cells = Array.from({ length: n * n }, () => []);
  const boxes = arena.walls.map(b => ({ x: b.x, z: b.z, hx: b.hx, hz: b.hz, y0: b.y0, y1: b.y1, c: Math.cos(b.rot), s: Math.sin(b.rot), rad: Math.hypot(b.hx, b.hz) }));
  for (const b of boxes) {
    const ex = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz + 1, ez = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz + 1;
    const i0 = Math.max(0, Math.floor((b.x - ex - x0) / CELL)), i1 = Math.min(n - 1, Math.floor((b.x + ex - x0) / CELL)), j0 = Math.max(0, Math.floor((b.z - ez - z0) / CELL)), j1 = Math.min(n - 1, Math.floor((b.z + ez - z0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[j * n + i].push(b);
  }
  const m = Math.ceil((arena.r + PAD) * 2 / HS) + 1;
  c = { n, x0, z0, cells, boxes, m, hx0: arena.x - arena.r - PAD, hz0: arena.z - arena.r - PAD, h: new Float32Array(m * m).fill(NaN), g: arena.ground || groundAt, foot: arena.own ? 0.06 : FOOT }; // steps are narrow: nobody stands in the air before one
  if (arena.floor) { c.fn = Math.ceil(arena.r / FS) + 1; c.fw = 2 * c.fn + 1; c.fl = new Int16Array(c.fw * c.fw); let o = 0; for (let k = 0; k < arena.floor.length; k += 2) { c.fl.fill(arena.floor[k], o, o + arena.floor[k + 1]); o += arena.floor[k + 1]; } }
  c.x = arena.x; c.z = arena.z; ctxs.set(arena, c); return c;
}
// The ground people see: paving, lawns, kerbs and rock lie on top of the plain terrain of groundAt(). Even places run smoothly, an edge stays an edge.
const FS = 0.5;
function lift(c, x, z) {
  if (!c.fl) return 0; const u = (x - c.x) / FS + c.fn, v = (z - c.z) / FS + c.fn, i = Math.floor(u), j = Math.floor(v); if (!(i >= 0 && j >= 0 && i < c.fw - 1 && j < c.fw - 1)) return 0;
  const o = j * c.fw + i, a = c.fl[o], b = c.fl[o + 1], d = c.fl[o + c.fw], e = c.fl[o + c.fw + 1], p = u - i, q = v - j; if (a === b && a === d && a === e) return a / 100;
  const lo = Math.min(a, b, d, e), hi = Math.max(a, b, d, e), two = y => y - lo < 5 || hi - y < 5; if (hi - lo > 11 && hi - lo < 46 && two(a) && two(b) && two(d) && two(e)) return (q < 0.5 ? (p < 0.5 ? a : b) : p < 0.5 ? d : e) / 100;
  return ((a * (1 - p) + b * p) * (1 - q) + (d * (1 - p) + e * p) * q) / 100;
}
const yAt = (c, x, z) => c.g(x, z).y + lift(c, x, z); // c.g: the island, or the ground of a map of its own
export const floorY = (arena, x, z) => yAt(ctxOf(arena), x, z);
const NONE = [];
const near = (c, x, z) => { const i = Math.floor((x - c.x0) / CELL), j = Math.floor((z - c.z0) / CELL); return i < 0 || j < 0 || i >= c.n || j >= c.n ? NONE : c.cells[j * c.n + i]; };
const roughY = (c, x, z) => { // height at the nearest half metre, worked out once
  const i = Math.round((x - c.hx0) / HS), j = Math.round((z - c.hz0) / HS); if (!(i >= 0 && j >= 0 && i < c.m && j < c.m)) return yAt(c, x, z);
  const k = j * c.m + i, v = c.h[k]; return v === v ? v : (c.h[k] = yAt(c, c.hx0 + i * HS, c.hz0 + j * HS));
};
// Distance from a point to a box seen from above; 0 inside.
const boxDist = (b, x, z) => { const dx = x - b.x, dz = z - b.z, u = Math.max(0, Math.abs(b.c * dx - b.s * dz) - b.hx), q = Math.max(0, Math.abs(b.s * dx + b.c * dz) - b.hz); return Math.sqrt(u * u + q * q); };

// ---------- walking ----------
export const newWalker = (s = {}) => ({ x: s.x || 0, y: s.y || 0, z: s.z || 0, vx: 0, vy: 0, vz: 0, yaw: s.yaw || 0, pitch: 0, ground: true, flags: 0, slide: 0, slideRest: 0, slideBuf: 0, slideHeld: false, slideOwe: 0 }); // slide: seconds on the ground so far, 0 = not sliding. slideOwe: metres it is ahead of a sprint
export function push(w, x, y, z) {
  if (w.slide > 0) { if (num(y) > 0.5) endSlide(w); else y = 0; } // a small hit doesn't lift somebody who slides, a big one ends the slide
  w.vx = clamp(w.vx + num(x), -MAXV, MAXV); w.vy = clamp(w.vy + num(y), -MAXV, MAXV); w.vz = clamp(w.vz + num(z), -MAXV, MAXV);
  if (w.vy > 0.5) w.ground = false;
}
const fl = { y: 0, terrain: 0, wet: false, solid: false };
// Highest thing to stand on that feet at height y can reach.
function floorAt(c, x, z, y) {
  const g = c.g(x, z); fl.y = fl.terrain = g.y + lift(c, x, z); fl.wet = g.surface === 'water'; fl.solid = false;
  const list = near(c, x, z);
  for (let k = 0; k < list.length; k++) { const b = list[k]; if (b.y1 > fl.y && b.y1 <= y + LIFT && boxDist(b, x, z) < c.foot) { fl.y = b.y1; fl.solid = true; fl.wet = false; } }
  return fl.y;
}
// No solid cuts through a body standing here (tops low enough to step on don't count).
function bodyFree(c, x, y, z) {
  const list = near(c, x, z);
  for (let k = 0; k < list.length; k++) { const b = list[k]; if (b.y1 > y + LIFT && b.y0 < y + H && boxDist(b, x, z) < R - SKIN) return false; }
  return true;
}
// Is there a place to stand here for someone coming from height y? -> height or null. Also used by the bots' map.
export function standAt(arena, x, z, y) {
  if (Math.hypot(x - arena.x, z - arena.z) > arena.r - R) return null;
  const c = ctxOf(arena), f = floorAt(c, x, z, y); return fl.terrain > y + LIFT || !bodyFree(c, x, f, z) ? null : f;
}
export const isFree = (arena, x, y, z) => bodyFree(ctxOf(arena), x, y, z);

const P = { x: 0, z: 0 };
// Moves P out of solids and back into the arena, and takes away the speed that goes into them.
function resolve(w, c, arena, y) {
  for (let it = 0; it < 5; it++) {
    let moved = false; const list = near(c, P.x, P.z);
    for (let k = 0; k < list.length; k++) {
      const b = list[k]; if (b.y1 <= y + LIFT || b.y0 >= y + H) continue;
      const dx = P.x - b.x, dz = P.z - b.z, u = b.c * dx - b.s * dz, q = b.s * dx + b.c * dz, cu = clamp(u, -b.hx, b.hx), cq = clamp(q, -b.hz, b.hz);
      let nu = u - cu, nq = q - cq, d = Math.sqrt(nu * nu + nq * nq); if (d >= R) continue;
      if (d > 1e-6) { nu /= d; nq /= d; } else { const pu = b.hx - Math.abs(u), pq = b.hz - Math.abs(q); if (pu < pq) { nu = u < 0 ? -1 : 1; nq = 0; d = -pu; } else { nu = 0; nq = q < 0 ? -1 : 1; d = -pq; } }
      const nx = b.c * nu + b.s * nq, nz = -b.s * nu + b.c * nq, o = R - d + 0.0005; P.x += nx * o; P.z += nz * o; moved = true;
      const into = w.vx * nx + w.vz * nz; if (into < 0) { w.vx -= nx * into; w.vz -= nz * into; }
    }
    const ex = P.x - arena.x, ez = P.z - arena.z, e = Math.sqrt(ex * ex + ez * ez), lim = arena.r - R;
    if (e > lim) { const nx = ex / e, nz = ez / e; P.x = arena.x + nx * (lim - 0.001); P.z = arena.z + nz * (lim - 0.001); const out = w.vx * nx + w.vz * nz; if (out > 0) { w.vx -= nx * out; w.vz -= nz * out; } moved = true; }
    if (!moved) return;
  }
}
// Tries to stand/fly at x, z this instant. Changes w and returns true only when the whole body fits there.
function place(w, c, arena, x, z, h) {
  if (Math.hypot(x - arena.x, z - arena.z) > arena.r - R + 1e-6) return false;
  const f = floorAt(c, x, z, w.y), wet = fl.wet; if (fl.terrain > w.y + LIFT) return false;
  let y, ground = false, vy = w.vy;
  if (w.ground && vy <= 0 && w.y - f <= SNAP) { y = f; vy = 0; ground = true; }
  else {
    y = w.y + vy * h;
    if (vy > 0) { const list = near(c, x, z); for (let k = 0; k < list.length; k++) { const b = list[k]; if (b.y0 >= w.y + H - 0.02 && y + H > b.y0 && boxDist(b, x, z) < R) { y = Math.min(y, b.y0 - H - 0.001); vy = 0; } } }
    if (y <= f) { if (vy <= 0) { vy = 0; ground = true; } else vy = Math.sqrt(Math.max(0, vy * vy - 2 * BODY.gravity * (f - y))); y = f; }
  }
  if (!bodyFree(c, x, y, z)) return false;
  w.x = x; w.y = y; w.z = z; w.vy = vy; w.ground = ground; w.wet = wet; return true;
}
const S = { x: 0, z: 0, m: 0 };
const least = (a, b) => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b);
function slopeAt(c, x, z) { // a real slope rises on both sides of a point; a kerb does not
  const g = yAt(c, x, z), e = 0.4;
  S.x = least(yAt(c, x + e, z) - g, g - yAt(c, x - e, z)) / e; S.z = least(yAt(c, x, z + e) - g, g - yAt(c, x, z - e)) / e; S.m = Math.hypot(S.x, S.z); return g;
}
// Could a press start a slide right now? Also for the button on the screen.
export const canSlide = w => w.ground && !w.wet && !(w.slide > 0) && !(w.slideRest > 0) && Math.hypot(w.vx, w.vz) >= SLIDE.from;
export function endSlide(w) { // back on the feet, which brake what is left over a sprint
  if (!(w.slide > 0)) return; w.slide = 0; w.slideRest = SLIDE.rest;
}
function leap(w) { endSlide(w); const v = Math.hypot(w.vx, w.vz); if (v > SLIDE.leap) { w.vx *= SLIDE.leap / v; w.vz *= SLIDE.leap / v; } } // off the ground by a jump or an edge, with most of the way kept
// One short piece of a slide: the stick bends the way a little and the ground brakes. What a hill does is in rise(). ux, uz: where the stick points.
function glide(w, ux, uz, h) {
  const v = Math.hypot(w.vx, w.vz); if (v < 0.01) return; let dx = w.vx / v, dz = w.vz / v; if (ux * ux + uz * uz > 0.04 && dx * ux + dz * uz > -0.3) { const t = clamp(Math.atan2(dx * uz - dz * ux, dx * ux + dz * uz), -SLIDE.turn * h, SLIDE.turn * h), c = Math.cos(t), s = Math.sin(t), x = dx * c - dz * s; dz = dx * s + dz * c; dx = x; }
  const sp = Math.max(0, v - (w.wet ? SLIDE.wet : v > SLIDE.top ? 24 : SLIDE.drag) * h); w.vx = dx * sp; w.vz = dz * sp; w.slide += h; // faster than any slide is a knock: the ground takes that as from feet
  w.slideOwe += (Math.min(sp, SLIDE.speed - SLIDE.drag * w.slide) - BODY.sprint) * h; // a hill's gift is not counted
}
// Height gained or lost while sliding, by a slope, a ramp or stairs alike: speed for height, the same however long the time step is. jump: the part that was a step, not a slope.
function rise(w, dy, jump) {
  const v = Math.hypot(w.vx, w.vz); if (v < 0.01) return; const to = Math.max(0, v - dy * SLIDE.hill / Math.max(v, 4) - (jump > 0.06 ? jump * SLIDE.bump : 0)), q = (to > v ? Math.max(v, Math.min(to, SLIDE.top)) : to) / v; w.vx *= q; w.vz *= q;
}
export function stepWalker(w, input, dt, arena) {
  dt = Math.min(num(dt), 0.3); if (dt <= 0) return w;
  const c = ctxOf(arena); w.yaw = num(input.yaw ?? w.yaw); w.pitch = clamp(num(input.pitch ?? w.pitch), -1.5, 1.5);
  let mx = num(input.mx), mz = num(input.mz); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  w.slideRest = Math.max(0, (w.slideRest || 0) - dt); if (input.slide && !w.slideHeld) w.slideBuf = SLIDE.buffer; else w.slideBuf = Math.max(0, (w.slideBuf || 0) - dt); w.slideHeld = !!input.slide;
  const sy = Math.sin(w.yaw), cy = Math.cos(w.yaw), ux = -sy * mz + cy * mx, uz = -cy * mz - sy * mx, moving = l > 0.02;
  if (w.slideBuf > 0 && mz > -0.15 && l > 0.2 && canSlide(w) && w.vx * ux + w.vz * uz > 0) { w.slideBuf = 0; const g = yAt(c, w.x, w.z); if (w.y - g > 0.05 || (slopeAt(c, w.x, w.z), S.m <= BODY.maxSlope * 1.12)) { const v = Math.hypot(w.vx, w.vz), to = Math.max(v, Math.min(SLIDE.speed, v + SLIDE.boost)); w.vx *= to / v; w.vz *= to / v; w.slide = 1e-6; w.slideOwe = 0; } }
  const aim = !!input.aim && !(w.slide > 0), sprint = !!input.sprint && !aim && mz > 0.4, top = aim ? BODY.aimSpeed : sprint ? BODY.sprint : BODY.speed;
  let steep = false, base = 0;
  if (w.ground && w.y - (base = slopeAt(c, w.x, w.z)) < 0.05 && S.m > BODY.maxSlope * 1.12) { steep = true; endSlide(w); }
  const v0 = Math.max(Math.hypot(w.vx, w.vz), top), n = Math.ceil(Math.max(dt / 0.02, v0 * dt / 0.2) - 1e-9), h = dt / n;
  for (let k = 0; k < n; k++) {
    if (w.slide > 0) { if (k) base = slopeAt(c, w.x, w.z); if (w.y - base > 0.05) S.x = S.z = 0; else if (S.m > BODY.maxSlope * 1.12) { steep = true; endSlide(w); } }
    if (steep) { // too steep to stand: slide down, no jumping back up
      const a = BODY.gravity * 0.6 * h / S.m; w.vx = clamp(w.vx - S.x * a, -9, 9); w.vz = clamp(w.vz - S.z * a, -9, 9);
    } else if (w.slide > 0) {
      glide(w, ux, uz, h); const v = Math.hypot(w.vx, w.vz); if (input.jump) { leap(w); w.vy = BODY.jump; w.ground = false; } else if (w.slide >= SLIDE.max || (v < SLIDE.end && (w.slide >= SLIDE.min || v < 2))) endSlide(w);
    } else {
      const owe = w.slideRest > 0 && w.slideOwe > 0; if (owe) w.slideOwe += (Math.hypot(w.vx, w.vz) - BODY.sprint) * h; // a slide broken off early is ahead of a sprint: a slightly shorter stride gives that back before the next one
      const wet = (w.ground && w.wet ? 0.55 : 1) * (owe && sprint ? 0.9 : 1), tx = ux * top * wet, tz = uz * top * wet, dx = tx - w.vx, dz = tz - w.vz, d = Math.sqrt(dx * dx + dz * dz), fast = w.vx * w.vx + w.vz * w.vz > top * top * 1.1;
      const a = (w.ground ? (fast ? 24 : BODY.accel) : moving ? (fast ? 7 : BODY.airAccel) : 2.5) * h; // a knock carries you before your feet win
      if (d <= a) { w.vx = tx; w.vz = tz; } else { w.vx += dx / d * a; w.vz += dz / d * a; }
      if (input.jump && w.ground) { w.vy = BODY.jump; w.ground = false; }
    }
    if (!w.ground) w.vy = Math.max(-MAXV, w.vy - BODY.gravity * h);
    const ox = w.x, oz = w.z, sp = Math.sqrt(w.vx * w.vx + w.vz * w.vz);
    if (sp > 0.05) { // hills too steep to climb
      const qx = w.vx / sp, qz = w.vz / sp, g0 = yAt(c, ox, oz);
      if (w.y - g0 < 0.6 && yAt(c, ox + qx * PROBE, oz + qz * PROBE) - Math.max(g0, w.y) > RISE) {
        const keep = S.m, kx = S.x, kz = S.z; slopeAt(c, ox + qx * 0.3, oz + qz * 0.3);
        if (S.m > 0.3) { const gx = S.x / S.m, gz = S.z / S.m, up = w.vx * gx + w.vz * gz; if (up > 0) { w.vx -= gx * up; w.vz -= gz * up; } }
        S.m = keep; S.x = kx; S.z = kz;
      }
    }
    P.x = ox + w.vx * h; P.z = oz + w.vz * h; resolve(w, c, arena, w.y);
    const nx = P.x, nz = P.z, y0 = w.y; if (place(w, c, arena, nx, nz, h)) { if (w.slide > 0) { if (!w.ground) leap(w); /* over an edge */ else if (w.y !== y0) rise(w, w.y - y0, w.y - y0 - Math.max(0, S.x * (w.x - ox) + S.z * (w.z - oz))); } continue; }
    // The body doesn't fit: make room at the height it would have next, then slide along one axis, then stay.
    if (!w.ground) { P.x = nx; P.z = nz; resolve(w, c, arena, w.y + w.vy * h); if (Math.hypot(P.x - ox, P.z - oz) < 0.4 && place(w, c, arena, P.x, P.z, h)) continue; }
    if (place(w, c, arena, nx, oz, h)) { w.vz = 0; continue; }
    if (place(w, c, arena, ox, nz, h)) { w.vx = 0; continue; }
    w.vx = w.vz = 0; if (place(w, c, arena, ox, oz, h)) continue;
    w.vy = 0; w.ground = true; // wedged in a gap: hold on, one can walk or jump back out
  }
  w.flags = (w.flags & ~(WF.AIR | WF.SPRINT | WF.AIM | WF.SLIDE)) | (w.ground ? 0 : WF.AIR) | (w.slide > 0 ? WF.SLIDE : 0) | (sprint && moving && !(w.slide > 0) ? WF.SPRINT : 0) | (aim ? WF.AIM : 0);
  return w;
}

// ---------- rays and shots ----------
const hitB = { t: 0, x: 0, y: 0, z: 0 };
function rayBoxes(c, ox, oy, oz, dx, dy, dz, max) {
  let best = max, found = false; const flat = dx * dx + dz * dz;
  for (let k = 0; k < c.boxes.length; k++) {
    const b = c.boxes[k], ex = b.x - ox, ez = b.z - oz;
    if (flat > 1e-9) { const t = clamp((ex * dx + ez * dz) / flat, 0, best), a = ex - dx * t, e = ez - dz * t; if (a * a + e * e > b.rad * b.rad) continue; } else if (ex * ex + ez * ez > b.rad * b.rad) continue;
    const pu = -(b.c * ex - b.s * ez), pq = -(b.s * ex + b.c * ez), du = b.c * dx - b.s * dz, dq = b.s * dx + b.c * dz;
    let t0 = -1e9, t1 = best, ax = -1, sg = 0, miss = false;
    for (let a = 0; a < 3 && !miss; a++) {
      const p = a === 0 ? pu : a === 1 ? pq : oy, d = a === 0 ? du : a === 1 ? dq : dy, lo = a === 0 ? -b.hx : a === 1 ? -b.hz : b.y0, hi = a === 0 ? b.hx : a === 1 ? b.hz : b.y1;
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) miss = true; continue; }
      let a0 = (lo - p) / d, a1 = (hi - p) / d, s = -1; if (a0 > a1) { const q = a0; a0 = a1; a1 = q; s = 1; }
      if (a0 > t0) { t0 = a0; ax = a; sg = s; } if (a1 < t1) t1 = a1; if (t0 > t1) miss = true;
    }
    if (miss || t1 < 0 || t0 > best) continue;
    found = true;
    if (t0 <= 0) { best = 0; hitB.x = -dx; hitB.y = -dy; hitB.z = -dz; continue; } // started inside
    best = t0; hitB.y = ax === 2 ? sg : 0; hitB.x = ax === 0 ? b.c * sg : ax === 1 ? b.s * sg : 0; hitB.z = ax === 0 ? -b.s * sg : ax === 1 ? b.c * sg : 0;
  }
  hitB.t = best; return found;
}
export function rayHit(arena, ox, oy, oz, dx, dy, dz, max = 200) {
  const c = ctxOf(arena), solid = rayBoxes(c, ox, oy, oz, dx, dy, dz, max), end = solid ? hitB.t : max;
  for (let t = 0, last = 0; ;) { // ground: half metre steps, exact only close to it
    const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
    if (y - roughY(c, x, z) < 1 && y < yAt(c, x, z)) {
      let a = last, b = t; for (let k = 0; k < 10 && t > 0; k++) { const m = (a + b) / 2; if (oy + dy * m < yAt(c, ox + dx * m, oz + dz * m)) b = m; else a = m; }
      const gx = ox + dx * a, gz = oz + dz * a; slopeAt(c, gx, gz); const l = Math.hypot(S.x, 1, S.z);
      return { t: a, x: gx, y: Math.max(oy + dy * a, yAt(c, gx, gz)), z: gz, nx: -S.x / l, ny: 1 / l, nz: -S.z / l };
    }
    if (t >= end) break; last = t; t = Math.min(end, t + 0.5);
  }
  return solid ? { t: end, x: ox + dx * end, y: oy + dy * end, z: oz + dz * end, nx: hitB.x, ny: hitB.y, nz: hitB.z } : null;
}
// Can a be seen from b? (points)
export function sees(arena, ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return l < 0.01 || !rayHit(arena, ax, ay, az, dx / l, dy / l, dz / l, l - 0.01);
}
export function rng(seed) { let a = (seed ^ 0x9e3779b9) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function aimDirs(weaponId, yaw, pitch, seed, aim = false) { // aim: taken with the sights, so the shots stay closer together
  const s = shotSpec(weaponId), rnd = rng(seed | 0), n = s.pellets || 1, out = [], sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  for (let k = 0; k < n; k++) {
    // several pellets share out the circle, so a blast is always round
    const a = (n > 1 ? (k + rnd()) / n : rnd()) * Math.PI * 2, r = Math.sqrt(rnd()) * (s.spread || 0) * (aim ? STEADY : 1), u = Math.cos(a) * r, v = Math.sin(a) * r;
    const x = -sy * cp + cy * u + sy * sp * v, y = sp + cp * v, z = -cy * cp - sy * u + cy * sp * v, l = Math.hypot(x, y, z); out.push({ x: x / l, y: y / l, z: z / l });
  }
  return out;
}
// Beside the head and always within the body's own circle, so never in a wall.
export const muzzle = w => { const s = Math.sin(w.yaw), c = Math.cos(w.yaw); return { x: w.x + c * 0.28 - s * 0.26, y: w.y + (w.slide > 0 || w.flags & WF.SLIDE ? SLIDE.muzzle : 1.42), z: w.z - s * 0.28 - c * 0.26 }; };
// When a straight piece of flight meets a person: 0..max or -1.
function rayBody(t, ox, oy, oz, dx, dy, dz, max, fat = 0) {
  const r0 = HIT_R + fat, ex = ox - t.x, ez = oz - t.z, a = dx * dx + dz * dz, c = ex * ex + ez * ez - r0 * r0; let t0 = 0, t1 = max;
  if (a < 1e-9) { if (c > 0) return -1; } else { const b = ex * dx + ez * dz, q = b * b - a * c; if (q < 0) return -1; const r = Math.sqrt(q); t0 = Math.max(0, (-b - r) / a); t1 = Math.min(max, (-b + r) / a); }
  const lo = t.y - 0.02 - fat, hi = t.y + tallOf(t.flags) + 0.04 + fat;
  if (Math.abs(dy) < 1e-9) { if (oy < lo || oy > hi) return -1; } else { let a0 = (lo - oy) / dy, a1 = (hi - oy) / dy; if (a0 > a1) { const s = a0; a0 = a1; a1 = s; } t0 = Math.max(t0, a0); t1 = Math.min(t1, a1); }
  return t0 <= t1 ? t0 : -1;
}
const sameTeam = (a, b) => a !== undefined && a !== null && a >= 0 && a === b;
// Does a shot flying from o along d touch this person? A fat shot reaches further, but never around the edge of a wall.
function meets(arena, t, ox, oy, oz, dx, dy, dz, max, fat) {
  const a = rayBody(t, ox, oy, oz, dx, dy, dz, max, fat); if (!fat || a < 0) return a;
  const x = ox + dx * a, y = oy + dy * a, z = oz + dz * a; return sees(arena, x, y, z, t.x, clamp(y, t.y + 0.1, t.y + tallOf(t.flags)), t.z) ? a : rayBody(t, ox, oy, oz, dx, dy, dz, max);
}
// Shots go through the shooter, people who are out and team mates (shot.team, or the shooter's own entry in targets; -1/null = no team).
// The flight is made of straight pieces of TICK seconds, counted from the start or from the last bounce (shot.t0), whatever dt is.
// So every screen and the server see the same way and the same end. A bounce returns null, counts up shot.bounced and leaves its place in bx.. bnx..
export function stepShot(shot, dt, arena, targets = []) {
  const s = shotSpec(shot.w), turn = s.turn || 0, fat = s.fat || 0; let left = Math.min(num(dt), s.life - shot.age), team = shot.team;
  if (team === undefined) { for (const t of targets) if (t.id === shot.from) team = t.team; }
  if (shot.t0 === undefined) { shot.t0 = shot.age; shot.bounced = 0; }
  if (turn && shot.tx === undefined) { const l = Math.hypot(shot.vx, shot.vy, shot.vz) || 1; shot.tx = shot.vx / l; shot.ty = shot.vy / l; shot.tz = shot.vz / l; } // the way it was thrown
  const ax = turn ? -shot.tx * turn : 0, ay = (turn ? -shot.ty * turn : 0) - SHOT_GRAVITY * (s.drop || 0), az = turn ? -shot.tz * turn : 0;
  while (left > 1e-7) {
    const n0 = Math.floor((shot.age - shot.t0) / TICK + 1e-6), from = shot.t0 + n0 * TICK, into = Math.max(0, shot.age - from), h = Math.min(left, TICK - into); left -= h; if (h < 1e-9) { shot.age = shot.t0 + (n0 + 1) * TICK; continue; }
    const q = TICK / 2 - into, mx = shot.vx + ax * q, my = shot.vy + ay * q, mz = shot.vz + az * q, sp = Math.hypot(mx, my, mz), len = sp * h; // the mean speed of this piece
    if (!(sp > 1e-6)) { shot.vx += ax * h; shot.vy += ay * h; shot.vz += az * h; shot.age += h; continue; }
    const dx = mx / sp, dy = my / sp, dz = mz / sp, at = sp * into, ox = shot.x - dx * at, oy = shot.y - dy * at, oz = shot.z - dz * at; let wall = rayHit(arena, ox, oy, oz, dx, dy, dz, sp * TICK); if (wall && wall.t > at + len + 1e-6) wall = null;
    let best = wall ? Math.max(0, wall.t - at) : len, who = null;
    for (const t of targets) {
      if (t.id === shot.from || (t.flags & WF.OUT) || sameTeam(team, t.team)) continue;
      const a = meets(arena, t, shot.x, shot.y, shot.z, dx, dy, dz, best, fat); if (a >= 0 && (a < best || !who && !wall)) { best = a; who = t; }
    }
    if (!who && wall && shot.bounced < (s.bounce || 0)) {
      let { nx, ny, nz } = wall, into2 = dx * nx + dy * ny + dz * nz; if (into2 > -1e-3) { if (dy < 0) { nx = nz = 0; ny = 1; into2 = dy; } else { nx = -dx; ny = -dy; nz = -dz; into2 = -1; } } // a bump in the ground hit from its far side
      const k = s.keep ?? 1, when = from + wall.t / sp, x = ox + dx * wall.t, y = oy + dy * wall.t, z = oz + dz * wall.t; left += Math.min(h, Math.max(0, h - (when - shot.age)));
      shot.vx = (dx - 2 * into2 * nx) * sp * k; shot.vy = (dy - 2 * into2 * ny) * sp * k; shot.vz = (dz - 2 * into2 * nz) * sp * k; shot.x = x + nx * 0.01; shot.y = y + ny * 0.01; shot.z = z + nz * 0.01;
      shot.age = shot.t0 = when; shot.bounced++; shot.bx = x; shot.by = y; shot.bz = z; shot.bnx = nx; shot.bny = ny; shot.bnz = nz; continue;
    }
    if (who || wall) {
      const x = shot.x + dx * best, y = shot.y + dy * best, z = shot.z + dz * best; shot.x = x; shot.y = y; shot.z = z; shot.age += h * best / len;
      if (!who) return { x, y, z, nx: wall.nx, ny: wall.ny, nz: wall.nz, target: -1, head: false, dx, dy, dz };
      const ex = x - who.x, ez = z - who.z, l = Math.hypot(ex, ez) || 1; return { x, y, z, nx: ex / l, ny: 0, nz: ez / l, target: who.id, head: y - who.y >= (who.flags & WF.SLIDE ? SLIDE.head : HEAD_Y), dx, dy, dz };
    }
    shot.x += dx * len; shot.y += dy * len; shot.z += dz * len; shot.vx += ax * h; shot.vy += ay * h; shot.vz += az * h; shot.age += h;
  }
  if (shot.age < s.life - 1e-6) return null;
  const l = Math.hypot(shot.vx, shot.vy, shot.vz) || 1; return { x: shot.x, y: shot.y, z: shot.z, nx: 0, ny: 1, nz: 0, target: -1, head: false, faded: true, dx: shot.vx / l, dy: shot.vy / l, dz: shot.vz / l };
}
// Gives a walker the knock of a hurt event (or of damageAt).
export const knock = (w, h) => push(w, h.px, h.py, h.pz);
// Damage and knock for one person. arena (4th) lets solids shield from a splash; hit.dx/dz, when known, is the way the shot flew.
export function damageAt(spec, hit, target, arena = null) {
  const out = { dmg: 0, px: 0, py: 0, pz: 0 }; if (!spec || (target.flags & WF.OUT)) return out;
  let ax = target.x - hit.x, az = target.z - hit.z, f = 0;
  if (hit.target === target.id) { out.dmg = Math.round(spec.dmg * (hit.head ? spec.head || 1 : 1)); f = 1; if (hit.dx !== undefined && Math.hypot(hit.dx, hit.dz) > 0.1) { ax = hit.dx; az = hit.dz; } }
  else if (spec.splash > 0) {
    const y = clamp(hit.y, target.y + 0.1, target.y + tallOf(target.flags) - 0.1), d = Math.max(0, Math.hypot(ax, y - hit.y, az) - R); if (d >= spec.splash) return out;
    if (arena) { const e = 0.08, x = hit.x + num(hit.nx) * e, yy = hit.y + (hit.ny === undefined ? e : hit.ny * e), z = hit.z + num(hit.nz) * e, k = tallOf(target.flags) / H; if (!sees(arena, x, yy, z, target.x, target.y + k, target.z) && !sees(arena, x, yy, z, target.x, target.y + 1.6 * k, target.z) && !sees(arena, x, yy, z, target.x, target.y + 0.3, target.z)) return out; }
    f = 1 - 0.75 * d / spec.splash; out.dmg = Math.max(1, Math.round(spec.dmg * f * 0.85));
  } else return out;
  const l = Math.hypot(ax, az), p = spec.push * f; if (l > 0.01) { out.px = ax / l * p; out.pz = az / l * p; } out.py = p * (spec.splash ? 0.45 : 0.2); return out;
}
export { BALLOON };
