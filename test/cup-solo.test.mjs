// The cup alone, without a browser: the real war and paint rules on a clock of our own, the real race step by step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSoloCup } from '../src/cup/solo.js';
import { createSolo } from '../src/battle/solo.js';
import { createPaintSolo } from '../src/paint/solo.js';
import { createSim } from '../src/race/sim/index.js';
import { envOfLayout } from '../src/race/sim/env.js';
import { STEP } from '../src/race/sim/config.js';
import { layoutOf } from '../shared/race/index.js';
import { CUP, Cup } from '../shared/cup.js';
import { PLACES, PLACE_KEY, isPlace } from '../shared/places/index.js';
import { PaintMatch } from '../netlify/server/paint.js';
import { CARS } from '../src/net/cars.js';
CUP.modes.length = 3; // most of these tests count with race, war and paint; the bomb joins where they say so
const rng = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const PICK = { length: 'short', kart: 'fil', char: 2, pchar: 1, weapon: 1, skill: 0.5 };

// The order is fixed for most tests: race, war, paint. order = null leaves it to the draw.
let order = CUP.modes; const begin = Cup.prototype.begin; Cup.prototype.begin = function () { begin.call(this); if (order) this.order = [...order]; };
const drawn = (t, o = null) => { order = o; t.after(() => { order = CUP.modes; }); };
// A clock and timers of our own: go() lets the draw run out, so the round starts
function setup(o = {}) {
  const calls = [], tables = [], c = { t: 1000, timers: new Map(), n: 0, run(ms) { const end = c.t + ms; for (;;) { const q = [...c.timers].filter(([, z]) => z.at <= end).sort((a, b) => a[1].at - b[1].at)[0]; if (!q) break; c.timers.delete(q[0]); c.t = q[1].at; q[1].f(); } c.t = end; } };
  const cup = createSoloCup({ name: () => 'علي', random: rng(o.seed ?? 1), clock: () => c.t, later: (f, ms) => { c.timers.set(++c.n, { f, at: c.t + ms }); return c.n; }, cancel: id => c.timers.delete(id), raceStart: q => calls.push(['race', q]), footStart: (k, q) => calls.push([k, q]), toTable: () => tables.push(cup.view()), ...o });
  const go = () => c.run(300 + CUP.spinMs + CUP.showMs); return { cup, calls, tables, c, go, start: q => { cup.start(q); go(); }, next: () => { cup.next(); go(); }, again: () => { cup.again(); go(); } };
}
const raceRows = (...order) => order.map((id, i) => ({ id, pos: i + 1, ms: 60000 + i * 900, best: 30000 }));
const warRows = (...score) => score.map((n, id) => ({ id, score: n, outs: 1 }));
const paintRows = (team, points) => points.map((n, id) => ({ id, team: team.get(id), points: n, splats: 0 }));
const byId = v => new Map(v.rows.map(r => [r.id, r]));

test('six people who stay the same in every round', () => {
  for (let seed = 1; seed < 40; seed++) {
    const { cup, calls, start, next } = setup({ seed }); start({ ...PICK, kart: CARS[seed % 6].id, char: seed % 6, pchar: seed % 4 }); const people = byId(cup.view());
    assert.equal(people.size, 6); for (const k of ['name', 'color', 'char']) assert.equal(new Set([...people.values()].map(r => r[k])).size, 6, k); for (let c = 0; c < 4; c++) { const n = [...people.values()].filter(r => r.pchar === c).length; assert.ok(n === 1 || n === 2, 'each painter once or twice'); }
    assert.deepEqual([people.get(0).name, people.get(0).color, people.get(0).char, people.get(0).pchar], ['علي', seed % 6, seed % 6, seed % 4]);
    cup.done('race', raceRows(3, 0, 5, 1, 2, 4)); next(); cup.done('war', warRows(4, 9, 1, 2, 3, 0)); next(); const [[, race], [, war], [, paint]] = calls;
    assert.equal(race.localId, 0); assert.equal(race.players.length, 6); for (const p of race.players) { assert.equal(p.kart, CARS[people.get(p.id).color].id); assert.equal(p.name, people.get(p.id).name); assert.equal(!!p.cpu, p.id !== 0); }
    for (const o of [war, paint]) { assert.equal(o.color, people.get(0).color); assert.deepEqual(o.cast.map(c => c.id), [1, 2, 3, 4, 5]); for (const c of o.cast) { const p = people.get(c.id); assert.equal(c.name, p.name); assert.equal(c.color, p.color); if (o === war) assert.equal(c.char, p.char); else assert.equal(c.pchar, p.pchar); } }
    assert.equal(war.mode, 'ffa'); assert.equal([paint.team, ...paint.cast.map(c => c.team)].filter(t => t === 0).length, 3); assert.equal(paint.weapon, 1);
    assert.ok(isPlace('race', race.track) && isPlace('war', war.arena) && isPlace('paint', paint.map));
  }
});

