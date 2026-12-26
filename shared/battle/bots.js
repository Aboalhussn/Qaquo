// Computer players for playing alone. A bot only decides; whoever runs the match moves the walker and makes the shots.
// think(self, others, dt, now) -> { input: { mx, mz, yaw, pitch, jump, sprint, aim, slide }, fire, balloon, reload, wantWeapon }
//   self: the walker (x y z vx vz yaw pitch ground flags slide slideRest) + { id, team, hp } and, when known, item (weapon in hand),
//         arms { [weapon]: { clip, spare, reload } }, balloons, crates (ids lying there now, array or Set).
//   others: [{ id, team, x, y, z, flags, hp?, yaw? }], team -1 or null = everyone alone. dt in seconds; now is not needed.
// The returned object is reused, so read it before the next think.
import { BODY, SLIDE, WEAPONS, BALLOON, CRATES, SHOP, WF, shotSpec, tallOf } from './config.js';
import { standAt, isFree, sees, floorY, canSlide, rng, SHOT_GRAVITY } from './sim.js';
import { groundAt } from '../layout.js';

// ---------- a map of square metres, worked out only where somebody walks ----------
const maps = new WeakMap(), DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
function mapOf(arena) {
  let m = maps.get(arena); if (m) return m;
  // maps of their own have tunnels, roofs and bridges: up to three floors over one square, one after the other in these lists
  const n = Math.ceil(arena.r), w = 2 * n + 1, a = w * w, floors = arena.own ? 3 : 1, N = a * floors; m = { arena, n, w, a, floors, y: new Float32Array(N).fill(NaN), edges: new Array(N), g: new Float32Array(N), from: new Int32Array(N), jump: new Uint8Array(N), stamp: new Int32Array(N), shut: new Int32Array(N), run: 0, todo: [], seen: new Uint8Array(N) };
  maps.set(arena, m); return m;
}
const X = (m, k) => m.arena.x + (k % m.a % m.w) - m.n, Z = (m, k) => m.arena.z + Math.floor(k % m.a / m.w) - m.n;
const floorOf = (m, q, y) => { for (let k = q; k < q + m.floors * m.a; k += m.a) { if (m.y[k] !== m.y[k]) m.y[k] = y; if (Math.abs(m.y[k] - y) < 0.6) return k; } return -1; }; // the floor of square q at height y
function straight(arena, x0, y0, z0, x1, z1) { // can one simply walk there? -> height at the end or null
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.4)); let y = y0;
  for (let k = 1; k <= n; k++) { const f = standAt(arena, x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, y); if (f === null || f - y > Math.max(0.2, d / n * 1.05) && f - y > 0.44 || y - f > 1.6) return null; y = f; }
  return y;
}
// Room to slide from here along the unit way dx, dz? A wall may only come after `need` metres; a drop, a high step or water nowhere on the whole `len`.
export function runway(arena, x, y, z, dx, dz, need, len) {
  const g = arena.ground || groundAt, y0 = y;
  for (let d = 0.5; d < len + 0.5; d += 0.5) {
    const px = x + dx * d, pz = z + dz * d, f = standAt(arena, px, pz, y); if (f === null) return d > need;
    if (y - f > 0.32 || f - y > 0.2 || f - y0 > 0.9 || g(px, pz).surface === 'water' && f - floorY(arena, px, pz) < 0.03) return false; y = f;
  }
  return true;
}
function edgesOf(m, k) {
  if (m.edges[k]) return m.edges[k];
  const out = [], x = X(m, k), z = Z(m, k), y = m.y[k], a = m.arena, i = k % m.a % m.w, j = Math.floor(k % m.a / m.w), here = k % m.a;
  for (let d = 0; d < 8; d++) {
    const [dx, dz] = DIRS[d], ok = i + dx >= 0 && j + dz >= 0 && i + dx < m.w && j + dz < m.w; if (!ok) continue;
    const h = straight(a, x, y, z, x + dx, z + dz), l = d < 4 ? 1 : 1.4143;
    if (h !== null) { const q = floorOf(m, here + dx + dz * m.w, h); if (q >= 0) out.push(q, l + Math.max(0, h - y) * 0.6, 0); continue; }
    if (d > 3) continue;
    for (let s = 2; s <= 4; s++) { // over something low
      if (i + dx * s < 0 || j + dz * s < 0 || i + dx * s >= m.w || j + dz * s >= m.w) break;
      let free = true; for (let u = 0.5; u < s - 0.4 && free; u += 0.4) free = isFree(a, x + dx * u, y + 0.75, z + dz * u); if (!free) break;
      const f = standAt(a, x + dx * s, z + dz * s, y + 0.5); if (f === null || f > y + 0.9 || f < y - 2.5) continue;
      const p = floorOf(m, here + (dx + dz * m.w) * s, f); if (p >= 0) out.push(p, s + 2.5, 1); break;
    }
  }
  return (m.edges[k] = out);
}
function cellAt(m, x, y, z) { // nearest square one can step onto from here
  const i = Math.round(x - m.arena.x) + m.n, j = Math.round(z - m.arena.z) + m.n; let best = -1, bd = 9;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    if (i + a < 0 || j + b < 0 || i + a >= m.w || j + b >= m.w) continue; const k = (j + b) * m.w + i + a, d = Math.hypot(X(m, k) - x, Z(m, k) - z); if (d >= bd) continue;
    const f = straight(m.arena, x, y, z, X(m, k), Z(m, k)); if (f === null) continue; const q = floorOf(m, k, f); if (q >= 0) { bd = d; best = q; }
  }
  return best;
}
// Fills in the map a few squares at a time while bots think, so that no single search has to do it all.
function warm(m, x, y, z, n) {
  if (!m.todo) return; if (!m.todo.length) { const k = cellAt(m, x, y, z); if (k < 0) return; m.todo.push(k); m.seen[k] = 1; m.next = 0; }
  while (n-- > 0) { if (m.next >= m.todo.length) { m.todo = m.seen = null; return; } const e = edgesOf(m, m.todo[m.next++]); for (let i = 0; i < e.length; i += 3) if (!m.seen[e[i]]) { m.seen[e[i]] = 1; m.todo.push(e[i]); } }
}
const heap = [], cost = [];
const up = (k, c) => { let i = heap.length; heap.push(k); cost.push(c); while (i) { const p = (i - 1) >> 1; if (cost[p] <= c) break; heap[i] = heap[p]; cost[i] = cost[p]; i = p; } heap[i] = k; cost[i] = c; };
const take = () => { const k = heap[0], q = heap.pop(), c = cost.pop(), n = heap.length; if (n) { let i = 0; for (;;) { let s = 2 * i + 1; if (s >= n) break; if (s + 1 < n && cost[s + 1] < cost[s]) s++; if (cost[s] >= c) break; heap[i] = heap[s]; cost[i] = cost[s]; i = s; } heap[i] = q; cost[i] = c; } return k; };
export function findPath(arena, ax, ay, az, bx, bz, limit = 4000, by = null) { // by: the height, where floors lie over each other
  // -> [{ x, y, z, jump }] or null
  const m = mapOf(arena), s = cellAt(m, ax, ay, az); if (s < 0) return null;
  const run = ++m.run; heap.length = cost.length = 0; m.g[s] = 0; m.from[s] = -1; m.stamp[s] = run; up(s, 0); let end = -1;
  while (heap.length && limit-- > 0) {
    const k = take(); if (m.shut[k] === run) continue; m.shut[k] = run; if (Math.hypot(X(m, k) - bx, Z(m, k) - bz) < 0.9 && (by === null || m.floors < 2 || Math.abs(m.y[k] - by) < 1.3)) { end = k; break; }
    const e = edgesOf(m, k);
    for (let i = 0; i < e.length; i += 3) { const q = e[i], g = m.g[k] + e[i + 1]; if (m.shut[q] === run || m.stamp[q] === run && m.g[q] <= g) continue; m.stamp[q] = run; m.g[q] = g; m.from[q] = k; m.jump[q] = e[i + 2]; up(q, g + Math.hypot(X(m, q) - bx, Z(m, q) - bz)); }
  }
  if (end < 0) return null; const out = []; for (let k = end; k !== s; k = m.from[k]) out.push({ x: X(m, k), y: m.y[k], z: Z(m, k), jump: !!m.jump[k] }); return out.reverse();
}

