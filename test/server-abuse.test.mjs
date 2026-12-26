// Bad input and bad timing against the room server. One crash ends everyone's game, so nothing may throw.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';
import { Hub } from '../netlify/server/rooms.js';
import { CFG } from '../shared/config.js';
import { packUp } from '../shared/protocol.js';
import { Battle } from '../netlify/server/battle.js';
import { WF, BODY, SLIDE } from '../shared/battle/config.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what = '', ms = 5000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(5); } };
const T = k => 'token-' + String(k).padStart(12, '0');
async function setup(t, speed = 1) {
  const errors = t.mock.method(console, 'error');
  const s = { skip: 0 }, t0 = Date.now(), now = () => t0 + (Date.now() - t0) * speed + s.skip;
  const hub = s.hub = new Hub(now), srv = createServer(); hub.attach(srv); await new Promise(r => srv.listen(0, '127.0.0.1', r)); s.port = srv.address().port;
  t.after(() => { hub.close(); for (const w of hub.wss.clients) w.terminate(); srv.close(); srv.closeAllConnections(); assert.equal(errors.mock.callCount(), 0, 'a handler threw'); });
  s.sock = async (ip = '1.1.1.1') => {
    const w = new WebSocket(`ws://127.0.0.1:${s.port}/ws`, { headers: { 'x-nf-client-connection-ip': ip } }), c = { w, log: [] };
    w.on('message', (d, bin) => { if (!bin) c.log.push(JSON.parse(d)); }); w.on('close', k => { c.closed = k; }); w.on('error', () => {});
    c.say = o => w.send(typeof o === 'string' || Buffer.isBuffer(o) ? o : JSON.stringify(o)); c.last = k => c.log.findLast(m => m.t === k);
    c.ask = async o => { const n = c.log.length; c.say(o); await until(() => c.log.slice(n).some(m => m.t === 'joined' || m.t === 'err'), 'answer'); return c.log.slice(n).find(m => m.t === 'joined' || m.t === 'err'); };
    await new Promise((ok, bad) => { w.on('open', ok); w.on('error', bad); }); return c;
  };
  s.room = async (n = 2) => { const all = []; let code; for (let k = 0; k < n; k++) { const c = await s.sock(); const j = await c.ask(k ? { t: 'join', code, name: 'p' + k, v: 4, token: T(k) } : { t: 'create', name: 'p0', v: 4, token: T(0) }); code = j.code; c.id = j.you; all.push(c); } return { all, code, room: hub.rooms.get(code) }; };
  s.alive = async () => { const c = await s.sock(), r = await c.ask({ t: 'create', name: 'ok', v: 4, token: T('alive') }); assert.equal(r.t, 'joined'); c.w.close(); };
  return s;
}
const junk = [null, true, 0, -1, 1.5, 1e308, '', 'x', [], [[]], {}, { toString: 1, valueOf: 1 }, { toString: null }, { length: 1e9 }, '__proto__', 'constructor', '\u0000', '\ud800'];