test('a friend of the player with the same name is not among the computer players', () => { for (let seed = 1; seed < 30; seed++) { const { cup } = setup({ seed, name: () => 'نور' }); cup.start(PICK); assert.equal(cup.view().rows.filter(r => r.name === 'نور').length, 1); } });

test('the draw: every order comes up, no mode twice, the round starts when the times say so', t => {
  drawn(t); const seen = new Set(), rows = { race: raceRows(0, 1, 2, 3, 4, 5), war: warRows(6, 5, 4, 3, 2, 1), paint: paintRows(new Map(), [6, 5, 4, 3, 2, 1]) };
  for (let seed = 1; seed < 80; seed++) {
    const { cup, calls, tables, c } = setup({ seed }); cup.start(PICK); for (let r = 0; r < 3; r++) {
      const v = cup.view(); assert.equal(tables.length, r * 2 + 1); assert.equal(calls.length, r, 'not before the draw'); assert.equal(v.order.length, r + 1); assert.equal(v.drawAt, c.t + 300); assert.equal(v.landAt - v.drawAt, r < 2 ? CUP.spinMs : CUP.revealMs); assert.equal(v.nextAt - v.landAt, CUP.showMs);
      cup.next(); assert.deepEqual(cup.view(), v, 'a second press changes nothing'); c.run(v.nextAt - c.t - 1); assert.equal(calls.length, r); c.run(1); assert.equal(calls.length, r + 1); const [kind, o] = calls[r]; assert.equal(kind, v.order[r]); assert.equal(o[PLACE_KEY[kind]], v.places[kind], 'the place that the draw showed'); cup.done(kind, rows[kind]); const w = cup.view(); assert.deepEqual([w.round, w.drawAt, w.landAt, w.nextAt], [r + 1, 0, 0, 0], 'the table has no clock'); c.run(1e6); assert.equal(calls.length, r + 1, 'it waits for the player'); cup.next(); }
    assert.ok(cup.view().over); assert.equal(new Set(calls.map(q => q[0])).size, 3); assert.equal(c.timers.size, 0); seen.add(calls.map(q => q[0]).join());
  } assert.equal(seen.size, 6);
});

test('the draw is cancelled by stopping, by another cup and by a new start', () => {
  const { cup, calls, c, go } = setup(); cup.start(PICK); c.run(2000); cup.stop(); assert.equal(c.timers.size, 0); c.run(1e6); assert.equal(calls.length, 0, 'gone from the draw'); cup.start(PICK); c.run(3000); cup.start({ ...PICK, length: 'long' }); assert.equal(c.timers.size, 1); go(); c.run(1e6); assert.equal(calls.length, 1); assert.equal(calls[0][1].laps, CUP.laps.long);
  cup.done('race', raceRows(0, 1, 2, 3, 4, 5)); cup.next(); c.run(1000); cup.again(); assert.equal(c.timers.size, 1); assert.equal(cup.view().round, 0); c.run(1e6); assert.equal(calls.length, 2); assert.equal(calls[1][0], 'race'); cup.quit(); cup.stop(); c.run(1e6); assert.equal(calls.length, 2);
});

