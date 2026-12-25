// Every map of the paint mode: the same for both sides, reachable, nothing counted twice, and the chosen one is what the match runs on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, mapOf, topAt } from '../shared/paint/map.js';
import { PLACES } from '../shared/places/index.js';
import { createGrid } from '../shared/paint/grid.js';
import { graphOf } from '../shared/paint/bots.js';
import { newWalker, stepWalker } from '../shared/paint/sim.js';
import { PaintMatch } from '../netlify/server/paint.js';

test('the list of places and the maps are the same ids', () => { assert.deepEqual(PLACES.paint.map(p => p.id), MAPS.map(m => m.id)); assert.equal(mapOf('nothing'), MAPS[0]); assert.equal(new PaintMatch({ map: 'thalj', size: 0 }).info().map, 'thalj'); assert.equal(new PaintMatch({ size: 0 }).map, MAPS[0]); });
for (const map of MAPS) {
  test(`${map.id}: half a turn gives the same map`, () => {
    const key = s => [s.kind, s.x0, s.x1, s.y0, s.y1, s.z0, s.z1, s.ramp || '', s.team ?? ''].join(), all = new Set(map.solids.map(key)), F = { 'x+': 'x-', 'x-': 'x+', 'z+': 'z-', 'z-': 'z+' };
    for (const s of map.solids) assert.ok(all.has(key({ ...s, x0: -s.x1 + 0, x1: -s.x0 + 0, z0: -s.z1 + 0, z1: -s.z0 + 0, ramp: F[s.ramp], team: s.team === undefined ? undefined : 1 - s.team })), `no partner: ${key(s)}`); assert.equal(map.spawns.length, 6);
  });
  test(`${map.id}: every floor can be reached from both starts, and is counted once`, () => {
    const G = graphOf(map); for (const team of [0, 1]) { const s = map.spawns[team], first = G.nodes.find(n => Math.hypot(n.x - s.x, n.z - s.z) < 1 && Math.abs(n.y - s.y) < 0.5), seen = new Uint8Array(G.n), todo = [first.id]; seen[first.id] = 1; while (todo.length) { const e = G.nodes[todo.pop()].e; for (let i = 0; i < e.length; i += 2) if (!seen[e[i]] && G.nodes[e[i]].gate !== 1 - team) { seen[e[i]] = 1; todo.push(e[i]); } } const lost = G.nodes.filter(n => !seen[n.id] && n.gate !== 1 - team); assert.equal(lost.length, 0, `${lost.length} out of reach, first ${JSON.stringify(lost[0] && [lost[0].x, lost[0].y, lost[0].z])}`); }
    const g = createGrid(map); let twice = 0; for (const p of g.patches) if (p.type === 'floor') for (let b = 0; b < p.h; b += 2) for (let a = 0; a < p.w; a += 2) { if (g.mask[(p.sy + b) * g.width + p.sx + a] !== 2) continue; const u = (a + 0.5) / 4, v = (b + 0.5) / 4, x = p.o[0] + p.u[0] * u + p.v[0] * v, y = p.o[1] + p.v[1] * v, z = p.o[2] + p.u[2] * u + p.v[2] * v; for (const s of map.solids) if (s.id > p.solid && s.paint && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && Math.abs(topAt(s, x, z) - y) < 0.02) twice++; }
    assert.ok(twice / 4 < 8, `${twice / 4} square metres lie twice`);
  });
  test(`${map.id}: nobody walks out of the map or sinks into it`, () => {
    const g = createGrid(map), R = k => { let s = k * 7919 + 13; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; };
    for (let n = 0; n < 18; n++) { const r = R(n), s = map.spawns[n % 6], w = newWalker(s, s.team), i = { mx: 0, mz: 1, yaw: s.yaw, pitch: 0, jump: false, dive: false }; for (let t = 0; t < 900 && !w.fell; t++) { if (t % 14 === 0) { i.yaw += (r() - 0.5) * 2.4; i.mx = r() * 2 - 1; i.mz = r() * 1.6 - 0.3; i.jump = r() < 0.4; i.dive = r() < 0.4; } stepWalker(w, i, 1 / 30, g); if (w.fell) break; assert.ok(Number.isFinite(w.x + w.y + w.z)); if (map.water < -10) assert.ok(Math.abs(w.x) <= map.box.x1 + 0.1 && Math.abs(w.z) <= map.box.z1 + 0.1 && w.y > -0.1, `out at ${w.x} ${w.y} ${w.z}`); for (const q of map.solids) if (q.kind !== 'grate' && q.kind !== 'gate') assert.ok(!(w.x > q.x0 + 0.1 && w.x < q.x1 - 0.1 && w.z > q.z0 + 0.1 && w.z < q.z1 - 0.1 && w.y > q.y0 && w.y < topAt(q, w.x, w.z) - 0.5), `inside ${q.tag} at ${w.x} ${w.y} ${w.z}`); } }
  });
}
