// The rules of the cup alone: points, ties, who comes and goes, teams, places.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { CFG } from '../shared/config.js';
import { CUP, Cup, award, cupPlaces } from '../shared/cup.js';
import { PLACES, isPlace } from '../shared/places/index.js';
const who = (id, o = {}) => ({ id, name: 'p' + id, color: id, char: id, pchar: id % 4, ...o });
const make = (n, o) => { const c = new Cup(o); c.begin(); for (let k = 0; k < n; k++) c.seat('t' + k, who(k)); return c; };
const race = ids => ids.map((id, k) => ({ id, pos: k + 1 })), war = o => Object.entries(o).map(([id, score]) => ({ id: +id, score })), paint = o => Object.entries(o).map(([id, [points, team]]) => ({ id: +id, points, team }));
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
test('equal points: more rounds won, then the last round, then they share the place', () => {
  const c = make(4); c.list.get('t0').rounds = [{ place: 1, pts: 10, bonus: 0 }, null, null]; c.list.get('t1').rounds = [{ place: 2, pts: 7, bonus: 0 }, { place: 4, pts: 3, bonus: 0 }, null]; c.list.get('t2').rounds = [null, null, { place: 2, pts: 7, bonus: 3 }]; c.list.get('t3').rounds = [{ place: 2, pts: 7, bonus: 0 }, { place: 4, pts: 3, bonus: 0 }, null]; c.round = 3;
  assert.deepEqual(sums(c), [[0, 10, 1], [2, 10, 2], [1, 10, 3], [3, 10, 3]]);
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
  let last = {}; for (let k = 0; k < 60; k++) { const p = cupPlaces(last); for (const kind of CUP.rounds) { assert.ok(isPlace(kind, p[kind])); assert.notEqual(p[kind], last[kind]); } last = p; }
  const c = new Cup({ length: 'long' }), was = c.places; c.redraw(); for (const k of CUP.rounds) assert.notEqual(c.places[k], was[k]); assert.deepEqual([c.settings.laps, c.settings.minutes, c.settings.pminutes, c.settings.track], [3, 3, 3, c.places.race]);
  for (const l of [null, 'x', 5, {}, ['long'], '__proto__']) assert.equal(new Cup({ length: l }).length, 'short'); assert.ok(PLACES.race.length > 1);
});
test('inside the phone of the host: ws-shim.js for `ws`, and timers that are plain numbers like in a worker', async t => {
  registerHooks({ resolve: (s, c, next) => (s === 'ws' && c.parentURL?.endsWith('/rooms.js') ? { url: new URL('../src/app/ws-shim.js', import.meta.url).href, shortCircuit: true } : next(s, c)) });
  const { Hub } = await import('../netlify/server/rooms.js'), { createBridge, frame, IN, OUT } = await import('../src/app/ws-shim.js'), errors = t.mock.method(console, 'error'), was = { ...CUP }; CUP.nextMs = 30; t.after(() => Object.assign(CUP, was));
  for (const k of ['Timeout', 'Interval']) { const set = globalThis['set' + k], clear = globalThis['clear' + k], all = new Map(); let n = 0; globalThis['set' + k] = (...a) => { all.set(++n, set(...a)); return n; }; globalThis['clear' + k] = i => { clear(all.get(i) ?? i); all.delete(i); }; t.after(() => { globalThis['set' + k] = set; globalThis['clear' + k] = clear; }); }
  const hub = new Hub(), log = { 1: [], 2: [] }, bridge = createBridge(hub, f => { if (f[0] === OUT.text) log[f[4]].push(JSON.parse(new TextDecoder().decode(f.subarray(5)))); }), say = (id, o) => bridge.frame(frame(IN.text, id, JSON.stringify(o))), last = (id, k) => log[id].findLast(m => m.t === k), until = async f => { for (let k = 0; !f(); k++) { assert.ok(k < 400, 'timeout ' + f); await new Promise(r => setTimeout(r, 5)); } };
  for (const id of [1, 2]) { bridge.frame(frame(IN.open, id, 'x')); say(id, { t: id === 1 ? 'create' : 'join', code: last(1, 'joined')?.code, name: 'n' + id, v: CFG.v, token: 'phone-cup-token-' + id }); }
  say(1, { t: 'cfg', kind: 'cup' }); say(1, { t: 'start' }); const r = [...hub.rooms.values()][0]; assert.equal(last(2, 'start').room.cup.on, true);
  for (const kind of CUP.rounds) { await until(() => r.state === 'racing' && r.kind === kind); r.startAt = hub.now() - 1000; if (kind === 'paint') r.battle.whistle(); r.endAt = 1; await until(() => last(2, 'results')?.room.cup.round === CUP.rounds.indexOf(kind) + 1); }
  assert.ok(last(1, 'results').room.cup.over); assert.equal(errors.mock.callCount(), 0); bridge.close();
});