test('points, bonus, the end', () => {
  const { cup, calls, tables, start, next } = setup(); assert.equal(cup.on, false); assert.deepEqual(cup.view().rows, []); assert.deepEqual(cup.view().order, []); cup.next(); cup.again(); cup.quit(); assert.equal(calls.length + tables.length, 0); start(PICK); assert.ok(cup.on); assert.equal(calls[0][1].laps, CUP.laps.short);
  next(); assert.equal(calls.length, 1, 'a round runs already'); cup.done('war', warRows(1, 2, 3, 4, 5, 6)); assert.equal(tables.length, 1, 'results of another mode'); cup.done('race', raceRows(0, 1, 2, 3, 4, 5));
  let v = cup.view(); assert.deepEqual(v.rows.map(r => r.total), [10, 7, 5, 3, 2, 1]); assert.equal(v.round, 1); assert.equal(v.last.kind, 'race'); assert.equal(v.last.rows[0].ms, 60000); assert.ok(v.host && v.solo && !v.over && !v.quit && v.nextAt === 0);
  cup.done('race', raceRows(5, 4, 3, 2, 1, 0)); assert.equal(cup.view().round, 1, 'the same results twice count once'); next(); next(); assert.equal(calls.length, 2); assert.equal(calls[1][1].minutes, CUP.minutes.short);
  cup.done('war', warRows(5, 5, 0, 0, 0, 9), { mode: 'ffa', teams: null }); let p = byId(cup.view()); assert.equal(p.get(5).rounds[1].pts, 10); assert.equal(p.get(0).rounds[1].place, 2); assert.equal(p.get(1).rounds[1].place, 2); assert.equal(p.get(0).total, 17); assert.equal(p.get(2).rounds[1].place, 4);
  next(); const o = calls[2][1], team = new Map([[0, o.team], ...o.cast.map(c => [c.id, c.team])]); cup.done('paint', paintRows(team, [50, 60, 70, 80, 90, 100]), { kind: 'paint', share: [0.4, 0.5], win: o.team });
  v = cup.view(); p = byId(v); assert.ok(v.over && v.round === 3); assert.deepEqual([v.last.win, v.last.share], [o.team, [0.4, 0.5]]); assert.equal(p.get(0).rounds[2].bonus, 3); assert.equal([...p.values()].filter(r => r.rounds[2].bonus).length, 3); assert.equal(p.get(0).total, 10 + 7 + 1 + 3); const n = tables.length;
  next(); assert.equal(calls.length, 3, 'nothing after the third'); cup.quit(); assert.equal(tables.length, n);
});

test('equal results share the place, a draw in the paint match gives no bonus', () => {
  const { cup, calls, start, next } = setup(); start(PICK); cup.done('race', raceRows(1, 0, 2, 3, 4, 5)); next(); cup.done('war', warRows(6, 3, 0, 0, 0, 0)); let v = cup.view(); // 0 and 1: 17 points, a win and a second place each; the later win decides
  assert.deepEqual(v.rows.slice(0, 2).map(r => [r.id, r.total, r.place]), [[0, 17, 1], [1, 17, 2]]); assert.ok(v.rows.slice(2).every(r => r.rounds[1].place === 3));
  next(); const o = calls[2][1], team = new Map([[0, o.team], ...o.cast.map(c => [c.id, c.team])]); cup.done('paint', paintRows(team, [9, 9, 9, 9, 9, 9]), { win: -1, share: [0.3, 0.3] }); v = cup.view(); assert.ok(v.rows.every(r => r.rounds[2].place === 1 && r.rounds[2].bonus === 0)); assert.equal(v.rows[0].total, 27);
  const s = setup(); s.start(PICK); s.cup.done('race', [0, 1, 2, 3, 4, 5].map(id => ({ id, pos: 1, ms: null, best: null }))); assert.ok(s.cup.view().rows.every(r => r.place === 1 && r.total === 10), 'all the same: all first');
});

test('leaving a round: nothing counts and the same one is played again, without another draw', () => {
  const { cup, calls, tables, c, start, next } = setup(); start(PICK); cup.quit(); let v = cup.view(); assert.ok(v.quit && v.round === 0 && !v.last && v.rows.every(r => r.total === 0)); assert.deepEqual([v.drawAt, v.landAt, v.nextAt], [0, 0, 0]); assert.equal(tables.length, 2); cup.quit(); assert.equal(tables.length, 2);
  calls[0][1].onResults(raceRows(0, 1, 2, 3, 4, 5)); cup.done('race', raceRows(0, 1, 2, 3, 4, 5)); assert.equal(cup.view().round, 0, 'late results of the round that was left'); c.run(1e6); assert.equal(calls.length, 1);
  cup.next(); assert.equal(calls.length, 2, 'at once'); assert.equal(tables.length, 2); assert.equal(c.timers.size, 0); assert.equal(cup.view().quit, false); assert.equal(calls[1][1].track, calls[0][1].track); calls[0][1].onResults(raceRows(5, 1, 2, 3, 4, 0)); assert.equal(cup.view().round, 0, 'the first try reports nothing to the second'); calls[1][1].onResults(raceRows(0, 1, 2, 3, 4, 5)); assert.equal(cup.view().round, 1);
  next(); cup.done('war', warRows(1, 2, 3, 4, 5, 6)); next(); cup.quit(); v = cup.view(); assert.ok(v.quit && v.round === 2 && v.last.kind === 'war'); const a = calls.at(-1)[1]; cup.next(); const b = calls.at(-1)[1]; assert.deepEqual([b.map, b.team, b.cast], [a.map, a.team, a.cast]);
  cup.stop(); assert.equal(cup.on, false); cup.done('paint', []); next(); cup.quit(); assert.deepEqual(cup.view().rows, []);
});

