// Paint mode: the rules one by one, and people with real physics over real sockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';
import { Hub } from '../netlify/server/rooms.js';
import { PaintMatch, leapAt, slamAt } from '../netlify/server/paint.js';
import { RULES, WEAPONS, BOMB, SPECIALS, PF, BOT_ID } from '../shared/paint/config.js';
import { MAP } from '../shared/paint/map.js';
import { createGrid, readDrop, DROP } from '../shared/paint/grid.js';
import { newWalker, stepWalker, muzzle, aimDirs, flight, bodyHit } from '../shared/paint/sim.js';
import { packUp, readSnap } from '../shared/protocol.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what = '', ms = 8000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(5); } };
const same = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
const apply = (grid, d) => { const v = new DataView(d.buffer, d.byteOffset, d.byteLength); for (let o = 0; o < d.length; o += DROP) grid.splat(readDrop(v, o)); };

// ---- the rules alone
function field(teams = [0, 1], o = {}, weapons = []) { // no computer players; everybody can be put anywhere
  const ev = [], sheet = createGrid(), m = new PaintMatch({ minutes: 3, size: 0, random: () => 0.37, send: (e, only) => ev.push(only === undefined ? e : { ...e, only }), ink: d => { g.inks++; apply(sheet, d); }, ...o });
  const g = { m, ev, sheet, inks: 0, n: 0, t: 0, P: k => m.players.get(k), of: k => ev.filter(e => e.k === k) };
  m.addAll(teams.map((team, id) => ({ id, team, char: id, name: 'n' + id, color: id, weapon: weapons[id] || 0 })));
  g.run = ms => { for (const end = g.t + ms; g.t < end;) { g.t = Math.min(end, g.t + 50); m.tick(g.t); } };
  g.put = (id, x, z, y = 0, yaw = 0) => { const p = m.players.get(id); Object.assign(p, { x, y, z, yaw, flags: 0, hold: null, busy: null, slack: 1.5, airAt: 0, safeTill: 0, solid: { x, y, z }, hist: [[g.t, x, y, z]], t: g.t - 50 }); return p; };
  g.shoot = (id, yaw, pitch = 0, q = {}) => { const p = m.players.get(id), a = muzzle({ x: p.x, y: p.y, z: p.z, yaw, team: p.team }, MAP); m.ask(id, { k: 'shoot', w: p.weapon, ...a, yaw, pitch, charge: 1, air: false, seed: 4, n: ++g.n, ...q }); return id * 1e7 + g.n; };
  g.move = (id, x, z, q = {}) => { const p = m.players.get(id); m.now = g.t; return m.move(id, { x, y: p.y, z, h: p.yaw, v: 0, steer: 0, flags: 0, t: g.t, ...q }); };
  g.fill = (x, z, team, r = 3) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const G of [m.grid, sheet]) G.splat({ x: x + a * r, y: 0.1, z: z + b * r, r, team, seed: 3 }); };
  g.run(3000); return g;
}
// open floor of the middle field: x -10, z 8 and around; nothing stands there
test('shots paint, cost ink, and the client that only applies drops holds the same sheet', () => {
  const g = field(), p = g.put(0, -8, 9, 0, 0); g.put(1, 20, -40, 2); for (let k = 0; k < 30; k++) { g.shoot(0, 0.02 * k); g.run(100); } g.run(1500);
  assert.ok(g.m.points(p) > 5, 'square metres ' + g.m.points(p)); assert.ok(p.ink < 85, 'ink ' + p.ink); assert.equal(g.of('shot').length, 30); assert.ok(p.special > 0); assert.ok(same(g.m.grid.cells, g.sheet.cells)); assert.equal(g.m.grid.count[1], 0);
  const late = createGrid(); late.unpack(g.m.sheet()); assert.ok(same(late.cells, g.sheet.cells)); assert.deepEqual([...late.count], [...g.m.grid.count]); assert.ok(g.inks <= g.t / 50, 'one message a tick');
  assert.equal(g.of('stat').at(-1).list.find(l => l[0] === 0)[1], g.m.points(p));
});
test('rate, tank, refill standing and diving', () => {
  const g = field(), p = g.put(0, -8, 9); for (let k = 0; k < 100; k++) { g.shoot(0, 0); g.run(10); } const n = g.of('shot').length; assert.ok(n >= 9 && n <= 14, 'in one second ' + n);
  p.ink = 0.5; p.ink = 0; p.usedAt = g.t; g.run(300); assert.equal(p.ink, 0); p.ink = -1.5; g.shoot(0, 0); assert.ok(g.of('tank').some(e => e.only === 0)); p.ink = 0; g.run(1100); const stand = p.ink; assert.ok(stand > 5 && stand < 11, 'standing ' + stand);
  g.fill(-8, 9, 0); g.move(0, -8, 9.02, { flags: PF.DIVE }); g.run(1000); assert.ok(p.ink - stand > 34 && p.ink - stand < 42, 'diving ' + (p.ink - stand)); g.fill(-8, 9, 1); const a = p.ink; g.run(1000); assert.ok(p.ink - a < 11, 'not in the other colour');
});
test('a true hit counts once, four splash, false ones never; points, five seconds, half the special', () => {
  const HP1 = 100 - WEAPONS[0].dmg, g = field([0, 1, 0]), a = g.put(0, -8, 9), b = g.put(1, -8, 3), c = g.put(2, -5, 9); b.special = 80;
  const good = () => { const id = g.shoot(0, 0, 0, { seed: 7 }), s = g.m.shots.get(id), h = bodyHit(s.ways[0], 0, 9, b); assert.ok(h, 'on target'); return [id, h]; }, tell = (id, h, o = {}, who = 0) => g.m.ask(who, { k: 'hit', shot: id, target: 1, x: h.x, y: h.y, z: h.z, ...o });
  let [id, h] = good(); g.run(200); tell(id, h, {}, 1); tell(id, h, { target: 2 }); tell(id, h, { x: h.x + 9 }); tell(id, h, { y: h.y + 5 }); tell(77, h); assert.equal(b.hp, 100); assert.equal(c.hp, 100); tell(id, h); assert.equal(b.hp, HP1); tell(id, h); assert.equal(b.hp, HP1, 'twice');
  const far = g.shoot(0, Math.PI); g.run(150); tell(far, h); assert.equal(b.hp, HP1, 'shot the other way'); b.hist = [[g.t, b.x + 9, 0, b.z]]; b.x += 9; [id, h] = [g.shoot(0, 0, 0, { seed: 7 }), h]; g.run(150); tell(id, h); assert.equal(b.hp, HP1, 'it was not there'); g.put(1, -8, 3);
  for (let k = 0; k < Math.ceil(100 / WEAPONS[0].dmg) - 1; k++) { [id, h] = good(); g.run(200); tell(id, h); } assert.ok(b.out); assert.equal(a.splats, 1); assert.equal(b.outs, 1); assert.equal(b.special, 40); const o = g.of('out')[0]; assert.deepEqual([o.id, o.by, o.w], [1, 0, 0]); assert.equal(o.back, Math.round(b.back));
  g.run(4900); assert.ok(b.out); g.run(200); assert.ok(!b.out && b.hp === 100 && b.y === 3.5 && b.ink === 100); assert.ok(g.m.isSafe(b)); g.run(RULES.safeMs); assert.ok(!g.m.isSafe(b));
});
test('a hit takes the rest of the paint away', () => { const paint = hit => { const g = field(); g.put(0, -8, 9); const b = g.put(1, -8, 5), id = g.shoot(0, 0, 0, { seed: 7 }), h = bodyHit(g.m.shots.get(id).ways[0], 0, 9, b); if (hit) g.m.ask(0, { k: 'hit', shot: id, target: 1, x: h.x, y: h.y, z: h.z }); g.run(1500); return g.m.grid.count[0]; }; assert.ok(paint(true) < paint(false)); });
test('life comes back; the other colour hurts, but not to the end', () => {
  const g = field(), p = g.put(0, -8, 9); p.hp = 40; p.hurtAt = g.t; g.run(950); assert.equal(p.hp, 40); g.run(2050); assert.ok(p.hp > 58 && p.hp < 70, 'slowly on foot ' + p.hp); g.fill(-8, 9, 0); g.move(0, -8, 9.02, { flags: PF.DIVE }); g.run(600); assert.equal(p.hp, 100, 'fast in the own paint'); g.move(0, -8, 9); assert.ok(g.of('heal').length); g.fill(-8, 9, 1); g.run(6000); assert.equal(p.hp, RULES.foePaintFloor); assert.ok(g.of('hurt').every(e => e.from === -1 && e.w === 'paint'));
});
test('the drum: a wide way, ink per metre, runs people over, the fan costs more', () => {
  const g = field([0, 1], {}, [1, 0]), p = g.put(0, -10, 9), b = g.put(1, -10, -1); for (let k = 0; k < 35; k++) { g.t += 50; assert.equal(g.move(0, -10, 9 - k * 0.32, { flags: PF.ROLL }), null); g.m.tick(g.t); if (b.out) break; }
  assert.ok(b.out, 'run over'); assert.equal(g.of('out')[0].w, 1); const way = 9 - p.z; assert.ok(Math.abs(p.ink - (100 - way * WEAPONS[1].rollInk)) < 1, 'ink ' + p.ink); const m2 = g.m.points(p); assert.ok(m2 > way * 1.6 && m2 < way * 3 + 8, `${m2} m2 on ${way} m`); const ink = p.ink; g.shoot(0, 0); assert.ok(Math.abs(ink - p.ink - WEAPONS[1].ink) < 0.01); assert.equal(g.m.shots.values().next().value.ways.length, WEAPONS[1].pellets);
  p.ink = 0; const n = g.m.grid.count[0]; g.m.rain = []; for (let k = 0; k < 6; k++) { g.t += 50; g.move(0, -10, p.z + 0.3, { flags: PF.ROLL }); g.m.land(g.t); } assert.equal(g.m.grid.count[0], n, 'dry');
});
test('bomb: price, wait, damage by distance, walls', () => {
  const g = field([0, 1, 1, 0]), p = g.put(0, -8, 9), throwIt = () => { const a = muzzle({ ...p, yaw: 0 }, MAP); g.m.ask(0, { k: 'bomb', ...a, yaw: 0, pitch: 0, n: ++g.n, seed: 1 }); return [...g.m.shots.values()].at(-1); }; const s = throwIt(); assert.equal(s.w, BOMB.id); assert.equal(p.ink, 100 - BOMB.ink); g.run(900); assert.equal(p.ink, 100 - BOMB.ink, 'nothing comes in for a second'); throwIt(); assert.equal(g.of('shot').length, 1, 'the tank is not full enough');
  const e = s.ways[0].end; g.put(1, e.x + 0.6, e.z); g.put(2, e.x, e.z - 4.8); const mate = g.put(3, e.x - 0.5, e.z); g.run(e.t * 1000 - 1000); assert.equal(g.of('boom').length, 0); g.run(200); assert.equal(g.of('boom').length, 1); assert.ok(g.P(1).out); assert.ok(g.P(2).hp < 80 && g.P(2).hp > 0, 'edge ' + g.P(2).hp); assert.equal(mate.hp, 100); assert.ok(g.m.points(p) > 15, 'a big blot ' + g.m.points(p));
});
test('burst pops in the air and splashes; a direct hit is not counted twice', () => {
  const g = field([0, 1, 1], {}, [3]), p = g.put(0, -8, 9); let id = g.shoot(0, 0), s = g.m.shots.get(id), e = s.ways[0].end; g.put(1, e.x + 1.6, e.z); g.put(2, e.x, e.z - 9); g.run(e.t * 1000 + 60); const q = g.P(1); assert.ok(q.hp <= 50 && q.hp >= 30, 'two splashes are enough ' + q.hp); assert.equal(g.of('boom').length, 1);
  g.put(1, -8, 4).hp = 100; g.run(900); id = g.shoot(0, 0); s = g.m.shots.get(id); const h = bodyHit(s.ways[0], 0, 9, q); assert.ok(h); g.put(2, -7, 4).hp = 100; g.m.ask(0, { k: 'hit', shot: id, target: 1, ...h }); assert.ok(q.out); assert.ok(g.P(2).hp < 100 && !g.P(2).out, 'beside it'); g.run(700); assert.equal(g.of('boom').length, 2, 'not again');
});
test('brush: cuts at once, three take somebody out, a cut counts once; laid down it runs fast in a narrow line', () => {
  const W = WEAPONS[4], g = field([0, 1], {}, [4]), p = g.put(0, -8, 9), b = g.put(1, -8, 7); let cuts = 0; while (!b.out && cuts < 9) { const id = g.shoot(0, 0), s = g.m.shots.get(id); assert.ok(s, 'at its rate ' + cuts); cuts++; let told = 0; s.ways.forEach(f => { const h = bodyHit(f, 0, 9, b); if (h) { told++; g.m.ask(0, { k: 'hit', shot: id, target: 1, ...h }); } }); assert.ok(told > 1, 'several drops meet them'); assert.equal(b.hp, Math.max(0, 100 - cuts * W.dmg)); g.run(1000 / W.rate); }
  assert.equal(cuts, 3); const q = field([0], {}, [4]), r = q.put(0, -10, 9); for (let k = 0; k < 24; k++) { q.t += 50; assert.equal(q.move(0, -10, 9 - k * 0.44, { flags: PF.ROLL }), null, 'no correction at its speed'); q.m.tick(q.t); } const way = 9 - r.z, m2 = q.m.points(r); assert.ok(way > 9 && m2 > way * 0.9 && m2 < way * W.rollWidth * 1.35 + 3, `${m2} m2 on ${way} m`);
});
test('bucket: one wave counts once for each person, two take somebody out, over cover too', () => {
  const W = WEAPONS[5], g = field([0, 1, 1], {}, [5]); g.put(0, -8, 9); const b = g.put(1, -8, 4.5), c = g.put(2, -7.6, 6.5); const wave = () => { const id = g.shoot(0, 0), s = g.m.shots.get(id); assert.equal(s.ways.length, W.pellets); for (const q of [b, c]) s.ways.forEach(f => { const h = bodyHit(f, 0, 9, q); if (h) g.m.ask(0, { k: 'hit', shot: id, target: q.id, ...h }); }); g.run(1000 / W.rate); };
  wave(); assert.equal(b.hp, 100 - W.dmg); assert.ok(c.hp === 100 - W.dmg || c.hp === 100); wave(); assert.ok(b.out);
  const flat = { solids: [{ id: 0, x0: -40, x1: 40, y0: -3, y1: 0, z0: -40, z1: 40, kind: 'floor', paint: true, tag: 'f' }, { id: 1, x0: -3, x1: 3, y0: 0, y1: 1.5, z0: -4.4, z1: -4, kind: 'wall', paint: true, tag: 'c' }], water: -9 }, over = w => aimDirs(w, 0, 0.12, 3).some(d => bodyHit(flight(flat, w, 0, 1.22, 0, d, 0, 1), 0, 9, { x: 0, y: 0, z: -6.6 })); assert.ok(over(5), 'over a wall'); assert.ok(!over(0), 'a straight shot flies past');
});
test('charger: strength and price follow the time held', () => {
  const g = field([0, 1], {}, [2]), p = g.put(0, -8, 9), b = g.put(1, -8, -8); const go = charge => { const ink = p.ink, id = g.shoot(0, 0, -0.01, { charge }), s = g.m.shots.get(id); const h = s && bodyHit(s.ways[0], 0, 9, b); if (h) g.m.ask(0, { k: 'hit', shot: id, target: 1, ...h }); return [ink - p.ink, s?.charge]; };
  g.run(1000); assert.equal(Math.round(go(1)[0]), WEAPONS[2].ink); assert.ok(b.out); g.put(1, -8, 4); b.out = false; b.hp = 100; g.run(450); const [cost, charge] = go(1); assert.ok(charge < 0.85, 'not held long enough ' + charge); assert.ok(cost < WEAPONS[2].ink); assert.ok(!b.out && b.hp < 60, 'hp ' + b.hp);
});
test('a full charge goes through people, a partial one never takes anybody out', () => {
  const g = field([0, 1, 1], {}, [2]), p = g.put(0, -8, 9), b = g.put(1, -8, 3), c = g.put(2, -8, -4), tell = charge => { const id = g.shoot(0, 0, -0.01, { charge }), s = g.m.shots.get(id); for (const q of [b, c]) { const h = bodyHit(s.ways[0], 0, 9, q); if (h) for (let n = 0; n < 2; n++) g.m.ask(0, { k: 'hit', shot: id, target: q.id, ...h }); } };
  p.shotAt = -1e9; tell(0.95); assert.ok(b.hp >= 20 && b.hp < 30 && !b.out, 'hp ' + b.hp); assert.equal(c.hp, 100, 'stops in the first'); g.run(1500); b.hp = 100; tell(1); assert.ok(b.out && c.out);
});
test('damage falls with the way: sprayer and roller; the leap roll makes one long line', () => {
  const at = (w, z) => { const g = field([0, 1], {}, [w]); g.put(0, -8, 9); const b = g.put(1, -8, z), id = g.shoot(0, 0, w ? 0 : 0.02, { seed: 7 }), s = g.m.shots.get(id); b.hp = 400; s.ways.forEach(f => { const h = bodyHit(f, 0, 9, b); if (h) g.m.ask(0, { k: 'hit', shot: id, target: 1, ...h }); }); return 400 - b.hp; };
  assert.equal(at(0, 4), 36); assert.ok(at(0, -4) < 32); assert.ok(at(1, 6) >= 100, 'one swing from near'); const far = [4.4, 4, 3.6].map(z => at(1, z)).find(v => v > 0 && v < 150) || 0; assert.ok(far > 0 && far < 150, 'far ' + far);
  const reach = air => { const w = { x: -8, y: 0, z: 9, yaw: 0, team: 0 }, m = muzzle(w, MAP), e = aimDirs(1, 0, 0, 5, air).map(d => flight(MAP, 1, m.x, m.y, m.z, d, 0, 1).end); return { long: 9 - Math.min(...e.map(q => q.z)), wide: Math.max(...e.map(q => q.x)) - Math.min(...e.map(q => q.x)) }; }, A = reach(true), G = reach(false); assert.ok(A.long > G.long + 1.5, `${A.long} ${G.long}`); assert.ok(A.wide < G.wide / 3);
});
test('turning round in one leap: the speed stays, the next hit loses a little', () => {
  const g = field(), p = g.put(0, -8, 9), w = newWalker({ x: -8, y: 0, z: 9, yaw: 0 }, 0); for (let z = 14; z > -6; z -= 3) g.fill(-8, z, 0); let n = 0; const go = (inp, ticks) => { for (let k = 0; k < ticks; k++) { for (let q = 0; q < 3; q++) stepWalker(w, { mx: 0, mz: 0, yaw: 0, pitch: 0, dive: true, jump: false, ...inp }, 1 / 60, g.sheet); g.t += 50; if (g.move(0, w.x, w.z, { y: w.y, flags: w.flags & 31 })) n++; g.m.tick(g.t); } };
  go({ mz: 1 }, 12); assert.ok(w.vz < -11); go({ mz: -1 }, 1); go({ mz: -1, jump: true }, 1); assert.equal(w.spins, 1); assert.ok(w.vz > 10, 'speed ' + w.vz); go({ mz: -1 }, 2); assert.equal(g.of('spin').length, 1); g.m.hurt(p, g.P(1), 0, 36, p.x, 1, p.z); assert.equal(p.hp, 94); g.m.hurt(p, g.P(1), 0, 36, p.x, 1, p.z); assert.equal(p.hp, 58); go({ mz: -1 }, 20); assert.equal(n, 0, 'no corrections');
  const v = newWalker({ x: -8, y: 0, z: 9, yaw: 0 }, 0); for (let k = 0; k < 40; k++) stepWalker(v, { mx: 0, mz: 1, yaw: 0, pitch: 0, dive: true, jump: k > 36 }, 1 / 60, g.sheet); assert.equal(v.spins, 0, 'straight on it is a plain jump');
});
test('storm: rains for its time, hurts only the others, does not fill the bar', () => {
  const g = field([0, 1, 0], { random: Math.random }), p = g.put(0, -8, 9), b = g.put(1, 0, 0), c = g.put(2, 0, 0); g.m.ask(0, { k: 'special', yaw: 0 }); assert.equal(g.of('storm').length, 0, 'not full'); p.special = 100; g.m.ask(0, { k: 'special', yaw: 0 }); const e = g.of('storm')[0]; assert.equal(e.until - e.at, SPECIALS.storm.ms); assert.equal(p.special, 0); assert.equal(g.m.info().storms.length, 1);
  g.put(1, e.x + 0.3, e.z - 1); g.put(2, e.x, e.z - 1); g.run(e.at - g.t + 2000); assert.ok(b.hp < 45 && b.hp > 5, 'hp ' + b.hp); assert.equal(c.hp, 100); g.put(1, 20, -40, 2); g.run(5600); assert.equal(g.m.storms.length, 0); assert.ok(g.m.points(p) > 45, 'm2 ' + g.m.points(p)); assert.equal(p.special, 0); assert.ok(same(g.m.grid.cells, g.sheet.cells));
});
test('slam: safe on the way, strong in the middle, paints a round place', () => {
  const g = field([0, 1, 1], {}, [1]), p = g.put(0, -8, 9); g.put(1, -8, 6.5); g.put(2, -8, 3.4); p.special = 100; g.m.ask(0, { k: 'special' }); assert.equal(g.of('slam').length, 1); g.run(500); assert.ok(p.y > 5); assert.ok(g.m.isSafe(p)); assert.ok(g.m.flags(p) & PF.BUSY); assert.ok(Math.abs(slamAt(g.of('slam')[0], g.t).y - p.y) < 0.01); assert.equal(g.move(0, 0, 0), null); assert.equal(p.x, -8);
  g.run(700); assert.equal(g.of('slammed').length, 1); assert.equal(p.y, 0); assert.ok(g.P(1).out); assert.ok(!g.P(2).out && g.P(2).hp < 45, 'edge ' + g.P(2).hp); assert.ok(g.m.points(p) > 60, 'm2 ' + g.m.points(p)); assert.ok(p.special === 0);
});
test('leap to a team mate and home', () => {
  const g = field([0, 1, 0]), p = g.put(0, -8, 9), c = g.put(2, -20, -8); g.m.ask(0, { k: 'leap', to: 1 }); g.m.ask(0, { k: 'leap', to: 0 }); g.m.ask(0, { k: 'leap', to: 'x' }); assert.equal(g.of('leap').length, 0); g.m.ask(0, { k: 'leap', to: 2 }); const e = g.of('leap')[0]; assert.deepEqual([e.tx, e.tz], [-20, -8]); g.run(500); assert.ok(!g.m.isSafe(p) && p.x === -8); g.run(1400); assert.ok(g.m.isSafe(p) && p.y > 10); assert.ok(Math.abs(leapAt(e, g.t).y - p.y) < 0.01); g.run(e.land - g.t + 10); assert.ok(p.x === c.x && p.z === c.z && !p.busy);
  assert.equal(g.move(0, -8, 9), null, 'an old packet'); g.run(200); assert.equal(g.move(0, -20, -7.8), null); assert.equal(p.z, -7.8); g.m.ask(0, { k: 'leap', to: -1 }); g.run(RULES.leap.readyMs + RULES.leap.flyMs + 60); assert.equal(p.y, 3.5);
});
test('walking: speed by paint, walls, the gate, the river, the air', () => {
  const g = field(), p = g.put(0, -8, 9), go = (dx, dz, flags, n = 30, dy = 0) => { let f = 0; for (let k = 0; k < n; k++) { g.t += 50; if (g.move(0, p.x + dx, p.z + dz, { flags, y: p.y + dy })) f++; } g.t += 300; p.hold = null; return f; };
  assert.equal(go(0, -0.31, 0), 0, 'a run'); g.put(0, -8, 9); assert.ok(go(0, -0.55, 0) > 0, 'too fast on bare ground'); g.put(0, -8, 9); assert.ok(go(0, -0.55, PF.DIVE) > 0, 'no fast dive on bare ground'); for (let z = 9; z > -9; z -= 3) g.fill(-8, z, 0); p.limAt = -1e9; g.put(0, -8, 9); assert.equal(go(0, -0.55, PF.DIVE), 0, 'a dive'); for (let z = 9; z > -9; z -= 3) g.fill(-8, z, 1); g.t += 900; g.put(0, -8, 9); assert.ok(go(0, -0.31, 0, 40) > 0, 'slow in the other colour');
  g.t += 900; g.put(0, 0, 5); assert.ok(go(0, -0.25, 0, 10) > 0, 'through a wall'); assert.ok(p.z > 3.9); g.put(0, 0, -36, 2); go(0, -0.3, 0, 20); assert.ok(p.z > -39, 'not on their deck'); g.put(0, -8, 9); assert.ok(go(0, 0, PF.AIR, 6, 1.4) > 0, 'flying'); g.put(0, -8, 9); assert.ok(go(0, 0, 0, 3, 1) + go(0, 0, 0, 60) > 0, 'hanging');
  g.put(0, 25.5, 15); assert.equal(g.move(0, 25.6, 15, { y: -2.5 }), null); assert.ok(p.out); const o = g.of('out').at(-1); assert.deepEqual([o.w, o.by], ['river', -1]);
});
test('the special fills by painting, faster in the last minute', () => {
  const gain = t => { const g = field(), p = g.put(0, -8, 9); g.t = t; g.m.was = t; g.put(1, 20, -40, 2); for (let k = 0; k < 10; k++) { g.shoot(0, k / 5); g.run(110); } g.run(1200); return [p.special / g.m.points(p), g]; }, [a] = gain(5000), [b, g] = gain(125000); assert.ok(Math.abs(b / a - RULES.special.lastMinute) < 0.12, `${a} ${b}`); assert.equal(g.of('last').length, 1); const p = g.P(0); p.special = 99.9; g.shoot(0, Math.PI); g.run(1500); assert.equal(p.special, 100); assert.equal(g.of('ready').length, 1); assert.equal(g.of('ready')[0].only, 0);
});
test('the whistle: shares, winner, order of the results, nothing after it', () => {
  const g = field([0, 1, 1]); g.put(0, -8, 9); g.put(1, 8, -9); g.fill(-8, 9, 0, 2); g.m.players.get(0).cells = 900; g.m.players.get(1).cells = 160; g.m.players.get(2).cells = 5000; g.t = 179900; g.run(200); const w = g.of('whistle')[0]; assert.equal(w.win, 0); assert.ok(w.share[0] > 0 && w.share[1] === 0); assert.ok(g.m.over); assert.deepEqual(g.m.results().map(r => [r.id, r.pos, r.points, r.win]), [[0, 1, 56, true], [2, 2, 313, false], [1, 3, 10, false]]);
  const n = g.ev.length; g.shoot(0, 0); g.m.tick(190000); g.m.whistle(); assert.equal(g.ev.length, n); const d = field(); d.m.whistle(); assert.equal(d.m.win, -1); assert.ok(d.m.results().every(r => !r.win));
});
test('computer players fill the teams, give way and come back', () => {
  const ev = [], m = new PaintMatch({ size: 2, send: e => ev.push(e) }), n = (k, bot) => [...m.players.values()].filter(p => p.team === k && p.bot === bot).length; m.addAll([{ id: 0, team: 1, name: 'a' }]); assert.deepEqual([n(0, true), n(1, true), n(1, false)], [2, 1, 1]); assert.ok(m.states().every(s => s.name && s.bot === (s.id >= BOT_ID))); m.tick(100);
  m.join({ id: 1, team: 0, name: 'b' }); assert.deepEqual([n(0, true), n(0, false)], [1, 1]); assert.equal(ev.filter(e => e.k === 'gone').length, 1); m.join({ id: 2, team: 1, name: 'c' }); m.join({ id: 3, team: 1, name: 'd' }); assert.deepEqual([n(0, true) + n(0, false), n(1, true), n(1, false)], [3, 0, 3]); m.remove(1); assert.equal(n(0, true), 3); m.remove(3); assert.deepEqual([n(0, true), n(1, false) + n(1, true)], [2, 2]);
});
test('six computer players: a whole match, cheap, honest, the same sheet everywhere', () => {
  const sheet = createGrid(), ev = {}, m = new PaintMatch({ minutes: 3, size: 3, send: e => { ev[e.k] = (ev[e.k] || 0) + 1; }, ink: d => apply(sheet, d) }); m.addAll([]); let sum = 0, top = 0, n = 0; for (let t = 50; !m.over; t += 50) { const a = performance.now(); m.tick(t); m.cars(); const d = performance.now() - a; sum += d; n++; if (n > 40) top = Math.max(top, d); }
  console.log('bots', JSON.stringify(ev), 'share', m.share(), 'tick ms', (sum / n).toFixed(2), 'worst', top.toFixed(1), JSON.stringify(m.results().map(r => [r.points, r.splats, r.outs, r.weapon]))); assert.ok(same(sheet.cells, m.grid.cells)); assert.ok(m.share()[0] + m.share()[1] > 0.35, 'most of the floor is painted'); assert.ok(sum / n < 5, 'ms a tick ' + sum / n); assert.equal(m.results().reduce((k, r) => k + r.splats, 0) <= m.results().reduce((k, r) => k + r.outs, 0), true);
});

