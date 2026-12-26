// Looks over the war maps that are places of their own and writes shared/battle/maps/covers.js.
//   node scripts/maps.mjs [id]   Run it again whenever a plan in shared/battle/maps changes.
import { writeFileSync } from 'node:fs';
import { ARENAS, BODY } from '../shared/battle/config.js';
import { MAPS } from '../shared/battle/maps/index.js';
import { COVERS } from '../shared/battle/maps/covers.js';
import { standAt, sees, rayHit, isFree, floorY, newWalker, stepWalker } from '../shared/battle/sim.js';
import { findPath } from '../shared/battle/bots.js';
import { flood } from './flood.mjs';
const one = process.argv[2], out = { ...COVERS }, hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); let bad = 0; const say = (...a) => { bad++; console.log('  !', ...a); };
for (const id of Object.keys(MAPS)) { if (!ARENAS[id]) continue;
  if (one && one !== id) continue; const a = { ...MAPS[id](ARENAS[id]), id }, t0 = Date.now(), s0 = a.spawns[0]; console.log(id, 'solids', a.walls.length);
  const y0 = standAt(a, Math.round(s0.x), Math.round(s0.z), s0.y); if (y0 === null) { say('the first spawn is not free'); continue; } const cells = flood(a, [Math.round(s0.x), Math.round(s0.z), y0]);
  const high = cells.filter(c => c.y - a.ground(c.x, c.z).y > 1.8).length; const tops = {}; for (const c of cells) { const k = Math.round(c.y * 2) / 2; tops[k] = (tops[k] || 0) + 1; } console.log('  by height', JSON.stringify(tops)); console.log('  walkable m2', cells.length, 'of them high', high, 'in', Date.now() - t0, 'ms');
  const good = new Set(cells.map(c => c.i + '|' + c.j + '|' + Math.round(c.y))), home = w => [-1, 0, 1].some(d => good.has(Math.round(w.x) + '|' + Math.round(w.z) + '|' + (Math.round(w.y) + d)));
  for (const c of cells.lost) { let out = false; for (let k = 0; k < 32 && !out; k++) { const w = newWalker(c); for (let n = 0; n < 50 && !out; n++) { stepWalker(w, { mz: 1, yaw: k * Math.PI / 8, jump: k > 15 && n < 2, sprint: k > 15 }, 0.05, a); out = w.ground && home(w) && Math.abs(w.y - c.y) > 0.3; } } if (!out) say('one gets here but not back', c.x, +c.y.toFixed(2), c.z); } const roofs = cells.filter(c => Math.hypot(c.x, c.z) > a.r - 2.2 && c.y > a.ground(c.x, c.z).y + 1.5); if (roofs.length) say('the wall around can be climbed', roofs.length, roofs[0]);
  for (const s of a.spawns) { const w = newWalker(s); for (let k = 0; k < 20; k++) stepWalker(w, { yaw: s.yaw }, 0.05, a); if (Math.hypot(w.x - s.x, w.z - s.z) > 0.05 || Math.abs(w.y - s.y) > 0.05) say('spawn moves', s, w.x, w.y, w.z); }
  for (const p of [...a.spawns, ...a.crates]) if (!cells.some(c => hyp(c, p) < 1.5 && Math.abs(c.y - p.y) < 0.6)) say('cannot be walked to', p.kind || 'spawn', p.x, p.y, p.z);
  let seen = 0, near = 99; for (const p of a.spawns) for (const q of a.spawns) if (p !== q) { near = Math.min(near, hyp(p, q)); if (sees(a, p.x, p.y + BODY.eye, p.z, q.x, q.y + 1.2, q.z)) { seen++; } } console.log('  spawns', a.spawns.length, 'pairs in sight', seen / 2, 'nearest', near.toFixed(1));
  for (const p of a.crates) if (!findPath(a, s0.x, s0.y, s0.z, p.x, p.z, 1e5, p.y)) say('the computer finds no way to', p); 
  const len = (c, k) => { const h = rayHit(a, c.x, c.y + 1.4, c.z, -Math.sin(k), 0, -Math.cos(k), 30); return h ? h.t : 30; }, ring = c => Math.floor(Math.hypot(c.x, c.z) / 11), taken = [0, 0, 0, 0, 0], most = [4, 10, 13, 13, 6] /* spread over the whole map */, hide = c => { let n = 0; for (let k = 0; k < 8; k++) if (len(c, k * Math.PI / 4) < 1.6) n++; return n; }, covers = [];
  for (const c of cells.filter(c => isFree(a, c.x, c.y, c.z) && Math.hypot(c.x, c.z) < a.r - 3).map(c => ({ ...c, n: hide(c) })).filter(c => c.n >= 1 && c.n <= 5).sort((p, q) => q.n - p.n || Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))) if (taken[ring(c)] < most[ring(c)] && covers.every(o => hyp(o, c) > 5) && (c.y - a.ground(c.x, c.z).y < 0.6 || findPath(a, s0.x, s0.y, s0.z, c.x, c.z, 1e5, c.y))) { covers.push(c); taken[ring(c)]++; }
  // and some places up high, or the computer players would never go there
  const side = (c, i, j) => cells.some(o => o.i === c.i + i && o.j === c.j + j && Math.abs(o.y - c.y) < 0.4), mid = c => side(c, 1, 0) && side(c, -1, 0) || side(c, 0, 1) && side(c, 0, -1), up = []; for (const c of cells.filter(c => c.y - a.ground(c.x, c.z).y > 1.8).sort((p, q) => (p.x * 7 + p.z * 13) % 11 - (q.x * 7 + q.z * 13) % 11)) if (up.length < 8 && findPath(a, s0.x, s0.y, s0.z, c.x, c.z, 1e5, c.y) && findPath(a, c.x, c.y, c.z, s0.x, s0.z, 1e5) && up.every(o => hyp(o, c) > 6.5) && mid(c)) up.push(c); covers.push(...up);
  out[id] = covers.map(c => [c.x, Math.round(c.y * 100) / 100, c.z]); console.log('  covers', covers.length);
  for (const c of covers) if (!findPath(a, s0.x, s0.y, s0.z, c.x, c.z, 1e5, c.y)) say('no way to cover', c.x, c.y, c.z);
}
writeFileSync(new URL('../shared/battle/maps/covers.js', import.meta.url), `// Made by scripts/maps.mjs: places beside something to hide behind, for the computer players. x, y, z\nexport const COVERS = {\n${Object.entries(out).map(([k, v]) => `${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
process.exit(bad ? 1 : 0);
