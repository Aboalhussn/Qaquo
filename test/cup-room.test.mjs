// The cup in a room: real sockets. Only the time is cut short and the scores of the rounds are set, except in the first test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Hub } from '../netlify/server/rooms.js';
import { Bot } from './bot.mjs';
import { CUP, Cup } from '../shared/cup.js';
import { PLACES, PLACE_KEY } from '../shared/places/index.js';
import { CFG } from '../shared/config.js';
import { RULES } from '../shared/battle/config.js';
import { RULES as BOMB } from '../shared/bomb/config.js';
import { RULES as PAINT } from '../shared/paint/config.js';
CUP.modes.length = 3; // most of these tests count with race, war and paint; the bomb joins where they say so
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what = '', ms = 6000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(5); } };
const LONG = 60000, KEYS = { race: 'track', war: 'arena', paint: 'map' };
RULES.resultsDelayMs = PAINT.endShowMs = 20; Object.assign(CUP, { tableMs: LONG, spinMs: 30, revealMs: 20, showMs: 20, retryMs: 40, backMs: 80 });
// The order is fixed for most tests: race, war, paint. order = null leaves it to the draw.
let order = CUP.modes; const begin = Cup.prototype.begin; Cup.prototype.begin = function () { begin.call(this); if (order) this.order = [...order]; }; const drawn = (t, o = null) => { order = o; t.after(() => { order = CUP.modes; }); };
const quick = (t, o) => { const was = { ...CUP }; Object.assign(CUP, o); t.after(() => Object.assign(CUP, was)); };
class Friend extends Bot { race(r) { this.now0 = r; clearInterval(this.loop); if (!r.kind) super.race(r); } get cup() { return this.room.cup; } }

async function setup(t, speed = 1) {
  const errors = t.mock.method(console, 'error'), t0 = Date.now(), now = () => t0 + (Date.now() - t0) * speed, hub = new Hub(now), srv = createServer(), all = []; hub.attach(srv); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  t.after(() => { for (const b of all) { clearInterval(b.loop); clearInterval(b.ping); } hub.close(); for (const w of hub.wss.clients) w.terminate(); srv.close(); srv.closeAllConnections(); assert.deepEqual(errors.mock.calls.map(c => String(c.arguments[1]?.stack || c.arguments)), [], 'a handler threw'); });
  const s = { hub, now };
  s.one = (name, o) => { const b = new Friend(`ws://127.0.0.1:${srv.address().port}/ws`, name, { now, idle: speed === 1, ...o }); all.push(b); const open = b.open.bind(b); b.open = async m => { clearInterval(b.ping); const wait = open(m); b.ws.on('message', (d, bin) => { const q = !bin && JSON.parse(d); if (q.room) b.room = q.room; }); const j = await wait; if (j.t === 'joined') await until(() => b.log.findLast(q => q.t === 'joined') === j && b.log.at(-1) !== j, 'the room after joined'); return j; }; return b; };
  s.group = async (n, cfg = {}, o) => { const l = []; for (let k = 0; k < n; k++) { l.push(s.one('p' + k, o)); await l[k].open(k ? { t: 'join', code: l[0].code } : { t: 'create' }); } s.r = hub.rooms.get(l[0].code); l[0].say({ t: 'cfg', kind: 'cup', ...cfg }); await until(() => l.every(b => b.cup), 'cup chosen'); return l; };
  s.on = async (l, kind) => { await until(() => s.r.state === 'racing' && s.r.kind === kind, 'round ' + kind); await until(() => l.every(b => b.room?.state === 'racing' || b.log.findLast(m => m.t === 'start' || m.t === 'joined')?.race?.no === s.r.raceNo), 'start heard'); };
  // End the round that runs: best first, or { id: score }; win = the team in paint
  s.end = async (score, win = -1) => {
    const { r } = s, kind = r.kind, b = r.battle, of = p => (Array.isArray(score) ? (score.includes(p.id) ? 100 - score.indexOf(p.id) : 0) : score[p.id] ?? 0); assert.equal(r.state, 'racing'); r.waiting = false; r.startAt = now() - 1000;
    if (kind === 'race') for (const p of r.players.values()) p.prog = of(p); else for (const p of b.players.values()) { if (kind === 'war') p.score = of(p); else p.cells = p.bot ? 1 : 100 + of(p) * 100; }
    if (kind === 'paint') { b.whistle(); b.win = win; } else r.endAt = 1; const no = r.raceNo; await until(() => r.state === 'results' && r.raceNo === no, 'results'); await sleep(15);
  };
  s.sum = b => Object.fromEntries((b?.cup ?? s.r.cup.info()).table.map(q => [q.name, q.total])); 
  s.start = async (l, kind) => { l[0].say({ t: 'start' }); await s.on(l, kind); };
  s.away = async b => { b.closed = 0; b.ws.terminate(); await until(() => b.closed && !s.r.seat(b.token)?.client, 'gone'); };
  s.expire = async () => { for (const p of s.r.players.values()) if (!p.client) p.offSince = now() - CFG.reconnectKeepMs - 1; s.r.sweep(now()); await sleep(20); };
  return s;
}

