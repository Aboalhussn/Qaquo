import { newWalker, stepWalker, standAt } from '../shared/battle/sim.js';
// Which square metres can really be walked or jumped to, by moving a walker with the game's own rules.
export function flood(arena, start) {
  const n = Math.ceil(arena.r), A = (2 * n + 1) ** 2, at = (i, j) => [arena.x + i, arena.z + j], nodes = new Map(), id = (i, j, y) => { let k = (j + n) * (2 * n + 1) + i + n; if (arena.own) while (nodes.has(k) && Math.abs(nodes.get(k).y - y) >= 0.6) k += A; return k; } /* one floor over the other */, back = new Map(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const add = (i, j, y, from) => { const k = id(i, j, y); if (!back.has(k)) back.set(k, []); if (from !== null) back.get(k).push(from); if (nodes.has(k)) return; const [x, z] = at(i, j); nodes.set(k, { i, j, x, y, z }); q.push(k); };
  const go = (a, tx, tz, jump) => { const w = newWalker(a), d = Math.hypot(tx - a.x, tz - a.z), inp = { mx: 0, mz: 1, yaw: Math.atan2(-(tx - a.x), -(tz - a.z)), pitch: 0, sprint: jump, jump }; w.y = a.y;
    for (let k = 0; k < (jump ? 26 : 7) || (k < 18 && !w.ground); k++) { const e = Math.hypot(tx - w.x, tz - w.z); inp.mz = Math.min(1, e / 0.4); stepWalker(w, inp, 0.05, arena); inp.jump = false; if (w.ground && Math.hypot(tx - w.x, tz - w.z) < (jump ? 0.45 : 0.25)) return w; if (arena.own && w.ground && w.y < a.y - 0.6) { w.landed = true; return w; } } return null; };
  const q = []; add(start[0], start[1], start[2], null);
  while (q.length) {
    const k = q.pop(), a = nodes.get(k);
    for (const [dx, dz] of D) {
      const i = a.i + dx, j = a.j + dz, [x, z] = at(i, j), have = arena.own ? null : nodes.get(id(i, j)); if (Math.hypot(i, j) > arena.r - 0.6) continue;
      let w = go(a, x, z, false), y = w && !w.landed && standAt(arena, x, z, w.y); if (w?.landed) { const I = Math.round(w.x - arena.x), J = Math.round(w.z - arena.z), [X, Z] = at(I, J), v = standAt(arena, X, Z, w.y); if (v !== null && Math.abs(v - w.y) < 0.6 && Math.hypot(I, J) <= arena.r - 0.6) add(I, J, v, k); w = null; } if (w && y !== null) { if (!have || Math.abs(have.y - y) < 0.6) add(i, j, y, k); continue; }
      for (let m = 1; m <= 4; m++) { const I = a.i + dx * m, J = a.j + dz * m, [X, Z] = at(I, J); if (Math.hypot(I, J) > arena.r - 0.6) break; w = go(a, X, Z, true); if (!w || w.landed) continue; y = standAt(arena, X, Z, w.y); if (y === null) continue; const h = arena.own ? null : nodes.get(id(I, J)); if (!h || Math.abs(h.y - y) < 0.6) add(I, J, y, k); }
    }
  }
  const both = new Set(), s = [id(start[0], start[1], start[2])]; while (s.length) { const k = s.pop(); if (both.has(k)) continue; both.add(k); for (const p of back.get(k) || []) if (!both.has(p)) s.push(p); }
  const out = [...both].map(k => nodes.get(k)).filter(Boolean); out.lost = [...nodes].filter(([k]) => !both.has(k)).map(([, c]) => c); return out; // lost: one gets there but not back
}
