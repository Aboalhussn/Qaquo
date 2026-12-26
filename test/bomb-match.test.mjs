// Bomb mode: the rules of one round, one by one, without sockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BombMatch } from '../netlify/server/bomb.js';
import { RULES, LEVELS, THROW, STARS, BOXES, ITEMS, BF, BOT_ID, BODY, shape, bombsFor } from '../shared/bomb/config.js';
import { getYard } from '../shared/bomb/map.js';
import { loadNav } from '../shared/bomb/nav.js';
import { sees, standAt, rayHit, stepRunner, push, spring } from '../shared/bomb/sim.js';
const B = RULES.countMs + RULES.fuseMs, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// n people who can be put anywhere, no computer players. The first two always hold the bombs.
function round(n = 3, o = {}) {
  const ev = [], m = new BombMatch({ level: 1, random: () => 0, send: (e, only) => ev.push(only === undefined ? e : { ...e, only }), ...o }), g = { m, ev, t: 0, P: k => m.players.get(k), of: k => ev.filter(e => e.k === k), get b() { return m.bombs[0]; } };
  m.addAll(Array.from({ length: n }, (_, id) => ({ id, name: 'n' + id, color: id, bchar: id })));
  g.put = (id, x, z, y = 0) => { const p = g.P(id); m.now = g.t; Object.assign(p, { x, y, z, hold: null, airAt: 0, slack: 1.5, hist: [[m.now, x, y, z]], t: m.now - 50 }); return p; };
  g.run = ms => { for (const end = g.t + ms; g.t < end;) { g.t = Math.min(end, g.t + 50); for (const p of m.players.values()) if (!p.bot) p.hist = [[g.t, p.x, p.y, p.z]]; m.tick(g.t); } }; g.to = t => g.run(t - g.t);
  g.move = (id, x, z, q = {}) => { m.now = g.t; return m.move(id, { x, y: g.P(id).y, z, h: 0, v: 0, flags: 0, t: g.t, ...q }); };
  g.tap = (from, to, at = g.t) => { const k = ev.length; m.now = g.t; m.ask(from, { t: 'bomb', k: 'pass', to, at }); return ev.slice(k).map(e => e.k).join(); };
  g.lit = () => { for (let id = 0; id < n; id++) g.put(id, ...FAR[id]); g.to(RULES.countMs); return g; };
  return g;
}
// Places are looked up, so the map may still change: OPEN has eight metres of empty ground to its west and four to its south, FAR are far from it and from each other,
// WALL has a wall between the point and the one `gap` further north.
const YARD = getYard('garage', 'a'), HARD = getYard('garage', 'b'), empty = (x, z) => [YARD, HARD].every(Y => [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => standAt(Y, x + a, z + b, 0) === 0));
const spots = []; for (let x = -20; x <= 20; x += 0.5) for (let z = -20; z <= 20; z += 0.5) if (empty(x, z)) spots.push([x, z]);
const clear = (x, z, r) => { for (let a = 0; a <= 8; a += 0.5) if (Math.hypot(x - a, z) > r || !empty(x - a, z) || (a <= 4 && !empty(x, z + a))) return false; return empty(x - 1.5, z + 1.5); }, OPEN = spots.filter(([x, z]) => clear(x, z, 14)).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0], FAR = [];
for (const s of spots) if (FAR.length < 6 && [OPEN, ...FAR].every(q => Math.hypot(q[0] - s[0], q[1] - s[1]) > 9)) FAR.push(s); const gap = 2.2, empty2 = (x, z) => standAt(YARD, x, z, 0) === 0, WALL = spots.find(([x, z]) => Math.hypot(x, z) < 14 && empty2(x, z - gap) && !sees(YARD, x, 1.2, z, x, 1.1, z - gap) && [0.5, 0.9, 1.6].every(h => { const q = rayHit(YARD, x, h, z, 0, 0, -1, gap); return q?.box && !q.box.tilt; }));
const holder = g => g.b.id, others = (g, n) => [...Array(n).keys()].filter(i => i !== g.b.id);