test('again: the same people, other places, from zero', () => {
  const { cup, calls, start, next, again } = setup(); start({ ...PICK, length: 'long', places: { race: 'island', war: 'city', paint: 'marsa' } }); const a = cup.view(); assert.equal(calls[0][1].track, 'island'); assert.equal(calls[0][1].laps, CUP.laps.long);
  cup.done('race', raceRows(0, 1, 2, 3, 4, 5)); next(); cup.done('war', warRows(1, 2, 3, 4, 5, 6)); next(); cup.done('paint', paintRows(new Map(), [1, 2, 3, 4, 5, 6]), { win: 0 }); assert.ok(cup.view().over);
  again(); const b = cup.view(); assert.notEqual(b.id, a.id); assert.equal(calls.at(-1)[0], 'race'); assert.equal(calls.at(-1)[1].laps, CUP.laps.long); assert.ok(!b.over && b.round === 0 && !b.last && b.rows.every(r => r.total === 0)); for (const k of CUP.modes) assert.notEqual(b.places[k], a.places[k]);
  const who = v => [...byId(v).values()].sort((p, q) => p.id - q.id).map(r => [r.name, r.color, r.char, r.pchar]); assert.deepEqual(who(b), who(a));
  cup.stop(); cup.start(PICK); for (const k of CUP.modes) assert.notEqual(cup.view().places[k], b.places[k], 'also after the menu');
});

test('a round that cannot start brings the table back', async () => {
  const { cup, start } = setup({ raceStart: () => Promise.reject(new Error('no line')) }), warn = console.warn; console.warn = () => {}; start(PICK); await new Promise(r => setTimeout(r)); assert.ok(cup.view().quit);
  const b = setup({ raceStart() { throw new Error('x'); } }); b.start(PICK); assert.ok(b.cup.view().quit); console.warn = warn; cup.start({ kart: 'junk', char: 99, pchar: -1, weapon: 'x', length: 'huge' }); const me = byId(cup.view()).get(0); assert.deepEqual([me.color, me.char, me.pchar], [0, 0, 0]);
});

test('a fourth mode: the bomb round in the first, the middle and the last place', t => {
  const was = PLACES.bomb; CUP.modes.push('bomb'); PLACES.bomb = [{ id: 'yard' }, { id: 'roof' }]; t.after(() => { CUP.modes.pop(); PLACES.bomb = was; });
  const bomb = out => [0, 1, 2, 3, 4, 5].map(id => ({ id, lost: id === out })), rows = { race: raceRows(0, 1, 2, 3, 4, 5), war: warRows(6, 5, 4, 3, 2, 1), paint: paintRows(new Map(), [6, 5, 4, 3, 2, 1]), bomb: bomb(0) };
  for (const [at, sum] of [[0, 30], [1, 26], [3, 26]]) { const l = ['race', 'war', 'paint']; l.splice(at, 0, 'bomb'); drawn(t, l); const { cup, calls, start, next } = setup(); start(PICK); for (const k of l) { const [kind, o] = calls.at(-1); assert.equal(kind, k); if (k === 'bomb') { assert.ok(isPlace('bomb', o.yard)); assert.equal(o.yard, cup.view().places.bomb); assert.deepEqual([o.name, o.char, o.pchar, o.level, o.cast.length], ['علي', 0, PICK.pchar, CUP.bombLevel, 5]); assert.equal(new Set(o.cast.map(c => c.char)).size, 5); assert.ok(o.cast.every(c => c.name && c.char >= 0 && c.pchar >= 0)); } cup.done(k, rows[k]); if (k === 'bomb') { const me = byId(cup.view()).get(0); assert.equal(me.rounds.at(-1).pts, -4); if (!at) assert.deepEqual([me.total, me.place], [0, 6]); } next(); }
    const v = cup.view(); assert.ok(v.over && v.round === 4 && v.modes.length === 4); assert.equal(byId(v).get(0).total, sum); assert.equal(calls.length, 4); }
});

