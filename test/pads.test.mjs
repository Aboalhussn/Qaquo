// Phones as joysticks: the server's PadHub with raw sockets, and both links (src/pad/link.js, src/couch/link.js) against it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { EventEmitter } from 'node:events';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';
import { PadHub } from '../netlify/server/pads.js';
import { Hub } from '../netlify/server/rooms.js';
import { BTN, PADS, packPad, readSeat } from '../shared/pads.js';
import { createPadLink } from '../src/pad/link.js';
import { createScreenLink } from '../src/couch/link.js';
import { createSession } from '../src/couch/session.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what = '', ms = 6000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(4); } };
const T = k => 'token-' + String(k).padStart(12, '0');

async function setup(t, { rooms = 'after' } = {}) {
  const errors = t.mock.method(console, 'error'), srv = createServer(), hub = new Hub(), s = { srv, pads: new PadHub() }, ends = [];
  if (rooms === 'before') hub.attach(srv); s.pads.attach(srv); if (rooms === 'after') hub.attach(srv);
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); s.port = srv.address().port; s.url = `ws://127.0.0.1:${s.port}/pad`;
  t.after(() => { ends.forEach(f => f()); s.pads.close(); hub.close(); for (const w of [...s.pads.wss.clients, ...(hub.wss?.clients || [])]) w.terminate(); srv.close(); srv.closeAllConnections(); assert.equal(errors.mock.callCount(), 0, 'a handler threw'); });
  s.sock = async (ip = '127.0.0.1', origin = 'http://127.0.0.1:9') => {
    const w = new WebSocket(s.url, { localAddress: ip, origin }), c = { w, log: [], bin: [] };
    w.on('message', (d, bin) => { if (bin) c.bin.push(readSeat(d)); else c.log.push(JSON.parse(d)); }); w.on('close', k => { c.closed = k; }); w.on('error', () => {});
    c.say = o => w.send(typeof o === 'string' || Buffer.isBuffer(o) || o instanceof ArrayBuffer ? o : JSON.stringify(o)); c.last = k => c.log.findLast(m => m.t === k);
    c.ask = async (o, ...kinds) => { const n = c.log.length, f = () => c.log.slice(n).find(m => kinds.includes(m.t) || m.t === 'err'); c.say(o); await until(f, 'answer'); return f(); };
    await new Promise((ok, bad) => { w.on('open', ok); w.on('error', bad); }); return c;
  };
  s.screen = async (n = 1) => { const c = await s.sock(); c.key = (await c.ask({ t: 'screen', token: T('s' + n) }, 'party')).key; return c; };
  s.phone = async (key, n, ip) => { const c = await s.sock(ip); c.answer = await c.ask({ t: 'pad', k: key, token: T(n), name: 'p' + n }, 'seat'); c.seat = c.answer.seat; return c; };
  s.end = f => ends.push(f); s.party = key => s.pads.parties.get(key); return s;
}

