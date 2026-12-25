// Computer players of the paint mode. A bot only decides; whoever runs the match moves the walker and makes the shots.
// think(self, others, dt, now, grid, extra) -> { input: { mx, mz, yaw, pitch, jump, dive }, fire, fling, charge, bomb, special, leap }; the object is reused, read it before the next think.
//   fire: sprayer / blaster = the trigger is held. charger = the moment it lets go, charge (0..1) is what it has gathered, also while it still holds. roller = held (rolls while walking); fling = this is a press that throws a fan.
//   leap: id of a team mate or null. now in ms.
import { BODY, WEAPONS, BOMB, PF } from './config.js';
import { topAt } from './map.js';
import { floorUnder, rayHit, sees, rng } from './sim.js';
const { min, max, abs, sqrt, floor, sin, cos, atan2, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = (a, b) => sqrt(a * a + b * b), wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
const WALK = 0, DROP = 1, CLIMB = 2, HOP = 3, THROUGH = 4, HAND = 1.22, D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

// ---------- the graph: one node per square metre of every floor one can stand on ----------
const graphs = new WeakMap();
export function graphOf(map) {
  let G = graphs.get(map); if (G) return G;
  const x0 = map.box.x0, z0 = map.box.z0, W = map.box.x1 - x0, D = map.box.z1 - z0, cols = Array.from({ length: W * D }, () => []), nodes = [], solid = map.solids.filter(s => s.kind !== 'gate');
  const blocked = (x, y, z, g) => solid.some(s => { if (s.kind === 'grate' || s.y0 >= y + 1.6 || s === g) return false; const cx = clamp(x, s.x0, s.x1), cz = clamp(z, s.z0, s.z1); return hyp(x - cx, z - cz) < 0.4 && topAt(s, cx, cz) > y + BODY.step; });
  for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = x0 + i + 0.5, z = z0 + j + 0.5; for (const s of solid) {
    if (x <= s.x0 || x >= s.x1 || z <= s.z0 || z >= s.z1 || s.kind === 'back' || s.kind === 'rail' || s.kind === 'wall' || s.kind === 'tower') continue; const y = topAt(s, x, z); if (y < map.water + 0.5 || blocked(x, y, z, s) || solid.some(q => q !== s && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && y > q.y0 - 0.5 && y < topAt(q, x, z) + 1e-6 && (q.kind !== 'grate' || abs(topAt(q, x, z) - y) < 0.2))) continue;
    const gate = map.solids.find(q => q.kind === 'gate' && x > q.x0 - 0.4 && x < q.x1 + 0.4 && z > q.z0 - 0.4 && z < q.z1 + 0.4), n = { id: nodes.length, x, y, z, s, gate: gate ? gate.team : -1, high: s.kind === 'crate' || s.kind === 'container' || s.kind === 'block' && s.y1 > 3 ? 0.3 : 1, e: [] }; if (!cols[j * W + i].some(k => abs(nodes[k].y - y) < 0.05)) { cols[j * W + i].push(n.id); nodes.push(n); }
  } }
  G = { map, W, D, x0, z0, cols, nodes, n: nodes.length }; const col = (x, z) => { const i = floor(x - x0), j = floor(z - z0); return i < 0 || j < 0 || i >= W || j >= D ? [] : cols[j * W + i]; };
  for (const a of nodes) { const flat = [];
    D8.forEach(([dx, dz], d) => { for (const q of col(a.x + dx, a.z + dz)) { const b = nodes[q], h = b.y - a.y; if (abs(h) <= BODY.step) { if (d < 4) { flat[d] = 1; a.e.push(q, WALK); } else if (flat[dx > 0 ? 0 : 1] && flat[dz > 0 ? 2 : 3]) a.e.push(q, WALK); } else if (d < 4 && h < 0 && h > -5) a.e.push(q, DROP); else if (d < 4 && h > 0 && h < 1.2) a.e.push(q, HOP); else if (d < 4 && h > 0 && h < 4.6 && b.s.paint) a.e.push(q, CLIMB); } });
    if (a.s.kind === 'grate') for (const q of col(a.x, a.z)) if (nodes[q].y < a.y - 1) a.e.push(q, THROUGH);
  }
  G.dist = new Float32Array(G.n); G.from = new Int32Array(G.n); G.way = new Uint8Array(G.n); G.mine = new Uint8Array(G.n); G.shut = new Uint8Array(G.n); G.cell = null;
  G.zoneOf = Int32Array.from(nodes, a => floor((a.z - z0) / 6) * 16 + floor((a.x - x0) / 6)); graphs.set(map, G); return G;
}
const nodeAt = (G, x, y, z, up = 0.6, down = 9) => { const i = floor(x - G.x0), j = floor(z - G.z0); if (i < 0 || j < 0 || i >= G.W || j >= G.D) return -1; let b = -1, by = -99; for (const k of G.cols[j * G.W + i]) { const q = G.nodes[k].y; if (q <= y + up && q >= y - down && q > by) { by = q; b = k; } } return b; };
function nearNode(G, x, y, z) { let b = nodeAt(G, x, y, z); if (b >= 0) return b; let bd = 99; for (let r = 1; r < 4 && b < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = nodeAt(G, x + i, y, z + j); if (k >= 0) { const d = hyp(G.nodes[k].x - x, G.nodes[k].z - z); if (d < bd) { bd = d; b = k; } } } return b; }
// Four cells of the painted sheet stand for each square metre
function cellsOf(G, grid) {
  if (G.cell) return G.cell; const c = new Int32Array(G.n * 4).fill(-1); const floors = grid.patches.filter(p => p.type === 'floor');
  for (const a of G.nodes) { const p = floors.find(p => p.solid === a.s.id); if (!p) continue; for (let k = 0; k < 4; k++) { const x = a.x + (k & 1 ? 0.25 : -0.25), z = a.z + (k & 2 ? 0.25 : -0.25), y = topAt(a.s, x, z), e = [x - p.o[0], y - p.o[1], z - p.o[2]], u = floor((e[0] * p.u[0] + e[1] * p.u[1] + e[2] * p.u[2]) * 4), v = floor((e[0] * p.v[0] + e[1] * p.v[1] + e[2] * p.v[2]) * 4), i = (p.sy + clamp(v, 0, p.h - 1)) * grid.width + p.sx + clamp(u, 0, p.w - 1); if (grid.mask[i] === 2) c[a.id * 4 + k] = i; } }
  return (G.cell = c);
}
const heap = new Int32Array(40000), keys = new Float32Array(40000); let size = 0;
const push = (k, c) => { let i = size++; while (i) { const p = (i - 1) >> 1; if (keys[p] <= c) break; heap[i] = heap[p]; keys[i] = keys[p]; i = p; } heap[i] = k; keys[i] = c; };
const pop = () => { const k = heap[0], q = heap[--size], c = keys[size]; let i = 0; for (;;) { let s = 2 * i + 1; if (s >= size) break; if (s + 1 < size && keys[s + 1] < keys[s]) s++; if (keys[s] >= c) break; heap[i] = heap[s]; keys[i] = keys[s]; i = s; } heap[i] = q; keys[i] = c; return k; };
// Seconds from one node to all others, for this team on this sheet. ours: how many of a node's four cells are ours.
function spread(G, grid, start, team, bad, now) {
  const { dist, from, way, mine, shut, nodes } = G, cell = cellsOf(G, grid), cells = grid.cells, me = team + 1; dist.fill(1e9); shut.fill(0);
  for (let k = 0; k < G.n; k++) { let m = 0, f = 0, t = 0; for (let q = k * 4; q < k * 4 + 4; q++) if (cell[q] >= 0) { t++; const c = cells[cell[q]]; if (c === me) m++; else if (c) f++; } mine[k] = !t ? 9 : m > 2 || m === t ? 2 : f > 1 ? 1 : 0; } // 9 takes no paint, 2 ours, 1 theirs, 0 bare
  size = 0; dist[start] = 0; from[start] = -1; push(start, 0);
  while (size) {
    const k = pop(); if (shut[k]) continue; shut[k] = 1; const a = nodes[k], e = a.e, d0 = dist[k];
    for (let i = 0; i < e.length; i += 2) {
      const q = e[i], w = e[i + 1], b = nodes[q]; if (shut[q] || b.gate >= 0 && b.gate !== team || w > DROP && bad.size && (bad.get(k * 8192 + q) || 0) > now) continue;
      const m = mine[q], l = (a.x !== b.x && a.z !== b.z ? 1.414 : 1) * (b.s.kind === 'grate' ? 0.05 : m === 2 ? 0.1 : m === 1 ? 0.3 : 0.17) + (w === DROP ? 0.35 : w === CLIMB ? 1.6 + 0.5 * (b.y - a.y) : w === HOP ? 0.7 : w === THROUGH ? 0.4 : 0), d = d0 + l;
      if (d < dist[q] && size < 39999) { dist[q] = d; from[q] = k; way[q] = w; push(q, d); }
    }
  }
}
const teams = new WeakMap(), goalsOf = grid => { let m = teams.get(grid); if (!m) teams.set(grid, m = new Map()); return m; }; // who goes where, so that friends spread out
const want = new Float32Array(16 * 16), reach = new Float32Array(16 * 16); // zones of 6 m

