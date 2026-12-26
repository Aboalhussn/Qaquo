// The browser client (src/net/net.js) in Node, against the real Hub. Lag, bursts, dead lines and fast time are made here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import WS from 'ws';

// One clock for everything, so 20 minutes can pass in seconds.
const real = { now: Date.now, perf: performance.now.bind(performance), to: setTimeout, iv: setInterval };
let speed = 1, base = real.now(), from = real.perf(), jump = 0;
const virt = () => base + (real.perf() - from) * speed, setSpeed = s => { base = virt(); from = real.perf(); speed = s; };
const perf0 = virt(); Date.now = () => Math.round(virt() + jump); performance.now = () => virt() - perf0;
globalThis.setTimeout = (f, ms = 0, ...a) => real.to(f, ms / speed, ...a); globalThis.setInterval = (f, ms) => { let at = virt() + ms; return real.iv(() => { if (virt() >= at) { at = Math.max(at + ms, virt() + ms / 2); f(); } }, 4); };

const tabs = {}; globalThis.addEventListener = (k, f) => (tabs[k] ||= []).push(f);
globalThis.document = { hidden: false, addEventListener: globalThis.addEventListener };
globalThis.location = { protocol: 'http:', host: 'none' };
const hide = h => { document.hidden = h; tabs.visibilitychange.forEach(f => f()); };
const line = { up: () => 0, down: () => 0 }; // ms of lag, per message
let made = [];
globalThis.WebSocket = class {
  constructor(url) {
    this.w = new WS(url); this.w.binaryType = 'arraybuffer'; this.dead = false; this.bufferedAmount = 0; this.line = line; this.last = [0, 0]; made.push(this);
    this.w.on('error', () => {}); this.w.on('open', () => this.onopen?.());
    this.w.on('message', (d, bin) => this.lag(1, () => { if (!this.dead) this.onmessage?.({ data: bin ? d : d.toString() }); }));
    this.w.on('close', code => this.lag(1, () => { if (!this.dead) this.onclose?.({ code }); }));
  }
  lag(k, f) { const l = (k ? this.line.down : this.line.up)(); if (!l && this.last[k] <= performance.now()) return f(); const at = this.last[k] = Math.max(this.last[k], performance.now() + l); setTimeout(f, at - performance.now()); }
  get readyState() { return this.w.readyState; }
  send(d) { this.lag(0, () => { if (!this.dead && this.w.readyState === 1) this.w.send(d); }); }
  close() { if (!this.dead) this.lag(0, () => this.w.close()); } // a dead line gives no close event for a long time, like a phone that changed networks
};
const { Hub } = await import('../netlify/server/rooms.js'), { createNet } = await import(process.env.NET || '../src/net/net.js'), { norm } = await import('../shared/protocol.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 8000, what = '') => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error('timeout ' + what); await sleep(8); } };
async function setup(skew = 0) {
  const now = () => Date.now() - jump + skew, srv = createServer(), nets = [], s = { hub: new Hub(now), now }; s.hub.attach(srv); await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  s.client = look => { const m = new Map(); globalThis.sessionStorage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; const n = createNet({ look, url: `ws://127.0.0.1:${port}/ws` }); n.log = []; for (const k of ['joined', 'start', 'results', 'error', 'left', 'status', 'fix']) n.on(k, v => n.log.push([k, v])); nets.push(n); return n; };
  s.sock = () => made.at(-1); s.room = c => s.hub.rooms.get(c);
  s.restart = async () => { s.hub.close(); s.hub = new Hub(now); srv.removeAllListeners('upgrade'); s.hub.attach(srv); };
  s.end = () => { nets.forEach(n => n.close()); s.hub.close(); srv.close(); srv.closeAllConnections?.(); line.up = line.down = () => 0; setSpeed(1); jump = 0; made = []; document.hidden = false; };
  s.pair = async () => { const a = s.client(); a.create('a'); await until(() => a.room); a.ws = s.sock(); const b = s.client(); b.join(a.room.code, 'b'); await until(() => a.room.players.length === 2 && b.room); b.ws = s.sock(); return [a, b]; };
  return s;
}
const T = (name, f) => test(name, { timeout: 30000 }, async () => { const s = await setup(name.includes('hours') ? 3 * 3600e3 : 0); try { await f(s); } finally { s.end(); } });
const names = n => n.log.map(l => l[0]), green = (s, r) => { r.startAt = s.now() - 1000; };

T('clock hours off, uneven lag', async s => {
  let k = 0; const lags = [20, 300, 30, 20, 250, 20, 25, 20]; line.down = () => lags[k++ % 8]; line.up = () => 20;
  const a = s.client(); a.create('a'); await until(() => a.room); let worst = 0; const t = performance.now();
  while (performance.now() - t < 7000) { await sleep(20); if (performance.now() - t > 400) worst = Math.max(worst, Math.abs(a.now() - s.now())); }
  assert.ok(worst < 40, 'clock error ' + worst);
});
T('phone clock changes while playing', async s => {
  line.up = line.down = () => 20; const a = s.client(); a.create('a'); await until(() => a.room); await sleep(600);
  for (const j of [-3600e3, 1800e3]) { jump = j; await sleep(6000); await until(() => a.status === 'on'); assert.ok(Math.abs(a.now() - s.now()) < 40, 'clock error ' + (a.now() - s.now())); }
});
T('reconnect in countdown, race and results', async s => {
  const [a, b] = await s.pair(), r = s.room(a.room.code); a.start(); await until(() => b.race); const at = b.race.at;
  const cut = async () => { b.log.length = 0; made.at(-1).w.terminate(); await until(() => names(b).includes('joined'), 5000, 'joined'); };
  await cut(); assert.equal(b.race.at, at); assert.ok(b.race.racing && b.race.me); assert.ok(b.raceTime() < 0);
  green(s, r); await cut(); assert.ok(b.race.racing); assert.ok(b.raceTime() > 900);
  const p = r.players.get(b.me); r.finish(p, 1000); await until(() => !b.race.racing); await cut(); assert.equal(b.race.racing, false, 'finished stays finished');
  r.results(r.rank()); await until(() => names(b).includes('results')); await cut(); assert.equal(b.race, null); assert.equal(b.room.state, 'results'); assert.equal(a.room.players.length, 2);
});
T('server restart in a race brings the room back', async s => {
  const [a, b] = await s.pair(), code = a.room.code; a.start(); await until(() => b.race); green(s, s.room(code)); await sleep(200); a.log.length = b.log.length = 0; await s.restart();
  await until(() => [a, b].every(n => names(n).includes('joined')) && a.room.players.length === 2, 5000, 'back'); assert.equal(a.room.code, code); assert.equal(a.race, null); assert.equal(a.cars().length, 0); assert.equal([a, b].filter(n => n.isHost).length, 1);
  (a.isHost ? a : b).start(); await until(() => a.race && b.race);
});
T('connection swap after 20 minutes is not noticed', async s => {
  const [a, b] = await s.pair(), n = made.length; a.log.length = b.log.length = 0; let off = 0; b.on('room', r => { if (r.players.some(p => !p.on)) off++; }); setSpeed(60); await sleep(19.7 * 60000); setSpeed(12); assert.equal(made.length, n); line.up = line.down = () => 1500; // slower than one ping round
  await until(() => made.length > n + 1, 60000, 'swap'); await sleep(20000); const at = made.length;
  assert.equal(made.length, n + 2, 'one swap each, not ' + (at - n)); assert.equal(off, 0, 'nobody seemed offline'); assert.ok(a.isHost, 'host stays host'); assert.ok(!names(a).includes('status'), 'status ' + JSON.stringify(a.log.filter(l => l[0] === 'status'))); assert.equal(a.room.players.length, 2);
});
T('leave while reconnecting, then another room at once', async s => {
  const [a, b] = await s.pair(), old = a.room.code; made.at(-1).w.terminate(); await until(() => b.status === 'reconnecting'); b.leave(); await sleep(1500); assert.equal(b.status, 'off'); assert.equal(b.room, null); assert.ok(!names(b).includes('error'));
  const c = s.client(); c.create('c'); await until(() => c.room); b.join(old, 'b'); await until(() => b.room); assert.equal(a.room.players.length, 2, 'same seat');
  b.leave(); b.join(c.room.code, 'b'); await until(() => b.room?.code === c.room.code); await sleep(300); assert.equal(b.room.code, c.room.code); assert.equal(a.room.players.length, 1); assert.equal(c.room.players.length, 2); assert.equal(b.status, 'on');
});
T('tab hidden for a minute on a line that died', async s => {
  const [a, b] = await s.pair(), id = b.me; const w = made.at(-1); hide(true); w.dead = true; b.log.length = 0; await sleep(100); hide(false); const t = performance.now();
  await until(() => names(b).includes('joined'), 6000, 'back quickly'); assert.equal(b.me, id); assert.ok(performance.now() - t < 5000); await sleep(200); assert.equal(b.status, 'on'); assert.equal(a.room.players.length, 2);
});
T('opened in another tab: the game hears that it left', async s => {
  const [a, b] = await s.pair(); s.room(a.room.code).players.get(b.me).client.ws.close(4001); await until(() => names(b).includes('error')); assert.ok(names(b).includes('left')); assert.equal(b.status, 'off');
});
T('late friend with a freed seat only watches; a leaver has no ghost car', async s => {
  const [a, b] = await s.pair(), id = b.me; a.start(); await until(() => b.race && a.cars().length === 1); green(s, s.room(a.room.code)); b.leave(); await until(() => a.cars().length === 0, 1500, 'ghost car');
  const c = s.client(); c.join(a.room.code, 'c'); await until(() => c.room); assert.equal(c.me, id); assert.ok(c.race); assert.equal(c.race.racing, false); assert.equal(c.race.slot, undefined); await until(() => c.cars().length === 1);
});
// b drives, a watches 60 times a second.
async function watch(s, drive, ms = 6000, begin = () => {}) {
  const [a, b] = await s.pair(), r = s.room(a.room.code); a.start(); await until(() => b.race && a.race); r.startAt = s.now(); a.race.at = b.race.at = r.startAt; const g = r.players.get(b.me), o = { x: g.x, z: g.z, y: g.y }; begin();
  const seen = [], t = performance.now(); while (performance.now() - t < ms) { const c = drive(b.raceTime(), o); if (c) b.send(c); const m = a.cars()[0]; if (m && a.raceTime() > 300) seen.push({ ...m, at: performance.now(), t: a.raceTime(), delay: a.delay }); await sleep(14); } assert.ok(!names(b).includes('fix'), 'no corrections'); return { seen, o, a };
}
const straight = V => (t, o) => ({ x: o.x + V * t / 1000, y: o.y, z: o.z, h: -Math.PI / 2, v: V, steer: 0, flags: 0 });
const back = (seen, f) => { let worst = 0; for (let k = 1; k < seen.length; k++) worst = Math.max(worst, f(seen[k - 1]) - f(seen[k])); return worst; };
for (const [name, lag] of [['bursts', () => { const n = performance.now(); return 450 - n % 450; }], ['uneven lag', () => (Math.random() < 0.1 ? 300 : 40)]]) T('cars never go backwards: ' + name, async s => {
  const { seen } = await watch(s, straight(30), 7000, () => { line.down = lag; }); const w = back(seen, c => c.x); let hop = 0; for (let k = 1; k < seen.length; k++) if (seen[k].t > 2500) hop = Math.max(hop, (seen[k].x - seen[k - 1].x) / Math.max(12, seen[k].at - seen[k - 1].at) * 1000 / 30); console.log(name, 'worst step back', w.toFixed(3), 'fastest', hop.toFixed(1) + 'x'); assert.ok(w < 0.05, 'back ' + w); assert.ok(hop < 3, 'hop ' + hop);
});
T('heading wrap: no spin', async s => {
  const R = 12, W = 1.6, { seen } = await watch(s, (t, o) => { const q = W * t / 1000, h = norm(Math.PI - 0.5 + q); return { x: o.x + R * (Math.cos(h) - Math.cos(Math.PI - 0.5)), y: o.y, z: o.z - R * (Math.sin(h) - Math.sin(Math.PI - 0.5)), h, v: R * W, steer: -1, flags: 0 }; });
  let w = 0; for (let k = 1; k < seen.length; k++) w = Math.max(w, Math.abs(norm(seen[k].h - seen[k - 1].h)) / Math.max(12, seen[k].at - seen[k - 1].at) * 1000); console.log('fastest turn', w.toFixed(2), 'real', W); assert.ok(w < W * 3);
});
T('a player who stops sending rolls a little, stands still, then goes on', async s => {
  const { seen } = await watch(s, (t, o) => (t > 2000 && t < 4000 ? null : straight(30)(Math.min(t, 1e9), o)), 6000).catch(e => { throw e; });
  assert.ok(back(seen, c => c.x) < 0.05, 'back ' + back(seen, c => c.x)); const still = seen.filter(c => c.t > 3000 && c.t < 3900); assert.ok(still.at(-1).x - still[0].x < 0.01);
});
T('a car that stops dead at a wall, uneven lag', async s => {
  const D = 25 * 0.03, { seen } = await watch(s, (t, o) => { const q = t % 1500, n = Math.floor(t / 1500); return { x: o.x + n * D * 30 + 25 * Math.min(q, 900) / 1000, y: o.y, z: o.z, h: -Math.PI / 2, v: q < 900 ? 25 : 0, steer: 0, flags: 0 }; }, 8000, () => { line.down = () => (Math.random() < 0.1 ? 300 : 40); });
  const w = back(seen, c => c.x); console.log('wall, worst step back', w.toFixed(2)); assert.ok(w < 0.35, 'back ' + w);
});
T('bomb mode: the state follows the events, sliding people move smoothly, a friend without a second one can not start', async s => {
  const { getYard } = await import('../shared/bomb/map.js'), { newRunner, stepRunner, isFree } = await import('../shared/bomb/sim.js'), { RULES } = await import('../shared/bomb/config.js');
  const [a, b] = await s.pair(), r = s.room(a.room.code), got = []; a.on('bomb', e => got.push(e.k)); a.config({ kind: 'bomb', fill: 0 }); await until(() => a.room.kind === 'bomb' && a.room.fill === 0); assert.ok(a.canStart); assert.equal(a.room.level, 1); assert.equal(a.room.yard, 'garage'); a.start(); await until(() => a.race && b.race); assert.equal(a.race.kind, 'bomb'); assert.ok(a.race.racing && a.race.spawn);
  r.startAt = s.now(); a.race.at = b.race.at = r.startAt; const Y = getYard('garage', 'a'); let best = null, len = 0; for (let k = 0; k < 400; k++) { const x = -20 + k % 20 * 2, z = -20 + (k / 20 | 0) * 2; let d = 0; while (d < 40 && Math.hypot(x + d, z) < 24 && [0, 0.5, -0.5].every(o => isFree(Y, x + d, 0, z + o, 1.7))) d += 0.5; if (d > len) { len = d; best = [x, z]; } } assert.ok(len > 10, 'a straight way of ' + len);
  // b runs and slides to and fro at up to 13 m/s; the server's place is set at once to the start of the way
  const p = r.battle.players.get(b.me); Object.assign(p, { x: best[0] + 1, y: 0, z: best[1], hold: null }); const w = newRunner({ x: best[0] + 1, y: 0, z: best[1], yaw: -Math.PI / 2 }), seen = []; let t0 = 0, dir = 1, real = 0; line.down = () => (Math.random() < 0.1 ? 160 : 40);
  while (b.raceTime() < 7000) { const t = b.raceTime(); if (w.x > best[0] + len - 3) dir = -1; if (w.x < best[0] + 1.5) dir = 1; stepRunner(w, { mx: 0, mz: 1, yaw: -dir * Math.PI / 2, slide: t % 1300 < 700 }, (t - t0) / 1000, Y); t0 = t; real = Math.max(real, Math.abs(w.z - best[1])); b.send({ x: w.x, y: w.y, z: w.z, h: w.yaw, v: 0, steer: 0, item: 0, flags: w.flags }); const c = a.cars()[0]; if (c && a.raceTime() > 1500) seen.push({ x: c.x, z: c.z, at: performance.now() }); await sleep(14); }
  assert.ok(!names(b).includes('fix'), 'no corrections'); let hop = 0, far = 0; for (let k = 1; k < seen.length; k++) { hop = Math.max(hop, Math.abs(seen[k].x - seen[k - 1].x) / Math.max(12, seen[k].at - seen[k - 1].at) * 1000); far = Math.max(far, Math.abs(seen[k].z - best[1])); } console.log('fastest shown', hop.toFixed(1), 'm/s'); assert.ok(hop > 9 && hop < 34, 'shown speed ' + hop); assert.ok(far < real + 0.1, `beside the way ${far} ${real}`); line.down = () => 0;
  const skip = ms => { const d = ms - r.clock(); r.startAt -= d; a.race.at -= d; b.race.at -= d; for (const q of r.battle.players.values()) { q.t = -1; q.hold = ms; } }; skip(RULES.countMs + 10); await until(() => a.race.bombs.length && b.race.bombs.length); const id = a.race.bombs[0].id, H = id === a.me ? a : b, O = H === a ? b : a, P = k => r.battle.players.get(k.me); Object.assign(P(O), { x: P(H).x + 1, y: P(H).y, z: P(H).z }); P(O).hist = [[r.clock(), P(O).x, P(O).y, P(O).z]]; H.bomb.pass(O.me); await until(() => a.race.bombs[0].id === O.me && b.race.bombs[0].id === O.me, 3000, 'handed over'); assert.equal(a.race.bombs[0].guard, H.me); assert.equal(a.race.states.find(q => q.id === H.me).passes, 1);
  skip(RULES.countMs + RULES.fuseMs - RULES.throwMs + 900); O.bomb.throw(0, 1.2); await until(() => a.race.bombs[0].fly, 3000, 'in the air'); await until(() => !a.race.bombs[0].fly, 4000, 'home'); skip(RULES.countMs + RULES.fuseMs - 50); await until(() => names(a).includes('results'), 15000, 'results'); assert.equal(a.lastKind, 'bomb'); assert.deepEqual(a.lastWar, { kind: 'bomb', level: 1 }); assert.equal(a.room.level, 2); assert.equal(a.log.find(l => l[0] === 'results')[1].filter(q => q.lost)[0].id, O.me); assert.ok(['bomb', 'pass', 'throw', 'back', 'boom', 'over'].every(k => got.includes(k)), got.join());
  b.leave(); await until(() => a.room.players.length === 1); assert.equal(a.canStart, false); a.config({ fill: 4 }); await until(() => a.canStart);
});
T('the skins: told when they change in a room, once, also after the line was down', async s => {
  const look = { a: [], b: [2001] }, a = s.client(() => look.a); a.create('a'); await until(() => a.room); const b = s.client(() => look.b); b.join(a.room.code, 'b'); await until(() => b.room && a.room.players.length === 2); const w = s.sock(), sets = []; const send = w.send.bind(w); w.send = d => { if (typeof d === 'string' && d.includes('"look"') && d.includes('"set"')) sets.push(d); send(d); };
  const seen = l => until(() => String(a.room.players.find(p => p.id === b.me)?.look) === String(l), 5000, 'look ' + l); await seen([2001]); b.dress(); b.dress(); await sleep(150); assert.equal(sets.length, 0, 'nothing new, nothing said');
  look.b = [2002, 1031]; b.dress(); b.dress(); await seen([2002, 1031]); assert.equal(sets.length, 1); look.b = []; b.dress(); await seen([]); assert.equal(sets.length, 2, 'taken off'); look.a = [2001]; await sleep(50); assert.deepEqual(a.room.players.find(p => p.id === a.me).look, [], 'nobody else is touched');
  b.log.length = 0; w.w.terminate(); look.b = [2003]; b.dress(); await until(() => names(b).includes('joined'), 8000, 'joined'); await seen([2003]);
  b.leave(); await until(() => a.room.players.length === 1); b.dress(); assert.equal(b.room, null, 'outside a room nothing happens');
});
