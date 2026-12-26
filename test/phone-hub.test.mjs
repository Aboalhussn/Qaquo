// The rooms inside the Android app: rooms.js on ws-shim.js, the frames, the worker and phone.js, with a stand-in for GameServer.java.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { packUp, readSnap } from '../shared/protocol.js';
import { TRACK } from '../shared/layout.js';
import { createBridge, frame, IN, OUT } from '../src/app/ws-shim.js';
// What vite's alias does
registerHooks({ resolve: (s, c, next) => (s === 'ws' && c.parentURL?.endsWith('/rooms.js') ? { url: new URL('../src/app/ws-shim.js', import.meta.url).href, shortCircuit: true } : next(s, c)) });
const { Hub } = await import('../netlify/server/rooms.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what, ms = 10000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(5); } };
const token = k => 'phone-test-token-' + k;

function setup(speed = 1) {
  const t0 = Date.now(), now = () => t0 + (Date.now() - t0) * speed, hub = new Hub(now), people = new Map();
  const bridge = createBridge(hub, f => {
    assert.ok(f instanceof Uint8Array); const v = new DataView(f.buffer, f.byteOffset, f.byteLength), p = people.get(v.getUint32(1)), d = f.slice(5); assert.ok(p, 'only to people we know');
    if (f[0] === OUT.text) p.log.push(JSON.parse(new TextDecoder().decode(d))); else if (f[0] === OUT.bin) p.snaps.push(readSnap(d.buffer)); else { assert.equal(f[0], OUT.close); p.closed = [v.getUint16(5), new TextDecoder().decode(d.subarray(2))]; }
  });
  const player = id => { const p = { id, log: [], snaps: [], say: o => bridge.frame(frame(IN.text, id, JSON.stringify(o))), bin: b => bridge.frame(frame(IN.bin, id, b).buffer), hangUp: () => bridge.frame(frame(IN.closed, id)), last: t => p.log.findLast(m => m.t === t) }; people.set(id, p); bridge.frame(frame(IN.open, id, '192.168.1.' + (id & 255))); return p; };
  return { hub, now, bridge, player };
}

test('frames: create, join, race with places, the line breaks, rejoin', async () => {
  const s = setup(10), a = s.player(7), b = s.player(4000000000); // u32, not a signed number
  a.say({ t: 'create', name: 'علي', v: 3, token: token(1) }); const { code } = a.last('joined'); assert.match(code, /^\d{4}$/);
  b.say({ t: 'join', code, name: 'حسن', v: 3, token: token(2) }); assert.deepEqual(a.last('room').players.map(p => p.name), ['علي', 'حسن']);
  assert.equal(s.hub.wss.clients.size, 2); assert.equal(s.hub.rooms.get(code).ip, '192.168.1.7');
  a.say({ t: 'start' }); const { race } = b.last('start'); await until(() => s.now() > race.at + 300 && b.snaps.length, 'green light');
  const me = b.last('joined').you, g = TRACK.grid(race.grid[me]), q = TRACK.at(g.prog + 5, 0); b.bin(packUp(race.no, s.now() - race.at, { x: q.x, z: q.z, y: g.y, h: 0, v: 20, steer: 0, flags: 0, item: 0 }));
  await until(() => { const c = a.snaps.at(-1)?.cars.find(z => z.id === me); return c && Math.abs(c.x - q.x) < 0.01 && Math.abs(c.z - q.z) < 0.01; }, 'the friend sees the place'); assert.equal(a.last('fix'), undefined);
  s.bridge.drop(); await sleep(5); assert.equal(s.bridge.size, 0); assert.equal(s.hub.wss.clients.size, 0); assert.equal(s.hub.rooms.get(code).players.size, 2, 'the seats stay');
  const b2 = s.player(1); b2.say({ t: 'rejoin', code, name: 'حسن', v: 3, token: token(2) }); assert.equal(b2.last('joined').you, me); assert.ok(b2.last('joined').race.me, 'and the race goes on');
  const b3 = s.player(2); b3.say({ t: 'rejoin', code, name: 'حسن', v: 3, token: token(2) }); assert.deepEqual(b2.closed, [4001, 'replaced']); b2.hangUp(); assert.equal(s.hub.rooms.get(code).seat(token(2)).offSince, 0, 'the new line keeps the seat');
  s.bridge.close();
});
test('a bomb round inside the phone: start, places, events, results', async () => {
  const s = setup(20), a = s.player(1), b = s.player(2); a.say({ t: 'create', name: 'a', v: 3, token: token(1) }); const { code } = a.last('joined'); b.say({ t: 'join', code, name: 'b', v: 3, token: token(2) }); a.say({ t: 'cfg', kind: 'bomb', fill: 6 }); assert.equal(b.last('room').kind, 'bomb'); a.say({ t: 'start' }); const { race } = b.last('start'); assert.equal(race.kind, 'bomb'); assert.equal(race.states.length, 6);
  b.say({ t: 'bomb', k: 'use' }); await until(() => b.log.some(m => m.t === 'bomb' && m.e.k === 'bomb'), 'the bomb is lit'); const r = s.hub.rooms.get(code); r.startAt = s.now() - 69900; await until(() => b.last('results'), 'results'); assert.equal(b.last('results').kind, 'bomb'); assert.equal(b.last('results').list.filter(p => p.lost).length, 1); assert.ok(b.snaps.at(-1).cars.length === 6); a.say({ t: 'lobby' }); assert.equal(b.last('room').level, 2); for (const p of [a, b]) p.hangUp(); s.bridge.close();
});
test('closing: everybody is told, latecomers too', async () => {
  const s = setup(), a = s.player(1), b = s.player(2); a.say({ t: 'create', name: 'a', v: 3, token: token(1) }); s.bridge.bye();
  for (const p of [a, b, s.player(3)]) assert.deepEqual(p.log.at(-1), { t: 'err', e: 'closed' });
  a.hangUp(); assert.equal(s.bridge.size, 2); s.bridge.close(); assert.equal(s.bridge.size, 0); assert.deepEqual(b.closed, [1000, 'closed']); assert.equal(a.closed, undefined);
  s.bridge.frame(frame(IN.text, 1, '{}')); s.bridge.frame(new Uint8Array(2)); // late or broken: nothing happens
});
test('silent people are cut, a reload starts an empty hub that takes the room back', async () => {
  let t = 1e6; const hub = new Hub(() => t), out = [], bridge = createBridge(hub, f => out.push(f)); bridge.frame(frame(IN.open, 5, 'x')); t += 16000; hub.sweep(); assert.equal(out[0][0], OUT.close); assert.equal(bridge.size, 0); bridge.close();
  const s = setup(), a = s.player(1); a.say({ t: 'rejoin', code: '4321', name: 'a', v: 3, token: token(1) }); assert.equal(a.last('joined').code, '4321'); s.bridge.close();
});

// A small GameServer.java: /hub and /ws on one port
async function gameServer() {
  const srv = createServer(), wss = new WebSocketServer({ server: srv }), people = new Map(); let hub = null, n = 0;
  wss.on('connection', (ws, req) => {
    if (req.url.startsWith('/hub')) { hub = ws; ws.on('message', d => { const p = people.get(d.readUInt32BE(1)), r = d.subarray(5); if (!p) return; d[0] === OUT.close ? p.close(r.readUInt16BE(0), r.subarray(2).toString()) : p.send(r, { binary: d[0] === OUT.bin }); }); ws.on('close', () => { if (hub === ws) { hub = null; for (const p of people.values()) p.close(1012); } }); return; }
    if (!hub) return ws.close(1013); const id = ++n; people.set(id, ws); hub.send(frame(IN.open, id, '127.0.0.1'));
    ws.on('message', (d, bin) => hub?.send(frame(bin ? IN.bin : IN.text, id, d))); ws.on('close', () => { people.delete(id); hub?.send(frame(IN.closed, id)); });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); return { port: srv.address().port, get hub() { return hub; }, end() { wss.clients.forEach(c => c.terminate()); srv.close(); } };
}
test('phone.js and the worker: start, play, the line comes back, stop, start again', async () => {
  assert.equal((await import('../src/app/phone.js')).phone, null, 'no app, no phone');
  const g = await gameServer(), hosts = []; let made = 0;
  globalThis.window = { QaquoApp: { hubUrl: () => `ws://127.0.0.1:${g.port}/hub?k=K`, host: b => hosts.push(b), lan: () => '{"url":"http://192.168.1.5:8080"}', find: () => setTimeout(() => window.qaquoFound(['http://192.168.1.7:5173']), 5), check: t => setTimeout(() => window.qaquoChecked(t === 'no' ? null : 'http://' + t), 5) } };
  globalThis.Worker = class { // the real hub-worker.js, in this thread
    constructor(url) { const scope = { postMessage: d => queueMicrotask(() => this.onmessage?.({ data: d })), close() {} }; globalThis.self = scope; this.ready = import(url.href + '?n=' + ++made).then(() => scope); this.ready.catch(() => this.onerror?.()); }
    postMessage(d) { this.ready.then(s => { globalThis.self = s; s.onmessage({ data: d }); }); } terminate() {}
  };
  const { phone } = await import('../src/app/phone.js?app'); assert.equal(phone.local, `ws://127.0.0.1:${g.port}/ws`); assert.equal(phone.lanUrl(), 'http://192.168.1.5:8080');
  assert.deepEqual(await phone.find(), ['http://192.168.1.7:5173']); assert.deepEqual(await Promise.all([phone.check('no'), phone.check('1.2.3.4')]), [null, 'http://1.2.3.4']);
  const join = async m => { const w = new WebSocket(phone.local), log = []; w.onmessage = e => { const o = JSON.parse(e.data); log.push(o); if (o.t === 'err') w.close(); }; w.onclose = e => { log.closed = e.code; }; await new Promise(r => { w.onopen = r; }); w.send(JSON.stringify({ name: 'a', v: 3, token: token(1), ...m })); await until(() => log.length, 'answer'); return log; };
  assert.equal(phone.hosting, false); assert.deepEqual(await Promise.all([phone.startHub(), phone.startHub()]), [true, true]); assert.equal(made, 1); assert.equal(phone.hosting, true);
  let a = await join({ t: 'create' }); const { code } = a[0]; assert.equal(a[0].t, 'joined');
  const old = g.hub; old.terminate(); await until(() => a.closed === 1012 && g.hub && g.hub !== old, 'a new line');
  a = await join({ t: 'rejoin', code }); assert.equal(a[0].you, 0); const b = await join({ t: 'join', code, v: 3, token: token(2) });
  await phone.stopHub(); assert.deepEqual([a, b].map(l => l.findLast(m => m.t === 'err')), [{ t: 'err', e: 'closed' }, { t: 'err', e: 'closed' }]); assert.equal(phone.hosting, false); assert.deepEqual(hosts, [true, false]);
  await until(() => !g.hub, 'the hub is gone');
  phone.startHub(); phone.stopHub(); assert.equal(await phone.startHub(), true); assert.equal((await join({ t: 'join', code }))[0].e, 'noroom'); await phone.stopHub(); assert.deepEqual(hosts, [true, false, true, false, true, false]);
  g.end();
});
test('vite: env(safe-area) also takes the numbers of the app', async () => {
  const config = (await import('../vite.config.js')).default, f = c => config.plugins.find(p => p.name === 'safe-area').transform(c, '/x/a.css')?.code, w = X => `max(env(safe-area-inset-${X},0px),var(--app-${X},0px))`;
  const css = 'a{top:env(safe-area-inset-top);left:max(4px,env(safe-area-inset-left, 0px));right:env( safe-area-inset-right , var(--q,1px) )}', out = `a{top:${w('top')};left:max(4px,${w('left')});right:${w('right')}}`;
  assert.equal(f(css), out); assert.equal(f(out), out, 'twice changes nothing more');
});