test('the count, the bomb, one minute, one loses and the others share the win', () => {
  const g = round(3); g.lit(); assert.equal(g.of('bomb').length, 1); assert.equal(g.of('bomb')[0].boomAt, B); assert.ok(g.m.flagsOf(g.P(holder(g))) & BF.HOLD); g.to(B - 50); assert.equal(g.of('boom').length, 0); const h = holder(g); g.run(50);
  assert.deepEqual(g.of('boom').map(e => e.id), [h]); assert.deepEqual(g.of('over')[0].lost, [h]); const r = g.m.results(); assert.equal(r.length, 3); assert.deepEqual(r.map(p => p.pos), [1, 1, 3]); assert.deepEqual(r.map(p => p.win), [true, true, false]); assert.ok(r[2].lost && r[2].id === h && r[2].held > 59.8 && r[2].held < 60.2, 'held ' + r[2].held);
  const k = g.ev.length; g.tap(h, 0); g.m.tick(B + 900); g.m.whistle(); assert.equal(g.ev.length, k, 'nothing after the end');
});
test('a tap: near and in sight counts, too far, too high or behind a wall does not', () => {
  const g = round(3).lit(), h = holder(g), [a, c] = others(g, 3), [x, z] = OPEN; g.run(1000); g.put(h, x, z); g.put(c, 12, 4);
  assert.equal(g.tap(h, a), 'no', 'far away'); assert.equal(g.of('no')[0].only, h, 'only the holder hears it'); assert.equal(g.tap(a, h), 'no', 'who has none can give none');
  g.put(a, x - RULES.reach - 1.4, z); assert.equal(g.tap(h, a), 'no', 'out of reach'); g.put(a, x - 1, z, RULES.high + 0.9); assert.equal(g.tap(h, a), 'no', 'too high');
  g.put(h, ...WALL); g.put(a, WALL[0], WALL[1] - gap); assert.equal(g.tap(h, a), 'no', 'through the wall of the hall');
  g.put(h, x, z); g.put(a, x - 2, z); g.m.clouds.push({ x: x - 2, y: 0, z, r: 3.6, till: g.t + 9000 }); assert.equal(g.tap(h, a), 'pass', 'smoke hides from the eyes, not from the hand'); assert.equal(holder(g), a); assert.equal(g.P(h).passes, 1); const e = g.of('pass')[0]; assert.deepEqual([e.from, e.to, e.how, e.stun], [h, a, 'tap', RULES.stunMs]); assert.equal(g.m.boomAt, B, 'the minute stays');
});
test('a moment ago counts too: they were near on the screen of whoever tapped', () => {
  const g = round(3).lit(), h = holder(g), [a] = others(g, 3), [x, z] = OPEN; g.run(1000); g.put(h, x, z); const q = g.put(a, x - 5, z); q.hist = [[g.t - 300, x - 2, 0, z], [g.t, x - 5, 0, z]]; assert.equal(g.tap(h, a), 'pass'); const g2 = round(3).lit(), h2 = holder(g2), a2 = others(g2, 3)[0]; g2.run(1000); g2.put(h2, x, z); g2.put(a2, x - 5, z).hist = [[g2.t - 700, x - 2, 0, z], [g2.t, x - 5, 0, z]]; assert.equal(g2.tap(h2, a2), 'no');
});
test('a computer player hands it to a friend on a slow line, and a busy server does not make them blind', async () => {
  const g = round(2); g.lit(); const h = holder(g), o = others(g, 2)[0]; g.run(RULES.stunMs + 100); g.put(h, ...OPEN); g.put(o, OPEN[0] - 1.5, OPEN[1]); g.P(o).hist[0][0] -= 400; assert.ok(g.m.can(g.P(h), g.P(o)), 'heard of 400 ms ago: that is still where they are'); g.P(o).hist = [[g.t - 400, OPEN[0] - 1.5, 0, OPEN[1]], [g.t - 300, 0, 40, 0]]; assert.ok(!g.m.can(g.P(h), g.P(o)), 'only the newest of the old places');
  await loadNav(YARD); const count = ms => { let n = 0; for (let k = 0; k < 6; k++) { const m = new BombMatch({ level: 1, fill: 6, random: (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(k + 11), send: e => { if (e.k === 'pass') n++; } }); m.addAll([]); for (let t = -300; !m.over; t += ms) m.tick(t); } return n; }; const often = count(50), seldom = count(240); assert.ok(seldom > often * 0.5, `handed over ${seldom} times with four looks a second, ${often} with twenty`);
});
test('stunned first, never straight back, and to somebody else at once', () => {
  const g = round(3).lit(), h = holder(g), [a, c] = others(g, 3), [x, z] = OPEN; g.run(1000); g.put(h, x, z); g.put(a, x - 1.5, z); g.put(c, x - 1.5, z + 1.5); assert.equal(g.tap(h, a), 'pass'); assert.ok(g.m.flagsOf(g.P(a)) & BF.STUN); assert.equal(g.tap(a, c), 'no', 'stunned'); g.run(RULES.stunMs); assert.equal(g.tap(a, h), 'no', 'guarded'); assert.equal(g.tap(a, c), 'pass'); assert.equal(g.tap(a, c), 'no', 'it is gone');
  g.run(RULES.stunMs); assert.equal(g.tap(c, h), 'pass', 'the first one again, from a third'); g.run(RULES.guardMs + 50); assert.equal(g.tap(h, c), 'pass', 'after the guard');
});
test('the last second: locked, but a tap from before it that was slow on its way counts', () => {
  const g = round(3).lit(), h = holder(g), [a, c] = others(g, 3), [x, z] = OPEN; g.put(h, x, z); g.put(a, x - 1.5, z); g.to(B - 900); assert.equal(g.tap(h, a, g.t), 'no', 'a tap inside the lock'); assert.equal(g.tap(h, a, 'x'), 'no'); assert.equal(g.tap(h, a, undefined), 'no'); assert.equal(g.tap(h, a, B - RULES.lockMs - 20), 'pass', 'tapped in time');
  const g2 = round(3).lit(), h2 = holder(g2), a2 = others(g2, 3)[0]; g2.put(h2, x, z); g2.put(a2, x - 1.5, z); g2.to(B - 400); assert.equal(g2.tap(h2, a2, B - RULES.lockMs - 20), 'no', 'too late to believe'); void c;
});
test('throwing: only in the last ten seconds; a hit hands it over, a miss brings it home and rests', () => {
  const g = round(3).lit(), h = holder(g), [a] = others(g, 3), [x, z] = OPEN, go = (yaw, pitch = 0) => { const k = g.ev.length; g.m.now = g.t; g.m.ask(h, { k: 'throw', yaw, pitch }); return g.ev.slice(k).map(e => e.k).join(); }; g.put(h, x, z); g.put(a, x - 6, z); g.to(B - RULES.throwMs - 100); assert.equal(go(Math.PI / 2), '', 'too early'); g.run(200);
  assert.equal(go(Math.PI / 2), 'throw'); assert.equal(go(Math.PI / 2), '', 'only one at a time'); assert.equal(g.tap(h, a), 'no', 'it is in the air'); assert.equal(holder(g), h, 'the thrower stays the holder'); g.run(700); assert.equal(g.of('pass').at(-1).how, 'throw'); assert.equal(holder(g), a);
  const g2 = round(3).lit(), h2 = holder(g2); g2.put(h2, x, z); g2.to(B - 9000); g2.m.ask(h2, { k: 'throw', yaw: Math.PI, pitch: 0 }); g2.run(THROW.life * 1000 + 100); assert.equal(g2.of('back').length, 1); assert.equal(holder(g2), h2); g2.m.ask(h2, { k: 'throw', yaw: 0, pitch: 0 }); g2.run(THROW.backMs); g2.m.ask(h2, { k: 'throw', yaw: 0, pitch: 0 }); assert.equal(g2.of('throw').length, 1, 'rests a little'); g2.run(THROW.restMs + 50); g2.m.ask(h2, { k: 'throw', yaw: 0, pitch: 0 }); assert.equal(g2.of('throw').length, 2);
});
test('a bomb in the air when the last second begins goes home: it never blows up on somebody it just hit', () => {
  for (const before of [1050, 1150, 1300, 1500, 2000]) { const g = round(3).lit(), h = holder(g), [a] = others(g, 3), [x, z] = OPEN; g.put(h, x, z); g.put(a, x - 7, z); g.to(B - before); g.m.ask(h, { k: 'throw', yaw: Math.PI / 2, pitch: 0 }); assert.equal(g.of('throw').length, 1); g.to(B + 50); const hit = g.of('pass')[0]; if (hit) assert.ok(hit.at <= B - RULES.lockMs, 'handed over at ' + (B - hit.at)); assert.deepEqual(g.of('over')[0].lost, [hit ? a : h]); }
});
test('two bombs: two hands, never both in one, two losers; two people have one bomb', () => {
  assert.equal(bombsFor(5, 2), 1); const two = round(2, { level: 5 }).lit(); assert.equal(two.m.bombs.length, 1); const g = round(4, { level: 4 }).lit(), [p, q] = g.m.bombs.map(b => b.id), rest = [0, 1, 2, 3].filter(i => i !== p && i !== q), [x, z] = OPEN; assert.notEqual(p, q); g.run(1000); g.put(p, x, z); g.put(q, x - 1.5, z); assert.equal(g.tap(p, q), 'no', 'that hand is full'); g.put(rest[0], x, z + 1.5); assert.equal(g.tap(p, rest[0]), 'pass');
  g.to(B); assert.deepEqual([...g.of('over')[0].lost].sort(), [q, rest[0]].sort()); assert.deepEqual(g.m.results().map(r => r.pos), [1, 1, 3, 3]);
  let both = 0; for (let k = 0; k < 6; k++) { const m = new BombMatch({ level: 5, fill: 6 }); m.addAll([]); for (let t = 0; t <= B && !m.over; t += 50) { m.tick(t); if (m.bombs.length === 2 && m.bombs[0].id === m.bombs[1].id) both++; } assert.equal(m.lost.length, 2); } assert.equal(both, 0);
});
test('the holder leaves or their line is gone: somebody else has it, with time enough', () => {
  const g = round(3).lit(), h = holder(g); g.to(B - 4000); g.m.remove(h); assert.notEqual(holder(g), h); const e = g.of('pass').at(-1); assert.equal(e.why, 'left'); assert.equal(g.m.boomAt, g.t + RULES.leastMs); assert.equal(e.boomAt, g.m.boomAt); g.m.remove(holder(g)); assert.ok(g.m.over, 'one alone: the round is over'); assert.deepEqual(g.m.lost, []); assert.ok(g.m.results().every(r => !r.win && !r.lost));
  const f = round(3).lit(), i = holder(f); f.m.online(i, false); f.run(RULES.awayMs - 100); assert.equal(holder(f), i, 'a short break costs nothing'); f.m.online(i, true); f.run(500); assert.equal(holder(f), i); f.m.online(i, false); f.run(RULES.awayMs + 100); assert.notEqual(holder(f), i); assert.equal(f.of('pass').at(-1).why, 'away'); assert.equal(f.m.boomAt, B, 'enough time was left'); f.to(B); const r = f.m.results().find(p => p.id === i); assert.ok(r.away && !r.win && !r.lost);
  const l = round(2); for (const k of [0, 1]) l.put(k, ...FAR[k]); l.run(4000); l.m.remove(1); l.to(RULES.countMs + 50); assert.ok(l.m.over, 'nobody left to hand it to'); assert.equal(l.of('bomb').length, 0);
});
test('the end of the map: pieces fall in waves, the line closes, whoever is outside is not lost', () => {
  const g = round(3, { level: 3 }).lit(), r = g.m.yard.r; assert.equal(shape(RULES.shrinkMs, r), null); assert.equal(shape(RULES.closeTo, r).r, RULES.small); assert.equal(shape(0, r).fallen, 3); g.to(B - 50); assert.deepEqual(g.of('fall').map(e => e.wave), [1, 2, 3]); assert.ok(g.m.stars.every(s => !(g.m.yard.stars[s.i].wave > 0)), 'no star hangs in the air'); assert.ok(g.m.yard.stars.filter(s => !s.wave).length >= 2);
  const far = g.put(1, 20, 0); assert.ok(g.move(1, 20.1, 0), 'sent back outside the line'); assert.equal(far.out, false);
});
test('stars: high places, one point, not with a bomb; boxes: one thing each', () => {
  const g = round(3).lit(), h = holder(g), [a] = others(g, 3), Y = g.m.yard; assert.equal(g.m.stars.length, STARS.alive); assert.equal(g.m.boxes.length, BOXES.alive); assert.ok(Y.stars.every(s => s.y > 1.5), 'stars are up'); const s = g.m.stars[0], S = Y.stars[s.i];
  g.put(h, S.x, S.z, S.y); g.m.pickups(g.P(h)); assert.equal(g.P(h).stars, 0); g.put(h, ...FAR[4]); g.put(a, S.x, S.z, S.y); g.m.pickups(g.P(a)); g.m.pickups(g.P(a)); assert.equal(g.P(a).stars, 1); assert.deepEqual(g.of('gotStar').map(e => [e.id, e.i, e.stars]), [[a, s.i, 1]]); g.put(a, ...FAR[5]); g.run(STARS.backMs + 100); assert.equal(g.m.stars.length, STARS.alive); assert.equal(g.of('star').length, 1); assert.equal(new Set(g.m.stars.map(q => q.i)).size, STARS.alive);
  const [b, c] = g.m.boxes.map(q => Y.boxes[q.i]); g.put(a, b.x, b.z, b.y); g.m.pickups(g.P(a)); assert.ok(g.P(a).item >= 1); assert.equal(g.of('gotBox').length, 1); g.put(a, c.x, c.z, c.y); g.m.pickups(g.P(a)); assert.equal(g.of('gotBox').length, 1, 'the hand is full');
});
test('the three things: a push, a jump, smoke', () => {
  const g = round(4).lit(), [a, c] = others(g, 4), [x, z] = OPEN, item = k => ITEMS.find(i => i.key === k).id; g.run(1000); g.put(holder(g), ...FAR[5]); g.put(a, x, z); g.put(c, x - 2, z); const use = k => { g.P(a).item = item(k); g.m.now = g.t; g.m.ask(a, { k: 'use' }); return g.of('use').at(-1); };
  let e = use('push'); assert.deepEqual(e.push.map(p => p[0]), [c]); assert.ok(e.push[0][1] < -5 && e.push[0][2] > 0); assert.equal(g.P(a).item, 0); g.m.ask(a, { k: 'use' }); assert.equal(g.of('use').length, 1, 'only once'); e = use('spring'); assert.equal(e.item, item('spring')); e = use('smoke'); assert.equal(e.till, g.t + 6000); assert.ok(g.m.hidden(g.P(c))); g.run(6050); assert.equal(g.m.clouds.length, 0);
  g.P(a).item = item('push'); g.P(a).stunTill = g.t + 500; g.m.ask(a, { k: 'use' }); assert.equal(g.P(a).item, item('push'), 'not while stunned');
});
test('a late friend: plays before the bomb is out, watches after; takes the place of a computer player', () => {
  const ev = [], m = new BombMatch({ fill: 4, send: e => ev.push(e) }); m.addAll([{ id: 0, name: 'a', bchar: 5 }]); assert.equal(m.players.size, 4); assert.equal(m.players.get(0).char, 5); assert.ok([...m.players.keys()].slice(1).every(i => i >= BOT_ID)); m.tick(3000); m.join({ id: 1, name: 'b' }); assert.equal(m.players.size, 4); assert.equal(m.people, 2); assert.ok(!m.players.get(1).watch); assert.equal(ev.filter(e => e.k === 'gone').length, 1);
  m.tick(RULES.countMs + 50); const w = m.join({ id: 2, name: 'c' }); assert.ok(w.watch); assert.equal(m.players.size, 5); assert.ok(!m.cars().some(c => c.id === 2)); assert.ok(m.bombs.every(b => b.id !== 2)); assert.equal(m.move(2, { x: 0, y: 0, z: 8, h: 0, v: 0, flags: 0, t: 11000 }), null); m.ask(2, { k: 'pass', to: 0 }); m.whistle(); assert.ok(!m.results().some(r => r.id === 2)); assert.ok(m.results().every(r => !r.win && r.pos === 1), 'stopped: nobody won, nobody lost');
});
test('walking: a run, a slide and a pad are allowed; teleporting, flying, walls and hanging are not', () => {
  const g = round(2), [x, z] = OPEN, home = () => { g.t += 900; return g.put(0, x, z); }, p = home(), go = (dx, dy, dz, n, flags = 0) => { let f = 0; for (let k = 0; k < n; k++) { g.t += 50; if (g.move(0, p.x + dx, p.z + dz, { y: p.y + dy, flags })) f++; } return f; };
  assert.equal(go(-0.37, 0, 0, 16), 0, 'running'); home(); assert.equal(go(-0.6, 0, 0, 10, BF.SLIDE), 0, 'sliding'); home(); assert.ok(go(-1.4, 0, 0, 6) > 0, 'three times too fast'); home(); const far = FAR.map(f => Math.hypot(f[0] - x, f[1] - z)), k = far.indexOf(Math.max(...far)); assert.ok(far[k] > 17); assert.ok(g.move(0, ...FAR[k]), 'across the map'); assert.equal(p.x, x); home(); assert.ok(go(0, 2.6, 0, 3, BF.AIR) > 0, 'straight up like a rocket');
  home(); go(0, 0.5, 0, 4, BF.AIR); assert.ok(go(0, 0, 0, 70, BF.AIR) > 0, 'nobody hangs in the air'); home(); Object.assign(p, { x: WALL[0], z: WALL[1] }); assert.ok(go(0, 0, -0.2, 12) > 0, 'through a wall'); assert.ok(p.z > WALL[1] - gap, 'still outside'); home(); assert.ok(g.move(0, x, z, { y: -3 })); for (const bad of [NaN, Infinity, 1e6, '1', null]) assert.doesNotThrow(() => g.move(0, bad, z)); assert.equal(p.x, x);
});
test('a correction on a very slow line: what was on its way still counts, coming back to the place is no second mistake', () => {
  const g = round(2); g.to(500); const [x, z] = OPEN, p = g.put(0, x, z); g.t += 50; assert.ok(g.move(0, x - 30, z), 'sent back'); const from = g.t; g.t += 50; assert.equal(g.move(0, x - 0.4, z, { t: from - 20 }), null); assert.equal(p.x, x, 'older than the correction: not looked at');
  for (let k = 1; k <= 11; k++) { g.t += 50; assert.equal(g.move(0, x - 0.45 * k, z), null); } assert.ok(p.x < x - 4.5); g.t += 50; assert.equal(g.move(0, x - 0.2, z), null, 'back where the correction put them'); assert.equal(p.x, x - 0.2); g.t += 50; assert.ok(g.move(0, x - 5, z), 'only once');
});
test('people who only run, climb, slide and fall by the rules are never sent back', () => { // the computer's brain moves them, the server checks them like friends
  for (const [level, seed] of [[1, 3], [3, 5], [5, 8]]) {
    let s = seed; const m = new BombMatch({ level, fill: 6, random: () => (s = s * 16807 % 2147483647) / 2147483647 }); m.addAll([]); const all = [...m.players.values()], w = new Map(all.map(p => [p.id, p.w])), lit = []; m.send = e => { if (e.k === 'use' && e.item === 2) spring(w.get(e.id), 13.6); for (const [id, x, y, z] of e.push || []) push(w.get(id), x, y, z); lit.push(e.k); };
    let fixes = 0, climbs = 0; for (const p of all) { p.bot = false; p.w = null; p.hold = null; } for (let t = 50; !m.over; t += 50) { m.tick(t); if (m.over) break; for (const p of all) { const r = w.get(p.id), b = m.bombOf(p.id), sh = m.shape(); p.w = r; const o = p.brain.think(m.view(p, b, sh), 0.05) || {}; p.w = null; stepRunner(r, { ...o, haste: b ? m.rules.haste : 1, still: t < p.stunTill }, 0.05, m.yard, sh); if (r.climb) climbs++; if (m.move(p.id, { x: Math.fround(r.x), y: Math.round(r.y * 100) / 100, z: Math.fround(r.z), h: r.yaw, v: r.pitch, flags: r.flags, t })) { fixes++; Object.assign(r, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, climb: null }); } if (o.pass !== undefined) m.ask(p.id, { k: 'pass', to: o.pass, at: t }); if (o.throw) m.ask(p.id, { k: 'throw', ...o.throw }); if (o.use) m.ask(p.id, { k: 'use' }); } }
    assert.ok(climbs > 5, 'climbed ' + climbs); assert.equal(fixes, 0, `corrections on level ${level}`);
  }
});
test('odd wishes change nothing and never throw', () => {
  const g = round(3).lit(), h = holder(g), [a] = others(g, 3), junk = [null, undefined, true, 0, -1, 1.5, 1e308, NaN, '', 'x', [], [[]], {}, { toString: null }, '__proto__', 'constructor', h]; g.to(B - 8000); const k = () => JSON.stringify([g.m.bombs.map(b => [b.id, !!b.fly]), g.P(a).item]), was = k();
  for (const j of junk) { for (const m of [j, { k: j }, { k: 'pass', to: j }, { k: 'pass', to: j, at: j }, { k: 'throw', yaw: j, pitch: typeof j === 'number' && Math.abs(j) < 1e4 ? 'x' : j }, { k: 'use', x: j }]) for (const who of [h, a, 77, j]) assert.doesNotThrow(() => g.m.ask(who, m)); } assert.equal(k(), was); assert.equal(g.of('throw').length, 0);
});
test('levels: the map, the bombs and the computer change; six computer players play every level to its end, quickly', () => {
  assert.equal(LEVELS.length, 5); for (const L of LEVELS) {
    const m = new BombMatch({ level: L.id, fill: 6 }); m.addAll([]); assert.equal(m.yard.layout, L.layout); let sum = 0, n = 0, top = 0; for (let t = -RULES.countdownMs; !m.over && t < B * 2; t += 50) { const a = performance.now(); m.tick(t); m.cars(); const d = performance.now() - a; sum += d; if (++n > 60) top = Math.max(top, d); for (const p of m.players.values()) { assert.ok(Number.isFinite(p.x + p.y + p.z)); assert.ok(Math.hypot(p.x, p.z) < m.yard.r + 0.1 && p.y > -0.6); } }
    assert.ok(m.over); assert.equal(m.lost.length, L.bombs); const r = m.results(); assert.equal(r.filter(p => p.win).length, 6 - L.bombs); console.log(`level ${L.id}: tick ${(sum / n).toFixed(2)} ms, worst ${top.toFixed(1)}, passes ${r.reduce((k, p) => k + p.passes, 0)}, stars ${r.reduce((k, p) => k + p.stars, 0)}`); assert.ok(sum / n < 5);
  }
  assert.equal(new BombMatch({ level: 99 }).level, 5); assert.equal(new BombMatch({ level: 'x' }).level, 1); assert.equal(new BombMatch({ yard: '__proto__' }).yard.id, 'garage');
});
test('the numbers fit each other', () => { assert.ok(THROW.life * 1000 + THROW.backMs < RULES.throwMs); assert.ok(RULES.leastMs > RULES.lockMs + 3000); assert.ok(RULES.guardMs > RULES.stunMs); assert.ok(BODY.run * LEVELS[0].haste < BODY.slideTop); assert.ok(standAt({ solids: [], r: 9 }, 0, 0, 0) === 0); });
