// Paint mode physics: walking, diving and climbing, the way of every shot, who is hit. Runs in Node and the browser and holds no state of its own.
import { BODY, WEAPONS, BOMB, SPECIALS, PF } from './config.js';
import { topAt } from './map.js';
const { min, max, abs, sqrt, floor, sin, cos } = Math, R = BODY.radius, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const rng = seed => { let s = (seed * 2654435761 ^ 0x9e3779b9) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ---------- solids by 4 m squares, each list also holds what lies within 1 m of the square ----------
const SQ = 4, N = 32, NONE = [], hashes = new WeakMap(); // 32 squares = 128 m, centred
function hashOf(map) {
  let h = hashes.get(map); if (h) return h; h = Array.from({ length: N * N }, () => NONE);
  for (const s of map.solids) for (let j = floor((s.z0 - 1) / SQ); j <= floor((s.z1 + 1) / SQ); j++) for (let i = floor((s.x0 - 1) / SQ); i <= floor((s.x1 + 1) / SQ); i++) { const k = (j + N / 2) * N + i + N / 2; if (h[k] === NONE) h[k] = []; h[k].push(s); }
  hashes.set(map, h); return h;
}
const near = (h, x, z) => { const i = floor(x / SQ) + N / 2, j = floor(z / SQ) + N / 2; return i < 0 || j < 0 || i >= N || j >= N ? NONE : h[j * N + i]; };
// The highest floor at a place that is not above y. grates: do they carry? -> height or null (null = river). Gates are not floors.
export function floorUnder(map, x, y, z, grates = false) {
  let best = null; for (const s of near(hashOf(map), x, z)) { if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1 || s.kind === 'gate' || s.kind === 'grate' && !grates) continue; const t = topAt(s, x, z); if (t <= y && (best === null || t > best)) best = t; }
  return best;
}

// ---------- the walker ----------
export function newWalker(spawn, team = spawn.team ?? 0) {
  const w = { x: spawn.x, y: spawn.y, z: spawn.z, vx: 0, vy: 0, vz: 0, yaw: spawn.yaw || 0, pitch: 0, team, ground: true, dive: false, climb: false, hidden: false, flags: 0, fell: false,
    own: false, foe: false, noise: 0, // own / foe: whose paint one is in; noise 0..1: how much a diving person stirs the paint
    wx: 0, wz: 0, wt: 0, cx: 0, cz: 0, soak: 0, press: 0, held: false, late: 0, hop: false, slide: false, fx: 0, fz: 0, ft: 0, spins: 0 }; // fx, fz: direction of the last fast swim, ft: how long that still counts; spins: turns jumped so far
  // wall touched last (outwards) and its top; small timers
  return Object.defineProperty(w, 'map', { value: null, writable: true, enumerable: false }); // so muzzle(w) knows the walls
}
const ownWall = (w, grid, y) => grid.wall(w.cx, y, w.cz, w.wx, w.wz) === w.team + 1;
function onOwnWall(w, grid) { const t = w.wt - 0.02; return ownWall(w, grid, min(t, w.y + 0.12)) || ownWall(w, grid, min(t, w.y + 0.5)); }

