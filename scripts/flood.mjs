import { newWalker, stepWalker, standAt } from '../shared/battle/sim.js';
// Which square metres can really be walked or jumped to, by moving a walker with the game's own rules.
export function flood(arena, start) {
  const n = Math.ceil(arena.r), id = (i, j) => (j + n) * (2 * n + 1) + i + n, at = (i, j) => [arena.x + i, arena.z + j], nodes = new Map(), back = new Map(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const add = (i, j, y, from) => { const k = id(i, j); if (!back.has(k)) back.set(k, []); if (from !== null) back.get(k).push(from); if (nodes.has(k)) return; const [x, z] = at(i, j); nodes.set(k, { i, j, x, y, z }); q.push(k); };
  const go = (a, tx, tz, jump) => { const w = newWalker(a), d = Math.hypot(tx - a.x, tz - a.z), inp = { mx: 0, mz: 1, yaw: Math.atan2(-(tx - a.x), -(tz - a.z)), pitch: 0, sprint: jump, jump }; w.y = a.y;
    for (let k = 0; k < (jump ? 26 : 7); k++) { const e = Math.hypot(tx - w.x, tz - w.z); inp.mz = Math.min(1, e / 0.4); stepWalker(w, inp, 0.05, arena); inp.jump = false; if (w.ground && Math.hypot(tx - w.x, tz - w.z) < (jump ? 0.45 : 0.25)) return w; } return null; };
  const q = []; add(start[0], start[1], start[2], null);
  while (q.length) {
    const k = q.pop(), a = nodes.get(k);
    for (const [dx, dz] of D) {
      const i = a.i + dx, j = a.j + dz, [x, z] = at(i, j), have = nodes.get(id(i, j)); if (Math.hypot(i, j) > arena.r - 0.6) continue;
      let w = go(a, x, z, false), y = w && standAt(arena, x, z, w.y); if (w && y !== null) { if (!have || Math.abs(have.y - y) < 0.6) add(i, j, y, k); continue; }
      for (let m = 1; m <= 4; m++) { const I = a.i + dx * m, J = a.j + dz * m, [X, Z] = at(I, J); if (Math.hypot(I, J) > arena.r - 0.6) break; w = go(a, X, Z, true); if (!w) continue; y = standAt(arena, X, Z, w.y); if (y === null) continue; const h = nodes.get(id(I, J)); if (!h || Math.abs(h.y - y) < 0.6) add(I, J, y, k); }
    }
  }
  const both = new Set(), s = [id(start[0], start[1])]; while (s.length) { const k = s.pop(); if (both.has(k)) continue; both.add(k); for (const p of back.get(k) || []) if (!both.has(p)) s.push(p); }
  return [...both].map(k => nodes.get(k)).filter(Boolean);
}