const LIKES = [[2, 12, 7.5], [0, 3.6, 1.5], [6, 30, 17], [4, 11, 8], [0, 3.8, 1.8], [2, 7.6, 5.2]], REACH = [11.5, 6, 24, 10, 6, 7.5];
export function createBot(id, map, skill = 0.5, seed = 1, taken = []) { // taken: weapons its team already has, so that a team is a mix
  const G = graphOf(map), rnd = rng(seed + id * 101), s = clamp(skill, 0, 1), rack = [0, 1, 5, 3, 2, 4, 0, 1, 5, 3].filter((w, _, all) => !taken.includes(w) || all.every(q => taken.includes(q))), weapon = rack[floor(rnd() * rack.length)], W = WEAPONS[weapon], REACT = 0.55 - 0.33 * s, ERR = 0.02 + 0.13 * (1 - s), TURN = 4.5 + 6.5 * s;
  const input = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, dive: false, full: true }, out = { input, fire: false, fling: false, charge: 0, bomb: false, special: false, leap: null }, bad = new Map();
  let path = null, step = 0, goal = -1, goalTill = 0, t = 0, lane = floor(rnd() * 3) - 1, laneTill = 20 + rnd() * 25, thinkAt = 0, tgt = null, seenAt = -9, since = 0, side = 1, sideAt = 0, ex = 0, ey = 0;
  let refill = false, flee = 0, spot = -1, spotTill = 0, spotTry = 0, held = 0, wait = 0, bombAt = 6 + rnd() * 8, throwing = 0, still = 0, sx = 0, sz = 0, stuck = 0, dodge = 0, da = 0, leapTry = true, climbT = 0, lx = 0, lz = 0, flingAt = 0, chooseAt = 0, restAt = 0, lookAt = 0, lost = 0, leapTill = 0, yv = 0, pv = 0, puddle = false, plan = null, wasZ = null, ax = 0, ay = 0, az = 0, anchorAt = 0, cramped = false, windAt = 0, moveOn = 0, mire = 0, mending = false, mired = 0, mx = 0, mz = 0;
  const need = (grid, k, team) => { const c = G.cell; let n = 0; for (let q = k * 4; q < k * 4 + 4; q++) if (c[q] >= 0 && grid.cells[c[q]] !== team + 1) n++; return n * G.nodes[k].high; };
  const needAround = (grid, x, y, z, team) => { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = nodeAt(G, x + i, y, z + j, 0.6, 1); if (k >= 0) n += need(grid, k, team); } return n; };
  const ours = (grid, k, team) => k >= 0 && G.cell[k * 4] >= 0 && need(grid, k, team) < 2 * G.nodes[k].high;

  function route(k) { path = []; for (let q = k; q >= 0; q = G.from[q]) path.push({ n: q, w: G.from[q] < 0 ? WALK : G.way[q], x: G.nodes[q].x, y: G.nodes[q].y, z: G.nodes[q].z }); path.reverse(); step = path.length > 1 ? 1 : 0; goal = k; }
  function choose(self, grid, others, only) { // only 'paint': the nearest own paint to dive in
    const start = nearNode(G, self.x, self.y, self.z), team = self.team; if (start < 0) { path = null; goalTill = t + 0.3; return; } cellsOf(G, grid); spread(G, grid, start, team, bad, t); goalTill = t + 9;
    if (only) { let b = -1, bv = (self.ink ?? 100) < WEAPONS[weapon].ink * 1.5 + 2 ? 14 : 5; /* with nothing left to make a puddle, any way is worth it */ for (let k = 0; k < G.n; k++) if (G.mine[k] === 2 && G.dist[k] < bv) { const a = G.nodes[k]; let v = G.dist[k]; if (tgt) v -= min(12, hyp(a.x - tgt.x, a.z - tgt.z)) * 0.25; if (v < bv) { bv = v; b = k; } } if (b >= 0) route(b); else path = null; goalTill = t + 1.2; return; }
    want.fill(0); reach.fill(1e9); const Z = G.zoneOf; for (let k = 0; k < G.n; k++) { const d = G.dist[k]; if (d > 1e8) continue; const m = G.mine[k], z = Z[k]; if (m < 2) want[z] += (m === 1 ? 1.25 : 1) * G.nodes[k].high; if (d < reach[z]) reach[z] = d; }
    const reg = goalsOf(grid), sg = team ? -1 : 1; let bz = -1, bv = 0; if (t > laneTill) { lane = floor(rnd() * 3) - 1; laneTill = t + 20 + rnd() * 25; }
    for (let z = 0; z < 256; z++) {
      if (want[z] < 1.5) continue; const cx = G.x0 + (z & 15) * 6 + 3, cz = G.z0 + (z >> 4) * 6 + 3, l = clamp(Math.round(cx * sg / 14), -1, 1); let v = want[z] / (reach[z] + 2.8) * (abs(cz) < 13 ? 1.35 : 1) * (l === lane ? 1.3 : 1) * (0.85 + rnd() * 0.3); if (cz * sg < -30) v *= 0.8;
      for (const [q, g] of reg) if (q !== id && g.team === team && g.till > t) { const d = max(abs((g.zone & 15) - (z & 15)), abs((g.zone >> 4) - (z >> 4))); v *= d === 0 ? 0.25 : d === 1 ? 0.65 : 1; } if (v > bv) { bv = v; bz = z; }
    }
    if (bz < 0) { path = null; goalTill = t + 1; return; } reg.set(id, { team, zone: bz, till: t + 8 }); let b = -1; bv = -1e9;
    for (let k = 0; k < G.n; k++) if (Z[k] === bz && G.dist[k] < 1e8 && G.mine[k] < 2) { const a = G.nodes[k], v = needAround(grid, a.x, a.y, a.z, team) - G.dist[k] * 5 + rnd() * 6 - (hyp(a.x - self.x, a.z - self.z) < 3 ? 40 : 0); if (v > bv) { bv = v; b = k; } } if (b >= 0) route(b); else { path = null; goalTill = t + 0.4; }
  }
  const line = (x0, y, z0, x1, z1, end = null) => { const l = hyp(x1 - x0, z1 - z0), n = Math.ceil(l * 2); for (let k = 1; k <= n; k++) { const q = nodeAt(G, x0 + (x1 - x0) * k / n, y, z0 + (z1 - z0) * k / n, 0.4, 0.6); if (q < 0) return false; y = G.nodes[q].y; } return end === null || abs(y - end) < 0.5; }; // can one simply walk there?
  const open = (self, a) => { for (let k = 0; k < 9; k++) { const b = a + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * PI / 4; if (line(self.x, self.y, self.z, self.x - sin(b) * 2, self.z - cos(b) * 2)) return b; } return a; }; // the way nearest to a with two free metres ahead
  // A place on the floor worth a shot
  function pickSpot(self, grid, dir) {
    const R0 = REACH[weapon]; let b = -1, bv = 5; for (let k = 0; k < 14; k++) {
      const a = dir + (rnd() - 0.5) * 2.4, d = (weapon === 2 ? 6 : 2.5) + rnd() * (R0 - (weapon === 2 ? 6 : 2.5)), x = self.x - sin(a) * d, z = self.z - cos(a) * d, q = nodeAt(G, x, self.y, z, 2.8); if (q < 0) continue; const o = G.nodes[q]; if (o.y > self.y + 1 && d < 4) continue;
      const v = needAround(grid, o.x, o.y, o.z, self.team) * (1 - abs(wrap(a - dir)) * 0.22) * (1 - min(1.6, abs(wrap(a - self.yaw))) * 0.42) - (weapon === 2 ? 0 : d * 0.35); if (v > bv && sees(map, self, o, HAND, 0.15)) { bv = v; b = q; }
    } return b;
  }
  function rollLine(self, grid, dir) { let bx = 0, bz = 0, bv = 0.42; for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI + rnd() * 0.3, d = 3.5 + rnd() * 5.5, x = self.x - sin(a) * d, z = self.z - cos(a) * d; let n = 0, c = 0; for (let q = 1.2; q <= d; q += 1) { const e = nodeAt(G, self.x - sin(a) * q, self.y, self.z - cos(a) * q, 0.9, 1.2); if (e >= 0) n += need(grid, e, self.team); c += 4; } const v = n / c * (1 - 0.09 * abs(wrap(a - dir))) + d * 0.012; if (v > bv && line(self.x, self.y, self.z, x, z)) { bv = v; bx = x; bz = z; } } return bv > 0.42 ? { x: bx, z: bz, till: t + 1.8 } : null; }
  // Never off the edge: turns the way aside, or stops, when there is only the river ahead
  function careful(self, gx, gz) {
    const v = hyp(self.vx, self.vz), y = self.y + 0.5, ok = (x, z) => { for (const d of [0.6, 0.7 + v * 0.13, 0.8 + v * 0.26]) { const f = floorUnder(map, self.x + x * d, y, self.z + z * d, !input.dive); if (f === null || f < map.water) return false; } return true; };
    for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5]) { const c = cos(a), q = sin(a), x = gx * c - gz * q, z = gx * q + gz * c; if (ok(x, z)) { lx = x; lz = z; return true; } } lx = lz = 0; return false;
  }

  function think(self, others, dt, now, grid, extra) {
    t = now / 1000; out.fire = out.fling = out.bomb = out.special = input.jump = input.dive = false; out.leap = null; if (!refill) cramped = false; cellsOf(G, grid); const team = self.team, ink = self.ink ?? 100, hp = self.hp ?? 100, fresh = wasZ !== null && hyp(self.x - wasZ.x, self.z - wasZ.z) > 6; // came back, or leapt
    if (fresh || !wasZ) { path = null; tgt = null; refill = false; held = 0; plan = null; leapTry = true; stuck = 0; climbT = 0; throwing = windAt = 0; goalTill = chooseAt = 0; } wasZ = wasZ || {}; wasZ.x = self.x; wasZ.z = self.z;
    // ---- eyes
    if (t >= thinkAt || t < thinkAt - 1) {
      thinkAt = t + 0.12 + rnd() * 0.05; let b = null, bv = 26; for (const o of others) { if (o.team === team || o.hidden || o.out || o.flags & PF.OUT || o.safe) continue; const d = hyp(o.x - self.x, o.z - self.z), v = d - (tgt && tgt.id === o.id ? 4 : 0) - (o.hp < 60 ? 2 : 0); if (v >= bv || d > 6 && abs(wrap(atan2(-(o.x - self.x), -(o.z - self.z)) - self.yaw)) > 1.9) continue; if (sees(map, self, o, BODY.eye, o.dive ? 0.3 : 1.2)) { bv = v; b = o; } }
      if (b) { if (!tgt || tgt.id !== b.id) since = t; tgt = b; seenAt = t; } else if (tgt && t - seenAt > 1) tgt = null; ex += (rnd() * 2 - 1 - ex) * 0.4; ey += (rnd() * 2 - 1 - ey) * 0.4;
    }
    if (tgt) { let live = null; for (const o of others) if (o.id === tgt.id) live = o; if (!live || live.out || live.hidden) tgt = null; else tgt = live; }
    const here = nodeAt(G, self.x, self.y, self.z), dist = tgt ? hyp(tgt.x - self.x, tgt.z - self.z) : 99, fight = tgt && t - seenAt < 0.35 && dist < LIKES[weapon][1] + (W.kind === 'roll' ? 5 : 2) && abs(tgt.y - self.y) < 5;
    const costInk = W.kind === 'charge' ? 14 : W.ink; if (!refill && ink < costInk + 6 + (fight ? 0 : 8)) { refill = true; path = null; goalTill = chooseAt = 0; } if (refill && ink > (fight ? 45 : cramped ? 38 : tgt ? 60 : 82)) { refill = false; goalTill = 0; }
    if (hp < 45 && fight && t > flee + 3 && rnd() < 0.5 + s * 0.4) { flee = t + 1.6; mending = false; path = null; goalTill = chooseAt = 0; } else if (hp < 65 && !fight && !self.foe && self.ground && !(path && path[step]?.w > DROP) && t > flee + 2 && t - seenAt > 0.8) { flee = t + 2; mending = true; path = null; goalTill = chooseAt = 0; } /* hurt and alone: a second in the own paint heals */ if (mending && t < flee && hp > 95) { flee = t; goalTill = 0; } const away = t < flee, hide = refill || away;
    // back on the deck: jump to a friend far ahead
    if (leapTry && self.ground && t > 15) { leapTry = false; if (G.nodes[here]?.gate === team && rnd() < 0.4) leapTill = t + 3.5; }
    if (t < leapTill) { let b = null, bd = 26; if (G.nodes[here]?.gate !== team) leapTill = 0; else for (const o of others) if (o.team === team && !o.out && !(o.flags & (PF.OUT | PF.BUSY | PF.AIR))) { const d = abs(o.z - self.z); if (d > bd && !others.some(q => q.team !== team && !q.out && !q.hidden && hyp(q.x - o.x, q.z - o.z) < 8)) { bd = d; b = o; } } if (b) { out.leap = b.id; input.yaw = self.yaw; input.pitch = 0; input.mx = input.mz = 0; return out; } leapTill = 0; }
    // ---- where to
    if (self.ground && !self.climb && t >= chooseAt && (t >= goalTill || !path && t > goalTill - 8 && !plan)) { chooseAt = t + 0.3; plan = null; if (hide) { if (!(self.own && !away)) choose(self, grid, others, 'paint'); else { path = null; goalTill = t + 0.4; } } else choose(self, grid, others); }
    let gx = 0, gz = 0, go = false, dive = false, climbing = false, wall = null; const roller = W.kind === 'roll';
    if (roller && !hide && !fight && plan && (t > plan.till || hyp(plan.x - self.x, plan.z - self.z) < 0.7)) plan = null;
    if (roller && !hide && !fight && !plan && self.ground && t >= spotTry && (!path || path.length - step < 7 || need(grid, max(0, here), team) > 1)) { spotTry = t + 0.25; plan = rollLine(self, grid, self.yaw); if (plan) { path = null; goalTill = t + 6; } else if (!path) goalTill = 0; }
    if (extra?.bombs) for (const b of extra.bombs) { if (b.team === team || b.at < now || b.at - now > 1100 || (b.id * 37 % 101) / 101 > 0.45 + 0.5 * s) continue; const bx = self.x - b.x, bz = self.z - b.z, d = hyp(bx, bz); if (d < BOMB.kill + 1.4 && abs(b.y - self.y) < 3) { dodge = t + 0.15; da = d > 0.2 ? atan2(bz, bx) : rnd() * 6; } } // away from a bomb that is about to go off
    if (t < dodge) { gx = cos(da); gz = sin(da); go = true; }
    else if (plan && !fight && !hide) { gx = plan.x - self.x; gz = plan.z - self.z; go = true; }
    else if (fight && !away && !(refill && self.own) && !(path && path[step]?.w === CLIMB && self.climb)) { // keep the favourite distance, move sideways
      const dx = (tgt.x - self.x) / (dist || 1), dz = (tgt.z - self.z) / (dist || 1), f = clamp((dist - LIKES[weapon][2]) / 3, -1, 1); if (t >= sideAt) { sideAt = t + 0.4 + rnd() * 1.1; side = -side; if (rnd() < 0.1 + 0.15 * s && self.ground) input.jump = true; } const k = weapon === 1 ? 0.25 : weapon === 4 ? 0.6 : 0.9; gx = dx * f - dz * side * k; gz = dz * f + dx * side * k; go = true; path = null; goalTill = min(goalTill, t + 0.2);
    } else if (hide && self.own && !path && self.ground) { // while filling up: keep swimming inside the own paint, away from whoever is in sight
      if (t >= sideAt) { sideAt = t + 0.5 + rnd() * 0.8; side = -side; } const far = tgt ? dist || 1 : 1, dx = tgt ? (tgt.x - self.x) / far : -sin(self.yaw) * 0.6, dz = tgt ? (tgt.z - self.z) / far : -cos(self.yaw) * 0.6; for (const k of [side, -side]) { const x = -dz * k - dx * 0.4, z = dx * k - dz * 0.4; if (ours(grid, nodeAt(G, self.x + x * 1.3, self.y, self.z + z * 1.3), team)) { gx = x; gz = z; go = true; break; } } cramped = !go; // a puddle too small to swim in: half a tank is enough
    } else if (path) {
      if (self.ground || self.climb) while (step < path.length) { const p = path[step], nx = path[step + 1]; if (hyp(p.x - self.x, p.z - self.z) < (nx && nx.w > DROP ? 0.3 : 0.6) && abs(p.y - self.y) < 0.6) step++; else break; }
      if (step >= path.length) { path = null; goalTill = min(goalTill, hide ? t + 0.5 : 0); } else {
        if (self.ground) for (let k = min(path.length - 1, step + 7); k > step; k--) if (abs(path[k].y - self.y) < 3 && line(self.x, self.y, self.z, path[k].x, path[k].z, path[k].y)) { step = k; break; } // also after a drop that went further than planned
        if (self.ground && t >= lookAt) { lookAt = t + 0.4; if (path[step].w === WALK && !line(self.x, self.y, self.z, path[step].x, path[step].z, path[step].y)) lost++; else lost = 0; }
        const p = path[step]; gx = p.x - self.x; gz = p.z - self.z; go = true; if (hyp(gx, gz) > 13 || lost > 1) { path = null; goalTill = lost = 0; }
        if (p.w === HOP && self.ground && hyp(gx, gz) < 1.5) input.jump = true; if (p.w === THROUGH) dive = true;
        if (p.w === CLIMB && p.y > self.y + 0.3 || self.climb) { climbing = true; const a = path[step - 1] || path[step], dx = Math.sign(Math.round(p.x - a.x)), dz = Math.sign(Math.round(p.z - a.z)); if (dx || dz) wall = { dx, dz, a, p }; }
      }
    }
    // ---- up a wall: paint it, then dive into it
    let yaw = null, pitch = 0, fire = false, aimed = false; const cx = self.x, cz = self.z;
    if (wall && !fight) {
      climbT += dt; const { dx, dz, a, p } = wall, face = (dx ? abs(p.x - a.x) : abs(p.z - a.z)) / 2, off = dx ? cz - a.z : cx - a.x; let low = -1; const wy = max(self.y, a.y);
      for (let y = wy + 0.2; y < p.y - 0.42; y += 0.3) if (grid.wall(dx ? a.x + dx * (face - 0.1) : cx, y, dx ? cz : a.z + dz * (face - 0.1), -dx, -dz) !== team + 1) { low = y; break; }
      yaw = atan2(-dx, -dz); if (low < 0 || self.climb) { dive = true; gx = dx + (dx ? 0 : clamp(a.x - cx, -0.3, 0.3)); gz = dz + (dz ? 0 : clamp(a.z - cz, -0.3, 0.3)); go = true; }
      else { const D = dx ? (a.x + dx * face - cx) * dx : (a.z + dz * face - cz) * dz; gx = dx ? (D - 1.1) * dx : -off; gz = dz ? (D - 1.1) * dz : -off; go = hyp(gx, gz) > 0.25; pitch = max(-1.25, atan2(min(low + 0.2, p.y - 0.4) - self.y - HAND, max(0.14, D - 0.55))); /* from the barrel, not from the body */ fire = true; aimed = abs(wrap(yaw - self.yaw)) < 0.25 && abs(pitch - self.pitch) < 0.2; }
      if (climbT > 4.5) { bad.set(a.n * 8192 + p.n, t + 20); climbT = 0; path = null; goalTill = 0; }
    } else climbT = 0;
    // ---- hands
    if (fight && !(refill && (self.own || ink < W.ink)) && !(away && self.own)) {
      const lead = dist / W.speed, x = tgt.x + (tgt.vx || 0) * lead * s, z = tgt.z + (tgt.vz || 0) * lead * s, calm = ERR * (weapon === 2 ? 2.2 : 1) * (1 + 1.3 * Math.exp(-(t - since) * 1.8)); yaw = atan2(-(x - self.x), -(z - self.z)) + ex * calm; pitch = atan2(tgt.y + (tgt.dive ? 0.25 : 1) - self.y - HAND, max(0.4, dist - 0.5)) + ey * calm * 0.5 + (weapon === 0 && dist > 11 ? 0.05 : weapon === 5 ? (dist - 5) * 0.05 : 0); fire = t - since > REACT && dist < LIKES[weapon][1] + 1; aimed = abs(wrap(yaw - self.yaw)) < 0.12 + 0.35 / dist && abs(pitch - self.pitch) < 0.2; dive = false;
    } else if (!hide && yaw === null && !roller) {
      const dir = go ? atan2(-gx, -gz) : self.yaw; if (t >= spotTill || spot >= 0 && need(grid, spot, team) < 1) { spot = -1; if (t >= spotTry) { spotTry = t + 0.15; spot = pickSpot(self, grid, dir); spotTill = t + (weapon === 0 ? 0.35 : 1.1); } }
      if (spot >= 0 && !(W.kind === 'charge' && t < wait)) { const o = G.nodes[spot], d = hyp(o.x - self.x, o.z - self.z); yaw = atan2(-(o.x - self.x), -(o.z - self.z)); pitch = clamp(atan2(o.y + 0.1 - self.y - HAND, d - 0.4), -1.1, 0.6); fire = true; aimed = abs(wrap(yaw - self.yaw)) < 0.35 && abs(pitch - self.pitch) < 0.3; }
    } else if (!hide && yaw === null && roller && go) { yaw = atan2(-gx, -gz); let n = 0; for (const q of [0.8, 1.8]) { const e = nodeAt(G, self.x - sin(self.yaw) * q, self.y, self.z - cos(self.yaw) * q); if (e >= 0) n += need(grid, e, team); } fire = n > 1.5; aimed = true; }
    // ---- bombs and specials
    if (throwing > t && !hide) { out.bomb = abs(wrap(throwing.yaw - self.yaw)) < 0.2; }
    if (ink > 78 && t > bombAt && !climbing && !hide && self.ground) {
      let bx = 0, bz = 0, by = 0, ok = false; if (tgt && dist > 6 && dist < 14 && t - since > REACT) { bx = tgt.x; bz = tgt.z; by = tgt.y; ok = true; } else if (!tgt && W.kind !== 'roll') { const a = self.yaw + (rnd() - 0.5), q = nodeAt(G, self.x - sin(a) * 10, self.y, self.z - cos(a) * 10, 2.5); if (q >= 0 && needAround(grid, G.nodes[q].x, G.nodes[q].y, G.nodes[q].z, team) > 26) { bx = G.nodes[q].x; bz = G.nodes[q].z; by = G.nodes[q].y; ok = rnd() < 0.3; } }
      if (ok) { const d = hyp(bx - self.x, bz - self.z); yaw = atan2(-(bx - self.x), -(bz - self.z)); pitch = clamp((d - 9) * 0.075 + (by - self.y) * 0.08, -0.5, 0.5); fire = false; dive = false; if (abs(wrap(yaw - self.yaw)) < 0.15 && abs(pitch - self.pitch) < 0.15 && !self.dive) { out.bomb = true; bombAt = t + 7 + rnd() * 9 * (1.5 - s); } } else bombAt = t + 0.4;
    }
    if (self.special >= 1 && self.ground && !self.dive && t - (self.usedAt || 0) > 0) { const near = tgt && dist < (W.special === 'slam' ? 5.5 : 15); if (near && t - since > REACT || !tgt && here >= 0 && W.special === 'slam' && localNeed(grid, self, 5) > 0.55 || !tgt && W.special !== 'slam' && localNeed(grid, self, 0) > 0.55) out.special = true; }
    // ---- dive along the own paint when there is nothing to shoot
    if (!fire && !climbing && !out.bomb && self.own && G.nodes[here]?.s.kind !== 'grate') { if (hide) dive = true; else if (go && path && !fight) { let k = 0; for (let q = 1; q <= 4; q++) if (ours(grid, nodeAt(G, self.x + gx / (hyp(gx, gz) || 1) * q, self.y, self.z + gz / (hyp(gx, gz) || 1) * q), team)) k++; if (k >= 3 || self.dive && k >= 2) dive = true; } }
    puddle = hide && !go && !path && !self.own && self.ground && ink > (W.inkMin || W.ink) || puddle && hide && !self.own && self.ground && ink > 3; // no own paint about: make a puddle and stand in it
    if (puddle && t < dodge) fire = false; else if (puddle && !(fight && !away)) { yaw = open(self, self.yaw); pitch = -1.25; fire = aimed = true; dive = false; gx = -sin(yaw); gz = -cos(yaw); go = true; }
    mire = self.foe ? min(2, mire + dt) : max(0, mire - 3 * dt); if (mire > 0.35 && !wall && !roller && !(fight && fire) && !out.bomb) { // deep in the other colour: one direction, and paint the way out in front of the feet
      if (!mired || t > mired) { mired = t + 1.8; const a = open(self, go && t >= dodge ? atan2(-gx, -gz) : self.yaw); mx = -sin(a); mz = -cos(a); } gx = mx; gz = mz; go = true; yaw = atan2(-gx, -gz); pitch = -0.9; fire = aimed = ink > (W.inkMin || W.ink); dive = puddle = false; moveOn = 0; } else if (mire <= 0) mired = 0;
    // ---- stuck?
    if (go && !(wall && !self.climb && fire)) { still += dt; if (still > 0.8) { if (hyp(self.x - sx, self.z - sz) < 0.45 && !self.climb && !(fight && dist < 3)) { stuck++; if (self.ground) input.jump = true; mired = 0; dodge = t + 0.3 + rnd() * 0.4; da = rnd() * 2 * PI; if (path && path[step]?.w > DROP && path[step - 1]) bad.set(path[step - 1].n * 8192 + path[step].n, t + 20); path = null; plan = null; goalTill = dodge; } else stuck = 0; still = 0; sx = self.x; sz = self.z; } } else { still = 0; sx = self.x; sz = self.z; }
    // ---- too long in one place, whatever the reason: go somewhere else
    if (hyp(self.x - ax, self.z - az) > 1.2 || abs(self.y - ay) > 1.2) { ax = self.x; ay = self.y; az = self.z; anchorAt = t; } else if (t - anchorAt > 2.2) { anchorAt = t - 1; if (path && path[step]?.w > DROP && path[step - 1]) bad.set(path[step - 1].n * 8192 + path[step].n, t + 20); path = plan = null; goalTill = chooseAt = t + 0.5; dodge = moveOn = t + 0.95; da = rnd() * 2 * PI; climbT = 0; } if (t < moveOn && !climbing) { fire = false; windAt = 0; } // with the weapon down one is quicker away
    // ---- turn
    if (yaw === null) { yaw = go ? atan2(-gx, -gz) : self.yaw; pitch = -0.08; } // a hand on a mouse: the turn starts and ends softly, calmer while painting than in a fight
    const top = TURN * (fight ? 0.85 : climbing || roller ? 0.75 : 0.5), dy = wrap(yaw - self.yaw), dp = pitch - (self.pitch || 0), grip = top * (fight ? 13 : 9) * dt; yv += clamp(clamp(dy * 11, -top, top) - yv, -grip, grip); pv += clamp(clamp(dp * 9, -top, top) - pv, -grip, grip); if (abs(yv * dt) > abs(dy) && yv * dy > 0) yv = dy / dt; if (abs(pv * dt) > abs(dp) && pv * dp > 0) pv = dp / dt; input.yaw = wrap(self.yaw + yv * dt); input.pitch = (self.pitch || 0) + pv * dt;
    // ---- trigger
    if (t > restAt) restAt = t + 2 + rnd() * 2.5; const ahead = extra?.share ? extra.share[team] - extra.share[1 - team] : 0; /* a team far ahead takes it a little easier, so a match stays open */ if (restAt - t < (1 - s) * 1.4 + clamp((ahead - 0.03) * 7, 0, 1) && !climbing && !puddle) fire = false; // the weaker, the more it lets go of the trigger
    if (W.kind === 'charge') { if (fire && ink > W.inkMin) held = min(1, held + dt * 1000 / W.chargeMs); else if (!fire) held = max(0, held - dt * 3); const full = puddle || mire > 0.35 ? 0.12 : climbing ? 0.3 : fight ? (dist < 6 ? 0.5 : 1) : 0.92; if (fire && aimed && held >= full && ink >= W.inkMin + (W.ink - W.inkMin) * held) { out.fire = true; out.charge = held; held = 0; wait = t + 0.45 + rnd() * 0.5; spot = -1; } else out.charge = held; if (fire) dive = false; }
    else if (roller) { if (fire && aimed && (climbing || fight && dist < 5.2) && t >= flingAt && ink > W.ink && !windAt) windAt = t + (W.windupMs || 0) / 1000; const press = windAt && t >= windAt; /* the swing first, then the paint */ if (press) { out.fire = out.fling = ink > W.ink; windAt = 0; flingAt = t + 1 / W.rate + 0.02; } else if (windAt) { out.fire = false; dive = false; } else out.fire = fire && (climbing ? false : !fight || dist < 7) && ink > 1; if (out.fire) dive = false; }
    else { out.fire = fire && aimed && ink > W.ink; if (fire) dive = false; }
    // ---- feet
    input.dive = dive; input.mx = input.mz = 0; if (go) {
      const l = hyp(gx, gz); if (l > 1e-3) { gx /= l; gz /= l; const safe = self.climb || climbing && dive || careful(self, gx, gz); if (self.climb || climbing && dive) { lx = gx; lz = gz; } if (!safe) { input.jump = false; path = null; plan = null; goalTill = min(goalTill, t + 0.2); } if (input.jump && careful(self, lx, lz) === false) input.jump = false;
        const m = path && step === path.length - 1 ? clamp(l / 0.6, 0.35, 1) : wall && fire ? min(1, l * 1.5) : 1, c = cos(input.yaw), q = sin(input.yaw); input.mz = (-q * lx - c * lz) * m; input.mx = (c * lx - q * lz) * m; }
    }
    return out;
  }
  function localNeed(grid, self, r) { let n = 0, c = 0; const ox = r ? self.x : self.x - sin(self.yaw) * 11, oz = r ? self.z : self.z - cos(self.yaw) * 11; for (let j = -4; j <= 4; j += 2) for (let i = -4; i <= 4; i += 2) { const k = nodeAt(G, ox + i, self.y, oz + j); c += 4; if (k >= 0) n += need(grid, k, self.team); } return n / c; }
  return { id, weapon, think, get debug() { return { path, step, goal, plan, refill, fight: !!tgt, stuck, lane, spot, dodge: dodge > t, puddle, cramped, hide: t < flee }; } };
}