export function stepWalker(w, input, dt, grid, { speed = null } = {}) {
  const map = w.map = grid.map, hash = hashOf(map), n = max(1, Math.ceil(dt * 60 - 1e-3)), h = dt / n;
  w.yaw = input.yaw ?? w.yaw; w.pitch = input.pitch ?? w.pitch; if (input.jump && !w.held) w.press = BODY.buffer; w.held = !!input.jump; if (input.full) w.held = true; // full: a computer player presses once and means a whole jump
  let ix = input.mx || 0, iz = input.mz || 0; const l = sqrt(ix * ix + iz * iz); if (l > 1) { ix /= l; iz /= l; }
  const s = sin(w.yaw), c = cos(w.yaw), wx = c * ix - s * iz, wz = -s * ix - c * iz;
  for (let k = 0; k < n && !w.fell; k++) step(w, wx, wz, min(1, l), !!input.dive, h, grid, map, hash, speed);
  if (w.climb && !w.dive) w.climb = false;
  const v = sqrt(w.vx * w.vx + w.vz * w.vz + (w.climb ? w.vy * w.vy : 0)); w.noise = w.dive ? clamp((v - 2) / 9, 0, 1) : 0;
  w.flags = w.flags & ~(PF.AIR | PF.DIVE | PF.CLIMB) | (w.ground || w.climb ? 0 : PF.AIR) | (w.dive ? PF.DIVE : 0) | (w.climb ? PF.CLIMB : 0);
  return w;
}
function step(w, wx, wz, wl, wantDive, h, grid, map, hash, speed) {
  const list0 = near(hash, w.x, w.z);
  if (w.ground) { // what is under the feet
    const col = grid.under(w.x, w.y, w.z); let own = col === w.team + 1; w.foe = col === 2 - w.team;
    if (col < 0) for (const s of list0) if (s.kind === 'deck' && w.x >= s.x0 && w.x <= s.x1 && w.z >= s.z0 && w.z <= s.z1 && abs(s.y1 - w.y) < 0.1) own = (s.z0 > 0 ? 0 : 1) === w.team; // the own deck is as good as paint
    if (own) w.soak = 0.12; else w.soak = w.foe ? 0 : max(0, w.soak - h); w.own = own || w.soak > 0; // small bare specks do not count
  } else { w.foe = false; w.own = false; }
  w.dive = wantDive && !(w.ground && w.foe); { const v = sqrt(w.vx * w.vx + w.vz * w.vz); if (w.ground && w.dive && w.own && v > BODY.dive * 0.78) { w.fx = w.vx / v; w.fz = w.vz / v; w.ft = BODY.spinMs / 1000; } else w.ft = max(0, w.ft - h); }
  // climbing
  const touch = w.wx !== 0 || w.wz !== 0, into = touch ? -(wx * w.wx + wz * w.wz) : 0, was = w.climb;
  w.climb = w.dive && touch && w.wt > w.y + BODY.step && (was ? into > -0.35 : into > 0.25) && onOwnWall(w, grid);
  w.press = max(0, w.press - h); w.late = w.ground || w.climb ? BODY.coyote : max(0, w.late - h);
  w.slide = false; if (w.climb) {
    const tx = wx + w.wx * into, tz = wz + w.wz * into, up = into > 0.1 ? BODY.climb * min(1, into * 1.3) : -1.2, a = 70 * h; w.vy += clamp(up - w.vy, -a, a);
    w.vx = tx * BODY.climb - w.wx * 1.5; w.vz = tz * BODY.climb - w.wz * 1.5; w.ground = false;
    if (w.press > 0) { w.press = 0; w.climb = false; w.vy = BODY.jump * 0.85; w.hop = true; w.vx += w.wx * 6; w.vz += w.wz * 6; w.wx = w.wz = 0; }
  } else {
    if (was && touch && w.dive && into > 0.1 && w.wt <= w.y + BODY.step + 0.001) { const v = sqrt(2 * BODY.gravity * max(0.05, w.wt - w.y + 0.26)); w.vy = min(w.vy, v); w.vx -= w.wx * 5; w.vz -= w.wz * 5; } // over the edge: just enough to come up, then on
    const base = speed ?? BODY.run, v = sqrt(w.vx * w.vx + w.vz * w.vz); let top, a;
    if (w.ground) { top = w.dive ? (w.own ? BODY.dive : BODY.crawl) : w.foe ? min(BODY.foePaint, base) : base; a = v > top * wl + 0.5 ? 34 : BODY.accel; if (wx * w.vx + wz * w.vz < -0.5) a *= 1.4; /* turning round bites */ } else { top = max(base, min(v, BODY.dive)); a = wl > 0.05 ? BODY.airAccel : 5; }
    const dx = wx * top - w.vx, dz = wz * top - w.vz, d = sqrt(dx * dx + dz * dz), m = a * h; if (d <= m) { w.vx += dx; w.vz += dz; } else { w.vx += dx / d * m; w.vz += dz / d * m; }
    if (w.press > 0 && w.late > 0 && w.dive && w.own && w.ft > 0 && wl > 0.5 && wx * w.fx + wz * w.fz < -0.3 * wl) { w.press = w.late = w.ft = 0; w.vx = wx / wl * BODY.spin; w.vz = wz / wl * BODY.spin; w.vy = BODY.jump * BODY.spinJump; w.ground = false; w.hop = false; w.spins++; } // the turn in one leap
    else if (w.press > 0 && w.late > 0) { w.press = w.late = 0; w.vy = BODY.jump * (w.foe ? BODY.foeJump : 1); w.ground = false; w.hop = true; } else if (w.ground) { w.vy = 0; w.hop = false; }
    else { w.vy = max(-24, w.vy - BODY.gravity * h * (w.vy > 0 && w.hop && !w.held ? BODY.cut : w.held && w.hop && abs(w.vy) < 1.6 ? BODY.float : w.vy < 0 ? BODY.fall : 1)); if (w.dive && touch && into > 0.25 && w.wt > w.y + BODY.step && w.vy < -BODY.wallSlide) { w.vy = min(-BODY.wallSlide, w.vy + 60 * h); w.slide = true; } } // a diver pressed against a bare wall slides down it
  }
  // sideways; one step is never longer than 0.2 m, half a body
  const jumping = w.vy > 0; w.x += w.vx * h; w.z += w.vz * h; w.wx = w.wz = 0; collide(w, near(hash, w.x, w.z), h); collide(w, near(hash, w.x, w.z), h);
  // up and down
  const y0 = w.y, stood = w.ground; w.y += w.vy * h; let g = -99;
  for (const s of near(hash, w.x, w.z)) { if (w.x < s.x0 || w.x > s.x1 || w.z < s.z0 || w.z > s.z1 || s.kind === 'gate') continue; const t = topAt(s, w.x, w.z); if (t > g && t <= y0 + BODY.step && (s.kind !== 'grate' || !w.dive && t <= y0 + 0.12)) g = t; }
  if (!jumping && w.y <= g + (stood ? 0.3 : 0)) { w.climb = false; w.y = y0 < g - 0.02 ? min(g, max(y0, w.y) + 12 * h) : g; w.vy = 0; w.ground = true; } else w.ground = false;
  if (w.y < map.water) { w.fell = true; w.climb = false; w.ground = false; }
  w.hidden = w.dive && (w.climb || w.ground && w.own);
}
// A push from outside: a hit or a blast. x, z = direction, v = metres per second, up = lift.
export function knock(w, x, z, v, up = 0) { const l = sqrt(x * x + z * z) || 1; w.vx += x / l * v; w.vz += z / l * v; if (up > 0) { w.vy = max(w.vy, up); w.ground = false; w.hop = false; } }
function collide(w, list, h) {
  const y = w.y; for (const s of list) {
    if (s.kind === 'grate' || s.kind === 'gate' && s.team === w.team || s.y0 >= y + BODY.height) continue;
    const cx = clamp(w.x, s.x0, s.x1), cz = clamp(w.z, s.z0, s.z1), dx = w.x - cx, dz = w.z - cz, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
    const t = topAt(s, cx, cz); if (t <= y + BODY.step + 1e-6) continue; let nx, nz, p;
    if (d2 > 1e-10) { const d = sqrt(d2); nx = dx / d; nz = dz / d; p = R - d; if (!w.ground && !w.climb && w.vy < 0 && t - y < BODY.step + 0.6) p = min(p, 5 * h); } // slid off this edge: moved aside softly
    else { const a = w.x - s.x0, b = s.x1 - w.x, c = w.z - s.z0, d = s.z1 - w.z, m = min(a, b, c, d); nx = m === a ? -1 : m === b ? 1 : 0; nz = nx ? 0 : m === c ? -1 : 1; p = m + R; }
    w.x += nx * p; w.z += nz * p; const v = w.vx * nx + w.vz * nz; if (v < 0) { w.vx -= v * nx; w.vz -= v * nz; }
    if (s.paint) { if (abs(nx) >= abs(nz)) { w.wx = Math.sign(nx); w.wz = 0; } else { w.wx = 0; w.wz = Math.sign(nz); } w.wt = t; w.cx = w.wx ? w.x : clamp(w.x, s.x0 + 0.05, s.x1 - 0.05); w.cz = w.wz ? w.z : clamp(w.z, s.z0 + 0.05, s.z1 - 0.05); }
  }
}