test('wrong types in every field never throw', async t => {
  const s = await setup(t, 50), { all: [a, b], room } = await s.room(); const x = await s.sock('9.9.9.9');
  for (const state of ['lobby', 'racing', 'results']) {
    room.state = state;
    for (const j of junk) {
      for (const k of ['ping', 'create', 'join', 'rejoin']) { x.say({ t: k, c: j, v: 4, token: T('x'), name: j }); x.say({ t: k, token: j, name: 'n' }); x.say({ t: k, v: 4, token: T('x'), name: 'n', code: j, color: j }); }
      b.say({ t: 'set', name: j, color: j }); a.say({ t: 'cfg', laps: j }); b.say({ t: 'ev', e: j }); b.say({ t: j }); b.say(JSON.stringify(j));
      await sleep(4);
    }
  }
  b.say('{"t":"ev","e":{"__proto__":{"a":1},"constructor":1}}'); b.say('{"__proto__":{"t":"leave"}}'); b.say('['.repeat(2000)); b.say('{"t":"set","name":' + '['.repeat(900) + ']'.repeat(900) + '}');
  for (let n = 0; n < 60; n++) b.say(randomBytes(n));
  room.state = 'lobby'; a.say({ t: 'start' }); await until(() => room.loop, 'start'); room.startAt = s.hub.now() - 1000;
  for (const v of [NaN, Infinity, 1e38, -1e38]) b.say(Buffer.from(packUp(1, 500, { x: v, z: v, y: v, h: v, v, steer: v, flags: 0, item: 0 })));
  for (let n = 0; n < 40; n++) { const r = randomBytes(24); r[0] = 1; r[3] = 1; b.say(r); }
  await sleep(100); assert.ok(room.players.get(b.id).client, 'still seated'); assert.ok([...room.players.values()].every(p => Number.isFinite(p.prog)));
  await s.alive();
});
test('a huge message closes only its sender', async t => {
  const s = await setup(t), { all: [a, b] } = await s.room(); b.say('x'.repeat(100000)); await until(() => b.closed, 'closed'); assert.equal(b.closed, 1009); assert.equal(a.closed, undefined); await s.alive();
});
test('a reset socket on another path is not left open and does not crash', async t => {
  const s = await setup(t);
  for (const cut of [true, false]) {
    const k = connect(s.port, '127.0.0.1'); k.on('error', () => {}); let gone; k.on('close', () => { gone = true; });
    k.write('GET /else HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n'); await sleep(50); if (cut) k.resetAndDestroy(); k.resume(); await sleep(100); assert.ok(gone, 'closed by the server');
  }
  await s.alive();
});
test('names: nothing invisible, no half characters', async t => {
  const s = await setup(t), c = await s.sock();
  for (const n of ['\u3164', '\u2060\u2060', '\u00ad', '\u061c', { a: 1 }, ['x']]) assert.equal((await c.ask({ t: 'create', name: n, v: 4, token: T(1) })).e, 'name', JSON.stringify(n));
  const j = await c.ask({ t: 'create', name: 'aaaaaaaaaaaaa😀', v: 4, token: T(1) }); assert.ok(j.players[0].name.isWellFormed());
});
test('a seat never shares a colour', async t => {
  const s = await setup(t), { all: [a], code } = await s.room(1); a.say({ t: 'set', color: 1 });
  for (const color of [undefined, 99, 'red']) { const j = await (await s.sock()).ask({ t: 'join', code, name: 'b', v: 4, token: T('c' + color), color }); assert.equal(new Set(j.players.map(p => p.color)).size, j.players.length); }
});
test('joining again from the same socket keeps seat, host and place', async t => {
  const s = await setup(t), { all: [a, b], code, room } = await s.room(); a.say({ t: 'start' }); await until(() => b.last('start')); room.players.get(a.id).prog = 500;
  const j = await a.ask({ t: 'join', code, name: 'p0', v: 4, token: T(0) }); assert.equal(j.host, a.id); assert.equal(j.race.me?.prog, 500); assert.equal(room.players.size, 2);
});
test('same token in two tabs: the new one wins even if the old keeps talking', async t => {
  const s = await setup(t), { all: [a], code, room } = await s.room(1), old = [...s.hub.wss.clients][0].client; const b = await s.sock();
  await b.ask({ t: 'rejoin', code, name: 'p0', v: 4, token: T(0) });
  old.ws.emit('message', Buffer.from(JSON.stringify({ t: 'rejoin', code, name: 'p0', v: 4, token: T(0) })), false); // was already on its way
  await until(() => a.closed); assert.equal(a.closed, 4001); await sleep(50); assert.equal(b.closed, undefined); assert.equal(room.players.size, 1); assert.ok(room.players.get(0).client);
});
test('one address cannot use up the rooms', async t => {
  const s = await setup(t, 200), { code } = await s.room(1), c = await s.sock('6.6.6.6');
  for (let k = 0; k < 600; k++) { c.say({ t: 'create', name: 'f', v: 4, token: T(k) }); if (k % 50 === 0) await sleep(5); }
  for (let k = 0; k < 300; k++) c.say({ t: 'rejoin', code: String(1000 + k), name: 'f', v: 4, token: T(k) });
  await sleep(200); assert.ok(s.hub.rooms.size < 60, 'rooms ' + s.hub.rooms.size); assert.ok(s.hub.rooms.has(code)); await s.alive();
});
test('guessing codes through rejoin is limited; a seated friend at that address still returns', async t => {
  const s = await setup(t), { code } = await s.room(), g = await s.sock(); let r;
  for (let k = 0; k < 17; k++) r = await g.ask({ t: 'rejoin', code: String(1000 + k), name: 'g', v: 4, token: T('g') });
  assert.equal(r.e, 'slow'); assert.equal((await (await s.sock()).ask({ t: 'rejoin', code, name: 'p1', v: 4, token: T(1) })).t, 'joined');
});
test('events flood is cut and a client that stops reading is dropped', async t => {
  const s = await setup(t), { all: [a, b], room } = await s.room(); a.say({ t: 'start' }); await until(() => b.last('start'));
  for (let k = 0; k < 3000; k++) b.say({ t: 'ev', e: { k } }); await sleep(300); const n = a.log.filter(m => m.t === 'ev').length; assert.ok(n > 50 && n < 250, 'events ' + n);
  const c = await s.sock(), srv = [...s.hub.wss.clients].at(-1); Object.defineProperty(srv.client, 'budget', { get: () => 100, set() {} });
  c.w._socket.pause(); const pad = 'x'.repeat(1900); for (let k = 0; k < 8000; k++) c.say({ t: 'ping', c: pad });
  await until(() => srv.bufferedAmount > 2e6, 'backlog'); s.hub.sweep(); await sleep(50); assert.equal(srv.readyState, 3); assert.ok(room.loop);
});
test('leaving at every stage', async t => {
  const s = await setup(t), { all: [a, b, c], code, room } = await s.room(3); a.say({ t: 'start' }); await until(() => c.last('start'));
  a.say({ t: 'leave' }); await until(() => room.players.size === 2, 'left in the countdown'); assert.equal(room.host, b.id);
  const d = await s.sock(), j = await d.ask({ t: 'join', code, name: 'late', v: 4, token: T('d') }); assert.equal(j.you, a.id); assert.equal(j.race.grid[j.you], undefined, 'takes the free seat but is not in the race');
  room.startAt = s.hub.now() - 60000; room.finish(room.players.get(b.id), 50000); c.w.terminate(); // the last one still driving goes
  await until(() => d.last('results'), 'results'); assert.equal(d.last('results').list.length, 2); b.say({ t: 'leave' }); await until(() => room.host === d.log.find(m => m.t === 'joined').you);
  d.say({ t: 'start' }); await until(() => room.state === 'racing'); d.say({ t: 'leave' }); await sleep(100); assert.equal(room.loop, null); assert.equal(room.state, 'lobby');
});
test('a race nobody finishes ends; nothing stays in memory', async t => {
  const s = await setup(t), { all: [a, b], room } = await s.room(); a.say({ t: 'start' }); await until(() => b.last('start'));
  s.skip += 16 * 60000; for (const w of s.hub.wss.clients) w.client.seen = s.hub.now(); await until(() => b.last('results'), 'results');
  a.say({ t: 'start' }); await until(() => room.state === 'racing'); s.hub.miss('5.5.5.5'); a.w.terminate(); b.w.terminate(); await until(() => !s.hub.wss.clients.size);
  s.skip += CFG.reconnectKeepMs + 1000; s.hub.sweep(); s.skip += CFG.emptyRoomMs + 1000; s.hub.sweep(); assert.equal(s.hub.rooms.size, 0); assert.equal(room.loop, null); assert.equal(s.hub.misses.size, 0);
});
// ---- the slide of the war, for people who changed their game
const FLAT = { id: 'flat', x: 0, z: 0, r: 5000, walls: [], crates: [], spawns: [], own: true, ground: () => ({ y: 0, surface: 'grass' }) };
// 60 s of packets every `gap` ms: v = m/s, low(k) = does packet k say it slides? -> metres, share of the time low, longest time low in one piece, corrections
function cheat(v, low, gap = 50, hill = 0) {
  const b = new Battle({ minutes: 99 }); b.addAll([{ id: 0 }]); const p = b.players.get(0); b.arena = hill ? { ...FLAT, ground: x => ({ y: -x * hill, surface: 'grass' }) } : FLAT; Object.assign(p, { x: 0, y: 0, z: 0, hold: null, solid: { x: 0, y: 0, z: 0 } }); let x = 0, fixes = 0, sum = 0, run = 0, most = 0;
  for (let k = 1, t = gap; t <= 60000; k++, t += gap) { b.now = t; x = p.x + v * gap / 1000; if (b.move(0, { x, y: -x * hill, z: 0, h: 0, v: 0, item: 0, flags: low(k, t) ? WF.SLIDE : 0, t })) fixes++; if (p.flags & WF.SLIDE) { sum += gap; run += gap; most = Math.max(most, run); } else run = 0; }
  return { way: p.x, share: sum / 60000, most, fixes };
}
test('a cheat can neither stay low nor stay fast by saying that it slides', () => {
  const on = () => true, max = SLIDE.max * 1000, run = BODY.sprint * 1.12 * 60; for (const [name, low, gap] of [['always', on, 50], ['always, seldom heard of', on, 1000], ['every second packet', k => k % 2, 50], ['up for a moment', (k, t) => t % 700 > 60, 50], ['up just as long as it must', (k, t) => t % 3300 < 2300, 50]]) {
    const c = cheat(0, low, gap); assert.ok(c.share < 0.75, name + ': low for ' + c.share); assert.ok(c.most <= max + 2400, name + ': low in one piece ' + c.most); }
  for (const v of [SLIDE.top, 11, 20]) { const c = cheat(v, on), foot = cheat(v, () => false); assert.ok(c.fixes > 3, 'put back'); assert.ok(c.way < foot.way * 1.1 && c.way < run * 1.4, v + ' m/s: ' + c.way); }
  const run0 = cheat(BODY.sprint, () => false); assert.equal(run0.fixes, 0); assert.ok(run0.way > 510); assert.equal(cheat(BODY.sprint, on).fixes, 0);
  for (const j of [NaN, -1, 1e9, 0.5, Infinity]) { const b = new Battle({}); b.addAll([{ id: 0 }]); const p = b.players.get(0); b.now = 100; b.move(0, { x: p.x, y: p.y, z: p.z, h: 0, v: 0, item: 0, flags: WF.SLIDE, t: j }); assert.ok(Number.isFinite(p.grace + p.x + p.hist.at(-1)[0])); }
});
test('a slide that a broken line or a new life cuts leaves nothing behind', () => {
  const b = new Battle({ minutes: 99 }); b.addAll([{ id: 0 }]); const p = b.players.get(0); b.arena = FLAT; Object.assign(p, { x: 0, y: 0, z: 0, hold: null, solid: { x: 0, y: 0, z: 0 } }); const at = (t, flags) => { b.now = t; return b.move(0, { x: p.x, y: p.y, z: p.z, h: 0, v: 0, item: 0, flags, t }); };
  at(1000, WF.SLIDE); at(1050, WF.SLIDE); b.online(0, false); b.now = 5000; b.online(0, true); at(5050, 0); at(5100, WF.SLIDE); assert.equal(p.flags & WF.SLIDE, WF.SLIDE); for (let t = 5150; t < 7300; t += 50) { at(t, WF.SLIDE); assert.ok(p.flags & WF.SLIDE, 'a full slide after coming back ' + t); }
  b.arena.spawns.length || (b.arena = { ...FLAT, spawns: [{ x: 5, y: 0, z: 5, yaw: 0 }] }); b.now = 7300; b.place(p); assert.equal(p.low, 0); at(7400, WF.SLIDE); assert.ok(p.flags & WF.SLIDE, 'a new life may slide at once');
});
test('whoever goes silent in the middle of a slide stands up again for the others', () => {
  const b = new Battle({ minutes: 9 }); b.now = 0; b.addAll([{ id: 0 }, { id: 1 }]); const p = b.players.get(0), low = () => b.cars()[0].flags & WF.SLIDE, say = (t, k) => { b.now = t; b.move(0, { x: p.x + k, y: p.y, z: p.z, h: 0, v: 0, item: 0, flags: WF.SLIDE, t }); };
  say(1000, 0.01); say(1050, 0.01); b.online(0, false); b.tick(1500); assert.ok(low(), 'a short gap changes nothing'); b.tick(1700); assert.equal(low(), 0); assert.equal(p.hist.at(-1)[4], 0, 'and is as tall as shown');
});
test('the version before the slide gets the clear message, and the room hears who it is', async t => {
  const s = await setup(t), { all: [a], code } = await s.room(1), c = await s.sock(); assert.equal(CFG.v, 4); for (const m of [{ t: 'join', code }, { t: 'create' }, { t: 'rejoin', code }]) assert.equal((await c.ask({ ...m, name: 'قديم', v: 3, token: T('old') })).e, 'old'); await until(() => a.last('old')); assert.equal(a.last('old').name, 'قديم');
});
