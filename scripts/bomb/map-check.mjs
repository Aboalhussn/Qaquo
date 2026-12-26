// Walks through a map of the bomb mode with the real physics: everywhere one gets by running, jumping, climbing and sliding, for both
// layouts and for the small circle of the last seconds.   node scripts/bomb/map-check.mjs [id] [--routes]
// Complains (exit 1) about stars, boxes and tops out of reach, places one can't leave, tops with one way off, spots and spawns inside things.
import { getYard, MAPS } from '../../shared/bomb/map.js';
import { newRunner, stepRunner, standAt, floorOf, isFree } from '../../shared/bomb/sim.js';
import { RULES, BODY, STARS } from '../../shared/bomb/config.js';
const say = process.argv.includes('--routes'), ids = process.argv.slice(2).filter(a => !a.startsWith('--')), CELL = 0.6, DIRS = 12; let bad = 0;
const fail = (...a) => { bad++; console.log('  !!', ...a); };
const inside = (b, x, z, m = 0) => { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z; return Math.abs(c * dx - s * dz) <= b.hx + m && Math.abs(s * dx + c * dz) <= b.hz + m; };
export function flood(yard, starts, sh = null) {
  const lids = yard.solids.filter(b => b.y0 >= 0.85 && b.y0 < 1.7), nodes = new Map(), key = (x, y, z) => `${Math.round(x / CELL)},${Math.round(z / CELL)},${Math.round(y / 0.35)}`, todo = [];
  const add = w => { const k = key(w.x, w.y, w.z); let n = nodes.get(k); if (!n) { n = { k, x: w.x, y: w.y, z: w.z, low: w.low, to: new Set(), how: null }; nodes.set(k, n); todo.push(n); } return n; };
  for (const s of starts) add({ x: s.x, y: s.y, z: s.z, low: false }).how = 0;
  for (let i = 0; i < todo.length; i++) {
    const n = todo[i], high = n.y > 0.8;
    for (let d = 0; d < DIRS; d += high ? 1 : 2) {
      const yaw = d / DIRS * Math.PI * 2, fx = -Math.sin(yaw), fz = -Math.cos(yaw), v0 = { x: fx * BODY.run, z: fz * BODY.run };
      // enough room behind to come at full speed?
      const back = high ? standAt(yard, n.x - fx * 0.9, n.z - fz * 0.9, n.y, sh) : null, fast = !n.low && back !== null && Math.abs(back - n.y) < 0.4;
      for (const how of n.low ? ['run'] : ['run', 'jump', 'slide']) {
        if (how === 'slide' && (high || !lids.some(b => Math.hypot(b.x - n.x, b.z - n.z) < 6))) continue; const w = newRunner(n); w.yaw = yaw; w.low = n.low; if (how === 'slide' || (how === 'jump' && fast)) { w.vx = v0.x; w.vz = v0.z; } let t = 0; const end = how === 'run' ? (n.low ? 0.35 : 0.12) : how === 'slide' ? 0.7 : 0;
        for (let q = 0; q < 220; q++) { stepRunner(w, { mx: 0, mz: 1, yaw, jump: how === 'jump' && t < 0.5, slide: how === 'slide' }, 1 / 60, yard, sh); t += 1 / 60; if (t >= end && w.ground && !w.climb && t > 0.05) break; }
        if (!w.ground) continue; const m = add(w); if (m !== n) { n.to.add(m.k); if (m.how === null) m.how = [n.k, how]; }
      }
    }
  }
  return { nodes, near: (x, y, z, r = 1) => { let b = null, e = r; for (const n of nodes.values()) { const q = Math.hypot(n.x - x, n.z - z); if (q < e && Math.abs(n.y - y) < 0.7) { e = q; b = n; } } return b; } };
}
// who can get back to one of these nodes
function home(nodes, goal) { const from = new Map(); for (const n of nodes.values()) for (const k of n.to) { let l = from.get(k); if (!l) from.set(k, l = []); l.push(n.k); } const ok = new Set(goal), q = [...goal]; while (q.length) for (const k of from.get(q.pop()) || []) if (!ok.has(k)) { ok.add(k); q.push(k); } return ok; }
if (process.argv[1]?.endsWith('map-check.mjs')) for (const id of ids.length ? ids : Object.keys(MAPS)) for (const layout of ['a', 'b']) for (const sh of [null, { fallen: 3, r: RULES.small }]) {
  const Y = getYard(id, layout), gone = b => sh && b.wave && b.wave <= sh.fallen, solids = Y.solids.filter(b => !gone(b)), t0 = Date.now(); console.log(`${id} ${layout} ${sh ? 'at the end (15 m)' : 'whole'}: ${solids.length} solids`);
  if (!sh) { for (const s of Y.spawns) { const y = standAt(Y, s.x, s.z, 0); if (y !== 0) fail('spawn blocked', s.x, s.z); if (!isFree(Y, s.x, 0, s.z, BODY.height)) fail('spawn tight', s.x, s.z); } if (Y.solids.length > 172) fail('too many solids'); }
  for (const b of solids) if (b.t !== 'rim' && b.y0 < 1.8 && Math.hypot(Math.max(0, Math.abs(Y.podium.x - b.x) - b.hx), Math.max(0, Math.abs(Y.podium.z - b.z) - b.hz)) < Y.podium.r) fail('on the podium', b.t);
  const F = flood(Y, sh ? [{ x: Y.podium.x, y: 0, z: Y.podium.z }] : Y.spawns, sh), hub = [...F.nodes.values()].filter(n => Math.hypot(n.x - Y.podium.x, n.z - Y.podium.z) < 1.5 && n.y < 0.1).map(n => n.k), ok = home(F.nodes, hub), stuck = [...F.nodes.values()].filter(n => !ok.has(n.k));
  if (stuck.length) fail(stuck.length, 'places without a way back, e.g.', stuck.slice(0, 4).map(n => [n.x, n.y, n.z].map(v => v.toFixed(1)).join(' ')).join(' | '));
  for (const [kind, list] of [['star', Y.stars], ['box', Y.boxes]]) for (const s of list) { if (gone(s)) continue; if (sh && Math.hypot(s.x, s.z) > sh.r - 0.8) continue; if (!isFree(Y, s.x, s.y, s.z, 1.1, sh) || Math.abs(floorOf(Y, s.x, s.z, s.y, sh) - s.y) > 0.05) fail(kind, 'inside something or in the air', s.x, s.y, s.z); if (!F.near(s.x, s.y, s.z, STARS.reach - 0.2)) fail(kind, 'out of reach', s.x, s.y, s.z); if (kind === 'star' && s.y < 1.7) fail('star too low', s.x, s.z, s.y); }
  // tops: which other things or which side of the ground one gets to from there
  const seen = new Map(), on = n => { let best = null; for (const b of solids) if (b.t !== 'rim' && inside(b, n.x, n.z, 0.12)) { const top = b.tilt ? n.y : b.y1; if (Math.abs(top - n.y) < 0.12 && (!best || !b.tilt)) best = b; } return best; }, name = b => `${b.t}@${b.x.toFixed(1)},${b.z.toFixed(1)}`;
  for (const n of F.nodes.values()) n.on = on(n); const tops = solids.filter(b => b.y1 > 1.6 && !['rim', 'pole', 'pipe', 'post', 'hallwall', 'column', 'shutter', 'step', 'shaft', 'lift', 'beltleg', 'balcony'].includes(b.t) && Math.min(b.hx, b.hz) > 0.2 && standAt(Y, b.x, b.z, b.y1 + (b.tilt ? 0.4 : 0), sh) !== null);
  for (const n of F.nodes.values()) if (n.on && n.y > 1.2) { const me = name(n.on); let e = seen.get(me); if (!e) seen.set(me, e = new Set()); for (const k of n.to) { const m = F.nodes.get(k); if (!m.on || name(m.on) !== me) e.add(m.on ? name(m.on) : 'ground ' + Math.round(Math.atan2(m.x - n.on.x, m.z - n.on.z) / Math.PI * 4 + 4) % 8); } }
  for (const b of tops) { if (sh && Math.hypot(b.x, b.z) > sh.r) continue; const e = seen.get(name(b)); if (!e) fail('top out of reach', name(b), b.y1.toFixed(2)); else if (e.size < 2) fail('one way off', name(b), [...e]); else if (say) console.log('    ', name(b), b.y1.toFixed(2), '->', [...e].filter(s => !s.startsWith('ground')).join('  '), '+ ground', [...e].filter(s => s.startsWith('ground')).length); }
  const top = Math.max(...[...F.nodes.values()].map(n => n.y)), under = Y.solids.filter(b => !gone(b) && b.y0 >= 0.85 && b.y0 < 1.7 && ['shutter', 'belt', 'gatebar', 'taxi'].includes(b.t)); let slid = 0; for (const b of under) { let has = false; for (const n of F.nodes.values()) if (n.low && inside(b, n.x, n.z, 0.5)) has = true; if (has) slid++; else fail('nobody gets under', name(b)); }
  if (top < 9) fail('highest place', top); if (slid < (sh ? 3 : 4)) fail('only', slid, 'places to slide under');
  const way = [...F.nodes.values()].sort((a, b) => b.y - a.y)[0], path = []; for (let n = way; n?.how; n = F.nodes.get(n.how[0])) { const nm = n.on ? n.on.t : 'ground'; if (path[0] !== nm) path.unshift(nm); }
  console.log(`   ${F.nodes.size} places, highest ${top.toFixed(1)} m by ${path.join(' > ')}; ${slid} to slide under; ${Date.now() - t0} ms`);
}
if (process.argv[1]?.endsWith('map-check.mjs')) { console.log(bad ? `${bad} problems` : 'all fine'); process.exit(bad ? 1 : 0); }