test('seats, input, words both ways, kick and leave', async t => {
  const s = await setup(t), S = await s.screen(); assert.match(S.key, /^\d{4}$/); assert.deepEqual(S.last('party').pads, []);
  const all = []; for (let n = 0; n < 6; n++) { const p = await s.phone(S.key, n); assert.equal(p.seat, n); all.push(p); }
  assert.equal((await s.phone(S.key, 'x')).answer.e, 'full'); await until(() => S.last('pads').pads.length === 6); assert.deepEqual(S.last('pads').pads[2], { seat: 2, name: 'p2', on: true });
  all[3].say(packPad(-0.5, BTN.gas | BTN.item)); await until(() => S.bin.length); assert.equal(S.bin[0].seat, 3); assert.equal(S.bin[0].buttons, BTN.gas | BTN.item); assert.ok(Math.abs(S.bin[0].steer + 0.5) < 0.01);
  all[1].say({ t: 'up', m: { k: 'start' } }); await until(() => S.last('up')); assert.deepEqual(S.last('up'), { t: 'up', seat: 1, m: { k: 'start' } });
  S.say({ t: 'down', seat: 4, m: { k: 'hud', lap: 2 } }); S.say({ t: 'down', m: { k: 'all' } }); await until(() => all.every(p => p.last('down')?.m.k === 'all')); assert.equal(all[4].log.filter(m => m.t === 'down').length, 2); assert.equal(all[0].log.filter(m => m.t === 'down').length, 1);
  S.say({ t: 'kick', seat: 2 }); await until(() => all[2].closed); assert.equal(all[2].last('err').e, 'kicked'); all[0].say({ t: 'leave' }); await until(() => S.last('pads').pads.length === 4);
  assert.equal((await s.phone(S.key, 'new')).seat, 0, 'the free seat is used again');
});
test('same token: same seat, the old socket goes, nothing stays pressed', async t => {
  const s = await setup(t), S = await s.screen(), a = await s.phone(S.key, 1); a.say(packPad(1, 1)); await until(() => S.bin.length);
  const b = await s.phone(S.key, 1); assert.equal(b.seat, 0); await until(() => a.closed); assert.equal(a.closed, 4001); assert.deepEqual(S.bin.at(-1), { seat: 0, steer: 0, buttons: 0 }); assert.deepEqual(S.last('pads').pads, [{ seat: 0, name: 'p1', on: true }]);
  b.say(packPad(0, 1)); await until(() => S.bin.at(-1).buttons === 1); b.w.terminate(); await until(() => S.last('pads').pads[0].on === false); assert.equal(S.bin.at(-1).buttons, 0); assert.equal((await s.phone(S.key, 1)).seat, 0);
});
test('a reloaded screen keeps the party, a second party has another key', async t => {
  const s = await setup(t), S = await s.screen(), a = await s.phone(S.key, 1); assert.deepEqual(a.last('screen') ?? { t: 'screen', on: true }, { t: 'screen', on: true });
  a.say({ t: 'up', m: { k: 'name', name: 'زيد<b>' } }); await until(() => S.last('up')); S.w.close(); await until(() => a.last('screen')?.on === false); a.say(packPad(0, 1));
  const S2 = await s.screen(); assert.equal(S2.key, S.key); assert.deepEqual(S2.last('party').pads, [{ seat: 0, name: 'زيدb', on: true }]); await until(() => a.last('screen').on);
  const S3 = await s.screen(1); await until(() => S2.closed === 4001); assert.equal(S3.key, S.key); assert.notEqual((await s.screen(2)).key, S.key);
});
test('wrong keys are limited per address, one repeated key and seated phones are not', async t => {
  const s = await setup(t), S = await s.screen(), a = await s.phone(S.key, 'a', '127.0.0.2'), x = await s.sock('127.0.0.2'), ask = k => x.ask({ t: 'pad', k, token: T('x'), name: 'x' }, 'seat');
  const wrong = Array.from({ length: 30 }, (_, i) => String(1000 + i)).filter(k => k !== S.key); for (let n = 0; n < 25; n++) assert.equal((await ask(wrong[0])).e, 'nokey');
  let n = 0; while ((await ask(wrong[n])).e === 'nokey') n++; assert.equal(n, 20); assert.equal((await ask(S.key)).e, 'slow', 'a right guess does not show either');
  a.w.terminate(); assert.equal((await s.phone(S.key, 'a', '127.0.0.2')).seat, 0); assert.equal((await s.phone(S.key, 'b', '127.0.0.3')).seat, 1);
});
test('junk never throws and never reaches the screen', async t => {
  const s = await setup(t), S = await s.screen(), a = await s.phone(S.key, 1), junk = [null, true, -1, 1.5, '', 'x', [], [[]], {}, { toString: null }, '__proto__', '\ud800', '1e3', { length: 1e9 }];
  for (const j of junk) for (const c of [S, a]) { for (const k of ['ping', 'up', 'down', 'kick', 'zz']) c.say({ t: k, c: j, m: j, seat: j }); c.say(JSON.stringify(j)); c.say({ t: j }); await sleep(2); }
  for (const k of ['screen', 'pad']) for (const j of junk) { const x = await s.sock(); x.say({ t: k, token: j, k: j, name: j, key: j }); x.say({ t: k, token: T('j'), k: j, name: j }); x.w.close(); }
  for (let n = 0; n < 40; n++) a.say(Buffer.concat([Buffer.from([2]), randomBytes(n)])); a.say('['.repeat(2000)); a.say({ t: 'screen', token: T('zz') }); S.say({ t: 'pad', k: S.key, token: T('zz') }); await sleep(80);
  assert.equal(S.bin.length, 0); assert.equal(a.closed, undefined); assert.ok(S.log.filter(m => m.t === 'up').every(m => m.m && typeof m.m === 'object' && !Array.isArray(m.m)));
  a.say('x'.repeat(5000)); await until(() => a.closed === 1009); assert.equal(S.closed, undefined);
});
test('a flood is cut, 60 packets a second are not, and nobody else suffers', async t => {
  const s = await setup(t), S = await s.screen(), a = await s.phone(S.key, 1), b = await s.phone(S.key, 2); for (let n = 0; n < 5000; n++) a.say(packPad(0, 1));
  for (let n = 0; n < 120; n++) { b.say(packPad(n / 200, 1)); await sleep(8); } await sleep(50); assert.equal(S.bin.filter(i => i.seat === 1).length, 120); assert.ok(S.bin.filter(i => i.seat === 0).length < 800);
});
test('other upgrade paths: rooms still work in any order, unknown ones are closed', async t => {
  for (const rooms of ['before', 'after', 'none']) await t.test(rooms, async t2 => {
    const s = await setup(t2, { rooms }); await s.screen();
    if (rooms !== 'none') { const w = new WebSocket(`ws://127.0.0.1:${s.port}/ws`); await new Promise((ok, no) => { w.on('open', ok); w.on('error', no); }); await sleep(3300); assert.equal(w.readyState, 1); w.close(); }
    const k = connect(s.port, '127.0.0.1'); let gone = false; k.on('error', () => {}); k.on('close', () => { gone = true; }); k.write('GET /else HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n'); k.resume(); await until(() => gone, 'closed', 4000);
  });
});
test('time: a silent phone is dropped in about 4 s, seats and parties end, a sleeping computer drops nobody', () => {
  let now = 0; const hub = new PadHub(() => now), go = (ms, f) => { for (const end = now + ms; now < end;) { now += 500; f?.(); hub.sweep(); } };
  const sock = ip => { const w = Object.assign(new EventEmitter(), { readyState: 1, bufferedAmount: 0, log: [], bin: [], send(d) { typeof d === 'string' ? w.log.push(JSON.parse(d)) : w.bin.push([...d]); }, close(c) { w.readyState = 3; w.code = c; }, terminate() { w.readyState = 3; w.cut = true; }, ping() { if (!w.dead) w.emit('pong'); } }); hub.onSocket(w, ip); w.say = o => w.emit('message', Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)), false); w.last = k => w.log.findLast(m => m.t === k); return w; };
  const S = sock('1'); S.say({ t: 'screen', token: T('s') }); const key = S.last('party').key, a = sock('2'), b = sock('3'), beat = () => b.emit('message', Buffer.from([1, 0, 1]), true); for (const [w, n] of [[a, 1], [b, 2]]) w.say({ t: 'pad', k: key, token: T(n), name: 'n' });
  a.emit('message', Buffer.from([1, 127, 1]), true); go(3500, beat); assert.ok(!a.cut); go(1500, beat); assert.ok(a.cut && !b.cut && !S.cut); assert.ok(S.bin.some(x => x.join() === '1,0,0,0')); assert.deepEqual(S.last('pads').pads.map(p => p.on), [false, true]);
  now += 60000; hub.sweep(); assert.ok(!b.cut && !S.cut, 'after sleep'); go(PADS.keepMs, beat); assert.deepEqual(S.last('pads').pads.map(p => p.seat), [1]);
  S.dead = true; go(13000, beat); assert.ok(S.cut); assert.equal(b.last('screen').on, false); go(PADS.screenKeepMs + 1000, beat); assert.equal(b.last('err').e, 'over'); assert.equal(hub.parties.size, 0); go(20000); assert.equal(hub.socks.size, 0);
});