test('three friends: a race that is really driven, the war comes by itself, the paint match by the host, the podium', { timeout: 40000 }, async t => {
  quick(t, { tableMs: 300 }); const s = await setup(t, 18), skill = [1, 0.95, 0.9], l = []; for (let k = 0; k < 3; k++) { l.push(s.one('p' + k, { skill: skill[k], lane: k * 2 - 2 })); await l[k].open(k ? { t: 'join', code: l[0].code } : { t: 'create' }); }
  s.r = s.hub.rooms.get(l[0].code); const [a, b, c] = l; a.say({ t: 'cfg', kind: 'cup' }); await until(() => c.cup, 'chosen'); assert.equal(c.cup.on, false); assert.deepEqual([c.room.kind, c.room.laps, c.room.minutes, c.room.pminutes, c.room.size, c.room.mode], ['race', 2, 2, 2, 3, 'ffa']); assert.deepEqual(c.cup.table, []);
  s.r.cup.places.race = 'island'; s.r.fit(); const places = { ...s.r.cup.places }; for (const k in KEYS) assert.equal(s.r[KEYS[k]], places[k]); // the scripted cars know this road
  await s.start(l, 'race'); assert.equal(c.now0.track, 'island'); assert.equal(c.now0.laps, 2); await until(() => l.every(q => q.results), 'driven', 20000); assert.deepEqual(a.results.list.map(q => q.name), ['p0', 'p1', 'p2']); assert.ok(a.results.list.every(q => q.ms > 0)); assert.deepEqual(s.sum(c), { p0: 10, p1: 7, p2: 5 });
  assert.equal(c.results.room.cup.round, 1); assert.ok(c.results.room.cup.drawAt > 0); assert.equal(c.results.room.kind, 'war');
  await s.on(l, 'war'); assert.equal(c.now0.arena, places.war); assert.equal(c.now0.mode, 'ffa'); assert.equal(c.now0.states.length, 3); CUP.tableMs = LONG;
  await s.end({ 0: 3, 1: 3, 2: 1 }); assert.deepEqual(s.sum(b), { p0: 20, p1: 17, p2: 10 }); assert.equal(s.r.kind, 'paint'); b.say({ t: 'start' }); await sleep(40); assert.equal(s.r.state, 'results', 'only the host');
  await s.start(l, 'paint'); assert.equal(c.now0.map, places.paint); assert.equal(c.now0.states.length, 6); assert.deepEqual([...s.r.players.values()].map(p => p.team), [0, 1, 1]); await s.end({ 0: 2, 1: 1, 2: 3 }, 1);
  const f = c.cup; assert.ok(f.over && f.on && f.round === 3 && f.drawAt === 0 && f.nextAt === 0); assert.deepEqual(f.table.map(q => [q.name, q.total, q.place]), [['p0', 27, 1], ['p1', 25, 2], ['p2', 23, 3]]); assert.deepEqual(f.table[2].rounds, [{ place: 3, pts: 5, bonus: 0 }, { place: 3, pts: 5, bonus: 0 }, { place: 1, pts: 10, bonus: 3 }]); assert.equal(c.results.win, 1);
  await sleep(60); assert.equal(s.r.state, 'results', 'nothing starts after the end');
  a.say({ t: 'start' }); await s.on(l, 'race'); assert.deepEqual(s.sum(), { p0: 0, p1: 0, p2: 0 }); for (const k in places) assert.notEqual(s.r.cup.places[k], places[k], 'another ' + k);
});
test('settings: chosen, length, other places, junk; the settings of the host come back', async t => {
  const s = await setup(t), [a, b] = await s.group(1).then(async l => { const q = s.one('p1'); await q.open({ t: 'join', code: l[0].code }); return [l[0], q]; }); const say = async (o, who = a) => { who.say({ t: 'cfg', ...o }); await sleep(12); };
  await say({ kind: 'war' }); assert.equal(s.r.cup, null); assert.equal(b.cup, null); await say({ laps: 5, mode: 'teams', minutes: 8, pminutes: 5, size: 1, skill: 0.9, track: 'random' }); const mine = () => ['kind', 'laps', 'mode', 'minutes', 'pminutes', 'size', 'track', 'arena', 'map', 'skill'].map(k => s.r[k]), was = mine();
  await say({ kind: 'cup' }); const p = { ...b.cup.places }; await say({ places: true }); for (const k in p) assert.notEqual(b.cup.places[k], p[k]); const q = { ...b.cup.places }; await say({ length: 'long' }); assert.deepEqual(b.cup.places, q); assert.equal(b.room.laps, 3); assert.equal(b.cup.length, 'long');
  for (const j of [null, 1, 'x', [], ['short'], {}, { toString: null }, '__proto__', '\ud800']) { await say({ length: j }); await say({ kind: j }); await say({ kind: 'cup', length: j }); await say({ laps: 5, track: j, minutes: 8 }); b.say({ t: 'set', pchar: j, wchar: j, char: j, weapon: j, team: j }); } assert.equal(b.cup.length, 'long'); assert.deepEqual(b.cup.places, q); assert.equal(b.room.laps, 3);
  await say({ places: true, kind: 'race' }, b); assert.deepEqual(b.cup.places, q, 'not the host'); await say({ places: { race: 'nowhere' } }); assert.notEqual(b.cup.places.race, 'nowhere');
  await s.away(b); a.say({ t: 'start' }); await sleep(30); assert.equal(s.r.state, 'lobby', 'two are needed'); assert.equal(s.r.cup.on, false); await b.open({ t: 'rejoin', code: a.code }); await say({ kind: 'war' }); assert.deepEqual(mine(), was);
  await say({ kind: 'cup' }); assert.equal(b.cup.length, 'long', 'remembered'); await s.start([a, b], 'race'); await s.end([0, 1]); a.say({ t: 'lobby' }); await until(() => b.room.state === 'lobby'); assert.equal(b.cup.on, false); assert.deepEqual(b.cup.table, []); assert.equal(b.room.kind, 'race'); await say({ kind: 'war' }); assert.deepEqual(mine(), was);
});
test('who drops and comes back: in a break, during every round, and later than the seat is kept', async t => {
  const s = await setup(t), l = await s.group(3), [a, b, c] = l, back = q => q.open({ t: 'rejoin', code: a.code, wchar: 4, pchar: 2, char: 1 });
  await s.start(l, 'race'); await s.away(b); await s.end([1, 0, 2]); assert.equal(s.sum().p1, 10, 'dropped a moment before the end'); await back(b); assert.equal(b.results?.room.cup.round ?? b.cup.round, 1);
  await s.away(b); await s.expire(); assert.deepEqual(Object.keys(s.sum(a)).sort(), ['p0', 'p2']); const x = s.one('x'); await x.open({ t: 'join', code: a.code }); assert.equal(x.me, 1, 'the seat of the leaver'); assert.equal(s.sum(x).x, 0); assert.deepEqual(x.cup.table.find(q => q.id === 1).rounds, [null]);
  await back(b); assert.equal(b.me, 3); assert.deepEqual(s.sum(b), { p0: 7, p1: 10, p2: 5, x: 0 }); const seat = s.r.seat(b.token); assert.deepEqual([seat.char, seat.pchar], [4, 2], 'the war person and the painter'); assert.equal(s.r.cup.table().find(q => q.name === 'p1').char, 4);
  await s.away(c); await s.start([a, b, x], 'war'); assert.ok(!s.r.battle.players.has(2)); const j = await c.open({ t: 'rejoin', code: a.code }); assert.ok(j.race.states.some(q => q.id === 2) && j.race.me, 'away at the start, plays from now on'); await s.away(b); await s.expire(); assert.equal((await back(b)).race.kind, 'war');
  await s.end({ 0: 1, 1: 2, 2: 4, 3: 3 }); assert.deepEqual(s.sum(a), { p0: 10, p1: 17, p2: 15, x: 5 }); await s.away(a); await until(() => b.room.host !== a.me, 'another host'); const h = l.concat(x).find(q => q !== a && q.me === s.r.host); h.say({ t: 'start' }); await s.on([b, c, x], 'paint');
  assert.equal([...s.r.players.values()].filter(p => p.client && p.team === 0).length % 2, 1, 'two teams'); assert.ok(Math.abs([0, 1].map(k => [...s.r.battle.players.values()].filter(p => !p.bot && p.team === k).length).reduce((m, n) => m - n)) <= 1);
  await a.open({ t: 'rejoin', code: a.code }); assert.ok(s.r.battle.players.has(0)); await s.away(c); await s.expire(); await s.end({ 0: 4, 1: 1, 3: 2 }, -1); assert.deepEqual(s.sum(a), { p0: 20, p1: 24, x: 10 });
  await c.open({ t: 'rejoin', code: a.code }); assert.equal(s.sum(c).p2, 15, 'the points came back');
});
test('late friends: they watch the race, play the war and the paint match, and are not on the podium after the end', async t => {
  const s = await setup(t), l = await s.group(2), [a, b] = l, late = async n => { const q = s.one(n); await q.open({ t: 'join', code: a.code }); return q; };
  await s.start(l, 'race'); const c = await late('c'); assert.ok(c.log[0].race && !c.log[0].race.me); assert.ok(c.cup.on); await s.end([0, 1]); assert.deepEqual(s.sum(c), { p0: 10, p1: 7, c: 0 });
  const d = await late('d'); await s.start([a, b, c, d], 'war'); const e = await late('e'); assert.ok(s.r.battle.players.has(e.me)); await s.end({ [e.me]: 9, 0: 1 }); assert.deepEqual(s.sum(d), { e: 10, p0: 17, p1: 12, c: 5, d: 5 });
  await s.start([a, b, c, d, e], 'paint'); const f = await late('f'); assert.ok(s.r.battle.players.has(f.me)); assert.equal([...s.r.battle.players.values()].filter(p => p.bot).length, 0); await s.end([f.me, 0], s.r.players.get(f.me).team); assert.equal(s.sum(a).f, 13); assert.equal(a.cup.table.length, 6);
  const before = a.cup.table.map(q => q.name); b.say({ t: 'leave' }); await until(() => a.room.players.length === 5); assert.deepEqual(a.cup.table.map(q => q.name), before, 'the podium stays'); const g = await late('g'); assert.equal(g.me, b.me); assert.deepEqual(g.cup.table.map(q => q.name), before); assert.ok(!g.cup.table.some(q => q.id === g.me));
  await s.start([a, c, d, e, f, g], 'race'); assert.deepEqual(Object.keys(s.sum(g)).sort(), ['c', 'd', 'e', 'f', 'g', 'p0']);
});
test('the host leaves in a round and in a break, one is left alone, then everybody is away and comes back', async t => {
  const s = await setup(t), l = await s.group(3), [a, b, c] = l; await s.start(l, 'race'); a.say({ t: 'leave' }); await until(() => b.room.host === b.me); await s.end([1, 2]); assert.deepEqual(s.sum(b), { p1: 10, p2: 7 }); assert.ok(b.cup.nextAt > s.now());
  b.say({ t: 'leave' }); await until(() => c.room.host === c.me); c.say({ t: 'start' }); await s.on([c], 'war'); await s.end({}); assert.deepEqual(s.sum(c), { p2: 17 }, 'alone it goes on');
  await s.away(c); s.r.comes(20); await sleep(120); assert.equal(s.r.state, 'results', 'nobody there: it waits'); const o = s.r.cup.times.drawAt; await c.open({ t: 'rejoin', code: s.r.code }); assert.ok(c.cup.drawAt > o && c.cup.drawAt > s.now() + 20, 'a moment for the others'); await s.on([c], 'paint');
  await s.end({ 2: 1 }, 1); assert.equal(s.sum(c).p2, 27 + (s.r.players.get(2).team === 1 ? 3 : 0)); const over = c.cup; c.say({ t: 'start' }); await sleep(40); assert.equal(s.r.state, 'results'); assert.ok(s.r.cup.over, 'alone there is no new cup, the podium stays'); assert.deepEqual(JSON.parse(JSON.stringify(s.r.cup.table())), over.table);
});
test('all seats run out in a break: the first one back finds the points and the next round comes by itself', async t => {
  const s = await setup(t), l = await s.group(2), [a, b] = l; await s.start(l, 'race'); await s.end([1, 0]); await s.away(a); await s.away(b); s.r.comes(5); await sleep(30); await s.expire(); assert.equal(s.r.players.size, 0); await sleep(80);
  await b.open({ t: 'join', code: a.code }); assert.deepEqual(s.sum(b), { p1: 10 }); assert.ok(b.cup.nextAt > s.now()); await a.open({ t: 'join', code: a.code }); assert.deepEqual(s.sum(a), { p0: 7, p1: 10 }); await s.on([a, b], 'war');
  a.say({ t: 'leave' }); b.say({ t: 'leave' }); await until(() => s.r.state === 'lobby', 'an empty round ends'); assert.equal(s.r.cup.on, false); await a.open({ t: 'join', code: s.r.code }); assert.deepEqual([a.room.state, a.cup.on, a.cup.table.length], ['lobby', false, 0]);
});
test('messages at the wrong moment change nothing while a cup runs', async t => {
  const s = await setup(t), l = await s.group(2), [a, b] = l, snap = () => JSON.stringify([s.r.state, s.r.raceNo, s.r.kind, s.r.cup.info(), s.r.laps, s.r.mode]);
  const abuse = async (skip = []) => { const was = snap(); for (const o of [{ t: 'cfg', kind: 'war' }, { t: 'cfg', kind: 'cup' }, { t: 'cfg', length: 'long' }, { t: 'cfg', places: true }, { t: 'cfg', laps: 5, mode: 'teams' }, { t: 'start', x: 1 }, { t: 'lobby' }, { t: 'end' }]) { if (!skip.includes(o.t)) a.say(o); b.say(o); } await sleep(40); assert.equal(snap(), was); };
  await s.start(l, 'race'); await abuse(); await s.end([0, 1]); await abuse(['start', 'lobby']); await s.start(l, 'war'); await abuse(['end']); b.say({ t: 'war', k: 'hit', shot: 1, target: 0 }); await s.end({ 1: 1 }); await abuse(['start', 'lobby']);
  a.say({ t: 'start' }); a.say({ t: 'start' }); await s.on(l, 'paint'); const no = s.r.raceNo; await sleep(30); assert.equal(s.r.raceNo, no, 'started once'); await s.end({ 1: 1 }, -1); assert.deepEqual(s.sum(b), { p0: 24, p1: 27 });
  b.say({ t: 'set', color: 5, name: 'new' }); await until(() => a.cup.table.some(q => q.name === 'new' && q.color === 5), 'the table hears a new name'); a.say({ t: 'cfg', kind: 'paint' }); await until(() => !b.cup); assert.equal(s.r.size, PAINT.defaultSize); assert.equal(s.r.nextT?._destroyed ?? true, true);
});
test('a tie at every place, and the host may start the next round at once', async t => {
  const s = await setup(t), l = await s.group(2); await s.start(l, 'race'); await s.end([0, 1]); await s.start(l, 'war'); await s.end({ 1: 3 }); assert.deepEqual(l[1].cup.table.map(q => [q.name, q.total, q.place]), [['p1', 17, 1], ['p0', 17, 2]], 'the better last round');
  await s.start(l, 'paint'); assert.deepEqual([1, 0].map(k => s.r.players.get(k).team), [0, 1]); await s.end({}, -1); assert.deepEqual(l[0].cup.table.map(q => [q.total, q.wins]), [[27, 2], [27, 2]]); assert.deepEqual(l[0].cup.table.map(q => q.place), [1, 1]);
});
test('the draw: hidden in the lobby and until its turn, the same moment for everybody', { timeout: 30000 }, async t => {
  drawn(t); const s = await setup(t), l = await s.group(3), [a, b, c] = l, times = q => [q.cup.drawAt, q.cup.landAt, q.cup.nextAt]; assert.deepEqual(c.cup.order, []); assert.deepEqual([c.cup.id, ...times(c)], ['', 0, 0, 0]);
  for (let k = 0; k < 2; k++) {
    a.say({ t: 'start' }); await until(() => l.every(q => q.cup.on && !q.cup.over && q.room.state === 'results'), 'the first draw'); const id = c.cup.id, order = [...s.r.cup.order]; assert.ok(l.every(q => q.cup.id === id)); assert.deepEqual(c.cup.modes, CUP.modes); assert.deepEqual(new Set(order), new Set(CUP.modes)); assert.deepEqual(c.cup.order, order.slice(0, 1), 'the rest stays secret');
    for (const [i, kind] of order.entries()) {
      if (i) { assert.deepEqual(c.cup.order, order.slice(0, i + 1)); assert.ok(c.cup.drawAt > s.now() + LONG / 2, 'the table first'); b.say({ t: 'start' }); await sleep(15); assert.ok(c.cup.drawAt > s.now() + LONG / 2, 'only the host'); a.say({ t: 'start' }); await until(() => c.cup.drawAt < s.now() + 5, 'the draw at once'); }
      for (const q of l) assert.deepEqual(times(q), times(a)); const [d, e, f] = times(c); assert.deepEqual([e - d, f - e], [i < 2 ? CUP.spinMs : CUP.revealMs, CUP.showMs]); await s.on(l, kind); assert.ok(s.now() >= f, 'not before its time'); assert.equal(c.now0[PLACE_KEY[kind]], c.cup.places[kind], 'the place that the draw showed'); await s.end([0, 1, 2]);
    } assert.deepEqual(c.cup.order, order); assert.ok(c.cup.over);
  }
});
test('in the draw: the host cannot skip it, late friends and those who come back play the round, the host leaves, everybody is away', async t => {
  quick(t, { spinMs: 250, revealMs: 250, showMs: 50 }); const s = await setup(t), l = await s.group(3), [a, b, c] = l, back = q => q.open({ t: 'rejoin', code: a.code }), times = q => JSON.stringify([q.cup.drawAt, q.cup.landAt, q.cup.nextAt, q.cup.order]), drawing = q => until(() => q.room.state === 'results' && q.cup.drawAt <= s.now(), 'the draw runs');
  a.say({ t: 'start' }); await drawing(b); const was = times(b); for (let k = 0; k < 3; k++) a.say({ t: 'start' }); a.say({ t: 'cfg', kind: 'war' }); a.say({ t: 'cfg', places: true }); await sleep(20); assert.equal(times(b), was, 'nothing skips or restarts it');
  const d = s.one('d'); await d.open({ t: 'join', code: a.code }); assert.equal(times(d), was, 'a late friend sees the same draw'); await s.away(c); await back(c); assert.equal(times(c), was, 'and so does who comes back'); await s.on([a, b, c, d], 'race'); assert.ok([a, b, c, d].every(q => q.now0.grid[q.me] !== undefined), 'all of them drive'); await s.end([3, 2, 1, 0]);
  const e = s.one('e'); await e.open({ t: 'join', code: a.code }); assert.equal(times(e), times(b), 'late at the table'); assert.ok(e.cup.drawAt > s.now() + 1000); assert.deepEqual(s.sum(e), { d: 10, p2: 7, p1: 5, p0: 3, e: 0 }); a.say({ t: 'start' }); await drawing(b); const w = times(b); a.say({ t: 'leave' }); await until(() => b.room.host !== a.me, 'another host'); assert.equal(times(b), w, 'the draw goes on without the host'); await s.on([b, c, d, e], 'war'); assert.ok(s.r.battle.players.has(e.me)); await s.end([1, 2, 3]);
  const h = [b, c, d, e].find(q => q.me === s.r.host); h.say({ t: 'start' }); await until(() => s.r.cup.times.drawAt <= s.now()); for (const q of [b, c, d, e]) await s.away(q); await sleep(400); assert.equal(s.r.state, 'results', 'nobody is there: the round waits'); await back(b); assert.ok(b.cup.drawAt > s.now(), 'the draw comes again'); await back(c); assert.equal(times(c), times(b)); await s.on([b, c], 'paint'); await s.end([1, 2], -1); assert.ok(b.cup.over);
});
test('what ends a cup stops its draw', async t => {
  quick(t, { spinMs: 60, showMs: 20 }); const s = await setup(t), l = await s.group(2), [a, b] = l; a.say({ t: 'start' }); await until(() => b.cup.on); a.say({ t: 'lobby' }); await until(() => b.room.state === 'lobby'); assert.deepEqual(b.cup.order, []); await sleep(700); assert.equal(s.r.state, 'lobby', 'back in the room: no round comes');
  a.say({ t: 'start' }); await until(() => b.cup.on); a.say({ t: 'leave' }); b.say({ t: 'leave' }); await until(() => !s.r.players.size); s.r.sweep(s.now() + CFG.emptyRoomMs + 1); s.r.sweep(s.now() + 1e9); assert.ok(!s.hub.rooms.has(a.code)); await sleep(700); assert.equal(s.r.state, 'results', 'a room that is gone starts nothing');
});
test('a fourth mode: the bomb in a room takes points away', async t => {
  const was = PLACES.bomb; CUP.modes.push('bomb'); PLACES.bomb = [{ id: 'yard' }, { id: 'roof' }]; t.after(() => { CUP.modes.pop(); PLACES.bomb = was; }); const s = await setup(t), l = await s.group(3), b = l[1], { r } = s, play = r.play;
  r.play = function (here) { if (this.kind !== 'bomb') return play.call(this, here); this.battle = null; this.state = 'racing'; this.raceNo++; this.sync(); }; // a stand-in for the match itself
  const boom = async id => { await until(() => r.state === 'racing' && r.kind === 'bomb', 'the bomb'); r.state = 'results'; r.lastResults = [...r.players.keys()].map(k => ({ id: k, lost: k === id })); r.scored(r.lastResults); r.all({ t: 'results', kind: 'bomb', list: r.lastResults, room: r.info() }); await sleep(15); };
  for (const [at, first] of [[0, { p0: 0, p1: 4, p2: 4 }], [1, { p0: 6, p1: 11, p2: 9 }], [3, { p0: 23, p1: 28, p2: 19 }]]) {
    const o = ['race', 'war', 'paint']; o.splice(at, 0, 'bomb'); drawn(t, o); for (const [i, k] of o.entries()) { l[0].say({ t: 'start' }); if (k === 'bomb') await boom(0); else { await s.on(l, k); await s.end(k === 'war' ? [1, 0, 2] : [0, 1, 2], -1); } if (k === 'bomb') { assert.deepEqual(s.sum(b), first, 'bomb in place ' + i); assert.equal(b.cup.table.find(q => q.id === 0).rounds[i].pts, -4); if (!i) assert.equal(b.cup.table.at(-1).id, 0, 'behind those it spared'); } }
    assert.ok(b.cup.over && b.cup.round === 4); assert.deepEqual(s.sum(b), at ? { p0: 23, p1: 28, p2: 19 } : { p0: 27, p1: 28, p2: 19 });
  }
});
test('the browser side: canStart and the picks that come back', async t => {
  const s = await setup(t); globalThis.sessionStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.location ??= { protocol: 'http:', host: 'none' }; globalThis.document ??= { hidden: false, addEventListener() {} }; globalThis.addEventListener ??= () => {};
  const { createNet } = await import('../src/net/net.js'), b = s.one('b'), n = createNet({ url: b.url }); t.after(() => n.close()); n.create('a'); await until(() => n.room, 'room'); s.r = s.hub.rooms.get(n.room.code); n.config({ kind: 'cup' }); await until(() => n.room.cup, 'cup'); assert.equal(n.canStart, false);
  await b.open({ t: 'join', code: n.room.code }); await until(() => n.canStart, 'two'); n.set({ char: 3, pchar: 1, weapon: 2 }); await until(() => n.room.players[0].wchar === 3 && n.room.players[0].pchar === 1); n.start(); await s.on([b], 'race'); await s.end([0, 1]); await until(() => n.room.cup.round === 1); await s.away(b); await until(() => !n.room.players[1].on); assert.equal(n.canStart, true, 'a running cup goes on alone'); assert.ok(n.room.cup.nextAt - n.now() > 1000);
  const P = s.r.players.get(0); s.r.leave(P); P.gone = true; for (const w of s.hub.wss.clients) w.terminate(); s.r.kind = 'paint'; await until(() => s.r.players.get(0)?.client, 'came back', 8000); const q = s.r.players.get(0); assert.deepEqual([q.char, q.pchar, q.weapon], [3, 1, 2]); assert.equal(s.sum().a, 10);
  s.r.kind = 'war'; s.r.cup.finish([], -1); s.r.cup.finish([], -1); s.r.sync(); await until(() => n.room.cup.over); assert.equal(n.canStart, false, 'a new cup needs two again');
});
test('all four modes with the real bomb match: the level of the cup, no computer players in the table, the host\'s settings come back', async t => {
  CUP.modes.push('bomb'); t.after(() => { CUP.modes.pop(); }); const s = await setup(t), l = await s.group(2), { r } = s; assert.equal(CUP.modes.length, 4); drawn(t, ['bomb', 'race', 'war', 'paint']); l[0].say({ t: 'start' });
  await until(() => r.state === 'racing' && r.kind === 'bomb', 'the bomb round'); assert.equal(r.battle.level, CUP.bombLevel); assert.ok(r.battle.players.size >= BOMB.defaultFill); r.battle.finish([0]); r.battle.over = true; await until(() => r.cup?.round === 1, 'its points', 9000); const sum = Object.fromEntries(r.cup.table().map(q => [q.id, q.total])); assert.deepEqual([Object.keys(sum).length, sum[0], sum[1]], [2, 0, 4]); assert.equal(r.bombs, 0);
});