test('chosen computer players in the paint rules: ids, people and weapons stay', () => {
  const cast = [1, 2, 3, 4, 5].map(id => ({ id, name: 'p' + id, color: id, pchar: id % 4, team: id % 2, bot: true, ...(id === 3 ? { weapon: 4 } : {}) })), ev = [], m = new PaintMatch({ size: 3, send: e => ev.push(e) }); m.addAll([{ id: 0, team: 0, name: 'me', pchar: 2, weapon: 5 }, ...cast]);
  assert.equal(m.players.size, 6); assert.equal(m.people, 1); for (const c of cast) { const p = m.players.get(c.id); assert.ok(p.bot && p.brain && p.w); assert.deepEqual([p.name, p.color, p.char, p.team], [c.name, c.color, c.pchar, c.team]); } assert.equal(m.players.get(3).weapon, 4); assert.equal(m.players.get(0).weapon, 5); assert.equal(m.players.get(0).bot, false);
});

// ---- a whole cup with the real rules
function foot(create, o) {
  let t = 0; const n = create({ ...o, clock: () => t, manual: true }); let rows = null; n.on('results', r => { rows = r; }); n.start(); const seen = new Set(); let moved = 0; const at = new Map();
  for (let i = 0; i < 30 * 60 * 8 && !rows; i++) { t += 1000 / 30; n.tick(); if (i % 30 === 0 && n.race) for (const c of n.cars()) { seen.add(c.id); const p = at.get(c.id); if (p && Math.hypot(p.x - c.x, p.z - c.z) > 0.5) moved++; at.set(c.id, c); } }
  assert.ok(rows, 'it ends'); assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5]); assert.ok(moved > 60, 'they move'); return { rows, lastWar: n.lastWar, room: n.room };
}
test('a whole cup in a drawn order: race, war and paint with their own rules', { timeout: 120000 }, t => {
  drawn(t); let cup = null, t0 = 0, wait = null; const go = [], turn = () => { const [f, ms] = wait; t0 += ms; f(); queue(); }; const view = () => cup.view();
  cup = createSoloCup({ name: () => 'علي', random: rng(7), clock: () => t0, later: (f, ms) => (wait = [f, ms]), cancel() {}, toTable: () => go.push(view()), raceStart: o => { queue = () => race(o); }, footStart: (k, o) => { queue = () => { const r = foot(k === 'paint' ? createPaintSolo : createSolo, o); assert.deepEqual(r.rows.map(q => q.id).sort(), [0, 1, 2, 3, 4, 5]); for (const q of r.rows) { const p = byId(view()).get(q.id); assert.equal(q.name, p.name); assert.equal(q.color, p.color); assert.equal(q.char, k === 'paint' ? p.pchar : p.char); } cup.done(k, r.rows, r.lastWar); }; } }); let queue = null;
  function race(o) { // I stand still: the race closes after the wait, and I get the last place without a time
    const sim = createSim({ env: envOfLayout(layoutOf(o.track)), laps: o.laps, seed: 3, players: o.players }), st = sim.state; for (let i = 0; i < 400 / STEP && st.phase !== 'finished'; i++) sim.step({ 0: {} }); assert.equal(st.phase, 'finished');
    o.onResults(st.results.map(r => ({ id: r.id, pos: r.place, ms: r.time && Math.round(r.time * 1000), best: r.bestLap && Math.round(r.bestLap * 1000) })));
  }
  cup.start(PICK); turn(); cup.next(); turn(); cup.next(); turn(); const v = cup.view(), at = k => v.order.indexOf(k), me = byId(v).get(0); assert.ok(v.over); assert.equal(go.length, 6); assert.notEqual(v.order.join(), CUP.modes.join(), 'this seed draws another order'); assert.deepEqual(me.rounds[at('race')], { place: 6, pts: 1, bonus: 0 });
  const bonus = v.rows.filter(r => r.rounds[at('paint')].bonus), win = go.find(q => q.last?.kind === 'paint').last; assert.equal(bonus.length, win.win < 0 ? 0 : 3); assert.ok(win.share[0] + win.share[1] > 0.2); for (const r of v.rows) assert.equal(r.total, r.rounds.reduce((n, q) => n + q.pts + q.bonus, 0)); assert.ok(v.rows[0].total > v.rows[5].total);
});