// ---- the links
const links = s => {
  const watch = (l, ...ks) => { l.log = []; for (const k of ks) l.on(k, v => l.log.push([k, v])); l.got = k => l.log.findLast(e => e[0] === k)?.[1]; s.end(() => l.close()); return l; };
  return { screen: () => watch(createScreenLink({ url: s.url }), 'party', 'pads', 'up', 'input', 'status'), pad: (key, name = 'p') => watch(createPadLink({ url: s.url, key, name }), 'seat', 'down', 'err', 'screen', 'status') };
};
test('links: a whole session with three phones', async t => {
  const s = await setup(t), L = links(s), S = L.screen(), ses = createSession({ link: S, karts: ['a', 'b', 'c', 'd', 'e', 'f'] }); ses.open(); await until(() => S.key);
  const P = [0, 1, 2].map(n => L.pad(S.key, 'n' + n)); await until(() => P.every(p => p.status === 'on' && p.got('down')?.players.length === 3)); assert.deepEqual(P.map(p => p.seat).sort(), [0, 1, 2]); assert.equal(ses.players.length, 3); await until(() => P[0].ping >= 0);
  let started; ses.on('start', o => { started = o; }); P[1].up({ k: 'start' }); await until(() => started && P[2].got('down').phase === 'race'); const id = 's' + P[0].seat;
  P[0].input(0.5, BTN.gas); await until(() => ses.read(id).throttle === 1); assert.ok(Math.abs(ses.read(id).steer - 0.5) < 0.01); await sleep(PADS.staleMs + 200); assert.equal(ses.read(id).throttle, 1, 'repeated while held');
  P[0].input(0.5, BTN.gas | BTN.item); P[0].input(0.5, BTN.gas); await until(() => ses.read(id).item, 'a short tap counts'); P[0].input(0, 0); await until(() => !ses.read(id).throttle);
  const n = S.log.filter(l => l[0] === 'input').length; for (let k = 0; k < 400; k++) { P[0].input(Math.sin(k / 9), 0); if (k % 4 === 0) await sleep(1); } P[0].input(-1, 0); await until(() => ses.read(id).steer === -1, 'the last steering arrives'); assert.ok(S.log.filter(l => l[0] === 'input').length - n < 120, 'steering is thinned out');
});
test('links: dropped lines, a restarted server, kicked, wrong key', async t => {
  const s = await setup(t), L = links(s), S = L.screen(); await until(() => S.key); const a = L.pad(S.key), key = S.key; await until(() => a.got('seat') === 0 && a.got('screen') === true);
  a.input(0, BTN.gas); await until(() => S.got('input')?.buttons === 1); s.party(key).pads.get(0).client.ws.terminate(); await until(() => a.status === 'reconnecting'); await until(() => a.status === 'on'); await until(() => S.got('input').buttons === 1, 'held again');
  s.party(key).screen.ws.terminate(); await until(() => a.got('screen') === false); await until(() => a.got('screen') === true && S.status === 'on'); assert.equal(S.key, key);
  s.pads.close(); s.srv.removeAllListeners('upgrade'); s.pads = new PadHub(); s.pads.attach(s.srv); await until(() => S.status !== 'on' && a.status !== 'on'); await until(() => S.status === 'on' && a.status === 'on' && S.pads[0]?.on, 'both back', 9000); assert.equal(S.key, key); assert.ok(!a.got('err'));
  S.kick(a.seat); await until(() => a.got('err') === 'kicked' && a.status === 'off'); const w = L.pad(key === '1234' ? '1235' : '1234'); await until(() => w.got('err') === 'nokey');
  const b = L.pad(key); await until(() => b.seat !== null); b.leave(); await until(() => !S.pads.length); assert.equal(b.seat, null);
});
test('links: a line that dies without a word is noticed', async t => {
  const s = await setup(t), L = links(s), S = L.screen(); await until(() => S.key); const a = L.pad(S.key); await until(() => a.seat === 0);
  const c = s.party(S.key).pads.get(0).client; c.ws._socket.pause(); c.ws.send = () => {}; // nothing gets through any more in either direction
  await until(() => a.status === 'reconnecting', 'noticed', 7000); await until(() => a.status === 'on' && S.pads[0].on, 'back', 3000); assert.equal(a.seat, 0);
});
test('links: a press while the line is away is not lost', async t => {
  const s = await setup(t), L = links(s), S = L.screen(); await until(() => S.key); const a = L.pad(S.key), ups = () => S.log.filter(l => l[0] === 'up').map(l => l[1].m.k); await until(() => a.got('screen') === true);
  s.party(S.key).pads.get(0).client.ws.terminate(); await until(() => a.status === 'reconnecting'); assert.equal(a.up({ k: 'start' }), false); await until(() => ups().includes('start'), 'the phone came back');
  S.down({ k: 'state' }); await until(() => a.got('down')); s.party(S.key).screen.ws.terminate(); await until(() => a.got('screen') === false); a.up({ k: 'pause' }); await until(() => ups().includes('pause'), 'the screen came back'); assert.deepEqual(ups(), ['start', 'pause'], 'an answered one is not asked again');
});