// ---------- rays ----------
let hitN = 0, hitT = 0; // 0 x, 1 y, 2 z, 3 slope
function rayBox(s, ox, oy, oz, dx, dy, dz, far) { // -> true when it enters the solid from outside before far; sets hitT and hitN
  let t0 = -1e9, t1 = far, n = -1; const f = -1e-5;
  if (abs(dx) < 1e-9) { if (ox <= s.x0 || ox >= s.x1) return false; } else { let a = (s.x0 - ox) / dx, b = (s.x1 - ox) / dx; if (a > b) { const c = a; a = b; b = c; } if (a > t0) { t0 = a; n = 0; } if (b < t1) t1 = b; if (t0 >= t1) return false; }
  if (abs(dz) < 1e-9) { if (oz <= s.z0 || oz >= s.z1) return false; } else { let a = (s.z0 - oz) / dz, b = (s.z1 - oz) / dz; if (a > b) { const c = a; a = b; b = c; } if (a > t0) { t0 = a; n = 2; } if (b < t1) t1 = b; if (t0 >= t1) return false; }
  if (abs(dy) < 1e-9) { if (oy <= s.y0 || oy >= s.y1) return false; } else { let a = (s.y0 - oy) / dy, b = (s.y1 - oy) / dy; if (a > b) { const c = a; a = b; b = c; } if (a > t0) { t0 = a; n = 1; } if (b < t1) t1 = b; if (t0 >= t1) return false; }
  if (s.ramp) { const x = s.ramp[0] === 'x', up = s.ramp[1] === '+' ? 1 : -1, L = x ? s.x1 - s.x0 : s.z1 - s.z0, k = up * (s.y1 - s.yl) / L, e = oy - topAt0(s, x ? ox : oz, k, x, up), v = dy - k * (x ? dx : dz); // e: height over the slope, v: how fast it grows
    if (abs(v) < 1e-9) { if (e >= 0) return false; } else { const t = -e / v; if (v < 0) { if (t > t0) { t0 = t; n = 3; } } else if (t < t1) t1 = t; if (t0 >= t1) return false; } }
  if (t0 < f || n < 0) return false; hitT = max(0, t0); hitN = n; return true;
}
const topAt0 = (s, a, k, x, up) => up > 0 ? s.yl + k * (a - (x ? s.x0 : s.z0)) : s.yl + k * (a - (x ? s.x1 : s.z1)); // the slope drawn on past its ends
// team -1 = nobody's: gates are ignored (cameras, bot eyes), else the other team's gate stops it.
// bars: do railings count? Shots, eyes and cameras go between their bars, bodies and bombs do not.
export function rayHit(map, ox, oy, oz, dx, dy, dz, far, team = -1, bars = false) {
  const hash = hashOf(map); let i = floor(ox / SQ), j = floor(oz / SQ), best = far, bs = null, bn = 0; const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ax = abs(dx) > 1e-9 ? SQ / abs(dx) : 1e9, az = abs(dz) > 1e-9 ? SQ / abs(dz) : 1e9;
  let tx = abs(dx) > 1e-9 ? ((i + (si > 0)) * SQ - ox) / dx : 1e9, tz = abs(dz) > 1e-9 ? ((j + (sj > 0)) * SQ - oz) / dz : 1e9;
  for (let k = 0; k < 90; k++) {
    if (i >= -N / 2 && j >= -N / 2 && i < N / 2 && j < N / 2) for (const s of hash[(j + N / 2) * N + i + N / 2]) { if (s.kind === 'grate' || s.kind === 'rail' && !bars || s.kind === 'gate' && (team < 0 || s.team === team)) continue; if (rayBox(s, ox, oy, oz, dx, dy, dz, best) && hitT < best) { best = hitT; bs = s; bn = hitN; } }
    const t = min(tx, tz); if (t >= best) break; if (tx < tz) { i += si; tx += ax; } else { j += sj; tz += az; }
  }
  if (!bs) return null; let nx = 0, ny = 0, nz = 0; if (bn === 0) nx = dx > 0 ? -1 : 1; else if (bn === 1) ny = dy > 0 ? -1 : 1; else if (bn === 2) nz = dz > 0 ? -1 : 1;
  else { const x = bs.ramp[0] === 'x', k = (bs.ramp[1] === '+' ? 1 : -1) * (bs.y1 - bs.yl) / (x ? bs.x1 - bs.x0 : bs.z1 - bs.z0), l = sqrt(1 + k * k); ny = 1 / l; if (x) nx = -k / l; else nz = -k / l; }
  return { t: best, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best, nx, ny, nz, solid: bs };
}
export function sees(map, a, b, ha = BODY.eye, hb = 1) { const dx = b.x - a.x, dy = b.y + hb - a.y - ha, dz = b.z - a.z, d = sqrt(dx * dx + dy * dy + dz * dz); return d < 0.1 || !rayHit(map, a.x, a.y + ha, a.z, dx / d, dy / d, dz / d, d); }

