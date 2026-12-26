// Bomb mode in a real room: settings, levels, friends who come late, drop out and return, over real sockets with the real physics.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import WebSocket from 'ws';
import { Hub } from '../netlify/server/rooms.js';
import { RULES, LEVELS, BF, BOT_ID } from '../shared/bomb/config.js';
import { TOYS } from '../shared/bomb/cast.js';
import { getYard } from '../shared/bomb/map.js';
import { newRunner, stepRunner, push, spring, standAt } from '../shared/bomb/sim.js';
import { createBot } from '../shared/bomb/bots.js';
import { learnBomb } from '../shared/bomb/learn.js';
import { CFG, FLAG } from '../shared/config.js';
import { PLACE_KEY, PLACES } from '../shared/places/index.js';
import { packUp, readSnap } from '../shared/protocol.js';
const sleep = ms => new Promise(r => setTimeout(r, ms)), B = RULES.countMs + RULES.fuseMs;
const until = async (f, what = '', ms = 20000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(5); } };

// A person: runs with the page's own physics, steered by the brain of a computer player, and hands the bomb over by taps
class Friend {
  constructor(url, name, now, o = {}) { Object.assign(this, { url, name, now, token: 'bomb' + Math.random().toString(36).slice(2).padEnd(14, 'x'), log: [], ev: [], fixes: 0, seen: new Map(), play: true }, o); }
  open(first) {
    return new Promise((ok, bad) => {
      const ws = this.ws = new WebSocket(this.url); ws.binaryType = 'arraybuffer'; ws.on('error', bad); ws.on('open', () => ws.send(JSON.stringify({ name: this.name, token: this.token, v: CFG.v, ...first }))); ws.on('close', () => clearInterval(this.loop));
      const later = (f, q) => { if (!this.lag) return f(); q.push(f); setTimeout(() => q.shift()(), this.lag * (0.6 + Math.random() * 0.8)); }, inn = [], out = [], raw = ws.send.bind(ws); ws.send = d => later(() => ws.readyState === 1 && raw(d), out);
      ws.on('message', (d, bin) => later(() => {
        if (bin) { const s = readSnap(d); this.last = s; for (const c of s.cars) { const l = this.seen.get(c.id) || []; l.push(c); if (l.length > 4) l.shift(); this.seen.set(c.id, l); } return; } const m = JSON.parse(d); this.log.push(m); if (m.room) this.room = m.room;
        if (m.t === 'joined') { this.me = m.you; this.code = m.code; this.room = m; if (m.race) this.begin(m.race, true); ok(m); } if (m.t === 'err') ok(m); if (m.t === 'room') this.room = m;
        if (m.t === 'start') { this.results = null; this.begin(m.race); } if (m.t === 'results') { this.results = m; this.race = null; clearInterval(this.loop); } if (m.t === 'fix') { this.fixes++; if (this.w) Object.assign(this.w, { x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0, climb: null }); } if (m.t === 'bomb') this.heard(m.e);
      }, inn));
    });
  }
  say(o) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
  begin(r, late) { clearInterval(this.loop); this.race = r; this.last = null; this.seen.clear(); this.yard = getYard(r.yard, LEVELS[r.level - 1].layout); const s = r.states.find(q => q.id === this.me); if (!s || s.watch) { this.w = null; return; } this.w = newRunner(r.me ? { ...r.me, yaw: r.me.h } : s.spawn); this.brain = createBot(this.me, this.yard, 0.8, this.me + 1); this.stun = 0; let t = Math.max(0, this.now() - r.at); this.loop = setInterval(() => { const n = this.now() - r.at; if (n - t > 3000) t = n; while (t < n && this.race === r) { t += 50; if (t > 0) this.step(t); } }, 12); void late; }
  heard(e) { this.ev.push(e); if (!this.race) return; learnBomb(this.race, e); if (e.k === 'pass' && e.to === this.me) this.stun = e.at + e.stun; if (!this.w) return; const p = (e.push || []).find(q => q[0] === this.me); if (p) push(this.w, p[1], p[2], p[3]); if (e.k === 'use' && e.item === 2 && e.id === this.me) spring(this.w, 13.6); }
  get bomb() { return this.race?.bombs.find(b => b.id === this.me) || null; }
  step(t) {
    const w = this.w, R = this.race, me = R.states.find(s => s.id === this.me); if (!w || me?.out) return; const left = R.boomAt - t, sh = this.shape(left), b = this.bomb, still = t < this.stun; let o = { yaw: w.yaw };
    if (this.play && !R.over) o = this.brain.think({ t, left, me: w, id: this.me, bomb: b, guard: b && t < b.guardTill ? b.guard : -1, stunned: still, item: me?.item || 0, shape: sh, canThrow: !!b && !b.fly && left < RULES.throwMs && left > RULES.lockMs, others: (this.last?.cars || []).filter(c => c.id !== this.me && !(c.flags & BF.OUT)).map(c => { const l = this.seen.get(c.id), a = l[0], dt = (c.t - a.t) / 1000; return { id: c.id, x: c.x, y: c.y, z: c.z, holds: !!(c.flags & BF.HOLD), vx: dt > 0 ? (c.x - a.x) / dt : 0, vz: dt > 0 ? (c.z - a.z) / dt : 0 }; }), stars: R.stars.map(i => this.yard.stars[i]), boxes: R.boxes.map(i => this.yard.boxes[i]) }, 0.05) || o;
    stepRunner(w, { ...o, haste: b ? LEVELS[R.level - 1].haste : 1, still }, 0.05, this.yard, sh); if (this.ws.readyState === 1) this.ws.send(packUp(R.no, t, { x: w.x, y: w.y, z: w.z, h: w.yaw, v: w.pitch, steer: 0, item: 0, flags: w.flags }));
    if (o.pass !== undefined) this.say({ t: 'bomb', k: 'pass', to: o.pass, at: Math.round(t) }); if (o.throw) this.say({ t: 'bomb', k: 'throw', ...o.throw }); if (o.use) this.say({ t: 'bomb', k: 'use' });
  }
  shape(left) { return left < RULES.shrinkMs ? shapeOf(left, this.yard.r) : null; }
}
import { shape as shapeOf } from '../shared/bomb/config.js';
async function setup(t, speed = 1) {
  const errors = t.mock.method(console, 'error'), t0 = Date.now(), s = {}, now = s.now = () => t0 + (Date.now() - t0) * speed, hub = s.hub = new Hub(now), srv = createServer(); hub.attach(srv); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const all = [];
  t.after(() => { for (const b of all) clearInterval(b.loop); hub.close(); for (const w of hub.wss.clients) w.terminate(); srv.close(); srv.closeAllConnections(); assert.deepEqual(errors.mock.calls.map(c => String(c.arguments[1]?.stack || c.arguments)), [], 'a handler threw'); });
  s.one = (n, o) => { const b = new Friend(`ws://127.0.0.1:${srv.address().port}/ws`, n, now, o); all.push(b); return b; };
  s.group = async (n, cfg, o) => { const l = []; for (let k = 0; k < n; k++) { l.push(s.one('p' + k, o)); await l[k].open(k ? { t: 'join', code: l[0].code } : { t: 'create' }); } l[0].say({ t: 'cfg', kind: 'bomb', ...cfg }); await until(() => l.at(-1).room.kind === 'bomb', 'config'); s.room = hub.rooms.get(l[0].code); return l; };
  s.go = async l => { const no = s.room.raceNo; l[0].say({ t: 'start' }); await until(() => s.room.raceNo > no && l.every(b => b.race?.no === s.room.raceNo), 'start'); };
  s.skipTo = ms => { const r = s.room, d = ms - r.clock(); r.startAt -= d; for (const p of r.battle.players.values()) { p.t = -1; p.hold = ms; } for (const b of all) if (b.race) { b.race.at -= d; } }; return s;
}
test('a whole round over sockets: 3 people with a slow line and 3 computer players, nobody corrected for nothing, everybody hears the same, then a harder one', { timeout: 90000 }, async t => {
  const s = await setup(t, 5), l = await s.group(3, { fill: 6 }, { lag: 90 / 5 }), [a, b, c] = l; b.say({ t: 'set', char: 5 }); await until(() => a.room.players[1].char === 5); assert.equal(a.room.level, 1); await s.go(l); assert.equal(a.race.states.length, 6); assert.equal(a.race.states.find(q => q.id === 1).char, 5); assert.ok(a.race.states.filter(q => q.bot).every(q => q.id >= BOT_ID)); assert.equal(a.race.level, 1);
  // the first hand is a friend's and another one stands beside them, so that one tap goes over the slow line for certain; from then on everybody plays as they like
  const m = s.room.battle, luck = m.random; m.random = () => 0; await until(() => a.race.bombs.length, 'lit'); m.random = luck; assert.equal(a.race.bombs[0].id, a.me); const q0 = a.yard.spawns[0], near = [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].find(([x, z]) => standAt(a.yard, q0.x + x, q0.z + z, q0.y) === q0.y); a.play = b.play = false;
  if (!a.ev.some(e => e.k === 'pass')) { for (const [f, x, z] of [[a, 0, 0], [b, ...near]]) { const o = { x: q0.x + x, y: q0.y, z: q0.z + z }; Object.assign(f.w, o, { vx: 0, vy: 0, vz: 0, climb: null }); Object.assign(m.players.get(f.me), o, { hold: s.room.clock(), airAt: 0 }); } await until(() => { a.say({ t: 'bomb', k: 'pass', to: b.me, at: Math.round(a.now() - a.race.at) }); return a.ev.some(e => e.k === 'pass'); }, 'a tap'); } assert.equal(a.ev.find(e => e.k === 'pass').from, a.me); a.play = b.play = true;
  await until(() => l.every(q => q.results), 'results', 60000); assert.deepEqual(a.results.list, c.results.list); const L = a.results.list; assert.equal(L.length, 6); assert.equal(L.filter(p => p.lost).length, 1); assert.equal(L.filter(p => p.win).length, 5); assert.ok(L.every(p => p.pos === (p.lost ? 6 : 1))); assert.equal(a.results.kind, 'bomb'); assert.equal(a.results.level, 1); assert.equal(a.room.level, 2);
  const key = q => q.ev.filter(e => e.k !== 'no').map(e => e.k + (e.id ?? '') + (e.to ?? '')).join(); assert.equal(key(a), key(b)); assert.equal(key(a), key(c)); const passes = a.ev.filter(e => e.k === 'pass').length; assert.ok(passes >= 1, 'passes ' + passes); const fixes = l.reduce((k, q) => k + q.fixes, 0); console.log('passes', passes, 'fixes', fixes, 'said no', l.reduce((k, q) => k + q.ev.filter(e => e.k === 'no').length, 0)); assert.ok(fixes <= 6, 'corrections ' + fixes);
  await s.go(l); assert.equal(a.race.level, 2); assert.equal(s.room.battle.level, 2); a.say({ t: 'end' }); await sleep(20); s.skipTo(500); a.say({ t: 'end' }); await until(() => a.results, 'stopped', 9000); assert.ok(a.results.list.every(p => !p.lost && !p.win)); assert.equal(a.room.level, 2, 'a round that was stopped does not count');
});
test('levels climb to the top and stay there; two bombs from the fourth on; the cup can set one', async t => {
  const s = await setup(t, 20), l = await s.group(1, { fill: 4 }, { play: false }), a = l[0], got = []; for (let k = 0; k < 6; k++) { await s.go(l); got.push(a.race.level); s.skipTo(B - 100); await until(() => a.results, 'round ' + k); assert.equal(a.results.list.filter(p => p.lost).length, a.results.level > 3 ? 2 : 1); } assert.deepEqual(got, [1, 2, 3, 4, 5, 5]);
  s.room.bombAt = 1; await s.go(l); assert.equal(a.race.level, 1); s.skipTo(B - 100); await until(() => a.results); s.room.bombAt = 0; assert.equal(s.room.bombLevel, 5); assert.equal(s.room.bombs, 6);
});
test('settings: only the host, only real ones; the people of each mode are kept apart', async t => {
  const s = await setup(t), l = await s.group(2, {}), [a, b] = l; b.say({ t: 'cfg', fill: 6, yard: 'random', kind: 'war' }); for (const j of [null, 5, -1, '4', {}, [], 1e9, NaN]) a.say({ t: 'cfg', fill: j, yard: j }); await sleep(60); assert.equal(a.room.fill, 4); assert.equal(a.room.yard, PLACES.bomb[0].id); assert.equal(PLACE_KEY.bomb, 'yard'); a.say({ t: 'cfg', fill: 0, yard: 'random' }); await until(() => b.room.fill === 0); assert.equal(b.room.yard, 'random');
  assert.notEqual(a.room.players[0].char, a.room.players[1].char); for (const j of [6, -1, 1.5, '2', null, {}]) b.say({ t: 'set', char: j, bchar: j }); await sleep(40); const was = s.room.players.get(b.me).bchar; assert.ok(was >= 0 && was < TOYS.length); b.say({ t: 'set', char: 4 }); await until(() => a.room.players[1].char === 4); const p = s.room.players.get(b.me), keep = [p.char, p.pchar];
  a.say({ t: 'cfg', kind: 'war' }); await until(() => b.room.kind === 'war'); assert.equal(b.room.players[1].char, keep[0]); b.say({ t: 'set', char: 2 }); await until(() => a.room.players[1].char === 2); a.say({ t: 'cfg', kind: 'bomb' }); await until(() => b.room.kind === 'bomb'); assert.equal(b.room.players[1].char, 4); assert.equal(p.pchar, keep[1]);
  await s.go(l); assert.ok(PLACES.bomb.some(q => q.id === a.race.yard), 'random became a real place'); assert.equal(a.race.states.length, 2, 'no computer players');
});
test('nobody to hand it to: the host alone without computer players can not start', async t => {
  const s = await setup(t), [a] = await s.group(1, { fill: 0 }); a.say({ t: 'start' }); await sleep(60); assert.equal(s.room.state, 'lobby'); a.say({ t: 'cfg', fill: 4 }); a.say({ t: 'start' }); await until(() => a.race); assert.equal(a.race.states.length, 4);
});
test('a friend who comes late plays before the bomb is out, watches after it, and plays the next round', { timeout: 60000 }, async t => {
  const s = await setup(t, 3), l = await s.group(2, { fill: 4 }), a = l[0]; await s.go(l); s.skipTo(4000); const c = s.one('late'); await c.open({ t: 'join', code: a.code }); assert.ok(c.race && c.w); await until(() => a.race.states.some(q => q.id === c.me && !q.watch)); assert.equal(s.room.battle.players.size, 4, 'took the place of a computer player'); await until(() => s.room.clock() > 6500); assert.ok(a.last.cars.some(q => q.id === c.me && q.t > 0), 'and runs');
  s.skipTo(RULES.countMs + 500); await until(() => a.race.bombs.length); const d = s.one('later'); const j = await d.open({ t: 'join', code: a.code }); assert.equal(j.race.kind, 'bomb'); assert.ok(j.race.me.watch); assert.ok(j.race.states.find(q => q.id === d.me).watch); assert.equal(j.race.bombs.length, 1); d.say({ t: 'bomb', k: 'use' }); d.say({ t: 'bomb', k: 'pass', to: a.me }); await sleep(50); assert.ok(!a.last.cars.some(q => q.id === d.me)); s.skipTo(B - 100); await until(() => d.results, 'results'); assert.ok(!d.results.list.some(p => p.id === d.me)); assert.equal(d.results.list.length, 4);
  await s.go([...l, c, d]); assert.ok(!d.race.states.find(q => q.id === d.me).watch); assert.equal(d.race.states.length, 4);
});
test('a lost line: the seat waits, the bomb moves on after three seconds, the friend returns to their place; the host leaving ends nothing', { timeout: 60000 }, async t => {
  const s = await setup(t, 2), l = await s.group(3, { fill: 0 }, { play: false }), [a, b, c] = l; await s.go(l); s.skipTo(RULES.countMs + 100); await until(() => a.race.bombs.length); const m = s.room.battle, one = l.find(q => q.me === m.bombs[0].id), rest = l.filter(q => q !== one), eye = rest[0]; one.ws.terminate(); await until(() => (eye.last.cars.find(q => q.id === one.me)?.flags & FLAG.OFFLINE) !== 0, 'shown as away'); await until(() => m.bombs[0].id !== one.me, 'somebody else has it'); await until(() => eye.ev.some(e => e.k === 'pass'), 'told'); assert.equal(eye.ev.findLast(e => e.k === 'pass').why, 'away');
  const place = m.mine(one.me), j = await one.open({ t: 'rejoin', code: a.code }); assert.equal(j.you, one.me); assert.ok(Math.abs(j.race.me.x - place.x) < 0.02 && Math.abs(j.race.me.z - place.z) < 0.02); assert.equal(j.race.boomAt, m.boomAt); assert.equal(j.race.bombs[0].id, m.bombs[0].id); await until(() => !(eye.last.cars.find(q => q.id === one.me).flags & FLAG.OFFLINE)); await sleep(200); assert.equal(one.fixes, 0, 'no correction on the way back');
  const host = l.find(q => q.me === s.room.host); host.say({ t: 'leave' }); await until(() => s.room.players.size === 2); assert.equal(s.room.state, 'racing'); assert.ok(!m.over); assert.notEqual(s.room.host, host.me); const last = l.filter(q => q !== host); last[0].say({ t: 'leave' }); await until(() => m.over, 'one alone: over'); await until(() => last[1].results, 'results', 15000); assert.ok(last[1].results.list.every(p => !p.lost)); assert.equal(last[1].room.level, 1); void b; void c;
});
test('two rooms at once with a drawn map: nothing of one is heard in the other, every map comes up, never twice in a row, two people have one bomb on every level', { timeout: 60000 }, async t => {
  const s = await setup(t, 20); let luck = 5; s.hub.random = () => (luck = (luck * 16807) % 2147483647) / 2147483647; const A = await s.group(2, { fill: 0, yard: 'random' }, { play: false }), ra = s.room, B2 = await s.group(2, { fill: 6, yard: 'random' }, { play: false }), rb = s.room, seen = [new Set(), new Set()]; assert.notEqual(ra.code, rb.code); let was = [null, null];
  for (let k = 0; k < 14; k++) {
    s.room = rb; await s.go(B2); s.room = ra; await s.go(A); [A, B2].forEach((l, i) => { const y = l[0].race.yard; assert.equal(l[1].race.yard, y); assert.notEqual(y, was[i]); was[i] = y; seen[i].add(y); l.forEach(f => { f.ev.length = 0; }); });
    s.skipTo(RULES.countMs - 50); await until(() => A[0].race.bombs.length); assert.equal(A[0].race.bombs.length, 1, 'level ' + A[0].race.level); assert.ok(rb.clock() < RULES.countMs && !B2[0].race.bombs.length); assert.equal(B2[0].ev.filter(e => e.k === 'bomb').length, 0);
    s.skipTo(B - 100); await until(() => A.every(f => f.results), 'a'); assert.equal(rb.state, 'racing'); s.room = rb; s.skipTo(B - 100); await until(() => B2.every(f => f.results), 'b'); assert.equal(A[0].results.list.filter(p => p.lost).length, 1); assert.equal(B2[0].results.list.filter(p => p.lost).length, k > 2 ? 2 : 1);
  }
  assert.equal(PLACES.bomb.length, 5); for (const q of seen) assert.ok(q.size >= 4, [...q].join()); assert.equal(new Set([...seen[0], ...seen[1]]).size, 5);
});
test('everybody gone: the room stops working and goes back to the lobby', async t => { const s = await setup(t), l = await s.group(2, { fill: 6 }); await s.go(l); for (const q of l) q.say({ t: 'leave' }); await until(() => s.room.state === 'lobby'); assert.equal(s.room.loop, null); assert.equal(s.room.battle, null); });
test('abuse: odd and too many messages, wrong packets, other modes\' messages', { timeout: 60000 }, async t => {
  const s = await setup(t), l = await s.group(2, { fill: 4 }, { play: false }), [a, b] = l; b.say({ t: 'bomb', k: 'use' }); await s.go(l); s.skipTo(RULES.countMs + 500); await until(() => a.race.bombs.length); const m = s.room.battle;
  for (const j of [null, true, 0, -1, 1.5, 1e308, '', 'x', [], {}, { toString: 1 }, '__proto__', 'constructor', '\ud800']) { b.say({ t: 'bomb', k: j }); b.say({ t: 'bomb', k: 'pass', to: j, at: j }); b.say({ t: 'bomb', k: 'throw', yaw: j, pitch: j }); b.say({ t: 'bomb', k: 'use', item: j }); b.say({ t: 'war', k: 'shoot', w: j }); b.say({ t: 'paint', k: 'shoot', w: j }); b.say({ t: 'cfg', fill: j }); b.say({ t: 'end' }); await sleep(20); }
  assert.ok(!m.over); assert.equal(s.room.state, 'racing'); const p = m.players.get(b.me), x = p.x, z = p.z; clearInterval(b.loop); b.loop = 0; for (let k = 0; k < 10; k++) { b.ws.send(packUp(b.race.no, s.room.clock(), { x: x + 14, y: 9, z: z + 9, h: 0, v: 0, steer: 0, item: 0, flags: 0 })); b.ws.send(packUp(b.race.no, 1e9, { x: NaN, y: 0, z: 0, h: 0, v: 0, steer: 0, item: 0, flags: 255 })); b.ws.send(Buffer.alloc(24, 255)); await sleep(20); } assert.ok(Math.hypot(p.x - x, p.z - z) < 1, 'stays'); assert.ok(b.fixes >= 1); assert.equal(m.flagsOf(p) & BF.OUT, 0, 'nobody sets the flags of the server');
  let n = 0; const ask = m.ask; m.ask = (...q) => { n++; return ask.apply(m, q); }; for (let k = 0; k < 3000; k++) b.say({ t: 'bomb', k: 'pass', to: a.me, at: 1 }); await sleep(300); assert.ok(n < 300, 'let through ' + n); assert.equal(s.room.state, 'racing');
});
test('forty rooms at once, six people each place: cheap enough', async () => {
  const hub = new Hub(), made = []; let bytes = 0; for (let r = 0; r < 40; r++) { const c = { ws: { readyState: 1, bufferedAmount: 0, send: d => { bytes += d.byteLength ?? d.length; }, close() {} }, ip: 'i' + r, room: null, p: null }; hub.onMsg(c, { t: 'create', v: CFG.v, token: ('r' + r).padEnd(16, 'x'), name: 'a' }); hub.onMsg(c, { t: 'cfg', kind: 'bomb', fill: 6 }); hub.onMsg(c, { t: 'start' }); c.room.stop(); c.room.startAt -= RULES.countdownMs; made.push(c.room); }
  bytes = 0; let sum = 0; const N = 200; for (let k = 0; k < N; k++) { for (const r of made) r.startAt -= 50; const a = performance.now(); for (const r of made) r.tick(); sum += performance.now() - a; } console.log('one tick of 40 rooms', (sum / N).toFixed(1), 'ms;', Math.round(bytes / 40 / (N / 20) / 1024 * 10) / 10, 'KB a second for each person'); assert.ok(sum / N < 40, 'ms ' + sum / N); assert.ok(made.every(r => r.battle)); hub.close();
});
