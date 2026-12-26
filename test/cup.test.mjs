// The rules of the cup alone: points, ties, who comes and goes, teams, places.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { CFG } from '../shared/config.js';
import { CUP, Cup, award, breakTimes, cupPlaces, standings, totalOf } from '../shared/cup.js';
import { PLACES, PLACE_KEY, isPlace } from '../shared/places/index.js';
CUP.modes.length = 3; // most of these tests count with race, war and paint; the bomb joins where they say so
const who = (id, o = {}) => ({ id, name: 'p' + id, color: id, char: id, pchar: id % 4, ...o });
// order: as if it had been drawn like this
const make = (n, o, order = CUP.modes) => { const c = new Cup(o); c.begin(); c.order = [...order]; for (let k = 0; k < n; k++) c.seat('t' + k, who(k)); return c; };
const race = ids => ids.map((id, k) => ({ id, pos: k + 1 })), war = o => Object.entries(o).map(([id, score]) => ({ id: +id, score })), paint = o => Object.entries(o).map(([id, [points, team]]) => ({ id: +id, points, team }));
const bomb = (n, out) => Array.from({ length: n }, (_, id) => ({ id, lost: id === out }));
const withBomb = t => { const was = PLACES.bomb; CUP.modes.push('bomb'); PLACES.bomb = [{ id: 'yard' }, { id: 'roof' }]; t.after(() => { CUP.modes.pop(); PLACES.bomb = was; }); };
const sums = c => c.table().map(r => [r.id, r.total, r.place]);