// ---------- one bot ----------
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
const LIKES = [[0, 34, 13], [15, 80, 32], [7, 32, 16], [0, 11, 5], [4, 24, 11], [0, 48, 20], [3, 32, 15], [3, 36, 14], [3, 19, 11], [0, 15, 7]]; // from, to, favourite distance per weapon
export function createBot(id, arena, skill = 0.5, seed = 1) {
  const rnd = rng((seed * 7919 + id * 104729) | 0), s = Math.max(0, Math.min(1, skill)), input = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, sprint: false, aim: false, slide: false }, out = { input, fire: false, balloon: false, reload: false, wantWeapon: 0 };
  const REACT = 0.62 - 0.42 * s, TURN = 3.5 + 6 * s, ERR = 0.085 - 0.068 * s, SIGHT = 34 + 16 * s;
  const LATE = 0.2 - 0.1 * s, WILD = 1.6; // an instant shot needs no lead, so a computer aims at where somebody was a moment ago, and shakes more: who runs is still hard to hit
  const NOTICE = 0.42 - 0.28 * s; // seconds until the aim follows somebody who went low or got up again
  let t = 0, lookAt = 0, goalAt = 0, tgt = null, seenAt = -9, sinceSeen = 0, last = null, goal = null, path = null, step = 0, trimAt = 0, side = 1, sideAt = 0, ex = 0, ey = 0, burst = 0, rest = 0, hp = 100, hurtAt = -9, throwTill = 0, throwNext = 3 + rnd() * 5;
  let px = null, pz = 0, still = 0, sx = 0, sz = 0, stuck = 0, dodge = 0, da = 0, wasOut = false, jumpAt = 0, lost = 0, idle = 0, slideAt = 2 + rnd() * 5, wasLow = false; const map = mapOf(arena), track = new Map(), gone = new Map(), bad = new Map();
  const enemy = (a, b) => a.id !== b.id && !(a.team >= 0 && a.team === b.team && a.team !== null) && !(b.flags & WF.OUT);
  const lies = (self, c) => { const l = self.crates; if (l) return l.has ? l.has(c.id) : l.includes(c.id); return !(gone.get(c.id) > t); };
  const short = self => { for (const w in self.arms) if (Number(w) && self.arms[w].spare < WEAPONS[w].clip) return true; return false; }; // a crate of ammunition would help
  const owned = (self, w) => { if (w === 0) return true; const a = self.arms && self.arms[w]; return a ? a.clip > 0 || a.spare > 0 : !self.arms && (self.item ?? self.weapon) === w; };
  const setGoal = (self, x, z, kind, ref, y = ref?.y ?? null) => { const p = findPath(arena, self.x, self.y, self.z, x, z, 4000, y); if (!p) return false; goal = { x, y: arena.own ? y : null, z, kind, ref }; path = p; step = 0; trimAt = 0; return true; };
  function best(self, list, value) { let b = null, v = -1e9; for (const c of list) { if (bad.get(c) > t) continue; const q = value(c); if (q !== null && q > v) { v = q; b = c; } } return b; }
  function chooseGoal(self, others) {
    goalAt = t + 2.5 + rnd() * 2; const far = c => hyp(c.x - self.x, c.z - self.z), weak = self.hp < 30 + 25 * s, danger = tgt && t - seenAt < 4 ? tgt : null;
    const armed = WEAPONS.some(w => w.id && owned(self, w.id)); let c = null;
    if (weak) {
      c = best(self, arena.crates, c => (c.kind === 'health' && lies(self, c) ? 40 - far(c) + (danger ? hyp(c.x - danger.x, c.z - danger.z) * 0.6 : 0) : null));
      if (!c && danger) c = best(self, arena.covers, c => { const d = far(c); return d < 25 && !sees(arena, danger.x, danger.y + BODY.eye, danger.z, c.x, c.y + 1.1, c.z) ? 25 - d + hyp(c.x - danger.x, c.z - danger.z) * 0.5 : null; });
    }
    if (!c && (!danger || !armed)) c = best(self, arena.crates, c => { if (!lies(self, c) || c.kind === 'health' && self.hp > 60 || c.kind === 'balloon' && self.balloons >= BALLOON.carry || c.kind === 'ammo' && !short(self)) return null; const d = far(c); return d > (armed ? 22 : 45) ? null : 30 - d + (c.kind === 'ammo' ? 10 : 0) + rnd() * 6; });
    if (!c && (!danger || t - seenAt > 1)) { // go where the noise is, from cover to cover
      let e = null, d = 1e9; for (const o of others) if (enemy(self, o)) { const q = far(o) * (0.8 + rnd() * 0.5); if (q < d) { d = q; e = o; } }
      if (e) c = best(self, arena.covers, c => { const q = hyp(c.x - e.x, c.z - e.z); return 40 - Math.abs(q - 9) * 1.5 - far(c) * 0.25 + rnd() * 10; });
      if (!c) c = best(self, arena.covers, () => rnd());
    }
    if (c && !(goal && goal.ref === c && path) && !setGoal(self, c.x, c.z, c.kind || 'cover', c)) { bad.set(c, t + 20); goalAt = t + 0.3; }
  }
  const lowOf = o => { const m = track.get(o.id); return !!m && m.low; }, gunY = b => (b.flags & WF.SLIDE ? SLIDE.muzzle : 1.42); // low as this bot has noticed it
  // Direction and lead to hit a moving body with this weapon. -> yaw, pitch
  const A = { yaw: 0, pitch: 0 };
  function solve(self, o, spec, low) {
    const m = track.get(o.id), ox = self.x + Math.cos(self.yaw) * 0.28, oy = self.y + gunY(self), oz = self.z - Math.sin(self.yaw) * 0.28, g = SHOT_GRAVITY * spec.drop; let T = 0, dx = 0, dz = 0, dy = 0;
    for (let k = 0; k < 3; k++) { dx = o.x + (m ? m.vx : 0) * T * (0.4 + 0.6 * s) - ox; dz = o.z + (m ? m.vz : 0) * T * (0.4 + 0.6 * s) - oz; const d = hyp(dx, dz), v = spec.speed; T = spec.instant ? -LATE : spec.turn ? (v - Math.sqrt(Math.max(0, v * v - 2 * spec.turn * d))) / spec.turn : d / v; }
    const d = Math.max(0.1, hyp(dx, dz)), v = spec.speed; dy = o.y + low - oy; A.yaw = Math.atan2(-dx, -dz);
    const q = v * v * v * v - g * (g * d * d + 2 * dy * v * v); A.pitch = Math.abs(g) < 0.05 ? Math.atan2(dy, d) : q < 0 ? 0.75 : Math.atan((v * v - Math.sqrt(q)) / (g * d)); return d;
  }
  function mateInWay(self, others, o) { const ax = -Math.sin(input.yaw), az = -Math.cos(input.yaw), dx = o.x - self.x, dz = o.z - self.z, d = hyp(dx, dz) || 1; for (const m of others) { if (m.id === self.id || m.id === o.id || !(m.team >= 0) || m.team !== self.team || m.flags & WF.OUT) continue; const a = ((m.x - self.x) * dx + (m.z - self.z) * dz) / d; if (a > 0 && a < d && (Math.abs(((m.x - self.x) * dz - (m.z - self.z) * dx) / d) < 0.9 || Math.abs((m.x - self.x) * az - (m.z - self.z) * ax) < 0.9)) return true; } return false; }

  // Is this a moment to slide? -> chance. onWay: walking a path, not circling somebody
  function worth(self, onWay, dist, want, f) {
    const hurt = t - hurtAt < 0.8; if (!tgt) return onWay && hurt ? 0.2 + 0.6 * s : 0; if (t - seenAt > 1.2) return 0;
    const faced = tgt.yaw === undefined || Math.abs(wrap(Math.atan2(-(self.x - tgt.x), -(self.z - tgt.z)) - tgt.yaw)) < 0.45;
    if (onWay) return hurt ? 0.3 + 0.65 * s : faced && dist > 5 && dist < 42 ? 0.1 + 0.5 * s : 0; // hit on the way to cover or a crate, or crossing somebody's sight
    if ((want === 3 || want === 9) && f > 0.6 && dist > LIKES[want][2] + 4) return 0.15 + 0.6 * s; // a gun for close by: get there low
    return s > 0.6 && dist > 5 && dist < 28 && (hurt || faced) ? (hurt ? 0.5 : 0.2) * s : 0; // a sidestep, only good ones know it
  }
  const passed = (b, p) => { const x = p.x - b.x, z = p.z - b.z; return !p.jump && x * b.vx + z * b.vz < 0 && hyp(x, z) < 1.8; }; // too fast to touch every square
  function roomToSlide(self, onWay) {
    const v = hyp(self.vx, self.vz), dx = self.vx / v, dz = self.vz / v, to = Math.max(v, Math.min(SLIDE.speed, v + SLIDE.boost)), far = (to * to - SLIDE.end * SLIDE.end) / 2 / SLIDE.drag; let need = far * 0.75;
    if (onWay) { // the path must go the same way: no corner, no hurdle
      let k = step, x = self.x, z = self.z, l = 0; for (; k < path.length && l < need; k++) { const p = path[k], ax = p.x - self.x, az = p.z - self.z; if (p.jump || ax * dx + az * dz < -0.6 || Math.abs(ax * dz - az * dx) > 1) return false; l += hyp(p.x - x, p.z - z); x = p.x; z = p.z; }
      if (l < need) { if (l < 4.5) return false; need = l; } // ends at the goal
    }
    return runway(arena, self.x, self.y, self.z, dx, dz, need, far + 0.6);
  }

  function think(self, others, dt) {
    t += dt; out.fire = out.balloon = out.reload = false; input.jump = input.sprint = input.aim = input.slide = false; input.mx = input.mz = 0; input.yaw = self.yaw; input.pitch = self.pitch;
    if (self.flags & WF.OUT) { wasOut = true; return out; } const low = !!(self.flags & WF.SLIDE);
    if (px !== null && hyp(self.x - px, self.z - pz) > 6) wasOut = true; px = self.x; pz = self.z; // came back somewhere else
    warm(map, self.x, self.y, self.z, 3);
    if (wasOut) { wasOut = false; goal = path = tgt = last = null; hp = self.hp; lost = stuck = still = dodge = 0; seenAt = -9; }
    if (self.hp < hp - 0.5) { hurtAt = t; if (!tgt) lookAt = 0; } hp = self.hp ?? 100;
    for (const o of others) { let m = track.get(o.id); if (!m) track.set(o.id, m = { x: o.x, z: o.z, vx: 0, vz: 0, low: false, change: 0 }); if (m.low === !!(o.flags & WF.SLIDE)) m.change = t; else if (t - m.change >= NOTICE) m.low = !m.low; if (dt > 0) { const a = Math.min(1, dt * 8), vx = (o.x - m.x) / dt, vz = (o.z - m.z) / dt; if (vx * vx + vz * vz < 400) { m.vx += (vx - m.vx) * a; m.vz += (vz - m.vz) * a; } m.x = o.x; m.z = o.z; } }
    if (!self.crates) for (const c of arena.crates) if (hyp(c.x - self.x, c.z - self.z) < 1.3 && !(gone.get(c.id) > t)) gone.set(c.id, t + CRATES[c.kind].everyMs / 1000);
    // ---- eyes
    if (t >= lookAt) {
      lookAt = t + 0.12 + rnd() * 0.08; let b = null, bv = 1e9; const eyes = self.y + (low ? SLIDE.eye : BODY.eye);
      for (const o of others) {
        if (!enemy(self, o)) continue; const d = hyp(o.x - self.x, o.z - self.z); if (d > SIGHT) continue;
        const a = Math.abs(wrap(Math.atan2(-(o.x - self.x), -(o.z - self.z)) - self.yaw)); if (a > 1.25 && d > 7 && t - hurtAt > 1.2 && !(tgt && tgt.id === o.id)) continue;
        const v = d + (o.flags & WF.SAFE ? 25 : 0) + (o.hp ?? 100) * 0.05 - (tgt && tgt.id === o.id ? 7 : 0); if (v < bv && (sees(arena, self.x, eyes, self.z, o.x, o.y + 0.63 * tallOf(o.flags), o.z) || sees(arena, self.x, eyes, self.z, o.x, o.y + 0.91 * tallOf(o.flags), o.z))) { bv = v; b = o; }
      }
      if (b) { if (!tgt || tgt.id !== b.id || t - seenAt > 1.5) sinceSeen = t; tgt = b; seenAt = t; last = { x: b.x, y: b.y, z: b.z }; } else if (tgt && t - seenAt > 3.5) tgt = null;
      ex += (rnd() * 2 - 1 - ex) * 0.35; ey += (rnd() * 2 - 1 - ey) * 0.35;
    }
    if (tgt) { let live = null; for (const o of others) if (o.id === tgt.id) live = o; if (!live || live.flags & WF.OUT) { tgt = null; goalAt = 0; } else if (t - seenAt < 0.3) { tgt = live; last.x = live.x; last.y = live.y; last.z = live.z; } }
    const see = tgt && t - seenAt < 0.3, dist = tgt ? hyp(tgt.x - self.x, tgt.z - self.z) : 99;
    // ---- hands
    let w = self.item ?? self.weapon ?? 0; if (!WEAPONS[w]) w = 0;
    let want = 0, wv = -1; for (let k = 0; k < WEAPONS.length; k++) if (owned(self, k)) { const L = LIKES[k], D = tgt ? dist : 15, a = self.arms && self.arms[k], v = (D >= L[0] && D <= L[1] ? 10 : 2) + (k ? 3 : 0) - Math.abs(D - L[2]) * 0.15 + (k === w ? 1.5 : 0) - (a && a.clip < 1 ? 4 : 0); if (v > wv) { wv = v; want = k; } }
    out.wantWeapon = want; const arm = self.arms && self.arms[w]; if (arm && !arm.reload && (arm.clip < 1 || !tgt && arm.clip < WEAPONS[w].clip * 0.5 && arm.spare > 0)) out.reload = true;
    // ---- where to go
    const hiding = goal && (goal.kind === 'health' || goal.kind === 'cover') && self.hp < 30 + 25 * s;
    if (path && goal && hyp(goal.x - self.x, goal.z - self.z) < 0.9 && !(Math.abs((goal.y ?? self.y) - self.y) > 1.5)) { path = null; if (goal.kind === 'cover') goalAt = Math.max(goalAt, t + (self.hp < 50 ? 2.5 : rnd() * 1.2)); else goalAt = t + 0.25; goal = { ...goal, kind: 'done' }; }
    if (t >= goalAt || !path && !see && t > goalAt - 2 && !(goal && goal.kind === 'done')) {
      chooseGoal(self, others); if (path || see) lost = 0; else if (++lost > 2) { lost = -1; bad.clear(); dodge = goalAt = t + 0.7 + rnd() * 0.9; da = rnd() * Math.PI * 2; } // no way from here (on top of something, or squeezed in): walk and hop off it
    }
    let gx = 0, gz = 0, go = false, hop = false, onWay = false, close = 0;
    if (wasLow && !low && path && path[step] && straight(arena, self.x, self.y, self.z, path[step].x, path[step].z) === null && !(goal && setGoal(self, goal.x, goal.z, goal.kind, goal.ref, goal.y))) { path = null; goalAt = 0; } wasLow = low; // slid past a corner: look for the way again
    if (t < dodge) { gx = Math.cos(da); gz = Math.sin(da); go = true; if (lost < 0) hop = self.ground; }
    else if (path && !(see && !hiding && goal.kind === 'cover' && dist < LIKES[want][1])) {
      onWay = true;
      if (t >= trimAt && self.ground) { trimAt = t + 0.25; for (let k = Math.min(path.length - 1, step + 7); k > step; k--) { let j = false; for (let q = step; q <= k; q++) j ||= path[q].jump; if (!j && straight(arena, self.x, self.y, self.z, path[k].x, path[k].z) !== null) { step = k; break; } } }
      while (step < path.length && (hyp(path[step].x - self.x, path[step].z - self.z) < (path[step + 1]?.jump ? 0.25 : 0.5) && self.ground || low && passed(self, path[step]))) step++;
      if (step >= path.length) { path = null; onWay = false; } else { const p = path[step]; gx = p.x - self.x; gz = p.z - self.z; go = true; hop = p.jump && self.ground && hyp(gx, gz) > 1; if (hyp(gx, gz) > 11) { path = null; goalAt = 0; onWay = false; } }
    } else if (low) { gx = self.vx; gz = self.vz; go = true; // let it run
    } else if (see) { // fight: keep the favourite distance, move sideways
      const dx = (tgt.x - self.x) / (dist || 1), dz = (tgt.z - self.z) / (dist || 1), f = Math.max(-1, Math.min(1, (dist - LIKES[want][2]) / 5)); close = f; if (t >= sideAt) { sideAt = t + 0.5 + rnd() * 1.3; side = rnd() < 0.5 ? -1 : 1; if (rnd() < 0.12 + 0.2 * s) jumpAt = t; }
      for (let k = 0; k < 2; k++) { gx = dx * f - dz * side; gz = dz * f + dx * side; const l = hyp(gx, gz) || 1; if (straight(arena, self.x, self.y, self.z, self.x + gx / l * 1.3, self.z + gz / l * 1.3) !== null) { go = true; break; } side = -side; }
      if (jumpAt === t) hop = true;
    }
    // ---- stuck?
    if (go) { still += dt; if (still > 0.7) { if (hyp(self.x - sx, self.z - sz) < 0.4) { stuck++; hop = true; dodge = t + 0.35 + rnd() * 0.4; da = rnd() * Math.PI * 2; path = null; goalAt = dodge; if (stuck > 2 && goal && goal.ref) { bad.set(goal.ref, t + 15); goal = null; stuck = 0; } } else stuck = 0; still = 0; sx = self.x; sz = self.z; } } else { still = 0; sx = self.x; sz = self.z; }
    // ---- aim
    let yaw = self.yaw, pitch = 0, ready = false; const throwing = t < throwTill, spec = throwing ? BALLOON : shotSpec(w);
    if (tgt && (see || t - seenAt < 1.2)) {
      if (see && !throwing && self.balloons > 0 && t > throwNext && dist > 6 && dist < 17 && t - sinceSeen > REACT) { throwTill = t + 0.7; throwNext = t + 5 + rnd() * 6; }
      solve(self, see ? tgt : { ...tgt, ...last }, spec, spec.splash > 2 ? 0.45 : lowOf(tgt) ? 0.55 + 0.25 * s * (spec.head > 1.3 ? 1 : 0) : 1.05 + 0.4 * s * (spec.head > 1.3 ? 1 : 0)); yaw = A.yaw; pitch = A.pitch;
      const calm = ERR * (spec.instant ? WILD : 1.15) * (1 + 1.2 * Math.exp(-(t - sinceSeen) * 1.6)) * (t - hurtAt < 0.4 ? 1.4 : 1), dYaw = Math.abs(wrap(yaw - self.yaw)), dPitch = Math.abs(pitch - self.pitch), slack = Math.max(0.05, 0.5 / dist) + calm;
      yaw += ex * calm; pitch += ey * calm * 0.6; ready = see && dYaw < slack && dPitch < slack && t - sinceSeen > REACT;
    } else if (go) yaw = Math.atan2(-gx, -gz); else yaw = self.yaw + Math.sin(t * 0.9 + id) * dt * 1.2;
    const turn = TURN * dt * (tgt ? 1 : 0.8), dy = wrap(yaw - self.yaw), dp = pitch - self.pitch; input.yaw = wrap(self.yaw + Math.max(-turn, Math.min(turn, dy * Math.min(1, dt * 16)))); input.pitch = self.pitch + Math.max(-turn, Math.min(turn, dp * Math.min(1, dt * 16)));
    if (ready) {
      const cy = Math.cos(self.yaw), sy = Math.sin(self.yaw), clear = sees(arena, self.x + cy * 0.28 - sy * 0.26, self.y + gunY(self), self.z - sy * 0.28 - cy * 0.26, tgt.x, tgt.y + 0.69 * tallOf(tgt.flags), tgt.z) && !mateInWay(self, others, tgt), safe = !(tgt.flags & WF.SAFE), near = spec.splash ? dist > spec.splash + 0.6 : true;
      if (clear && safe && near) {
        if (throwing) { out.balloon = true; throwTill = 0; }
        else if (w === want && dist < Math.min(LIKES[w][1] * 1.15, (spec.turn ? spec.speed * spec.speed / spec.turn / 2 : spec.speed * spec.life) * 0.9)) { if (!spec.auto) out.fire = true; else { if (t > rest) { burst = t + 0.5 + rnd() * (0.5 + s); rest = burst + 0.15 + rnd() * 0.5 * (1.3 - s); } out.fire = t < burst; } }
      }
    }
    // sees somebody but a tree or an edge is in the way of the shot: do not stand there, walk up to them
    if (see && !throwing && !out.fire && !out.balloon && t >= rest && !(arm && arm.reload) && !hiding && t >= dodge && !(goal?.kind === 'hunt' && path)) { if ((idle += dt) > 1.1) { idle = 0; goalAt = t + 2.5; if (!setGoal(self, tgt.x, tgt.z, 'hunt', undefined, tgt.y)) { dodge = goalAt = t + 0.6 + rnd() * 0.6; da = rnd() * Math.PI * 2; } } } else idle = 0;
    // ---- feet
    if (go) {
      const l = hyp(gx, gz) || 1; gx /= l; gz /= l; const c = Math.cos(input.yaw), q = Math.sin(input.yaw); input.mz = -q * gx - c * gz; input.mx = c * gx - q * gz; const slow = path && step === path.length - 1 && !hop ? Math.min(1, l / 0.5) : 1; input.mx *= slow; input.mz *= slow;
      input.jump = hop; input.sprint = !out.fire && input.mz > 0.7 && (!see || hiding) && (l > 2 || hop || path && path.length - step > 3); input.aim = w === 1 && see && dist > 20 && !hop && !hiding;
      if (path && path[step] && path[step].jump && !see && Math.abs(wrap(Math.atan2(-gx, -gz) - self.yaw)) > 0.5) input.jump = false; // face the hurdle first
      if (t >= slideAt && !input.jump && t >= dodge && input.mz > -0.1 && canSlide(self)) { // one press, and only while already running that way
        const v = hyp(self.vx, self.vz), p = v > 5.5 && (self.vx * gx + self.vz * gz) / v > 0.93 ? worth(self, onWay, dist, want, close) : 0;
        if (p) { slideAt = t + 0.2 + rnd() * 0.15; if (rnd() < p && roomToSlide(self, onWay)) { input.slide = true; slideAt = t + (4 + rnd() * 5) * (2.2 - 1.5 * s); } }
      }
    }
    return out;
  }
  return { id, think, get goal() { return goal; } };
}

// What a computer player buys next with this money: the first time something it can pay, later the weapon it has its eye on. -> weapon id or -1
export function botBuys(money, own, plan) {
  if (plan.want === undefined || own.includes(plan.want)) { const l = WEAPONS.map(w => w.id).filter(w => w && !own.includes(w)), can = l.filter(w => SHOP.price[w] <= money), from = !own.length && can.length ? can : l; plan.want = from.length ? from[Math.floor(plan.rnd() * from.length)] : -1; }
  if (plan.want < 0) return -1; return money >= SHOP.price[plan.want] ? plan.want : -1;
}
