// The inventory without a browser: what one wears reaches the friends in a room, cleaned; the pictures of the choosing pages exist; and what was looked at is not new any more.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, statSync } from 'node:fs';
import { Hub } from '../netlify/server/rooms.js';
import { Bot } from './bot.mjs';
import { createWallet } from '../src/app/wallet.js';
import { SKINS, skinId } from '../shared/skins/index.js';
const sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what = '', ms = 6000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(8); } };
const hero = n => skinId('hero', 0, n), gun = n => skinId('gun', 3, n);

test('skins put on in the lobby reach the friend, cleaned; taking one off does too', async () => {
  const hub = new Hub(Date.now), srv = createServer(); hub.attach(srv); await new Promise(r => srv.listen(0, r)); const url = `ws://127.0.0.1:${srv.address().port}/ws`, a = new Bot(url, 'a', { idle: true }), b = new Bot(url, 'b', { idle: true }); a.race = b.race = () => {}; // they only listen
  try {
    const { code } = await a.open({ t: 'create' }); await b.open({ t: 'join', code, look: [hero(2)] }); const of = p => a.room.players.find(q => q.id === p.me)?.look, sees = async (l, what) => { await until(() => String(of(b)) === String(l) && String(b.room.players.find(q => q.id === b.me).look) === String(l), what); };
    await sees([hero(2)], 'what one came in with'); const others = JSON.stringify(a.room.players.map(({ look, ...q }) => q));
    b.say({ t: 'set', look: [hero(1), gun(2)] }); await sees([hero(1), gun(2)], 'two skins'); assert.equal(JSON.stringify(a.room.players.map(({ look, ...q }) => q)), others, 'nothing else of anybody changed');
    b.say({ t: 'set', look: [hero(3), 'x', null, 99999, hero(1), { id: 1 }, 1.5, gun(1), gun(1)] }); await sees([hero(3), gun(1)], 'only real ones, one for each');
    b.say({ t: 'set', look: Array(80).fill(7).concat(hero(1)) }); await sees([], 'a list too long'); b.say({ t: 'set', look: [hero(1)] }); await sees([hero(1)], 'on again'); for (const odd of ['2001', 7, { length: 3 }]) { b.say({ t: 'set', look: odd }); await sees([], 'not a list'); b.say({ t: 'set', look: [hero(1)] }); await sees([hero(1)], 'on again'); }
    b.say({ t: 'set', look: [] }); await sees([], 'back to the original'); assert.deepEqual(a.room.players.find(q => q.id === a.me).look, []);
    b.say({ t: 'set', look: [gun(3)] }); await sees([gun(3)], 'before the match'); a.say({ t: 'cfg', kind: 'war' }); await until(() => b.room.kind === 'war'); a.say({ t: 'start' }); await until(() => b.log.some(m => m.t === 'start'), 'the war'); const { room } = a.log.find(m => m.t === 'start'); assert.deepEqual(room.players.find(q => q.id === b.me).look, [gun(3)], 'worn in the match');
  } finally { a.ws.terminate(); b.ws.terminate(); hub.close(); srv.close(); srv.closeAllConnections?.(); }
});
test('one press puts a skin on, another one takes its place, the original takes it off; the rest stay as they are', () => {
  const own = [hero(1), hero(2), gun(1)], w = createWallet({ store: { t: JSON.stringify({ v: 1, rev: 5, beads: 0, chests: {}, own, look: [gun(1)], points: 0, turn: 0 }), getItem() { return this.t; }, setItem(k, v) { this.t = v; } }, app: null }), told = []; w.on(k => told.push(k));
  assert.ok(w.wear('hero', 0, 1)); assert.ok(w.wear('hero', 0, 2)); assert.deepEqual([...w.look].sort(), [gun(1), hero(2)].sort()); assert.ok(w.wear('hero', 0, 0)); assert.deepEqual(w.look, [gun(1)]); assert.equal(w.wear('hero', 0, 3), null, 'not owned'); assert.deepEqual(told, ['wear', 'wear', 'wear']); assert.deepEqual(w.own, own);
});
test('every skin of a person or a car has its picture for the choosing pages', () => { for (const s of SKINS.filter(s => ['hero', 'painter', 'racer'].includes(s.kind))) { const f = `src/app/people/worn/${s.id}.webp`; assert.ok(existsSync(f), f); assert.ok(statSync(f).size <= 36000, `${f}: ${statSync(f).size}`); } });
test('a skin is new until it was looked at, and stays looked at', async () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), m = new Map([['qaquo-skins-seen', JSON.stringify([gun(1)])]]); Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) } });
  try { const { isNew, markSeen, news, unseen } = await import('../src/skins/seen.js'), own = [hero(1), gun(1)], w = { own, chests: { reed: 2 }, has: id => own.includes(id) }; assert.deepEqual(unseen(w), [hero(1)]); assert.equal(news(w), 3); assert.ok(isNew(w, hero(1)) && !isNew(w, gun(1)) && !isNew(w, hero(2))); assert.ok(markSeen(hero(1))); assert.equal(markSeen(hero(1)), false); assert.deepEqual(unseen(w), []); assert.deepEqual(JSON.parse(m.get('qaquo-skins-seen')).sort(), [gun(1), hero(1)].sort()); }
  finally { had ? Object.defineProperty(globalThis, 'localStorage', had) : delete globalThis.localStorage; }
});