test('points by place, the same result shares them, the bonus is for the winning team only', () => {
  assert.deepEqual(award('race', race([4, 2, 0, 1, 3, 5])).map(r => [r.id, r.pts]), [[4, 10], [2, 7], [0, 5], [1, 3], [3, 2], [5, 1]]);
  assert.deepEqual(award('war', war({ 0: 3, 1: 5, 2: 3, 3: 0 })).map(r => [r.place, r.pts]), [[2, 7], [1, 10], [2, 7], [4, 3]]);
  const l = paint({ 0: [50, 0], 1: [90, 1], 2: [10, 0] }); assert.deepEqual(award('paint', l, 0).map(r => r.pts + r.bonus), [10, 10, 8]); assert.ok(award('paint', l, -1).every(r => !r.bonus)); assert.deepEqual(award('race', []), []);
});
test('a whole cup: totals, wins, the end', () => {
  const c = make(3); assert.deepEqual([c.kind, c.over, c.table().length], ['race', false, 3]); c.finish(race([0, 1, 2])); assert.equal(c.kind, 'war'); c.finish(war({ 0: 1, 1: 4, 2: 4 })); assert.deepEqual(sums(c), [[1, 17, 1], [2, 15, 2], [0, 15, 3]], 'the better last round');
  c.finish(paint({ 0: [5, 0], 1: [1, 1], 2: [9, 1] }), 1); assert.ok(c.over); assert.deepEqual(sums(c), [[2, 28, 1], [1, 25, 2], [0, 22, 3]]); assert.equal(c.kind, 'paint'); const t = JSON.stringify(c.info()); c.finish(race([0, 1, 2])); assert.equal(JSON.stringify(c.info()), t, 'nothing after the end');
});
test('equal points: more first places, more second ones and so on, then the last round, then they share the place', () => {
  const c = make(4); c.list.get('t0').rounds = [{ place: 1, pts: 10, bonus: 0 }, null, null]; c.list.get('t1').rounds = [{ place: 2, pts: 7, bonus: 0 }, { place: 4, pts: 3, bonus: 0 }, null]; c.list.get('t2').rounds = [null, null, { place: 2, pts: 7, bonus: 3 }]; c.list.get('t3').rounds = [{ place: 2, pts: 7, bonus: 0 }, { place: 4, pts: 3, bonus: 0 }, null]; c.round = 3;
  assert.deepEqual(sums(c), [[0, 10, 1], [1, 10, 2], [3, 10, 2], [2, 10, 4]]);
});
test('the order: every mode once, every order comes up, only among those that are left, secret until its draw', () => {
  const seen = new Map(); for (let k = 0; k < 600; k++) {
    const c = new Cup(); assert.deepEqual([c.info().order, c.info().id, c.on], [[], '', false], 'nothing is told before the start'); c.begin(); c.seat('a', who(0)); assert.deepEqual([...c.order].sort(), [...CUP.modes].sort()); seen.set(c.order.join(), (seen.get(c.order.join()) || 0) + 1);
    const was = [...c.order]; for (let r = 0; r < 3; r++) { assert.equal(c.kind, was[r]); assert.deepEqual(c.info().order, was.slice(0, r + 1), 'not a word about the rounds after'); c.finish([]); } assert.deepEqual(c.info().order, was); assert.equal(c.kind, was[2]);
  }
  assert.equal(seen.size, 6); for (const n of seen.values()) assert.ok(n > 60, 'none is rare'); const one = new Cup({ random: () => 0.999999 }); one.begin(); assert.equal(new Set(one.order).size, 3); const ids = new Set(Array.from({ length: 50 }, () => { const c = new Cup(); c.begin(); return c.id; })); assert.equal(ids.size, 50);
});
test('the times of a break: table, draw, landing, start; the last one is only shown', () => {
  const c = make(2); let t = c.rest(1000, 500); assert.deepEqual(t, { drawAt: 1500, landAt: 1500 + CUP.spinMs, nextAt: 1500 + CUP.spinMs + CUP.showMs }); assert.deepEqual([c.info().drawAt, c.info().landAt, c.info().nextAt], Object.values(t));
  c.finish([]); c.finish([]); t = c.rest(0, 0); assert.equal(t.landAt, CUP.revealMs); c.finish([]); assert.deepEqual(c.times, { drawAt: 0, landAt: 0, nextAt: 0 }); assert.equal(breakTimes(5, 1).landAt, 5 + CUP.revealMs);
});
test('pass the bomb: +4 and -4, never below zero, added up in order', () => {
  assert.deepEqual(award('bomb', bomb(3, 1)), [{ id: 0, place: 1, pts: 4, bonus: 0 }, { id: 1, place: 2, pts: -4, bonus: 0 }, { id: 2, place: 1, pts: 4, bonus: 0 }]); assert.ok(award('bomb', bomb(3, -1)).every(r => r.pts === 4), 'in nobody\'s hand');
  const r = pts => ({ pts, bonus: 0 }); assert.equal(totalOf([r(-4), r(10)]), 10); assert.equal(totalOf([r(3), r(-4), null, r(7)]), 7); assert.equal(totalOf([r(10), r(-4)]), 6); assert.equal(totalOf([null]), 0); assert.equal(totalOf([]), 0);
});
test('a fourth mode: the bomb first, in the middle and last', t => {
  withBomb(t); const rounds = { race: race([0, 1, 2]), war: war({ 0: 1, 1: 9, 2: 5 }), paint: paint({ 0: [5, 0], 1: [4, 1], 2: [3, 1] }), bomb: bomb(3, 0) }, play = order => { const c = make(3, {}, order); assert.equal(c.info().modes.length, 4); assert.ok(isPlace('bomb', c.places.bomb)); assert.equal(c.settings.yard, c.places.bomb); const steps = order.map(k => { assert.equal(c.kind, k); c.finish(rounds[k], 0); return sums(c); }); assert.ok(c.over); return steps; };
  // race 10 7 5, war 5 10 7, paint 13 7 5
  const first = play(['bomb', 'race', 'war', 'paint']); assert.deepEqual(first[0], [[1, 4, 1], [2, 4, 1], [0, 0, 3]], 'the loser stands behind the others at once'); assert.deepEqual(first[3], [[0, 28, 1], [1, 28, 2], [2, 21, 3]], 'nothing to lose yet; 28 each: more first places');
  const middle = play(['race', 'bomb', 'war', 'paint']); assert.deepEqual(middle[1], [[1, 11, 1], [2, 9, 2], [0, 6, 3]]); assert.deepEqual(middle[3], [[1, 28, 1], [0, 24, 2], [2, 21, 3]]); const end = play(['race', 'war', 'paint', 'bomb']); assert.deepEqual(end[3], [[1, 28, 1], [0, 24, 2], [2, 21, 3]]);
  const c = make(3, {}, ['bomb', 'race', 'war', 'paint']); c.finish(rounds.bomb); const row = c.table().find(q => q.id === 0); assert.deepEqual(row.rounds, [{ place: 2, pts: -4, bonus: 0 }], 'the page can show the loss at a total of 0'); assert.ok(c.table().every(q => q.wins === 0), 'being spared is no win'); c.seat('late', who(3)); assert.equal(c.table().find(q => q.id === 3).total, 0); assert.ok(c.table().at(-1).id === 0, 'who came late stands before the one who lost');
  const seen = new Set(); for (let k = 0; k < 400; k++) { const o = new Cup(); o.begin(); assert.equal(new Set(o.order).size, 4); seen.add(o.order.join()); } assert.equal(seen.size, 24); let last = {}; for (let k = 0; k < 20; k++) { const p = cupPlaces(last); assert.notEqual(p.bomb, last.bomb); last = p; } PLACES.bomb.length = 1; assert.equal(cupPlaces({ bomb: 'yard' }).bomb, 'yard', 'a mode with a single place');
});
test('the bomb and ties: its places never count, its last round does', t => {
  withBomb(t); const c = make(2, {}, ['bomb', 'race', 'war', 'paint']); c.finish(bomb(2, -1)); assert.deepEqual(sums(c), [[0, 4, 1], [1, 4, 1]], 'both spared: both first'); c.finish(race([0, 1])); c.finish(war({ 0: 1, 1: 2 })); assert.deepEqual(sums(c), [[1, 21, 1], [0, 21, 2]]); c.finish(paint({ 0: [5, 0], 1: [5, 1] })); assert.deepEqual(sums(c), [[0, 31, 1], [1, 31, 1]], 'equal in everything: both first');
  const d = make(3, {}, ['race', 'war', 'paint', 'bomb']); for (const [k, r] of [['t0', [6, 2, 2, 4]], ['t1', [10, -8, 0, 4]], ['t2', [6, 0, 0, 8]]]) d.list.get(k).rounds = r.map((pts, i) => ({ pts, bonus: 0, place: i === 3 ? 1 : 3 })); d.round = 4; assert.deepEqual(sums(d).map(r => r[1]), [14, 14, 6]); assert.equal(d.table()[0].id, 2, 'the same total and the same places: the better last round');
});
test('the order before a round, for the page: standings() of the rounds cut short is what the table was', t => {
  withBomb(t); let n = 5; const rnd = m => (n = (n * 7919 + 13) % 104729) % m; for (let k = 0; k < 200; k++) {
    const c = make(6), olds = []; for (const kind of c.order) { const rows = [0, 1, 2, 3, 4, 5].map(id => ({ id, pos: 1 + rnd(6), score: rnd(4), points: rnd(4), team: id % 2, out: id === n % 6 })); olds.push(JSON.stringify(sums(c))); c.finish(rows, rnd(3) - 1); }
    const now = c.table(); olds.forEach((o, i) => assert.equal(JSON.stringify(standings(now.map(r => ({ ...r, rounds: r.rounds.slice(0, i) })), c.order).map(r => [r.id, r.total, r.place])), o)); assert.ok(now.every(r => r.total >= 0));
  }
});
test('leaving and coming back, a stranger on the same seat', () => {
  const c = make(3); c.finish(race([1, 0, 2])); c.drop('t1'); c.seat('x', who(1, { name: 'new' })); assert.deepEqual(sums(c), [[0, 7, 1], [2, 5, 2], [1, 0, 3]]); assert.deepEqual(c.table()[2].rounds, [null]);
  c.finish(war({ 0: 0, 1: 9, 2: 1 })); assert.equal(c.table().find(r => r.id === 1).total, 10); c.seat('t1', who(3)); assert.deepEqual(c.table().find(r => r.id === 3).rounds, [{ place: 1, pts: 10, bonus: 0 }, null]); assert.equal(c.table().length, 4);
});
test('the podium stays as it is: leavers keep their place, nobody new comes in, seat numbers never meet', () => {
  const c = make(3); for (const r of [race([0, 1, 2]), war({ 0: 3, 1: 2, 2: 1 }), paint({ 0: [3, 0], 1: [2, 1], 2: [1, 1] })]) c.finish(r, 0);
  c.drop('t0'); assert.equal(c.table()[0].name, 'p0'); assert.equal(c.seat('x', who(0, { name: 'new' })), null); c.seat('x', who(1)); const t = c.table(); assert.deepEqual(t.map(r => r.name), ['p0', 'p1', 'p2']); assert.ok(t[0].id < 0 && t[1].id < 0 && t[0].id !== t[1].id); c.seat('t0', who(4)); assert.equal(c.table()[0].id, 4);
});
test('teams are even, also when somebody is away', () => {
  for (let n = 1; n <= 6; n++) { const c = make(n); c.finish(race([...Array(n).keys()])); const v = [...c.teams().values()]; assert.ok(Math.abs(v.filter(k => !k).length - v.filter(k => k).length) <= 1); }
  const c = make(6); c.finish(race([0, 1, 2, 3, 4, 5])); assert.deepEqual([...c.teams()], [[0, 0], [1, 1], [2, 1], [3, 0], [4, 0], [5, 1]]); const t = c.teams([0, 3, 4]); assert.deepEqual([0, 3, 4].map(k => t.get(k)), [0, 1, 1]); assert.equal(t.size, 6);
});
test('places are real and never the last ones; lengths; settings', () => {
  let last = {}; for (let k = 0; k < 60; k++) { const p = cupPlaces(last); for (const kind of CUP.modes) { assert.ok(isPlace(kind, p[kind])); assert.notEqual(p[kind], last[kind]); } last = p; }
  const c = new Cup({ length: 'long' }), was = c.places; c.redraw(); for (const k of CUP.modes) assert.notEqual(c.places[k], was[k]); assert.deepEqual([c.settings.laps, c.settings.minutes, c.settings.pminutes, c.settings.track], [3, 3, 3, c.places.race]);
  for (const l of [null, 'x', 5, {}, ['long'], '__proto__']) assert.equal(new Cup({ length: l }).length, 'short'); assert.ok(PLACES.race.length > 1);
});
test('inside the phone of the host: ws-shim.js for `ws`, and timers that are plain numbers like in a worker', async t => {
  registerHooks({ resolve: (s, c, next) => (s === 'ws' && c.parentURL?.endsWith('/rooms.js') ? { url: new URL('../src/app/ws-shim.js', import.meta.url).href, shortCircuit: true } : next(s, c)) });
  const { Hub } = await import('../netlify/server/rooms.js'), { createBridge, frame, IN, OUT } = await import('../src/app/ws-shim.js'), errors = t.mock.method(console, 'error'), was = { ...CUP }; CUP.tableMs = CUP.spinMs = CUP.revealMs = CUP.showMs = 15; t.after(() => Object.assign(CUP, was));
  for (const k of ['Timeout', 'Interval']) { const set = globalThis['set' + k], clear = globalThis['clear' + k], all = new Map(); let n = 0; globalThis['set' + k] = (...a) => { all.set(++n, set(...a)); return n; }; globalThis['clear' + k] = i => { clear(all.get(i) ?? i); all.delete(i); }; t.after(() => { globalThis['set' + k] = set; globalThis['clear' + k] = clear; }); }
  const hub = new Hub(), log = { 1: [], 2: [] }, bridge = createBridge(hub, f => { if (f[0] === OUT.text) log[f[4]].push(JSON.parse(new TextDecoder().decode(f.subarray(5)))); }), say = (id, o) => bridge.frame(frame(IN.text, id, JSON.stringify(o))), last = (id, k) => log[id].findLast(m => m.t === k), until = async f => { for (let k = 0; !f(); k++) { assert.ok(k < 400, 'timeout ' + f); await new Promise(r => setTimeout(r, 5)); } };
  for (const id of [1, 2]) { bridge.frame(frame(IN.open, id, 'x')); say(id, { t: id === 1 ? 'create' : 'join', code: last(1, 'joined')?.code, name: 'n' + id, v: CFG.v, token: 'phone-cup-token-' + id }); }
  say(1, { t: 'cfg', kind: 'cup' }); say(1, { t: 'start' }); const r = [...hub.rooms.values()][0]; assert.equal(r.state, 'results'); assert.equal(last(2, 'room').cup.on, true); const { order } = r.cup;
  for (const [i, kind] of order.entries()) { await until(() => r.state === 'racing' && r.kind === kind); r.startAt = hub.now() - 1000; if (kind === 'paint') r.battle.whistle(); r.endAt = 1; await until(() => last(2, 'results')?.room.cup.round === i + 1); }
  assert.ok(last(1, 'results').room.cup.over); assert.equal(errors.mock.callCount(), 0); bridge.close();
});