// ---- over sockets: people with the real physics, who shoot at the floor and at whom they see
class Walker {
  constructor(url, name, now, o = {}) { Object.assign(this, { url, name, now, token: 'paint' + Math.random().toString(36).slice(2).padEnd(14, 'x'), log: [], ev: [], fixes: 0, n: 0, claims: 0, sheets: 0, grid: createGrid(), flying: [], play: false }, o); }
  open(first) {
    return new Promise((ok, bad) => {
      const ws = this.ws = new WebSocket(this.url); ws.binaryType = 'arraybuffer'; ws.on('error', bad); ws.on('open', () => ws.send(JSON.stringify({ name: this.name, token: this.token, v: 3, ...first }))); ws.on('close', () => clearInterval(this.loop));
      const later = (f, q) => { if (!this.lag) return f(); q.push(f); setTimeout(() => q.shift()(), this.lag * (0.6 + Math.random() * 0.8)); }, inn = [], outq = [], raw = ws.send.bind(ws); ws.send = d => later(() => ws.readyState === 1 && raw(d), outq); // an uneven line, in order
      ws.on('message', (d, bin) => later(() => {
        if (bin) { const u = new Uint8Array(d); if (u[0] === 3) { assert.equal(u.length, 4 + ((u[2] << 8) | u[3]) * 8); apply(this.grid, u.slice(4)); } else if (u[0] === 4) { this.sheets++; this.grid.unpack(u.subarray(2)); } else this.last = readSnap(d); return; } const m = JSON.parse(d); this.log.push(m); if (m.room) this.room = m.room;
        if (m.t === 'joined') { this.me = m.you; this.code = m.code; this.room = m; if (m.race) this.begin(m.race); ok(m); } if (m.t === 'err') ok(m); if (m.t === 'room') this.room = m;
        if (m.t === 'start') { this.results = null; this.grid.clear(); this.begin(m.race); } if (m.t === 'results') { this.results = m; clearInterval(this.loop); } if (m.t === 'fix') { this.fixes++; if (this.w) Object.assign(this.w, { x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0 }); }
        if (m.t === 'paint') this.heard(m.e);
      }, inn));
    });
  }
  say(o) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
  begin(r) { this.race = r; const s = r.states?.find(q => q.id === this.me); clearInterval(this.loop); if (!s) return; this.team = s.team; this.weapon = s.weapon; this.w = newWalker(s.spawn, s.team); this.out = !!s.back; this.ink = 100; this.next = 0; let t = this.now() - r.at; this.loop = setInterval(() => { const n = this.now() - r.at; if (n - t > 3000) t = n; while (t < n) { t += 50; if (t > 0) this.step(t); } }, 12); }
  heard(e) { this.ev.push(e); if (!this.w || e.id !== this.me) { if (e.k === 'tank') this.ink = e.ink; return; } if (e.k === 'out') this.out = true; if (e.k === 'spawn') { this.w = newWalker(e, this.team); this.out = false; this.ink = 100; this.weapon = e.weapon; } }
  step(t) {
    const team = id => this.room.players.find(p => p.id === id)?.team ?? this.race.states.find(p => p.id === id)?.team ?? this.ev.findLast(e => e.k === 'spawn' && e.id === id)?.team, foes = (this.last?.cars || []).filter(c => c.id !== this.me && team(c.id) !== this.team && !(c.flags & (PF.OUT | PF.SAFE)));
    this.flying = this.flying.filter(s => { const a = s.upTo, b = s.upTo = (t - s.at) / 1000; for (const q of foes) { const h = bodyHit(s.f, a, b, { x: q.x, y: q.y, z: q.z, dive: !!(q.flags & PF.DIVE) }); if (h) { this.claims++; this.say({ t: 'paint', k: 'hit', shot: s.id, target: q.id, x: h.x, y: h.y, z: h.z }); return false; } } return b < s.f.end.t; });
    if (this.out) return; const w = this.w; let input = { mx: 0, mz: 0, yaw: w.yaw, pitch: 0 }, fire = false;
    if (this.play) { // to the middle and around, sprays, dives when dry
      if (!this.goal || Math.hypot(this.goal.x - w.x, this.goal.z - w.z) < 2 || t > this.goal.till) this.goal = { x: Math.random() * 36 - 24, z: this.team ? Math.random() * 26 - 24 : 24 - Math.random() * 26, till: t + 5000 }; const G = w.y > 3 ? { x: w.x, z: this.team ? -30 : 30 } : this.goal, foe = foes.find(q => Math.hypot(q.x - w.x, q.z - w.z) < 9 && Math.abs(q.y - w.y) < 1), go = Math.atan2(-(G.x - w.x), -(G.z - w.z)) + (this.stuck > 4 ? 1.6 : 0); if (this.ink < 12) this.dry = true; if (this.ink > 80) this.dry = false;
      const yaw = foe && !this.dry ? Math.atan2(-(foe.x - w.x), -(foe.z - w.z)) : go; input = { mx: 0, mz: 1, yaw, pitch: foe ? -0.03 : -0.25, jump: this.stuck > 2, dive: !!this.dry }; fire = !this.dry; if (w.x > 21 || Math.abs(w.x) > 24) input.yaw = w.x > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    const x = w.x, z = w.z, W = WEAPONS[this.weapon]; stepWalker(w, input, 0.05, this.grid, { speed: fire ? W.walk : null }); this.stuck = input.mz && Math.hypot(w.x - x, w.z - z) < 0.08 ? (this.stuck || 0) + 1 : 0; this.send(t); if (!fire) this.ink = Math.min(100, this.ink + (w.dive && w.own ? 38 : 9) * 0.05); else if (t >= this.next) { this.next = t + 1000 / W.rate; this.ink -= W.ink; this.shoot(t); }
  }
  send(t) { const w = this.w; if (this.ws.readyState === 1) this.ws.send(packUp(this.race.no, t, { x: w.x, y: w.y, z: w.z, h: w.yaw, v: w.pitch, steer: 0, item: this.weapon, flags: w.flags })); }
  shoot(t, o = {}) { const w = this.w, m = muzzle(w, MAP), seed = (Math.random() * 1e9) | 0, n = ++this.n; this.say({ t: 'paint', k: 'shoot', w: this.weapon, ...m, yaw: w.yaw, pitch: w.pitch, charge: 1, air: !w.ground, seed, n, ...o }); for (const d of aimDirs(this.weapon, w.yaw, w.pitch, seed, !w.ground)) this.flying.push({ id: this.me * 1e7 + n, at: t, upTo: 0, f: flight(MAP, this.weapon, m.x, m.y, m.z, d, this.team, 1) }); }
}
async function setup(t, speed = 1) {
  const errors = t.mock.method(console, 'error'), t0 = Date.now(), s = {}, now = s.now = () => t0 + (Date.now() - t0) * speed, hub = s.hub = new Hub(now), srv = createServer(); hub.attach(srv); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const all = [];
  t.after(() => { for (const b of all) clearInterval(b.loop); hub.close(); for (const w of hub.wss.clients) w.terminate(); srv.close(); srv.closeAllConnections(); assert.deepEqual(errors.mock.calls.map(c => String(c.arguments[1]?.stack || c.arguments)), [], 'a handler threw'); });
  s.one = (n, o) => { const b = new Walker(`ws://127.0.0.1:${srv.address().port}/ws`, n, now, o); all.push(b); return b; };
  s.group = async (n, cfg, o) => { const l = []; for (let k = 0; k < n; k++) { l.push(s.one('p' + k, o)); await l[k].open(k ? { t: 'join', code: l[0].code } : { t: 'create' }); } l[0].say({ t: 'cfg', kind: 'paint', pminutes: 2, size: 2, ...cfg }); await until(() => l.at(-1).room.kind === 'paint', 'config'); s.roomOf = hub.rooms.get(l[0].code); return l; };
  s.go = async l => { l[0].say({ t: 'start' }); await until(() => l.every(b => b.race?.kind === 'paint' && b.race.no === s.roomOf.raceNo && b.room.state === 'racing'), 'start'); }; s.skipTo = ms => { const r = s.roomOf; r.startAt = s.now() - ms; for (const p of r.battle.players.values()) p.t = -1; }; return s;
}
test('a whole match over sockets: 2 people with lag and 4 computer players, no false corrections, equal sheets, results, rematch, then a race', { timeout: 60000 }, async t => {
  const s = await setup(t, 6), l = await s.group(2, { size: 3 }, { play: true, lag: 110 / 6 }), [a, b] = l; b.say({ t: 'set', weapon: 0, char: 3 }); await until(() => a.room.players[1].char === 3); await s.go(l); const match = s.roomOf.battle, hit = match.hit, lost = [], refuse = match.refuse; let true_ = 0, refused = 0; match.refuse = function (p) { refused++; refuse.call(this, p); }; match.hit = function (p, o) { const q = match.players.get(o.target), fair = this.shots.has(o.shot) && q && !q.out && !this.isSafe(q), n = [...this.shots.get(o.shot)?.spent || []].filter(Boolean).length; hit.call(this, p, o); if (fair) { if (this.shots.get(o.shot)?.spent.filter(Boolean).length > n) true_++; else lost.push([o, q.x, q.y, q.z]); } }; assert.equal(a.race.states.length, 6); assert.equal(a.race.states.filter(q => q.bot).length, 4); assert.equal(a.race.endAt, 120000);
  await until(() => a.ev.some(e => e.k === 'whistle') && b.ev.some(e => e.k === 'whistle'), 'whistle', 40000); await sleep(80); for (const p of l) assert.ok(same(p.grid.cells, match.grid.cells), 'equal sheets'); await until(() => l.every(p => p.results), 'results'); const r = a.results, kinds = {}; for (const e of a.ev) kinds[e.k] = (kinds[e.k] || 0) + 1;
  const accepted = a.ev.filter(e => e.k === 'hurt' && (e.from === a.me || e.from === b.me)).length; console.log(JSON.stringify(kinds), 'share', r.share, 'fixes', l.map(p => p.fixes), 'hits', accepted, 'of', a.claims + b.claims, JSON.stringify(r.list.map(p => [p.id, p.team, p.points, p.splats, p.outs])));
  assert.equal(r.kind, 'paint'); assert.equal(r.list.length, 6); assert.equal(r.win, r.share[0] > r.share[1] ? 0 : 1); assert.ok(r.list[0].win); for (const p of r.list) assert.equal(p.win, p.team === r.win); assert.ok(r.list.filter(p => !p.bot).every(p => p.points > 60), 'people painted'); assert.ok(l.reduce((n, p) => n + p.fixes, 0) <= 3, 'corrections ' + l.map(p => p.fixes)); assert.ok(refused < (a.n + b.n) * 0.06 + 4, `shots refused ${refused} of ${a.n + b.n}`); assert.ok(lost.length <= 1 + true_ * 0.1, `true hits lost ${lost.length} of ${lost.length + true_} ${JSON.stringify(lost)}`);
  assert.ok(a.last.cars.filter(c => c.id >= BOT_ID).every(c => !(c.flags & 512)), 'computer players are never away'); await s.go(l); assert.equal(s.roomOf.raceNo, 2); s.skipTo(3000); await sleep(50); a.say({ t: 'end' }); await until(() => b.results, 'the host stops it', 9000); a.say({ t: 'cfg', kind: 'race' }); a.say({ t: 'start' }); await until(() => s.roomOf.state === 'racing' && !s.roomOf.battle, 'racing after paint');
});
test('config, late friend with the sheet, a lost line, leaving, both teams needed without the computer', async t => {
  const s = await setup(t), [a, b] = await s.group(2, { size: 0 }), room = s.roomOf; b.say({ t: 'cfg', size: 3 }); b.say({ t: 'set', team: a.room.players[0].team, weapon: 1 }); await until(() => a.room.players[1].weapon === 1); assert.equal(room.size, 0); a.say({ t: 'set', team: room.players.get(b.me).team }); await sleep(40); a.say({ t: 'start' }); await sleep(60); assert.equal(room.state, 'lobby', 'an empty team');
  a.say({ t: 'cfg', size: 2, skill: 0.9, pminutes: 5 }); await until(() => b.room.pminutes === 5 && b.room.size === 2 && b.room.skill === 0.9); a.say({ t: 'set', team: 0 }); b.say({ t: 'set', team: 1 }); await until(() => room.players.get(b.me).team === 1); await s.go([a, b]); assert.equal(room.battle.players.get(b.me).weapon, 1); s.skipTo(2500); a.play = true; const m = room.battle; await until(() => m.points(m.players.get(a.me)) > 3 && m.grid.count[1] + m.grid.count[0] > 300, 'paint');
  m.players.get(a.me).special = 100; a.say({ t: 'paint', k: 'special', yaw: a.team ? Math.PI : 0 }); await until(() => m.storms.length); const c = s.one('late'), j = await c.open({ t: 'join', code: a.code }); await until(() => c.sheets === 1); assert.equal(j.race.storms.length, 1); assert.equal(j.race.kind, 'paint'); assert.ok(j.race.states.some(p => p.id === c.me)); assert.equal(m.players.size, 4); assert.equal([...m.players.values()].filter(p => p.bot).length, 1); await until(() => b.ev.some(e => e.k === 'gone') && b.ev.some(e => e.k === 'spawn' && e.id === c.me && e.name === 'late'));
  const equal = async (...l) => { let ok = false; for (let k = 0; k < 100 && !ok; k++) { ok = l.every(p => same(p.grid.cells, m.grid.cells)); await sleep(7); } assert.ok(ok, 'equal sheets'); }; await equal(a, b, c);
  const q = m.players.get(b.me); q.hp = 60; q.hurtAt = m.now + 1e6; q.cells = 1600; q.special = 44; const at = q.x; b.ws.terminate(); await until(() => !room.players.get(b.me).client); assert.ok(m.isSafe(q)); await sleep(300); const r = await b.open({ t: 'rejoin', code: a.code }); assert.equal(r.race.me.hp, 60); assert.ok(r.race.me.special >= 44); assert.ok(r.race.states.find(p => p.id === b.me).points >= 100); assert.ok(Math.abs(r.race.me.x - at) < 0.1); await until(() => b.sheets === 1); await equal(a, b, c);
  c.say({ t: 'leave' }); await until(() => !m.players.has(c.me)); assert.equal(m.players.size, 4); a.say({ t: 'leave' }); b.say({ t: 'leave' }); await until(() => !room.players.size); await until(() => room.loop === null);
});
test('no message can break the room', async t => {
  const s = await setup(t), [a, b] = await s.group(2), room = s.roomOf, junk = [null, true, -2, 1.5, 1e308, '', '__proto__', 'constructor', [], [[]], {}, { toString: 1, valueOf: 1 }, '\ud800'];
  for (const live of [false, true]) {
    if (live) { await s.go([a, b]); clearInterval(b.loop); s.skipTo(2000); await until(() => room.battle.now > 0); for (const p of room.battle.players.values()) p.special = 100; }
    for (const j of junk) { a.say({ t: 'cfg', kind: j, pminutes: j, size: j, skill: j }); b.say({ t: 'set', team: j, char: j, weapon: j }); b.say({ t: 'paint', k: j }); b.say({ t: 'war', k: 'shoot', w: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, n: 4 }); const at = b.w || { x: 0, y: 0, z: 0 };
      for (const k of ['shoot', 'bomb', 'hit', 'special', 'leap', 'weapon']) { b.say({ t: 'paint', k, w: j, x: j, y: j, z: j, yaw: j, pitch: j, charge: j, air: j, seed: j, n: j, shot: j, target: j, to: j }); b.say({ t: 'paint', k, w: 0, x: at.x, y: at.y + 1.2, z: at.z, yaw: 1e4, pitch: j ?? 9, charge: j, air: j, seed: j, n: ++b.n, shot: b.me * 1e7 + b.n - 1, target: j, to: j }); } await sleep(30); }
  }
  for (const v of [NaN, Infinity, 1e38]) b.ws.send(packUp(1, 2500, { x: v, z: v, y: v, h: v, v, steer: v, flags: 255, item: 255 })); for (let n = 0; n < 40; n++) { const r = randomBytes(24); r[0] = r[3] = 1; b.ws.send(r); }
  await sleep(200); assert.ok(room.loop && room.players.get(b.me).client); assert.deepEqual([room.kind, room.size, room.pminutes], ['paint', 2, 2]); for (const p of room.battle.players.values()) assert.ok(Number.isFinite(p.x + p.y + p.z + p.hp + p.ink + p.special));
});
test('alone in the page: the same rules behind the same members as net', async () => {
  const { createPaintSolo } = await import('../src/paint/solo.js'); let clock = 0; const n = createPaintSolo({ name: 'x', weapon: 1, minutes: 2, size: 2, clock: () => clock, manual: true }), got = {}, grid = createGrid(); let list = null; n.on('paint', e => { got[e.k] = (got[e.k] || 0) + 1; }); n.on('ink', d => apply(grid, d)); n.on('results', r => { list = r; }); n.start(); assert.equal(n.race.states.length, 4); assert.equal(n.race.spawn.y, 3.5); assert.equal(n.cars().length, 3);
  const w = newWalker(n.race.spawn, 0); while (!list) { clock += 33; const t = n.raceTime(); if (t > 0 && t < 9000) { stepWalker(w, { mz: t < 5000 ? 1 : 0, mx: 0, yaw: 0, pitch: 0 }, 0.033, grid); n.send({ x: w.x, y: w.y, z: w.z, h: w.yaw, v: 0, steer: 0, item: 1, flags: w.flags | PF.ROLL }); } n.tick(); if (n.race && clock % 990 === 0) { const c = n.cars(); assert.ok(c.length === 3 && c.every(q => q.player?.name && Number.isFinite(q.x + q.h))); await null; } if (clock > 1e6) assert.fail('no end'); }
  assert.equal(list.length, 4); assert.equal(n.lastWar.kind, 'paint'); assert.ok(got.stat > 100 && got.whistle === 1 && got.shot > 50, JSON.stringify(got)); assert.ok(list.find(p => p.id === 0).points > 5, 'my own roller');
});
test('the browser client: events, sheets, shot ids, states with the computer players, results', async t => {
  globalThis.addEventListener ||= () => {}; globalThis.document ||= { hidden: false, addEventListener() {} }; globalThis.location ||= { protocol: 'http:', host: 'none' }; const own = globalThis.WebSocket; globalThis.WebSocket = WebSocket; const nets = []; t.after(() => { nets.forEach(n => n.close()); globalThis.WebSocket = own; });
  const s = await setup(t), { createNet } = await import('../src/net/net.js'), url = s.one('x').url, client = () => { globalThis.sessionStorage = (m => ({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }))(new Map()); const n = createNet({ url }); n.got = []; n.grid = createGrid(); n.on('paint', e => n.got.push(e)); n.on('ink', d => apply(n.grid, d)); n.on('sheet', b => { n.sheet = true; n.grid.unpack(b); }); n.on('results', l => { n.list = l; }); nets.push(n); return n; };
  const a = client(); a.create('a'); await until(() => a.room); a.config({ kind: 'paint', size: 0 }); await until(() => a.room.kind === 'paint' && a.room.size === 0); assert.equal(a.canStart, false); a.config({ size: 2 }); a.set({ weapon: 3 }); await until(() => a.room.size === 2 && a.room.players[0].weapon === 3); assert.equal(a.canStart, true); a.start(); await until(() => a.race); assert.equal(a.race.kind, 'paint'); assert.equal(a.race.states.length, 4); assert.equal(a.race.spawn.y, 3.5); assert.ok(a.race.racing && !a.race.late);
  const room = s.hub.rooms.get(a.room.code), m = room.battle; room.startAt = s.now() - 2000; a.race.at = room.startAt; const w = newWalker(a.race.spawn, a.room.players[0].team); await until(() => a.cars().length === 3); const id = a.paint.shoot({ w: 3, ...muzzle(w, MAP), yaw: w.yaw, pitch: 0, charge: 1, air: false, seed: 9 }); await until(() => a.got.some(e => e.k === 'shot' && e.id === id && e.from === a.me), 'own shot');
  await until(() => m.grid.count[0] + m.grid.count[1] > 200, 'paint', 12000); assert.ok(a.cars().every(c => c.player?.bot && Number.isFinite(c.x + c.h + c.v))); const b = client(); b.join(a.room.code, 'b'); await until(() => b.sheet); assert.ok(b.race.late && b.race.states.length === 4); await until(() => a.race.states.some(q => q.id === b.me && q.name === 'b') && a.race.states.length === 4, 'states'); await sleep(120); a.end(); await until(() => a.race.over && b.race.over); await sleep(30); assert.ok(same(a.grid.cells, m.grid.cells) && same(b.grid.cells, m.grid.cells)); assert.deepEqual(a.race.share, m.share());
  room.endAt = s.now(); await until(() => a.list && b.list); assert.equal(a.lastKind, 'paint'); assert.equal(a.lastWar.kind, 'paint'); assert.deepEqual(a.lastWar.share, a.lastWar.share.map(Number)); assert.equal(a.race, null); assert.equal(a.list.length, 4);
});
test('a bomb that meets somebody goes off there: they are out, and the ground takes the colour', () => {
  const g = field(), p = g.put(0, -8, 9), foe = g.put(1, -8, 4); g.m.ask(0, { k: 'bomb', ...muzzle({ ...p, yaw: 0 }, MAP), yaw: 0, pitch: 0, n: 1, seed: 1 }); g.run(700); assert.ok(foe.out, 'out at once, before the fuse'); assert.equal(g.of('boom').length, 1); assert.equal(g.of('out')[0].w, BOMB.id); assert.ok(g.m.grid.count[0] / 16 > 18, `${g.m.grid.count[0] / 16} m2`); g.run(3000); assert.equal(g.of('boom').length, 1, 'goes off once');
});
test('bomb rush: bombs without a tank for its time; shield: nothing gets through and the ground is painted', () => {
  let g = field(), p = g.put(0, -8, 9); p.weapon = 2; p.special = 100; g.m.ask(0, { k: 'special', yaw: 0 }); assert.equal(g.of('boost')[0].kind, 'rush'); p.ink = 0; for (let k = 1; k < 5; k++) { g.m.ask(0, { k: 'bomb', ...muzzle({ ...p, yaw: 0 }, MAP), yaw: 0, pitch: 0.3, n: k, seed: 1 }); g.run(450); } assert.equal(g.of('shot').length, 4);
  g = field(); p = g.put(0, -8, 9); p.weapon = 3; p.special = 100; g.m.ask(0, { k: 'special', yaw: 0 }); g.put(1, -8, 14); g.m.ask(1, { k: 'bomb', ...muzzle({ x: -8, y: 0, z: 14, yaw: 0, team: 1 }, MAP), yaw: 0, pitch: 0, n: 1, seed: 1 }); g.run(2000); assert.equal(p.hp, 100); assert.ok(g.m.grid.count[0] > 80); g.run(6000); assert.ok(!g.m.isSafe(p));
});
