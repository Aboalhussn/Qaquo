import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Hub } from '../netlify/server/rooms.js';
import { Bot } from './bot.mjs';
import { TRACK, CUTS } from '../shared/layout.js';
import { packUp } from '../shared/protocol.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 25000, what = '') => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(10); } };
async function setup(speed = 1) {
  const t0 = Date.now(), now = () => t0 + (Date.now() - t0) * speed;
  const hub = new Hub(now), srv = createServer(); hub.attach(srv); await new Promise(r => srv.listen(0, r));
  const url = `ws://127.0.0.1:${srv.address().port}/ws`;
  return { hub, now, bot: (n, o) => new Bot(url, n, { now, ...o }), end: () => { hub.close(); srv.close(); srv.closeAllConnections?.(); } };
}
test('create, join by code, colours, errors, full room', async () => {
  const s = await setup(), a = s.bot('علي');
  const j = await a.open({ t: 'create' }); assert.match(j.code, /^\d{4}$/); assert.equal(j.host, a.me);
  const b = s.bot('حسن'); await b.open({ t: 'join', code: j.code, color: 0 }); await until(() => a.room?.players.length === 2);
  assert.notEqual(a.room.players[0].color, a.room.players[1].color);
  assert.equal((await s.bot('x').open({ t: 'join', code: j.code === '1234' ? '1235' : '1234' })).e, 'noroom');
  assert.equal((await s.bot('  ').open({ t: 'join', code: j.code })).e, 'name');
  for (let k = 0; k < 4; k++) assert.equal((await s.bot('p' + k).open({ t: 'join', code: j.code })).t, 'joined');
  assert.equal((await s.bot('late').open({ t: 'join', code: j.code })).e, 'full');
  b.say({ t: 'start' }); await sleep(80); assert.equal(s.hub.rooms.get(j.code).state, 'lobby', 'only the host starts');
  a.say({ t: 'leave' }); await until(() => b.room.players.length === 5); assert.notEqual(b.room.host, 0, 'host moves on');
  s.end();
});
test('wrong codes are limited', async () => {
  const s = await setup(); let e;
  for (let k = 0; k < 17; k++) e = (await s.bot('g').open({ t: 'join', code: '1111' })).e;
  assert.equal(e, 'slow'); s.end();
});
test('full race: laps, order, results, rematch', async () => {
  const s = await setup(12), bots = [1, 0.93, 0.86, 0.8].map((skill, k) => s.bot('b' + k, { skill, lane: (k - 1.5) * 2 }));
  const j = await bots[0].open({ t: 'create' }); for (const b of bots.slice(1)) await b.open({ t: 'join', code: j.code });
  bots[0].say({ t: 'cfg', laps: 2 }); bots[0].say({ t: 'start' });
  const mid = s.bot('mid'); await until(() => bots[3].last); const mj = await mid.open({ t: 'join', code: j.code });
  assert.ok(mj.race && !mj.race.me, 'a late friend watches');
  await until(() => bots.every(b => b.results), 40000, 'results');
  const list = bots[0].results.list; assert.deepEqual(list.map(r => r.name), ['b0', 'b1', 'b2', 'b3']);
  assert.ok(list[0].ms > 40000 && list[0].ms < 140000, 'time ' + list[0].ms); assert.ok(list[0].ms < list[1].ms);
  assert.equal(bots[0].log.filter(m => m.t === 'lap' && m.id === bots[0].me).length, 1);
  assert.ok(!bots[0].fixes, 'no false corrections'); console.log('winner ms', list.map(l => [l.ms, l.best]));
  bots[0].say({ t: 'start' }); await until(() => mid.log.some(m => m.t === 'start')); assert.ok(mid.racing, 'late friend is in the rematch');
  assert.equal(mid.log.find(m => m.t === 'start').race.grid[list[0].id], 4, 'winner starts last');
  s.end();
});
test('drop and return mid-race keeps place; restart revives the room', async () => {
  const s = await setup(8), a = s.bot('a'), b = s.bot('b'); const j = await a.open({ t: 'create' }); await b.open({ t: 'join', code: j.code }); a.say({ t: 'start' });
  const room = s.hub.rooms.get(j.code); await until(() => room.players.get(b.me).prog > 500, 20000, 'prog');
  b.ws.terminate(); await sleep(150); const kept = room.players.get(b.me).prog; assert.ok(kept > 500);
  await until(() => a.last?.cars.find(c => c.id === b.me)?.flags & 512);
  const r = await b.open({ t: 'rejoin', code: j.code }); assert.ok(Math.abs(r.race.me.prog - kept) < 1); await until(() => room.players.get(b.me).prog > kept + 100);
  s.hub.rooms.clear(); const c = s.bot('c'); assert.equal((await c.open({ t: 'rejoin', code: j.code })).code, j.code); room.stop(); s.end();
});
test('teleport is refused and nobody moves before green', async () => {
  const s = await setup(), a = s.bot('a', { idle: true }); const j = await a.open({ t: 'create' }); a.say({ t: 'start' });
  const room = s.hub.rooms.get(j.code); await until(() => room.state === 'racing'); const p = room.players.get(a.me);
  const far = TRACK.at(700); room.startAt = s.now() - 1000;
  a.ws.send(packUp(1, 900, { ...far, v: 0, steer: 0, flags: 0 })); await until(() => a.fixes === 1); assert.ok(p.prog < 0); s.end();
});
test('a shortcut counts as progress and events reach everyone in order', async () => {
  const s = await setup(10), a = s.bot('a', { cut: 0 }), b = s.bot('b'); const j = await a.open({ t: 'create' }); await b.open({ t: 'join', code: j.code }); a.say({ t: 'cfg', laps: 2 }); a.say({ t: 'start' });
  const room = s.hub.rooms.get(j.code); await until(() => room.players.get(a.me).prog > CUTS[0].s0 + 60, 20000, 'on the shortcut'); assert.equal(room.players.get(a.me).lapTimes.length, 0);
  a.say({ t: 'ev', e: { k: 'bomb', x: 1 } }); b.say({ t: 'ev', e: { k: 'box', n: 3 } }); await until(() => [a, b].every(p => p.log.filter(m => m.t === 'ev').length === 2));
  assert.deepEqual(a.log.filter(m => m.t === 'ev').map(m => m.n + m.e.k), b.log.filter(m => m.t === 'ev').map(m => m.n + m.e.k));
  await until(() => a.results, 30000, 'results'); assert.equal(a.results.list[0].name, 'a', 'the shortcut is faster'); assert.ok(!a.fixes, 'no false corrections'); s.end();
});
test('the host can stop a race, and a friend who was away still gets the results', async () => {
  const s = await setup(8), a = s.bot('a'), b = s.bot('b'); const j = await a.open({ t: 'create' }); await b.open({ t: 'join', code: j.code }); a.say({ t: 'start' });
  const room = s.hub.rooms.get(j.code); await until(() => room.players.get(a.me).prog > 50); b.ws.terminate(); b.say = () => {}; a.say({ t: 'end' }); await until(() => a.results); assert.equal(a.results.list[0].ms, 0);
  const c = s.bot('b', { token: b.token }); await c.open({ t: 'rejoin', code: j.code }); await until(() => c.results); assert.equal(c.results.list.length, 2); s.end();
});