// ---------- shots ----------
const LIFT = 0.3, HAND = 1.22;
const dirOf = (yaw, pitch) => { const c = cos(pitch); return { x: -sin(yaw) * c, y: sin(pitch), z: -cos(yaw) * c }; };
export function aimDirs(id, yaw, pitch, seed = 0, air = false) {
  if (id === BOMB.id || id === 'storm') return [dirOf(yaw, min(1.3, pitch + LIFT))]; // thrown a little upwards
  const s = WEAPONS[id], rnd = rng((seed >>> 0) + id * 7919 + 1), a = air ? s.airSpread : s.spread, n = s.pellets || 1;
  if (s.kind === 'slosh') return Array.from({ length: n }, (_, k) => dirOf(yaw + (rnd() - 0.5) * 2 * a + ((k & 1) - 0.5) * a, min(1.45, pitch + s.lift * (k === 0 ? -0.55 : k === n - 1 ? 1.12 : 0.1 + 0.7 * k / (n - 1))) + (rnd() - 0.5) * 0.03)); // one wave, from the feet to its far end
  if (s.windupMs === 0) { const q = (seed & 1) * 2 - 1; return Array.from({ length: n }, (_, k) => { const u = (k + 0.5) / n * 2 - 1; return dirOf(yaw + a * u + (rnd() - 0.5) * 0.04, pitch + 0.06 - 0.16 * u * u + 0.1 * u * q + (rnd() - 0.5) * 0.05); }); } // brush: a slanted cut, the other way round next time
  if (air && s.airReach) return Array.from({ length: n }, (_, k) => { const d = dirOf(yaw + a * (rnd() * 2 - 1), pitch - 0.42 + 0.68 * k / (n - 1)), q = 0.75 + (s.airReach - 0.75) * k / (n - 1); d.x *= q; d.y *= q; d.z *= q; return d; }); // roller in the air: one long narrow stroke straight ahead; a longer direction flies faster
  if (n > 1) return Array.from({ length: n }, (_, k) => dirOf(yaw + a * ((k + 0.5) / n * 2 - 1) + (rnd() - 0.5) * 0.06, pitch + [0.1, -0.2, 0.26][k % 3] + (rnd() - 0.5) * 0.08)); // a fan, near and far
  if (!a) return [dirOf(yaw, pitch)]; const q = rnd() * 2 * Math.PI, r = a * sqrt(rnd()); return [dirOf(yaw + cos(q) * r, pitch + sin(q) * r * 0.5)];
}
export function muzzle(w, map = null) { // give the map (or have w.map) and it never lies in a wall
  const s = sin(w.yaw), c = cos(w.yaw), fx = -s * 0.55 + c * 0.26, fz = -c * 0.55 - s * 0.26, y = w.y + HAND, l = sqrt(fx * fx + fz * fz), m = map || w.map; let k = 1;
  if (m) { const h = rayHit(m, w.x, y, w.z, fx / l, 0, fz / l, l + 0.08, w.team); if (h) k = max(0, h.t - 0.08) / l; }
  return { x: w.x + fx * k, y, z: w.z + fz * k };
}
const H = 1 / 60;
// The whole way of one pellet. t in seconds from the shot. end.faded = it came to nothing (river, or worn out in the air).
export function flight(map, id, x, y, z, dir, team, charge = 1) {
  if (id === BOMB.id || id === 'storm') return lob(map, id, x, y, z, dir, team);
  const s = WEAPONS[id], k = s.kind === 'charge' ? clamp(charge, 0, 1) : 1, range = s.rangeMin ? s.rangeMin + (s.range - s.rangeMin) * k : s.range, small = s.kind === 'charge' ? 0.62 + 0.38 * k : 1;
  const pts = [{ t: 0, x, y, z }], drops = [], gap = s.dripGap, drip = s.drip * small, burst = s.kind === 'burst', slow = s.kind === 'slosh' ? 0.997 : 1 - min(0.9, H * s.speed / (range * 0.32)); // past its range it loses way quickly and falls
  let way = 0, nextDrip = drip ? 0.55 : 1e9, end = null, px = x, py = y, pz = z, t = 0; const w0 = abs(dir.x * 37.7 + dir.z * 53.3 + dir.y * 19.1), shift = w0 - floor(w0); // where the drops lie differs from shot to shot
  const fall = (a, b, c, at, r) => { const f = floorUnder(map, a, b + 0.01, c); if (f !== null && f > map.water) drops.push({ t: at + sqrt(2 * max(0, b - f) / 24), x: a, y: f + 0.05, z: c, r }); };
  const leg = (nx, ny, nz, dt) => { // one straight piece; -> true when the way ends in it
    let dx = nx - px, dy = ny - py, dz = nz - pz; const l = sqrt(dx * dx + dy * dy + dz * dz); if (l < 1e-6) { t += dt; return false; } dx /= l; dy /= l; dz /= l;
    const hit = rayHit(map, px, py, pz, dx, dy, dz, l, team), go = hit ? hit.t : l;
    while (way + go >= nextDrip) { const q = nextDrip - way, stop = hit && go - q < drip * 0.8; if (!stop) fall(px + dx * q, py + dy * q, pz + dz * q, t + dt * q / l, drip); nextDrip += nextDrip < 0.6 ? gap * (0.25 + 0.75 * shift) : gap; if (stop) break; }
    way += go; t += dt * go / l; px += dx * go; py += dy * go; pz += dz * go; pts.push({ t, x: px, y: py, z: pz });
    if (hit) { end = { t, x: px, y: py, z: pz, nx: hit.nx, ny: hit.ny, nz: hit.nz, faded: false }; return true; }
    if (py < map.water) { end = { t, x: px, y: map.water, z: pz, nx: 0, ny: 1, nz: 0, faded: true }; pts[pts.length - 1].y = map.water; return true; } return false;
  };
  const flat = min(range / s.speed, s.life), L = flat * s.speed;
  if (!leg(x + dir.x * L, y + dir.y * L, z + dir.z * L, flat)) {
    let vx = dir.x * s.speed, vy = dir.y * s.speed, vz = dir.z * s.speed;
    while (t < s.life - 1e-6) { const h = min(H, s.life - t), f = h < H ? 1 - (1 - slow) * h / H : slow; vx *= f; vz *= f; vy = (vy > 0 ? vy * f : vy) - s.drop * h; if (leg(px + vx * h, py + vy * h, pz + vz * h, h)) break; }
  }
  if (!end) end = { t, x: px, y: py, z: pz, nx: 0, ny: 1, nz: 0, faded: !burst };
  if (!end.faded) { const hit = end.nx || end.nz || !burst || floorUnder(map, end.x, end.y + 0.01, end.z) === end.y, r = s.r * (s.kind === 'charge' ? 0.7 + 0.3 * k : 1);
    if (hit || pts.length && rayTouch(map, end)) { drops.push({ t: end.t, x: end.x + end.nx * 0.12, y: end.y + end.ny * 0.06, z: end.z + end.nz * 0.12, r }); if (s.tail && end.ny > 0.5) for (const [back, k] of s.tail) fall(end.x - dir.x * back, end.y + 0.3, end.z - dir.z * back, end.t, r * k); } else { const f = floorUnder(map, end.x, end.y, end.z); if (f !== null && end.y - f <= 3) fall(end.x, end.y, end.z, end.t, r); } }
  drops.sort((a, b) => a.t - b.t); return { pts, end, drops };
}
const rayTouch = (map, e) => { const f = floorUnder(map, e.x, e.y + 0.02, e.z); return f !== null && e.y - f < 0.03; };
function lob(map, id, x, y, z, dir, team) { // bombs bounce, roll and go off; the storm flask opens at its first floor
  const bomb = id === BOMB.id, v0 = bomb ? BOMB.speed : SPECIALS.storm.throwSpeed, drop = bomb ? BOMB.drop : 22, life = bomb ? BOMB.life : 2.4, rad = 0.14, pts = [{ t: 0, x, y, z }];
  let vx = dir.x * v0, vy = dir.y * v0, vz = dir.z * v0, t = 0, fuse = life, end = null, lies = false;
  while (t < fuse - 1e-6) {
    const h = min(H, fuse - t); if (lies) { const f = floorUnder(map, x, y + 0.05, z); if (f === null || y - rad - f > 0.12) { lies = false; } else { y = f + rad; const k = max(0, 1 - 2.6 * h); vx *= k; vz *= k; vy = 0; } } if (!lies) vy -= drop * h;
    let left = h; for (let k = 0; k < 3 && left > 1e-6; k++) {
      const v = sqrt(vx * vx + vy * vy + vz * vz); if (v < 1e-4) break; const dx = vx / v, dy = vy / v, dz = vz / v, hit = rayHit(map, x, y, z, dx, dy, dz, v * left + rad, team, true); if (!hit) { x += vx * left; y += vy * left; z += vz * left; break; }
      const go = max(0, min(v * left, hit.t - rad)); x += dx * go; y += dy * go; z += dz * go; if (hit.t - rad > v * left) break; left -= go / v; const { nx, ny, nz } = hit, q = vx * nx + vy * ny + vz * nz; if (q >= 0) break;
      if (ny > 0.5) { if (fuse === life) fuse = min(life, t + h - left + (bomb ? BOMB.fuseMs / 1000 : 0)); if (-q < 2.2) { vx -= q * nx; vz -= q * nz; vy = 0; lies = true; } else { vx = (vx - q * nx) * 0.62 - q * nx * 0.32; vz = (vz - q * nz) * 0.62 - q * nz * 0.32; vy = (vy - q * ny) * 0.62 - q * ny * 0.32; } if (!bomb) { left = 0; break; } }
      else { vx -= 1.42 * q * nx; vy -= 1.42 * q * ny; vz -= 1.42 * q * nz; }
    }
    t += h; if (t > fuse) t = fuse; pts.push({ t, x, y, z }); if (y < map.water) { end = { t, x, y: map.water, z, nx: 0, ny: 1, nz: 0, faded: true }; break; }
  }
  if (!end) end = { t, x, y, z, nx: 0, ny: 1, nz: 0, faded: !bomb && fuse === life };
  return { pts, end, drops: bomb && !end.faded ? [{ t: end.t, x, y: y + 0.1, z, r: BOMB.r }] : [] };
}
export function flightAt(f, t, out = {}) {
  const p = f.pts, n = p.length - 1; if (t <= 0 || !n) { out.x = p[0].x; out.y = p[0].y; out.z = p[0].z; return out; } if (t >= p[n].t) { out.x = p[n].x; out.y = p[n].y; out.z = p[n].z; return out; }
  let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (p[m].t <= t) a = m; else b = m; } const A = p[a], B = p[b], k = B.t > A.t ? (t - A.t) / (B.t - A.t) : 1; out.x = A.x + (B.x - A.x) * k; out.y = A.y + (B.y - A.y) * k; out.z = A.z + (B.z - A.z) * k; return out;
}
// First meeting of a flight with a person (an upright round body, a little wider than the walking one) between two times.
export function bodyHit(f, t0, t1, o) {
  const p = f.pts, r = BODY.radius + 0.14, lo = o.y - 0.1, hi = o.y + (o.dive ? BODY.diveHeight : BODY.height) + 0.1;
  for (let i = 1; i < p.length; i++) {
    const A = p[i - 1], B = p[i], T = B.t - A.t; if (B.t < t0 || T <= 0) continue; if (A.t > t1) return null; let a = max(0, (t0 - A.t) / T), b = min(1, (t1 - A.t) / T); if (a > b) continue;
    const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, ex = A.x - o.x, ez = A.z - o.z, q = dx * dx + dz * dz, m = ex * dx + ez * dz, c = ex * ex + ez * ez - r * r;
    if (q < 1e-9) { if (c > 0) continue; } else { const D = m * m - q * c; if (D < 0) continue; const s = sqrt(D); a = max(a, (-m - s) / q); b = min(b, (-m + s) / q); }
    if (abs(dy) < 1e-9) { if (A.y < lo || A.y > hi) continue; } else { const u = (lo - A.y) / dy, v = (hi - A.y) / dy; a = max(a, min(u, v)); b = min(b, max(u, v)); }
    if (a <= b) return { t: A.t + T * a, x: A.x + dx * a, y: A.y + dy * a, z: A.z + dz * a };
  }
  return null;
}