// ---- first or third person: each phone chooses for its own part of the screen
const viewSession = () => {
  const subs = {}, down = [], link = { on: (k, f) => { subs[k] = f; }, down: (m, seat) => down.push([seat, structuredClone(m)]), kick() {} }, ses = createSession({ link, karts: ['a', 'b', 'c', 'd', 'e', 'f'] }), log = [];
  for (const k of ['start', 'stop', 'pause']) ses.on(k, () => log.push(k)); ses.open();
  const h = { ses, log, down, up: (seat, m) => subs.up({ seat, m }), pads: (...on) => subs.pads(on.map((o, seat) => ({ seat, name: 'p' + seat, on: o })).filter(p => p.on !== null)), told: async seat => { await sleep(0); return down.findLast(d => d[0] === seat)?.[1].you.view; } };
  h.pads(true, true); return h;
};
test('view: third at first, changed in the middle of a race without a restart, the other seat untouched', async () => {
  const h = viewSession(); assert.deepEqual([h.ses.view('s0'), h.ses.view('s1'), h.ses.view('s5'), h.ses.view('cpu-a')], ['third', 'third', 'third', 'third']); assert.equal(await h.told(0), 'third');
  h.up(0, { k: 'start' }); h.up(0, { k: 'view', view: 'first' }); assert.equal(h.ses.view('s0'), 'first', 'at once'); assert.equal(h.ses.view('s1'), 'third'); assert.equal(await h.told(0), 'first'); assert.equal(await h.told(1), 'third');
  assert.equal(h.ses.phase, 'race'); assert.deepEqual(h.log, ['start']); h.up(0, { k: 'pause' }); h.up(1, { k: 'view', view: 'first' }); h.up(0, { k: 'view', view: 'third' }); assert.equal(h.ses.phase, 'paused'); assert.deepEqual([h.ses.view('s0'), h.ses.view('s1')], ['third', 'first']); assert.deepEqual(h.log, ['start', 'pause']);
});
test('view: bad values and unknown seats are ignored', async () => {
  const h = viewSession(); h.up(0, { k: 'view', view: 'first' });
  for (const view of [undefined, null, '', 0, true, 'FIRST', 'second', '__proto__', ['third'], {}]) h.up(0, { k: 'view', view }); h.up(0, { k: 'view' }); h.up(4, { k: 'view', view: 'first' });
  assert.equal(h.ses.view('s0'), 'first'); assert.equal(h.ses.view('s4'), 'third'); assert.equal(await h.told(0), 'first'); assert.equal(h.ses.players.length, 2);
});
test('view: kept while the phone is away, from race to race, gone with the seat', async () => {
  const h = viewSession(); h.up(0, { k: 'view', view: 'first' }); h.up(0, { k: 'start' }); h.pads(false, true); assert.equal(h.ses.view('s0'), 'first', 'its picture does not jump'); await sleep(0); h.down.length = 0;
  h.pads(true, true); assert.equal(h.ses.view('s0'), 'first'); assert.equal(await h.told(0), 'first', 'the phone hears it again'); h.ses.finish([]); h.ses.again(); assert.equal(h.ses.view('s0'), 'first'); h.ses.lobby(); assert.equal(h.ses.view('s0'), 'first');
  h.pads(null, true); assert.equal(h.ses.view('s0'), 'third'); h.pads(true, true); assert.equal(h.ses.view('s0'), 'third', 'whoever sits there next starts fresh'); assert.equal(await h.told(0), 'third');
  h.up(1, { k: 'view', view: 'first' }); h.ses.kick(1); assert.equal(h.ses.view('s1'), 'third');
});
test('view: a real phone changes it, drops, comes back to it', async t => {
  const s = await setup(t), L = links(s), S = L.screen(), ses = createSession({ link: S, karts: ['a', 'b'] }); ses.open(); await until(() => S.key); const a = L.pad(S.key); await until(() => a.got('down')?.you.view === 'third');
  a.up({ k: 'view', view: 'first' }); await until(() => a.got('down').you.view === 'first'); s.party(S.key).pads.get(0).client.ws.terminate(); await until(() => !ses.isOn('s0')); assert.equal(ses.view('s0'), 'first'); const n = a.log.length;
  await until(() => a.log.slice(n).some(l => l[0] === 'down'), 'told again'); assert.equal(a.got('down').you.view, 'first'); a.leave(); await until(() => !ses.players.length); assert.equal(ses.view('s0'), 'third');
});
