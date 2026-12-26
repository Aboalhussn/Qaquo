// The slide of the war as friends see it: the real client (src/net/net.js) and the real rules, with a made clock and a made line, so minutes pass in a moment and always the same way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../netlify/server/battle.js';
import { newWalker, stepWalker, stepShot, aimDirs, muzzle } from '../shared/battle/sim.js';
import { WF, WEAPONS, SLIDE, shotSpec } from '../shared/battle/config.js';
import { solve } from '../shared/battle/aim.js';
import { packSnap, packUp, readUp } from '../shared/protocol.js';

let now = 1e6, mail = [], nr = 0; const at = (t, f) => { mail.push([t, nr++, f]); }, go = t => { for (;;) { let k = -1; for (let i = 0; i < mail.length; i++) if (mail[i][0] <= t && (k < 0 || mail[i][0] < mail[k][0] || (mail[i][0] === mail[k][0] && mail[i][1] < mail[k][1]))) k = i; if (k < 0) break; const [when, , f] = mail.splice(k, 1)[0]; now = Math.max(now, when); f(); } now = t; };
test.before(t => { performance.now = () => now; Date.now = () => now; globalThis.setInterval = () => 0; globalThis.setTimeout = () => 0; globalThis.location = { protocol: 'http:', host: 'none' }; globalThis.addEventListener = () => {}; globalThis.document = { hidden: false, addEventListener() {} }; });
const flat = { id: 'flat', x: 0, z: 0, r: 200, walls: [], crates: [], spawns: [{ x: 0, y: 0, z: 0, yaw: 0 }], own: true, ground: () => ({ y: 0, surface: 'grass' }) };
// b (1) runs to and fro 12 m before a (0) and slides as often as the game lets them; a sees it through a line of `lag` ms each way, uneven and in order. look(t, shown, g) every frame of a.
async function watch(lag, ms, look, { input = null, arena = flat } = {}) {
  const { createNet } = await import('../src/net/net.js'), start = now + 500, clock = () => now - start; let seed = 7, sock; mail = []; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, line = () => { let last = 0; return f => { last = Math.max(last, now + lag * (0.6 + rnd() * 0.8)); at(last, f); }; }, up = line(), down = line(), upB = line();
  const ev = [], b = new Battle({ minutes: 1e4, send: e => ev.push(e) }); b.arena = arena; b.addAll([{ id: 0 }, { id: 1 }]); const A = b.players.get(0), B = b.players.get(1), g = { b, A, B, ev, truth: [], fixes: 0 };
  globalThis.WebSocket = class { constructor() { sock = this; this.readyState = 1; this.bufferedAmount = 0; } close() { this.readyState = 3; } send(d) { if (typeof d === 'string') { const m = JSON.parse(d); if (m.t === 'ping') up(() => { const s = now; down(() => this.onmessage({ data: JSON.stringify({ t: 'pong', c: m.c, s }) })); }); if (m.t === 'war') up(() => { b.now = clock(); b.ask(0, m); }); } } };
  const net = g.net = createNet({ url: 'ws://x' }); net.create('a'); sock.onopen(); const hear = m => sock.onmessage({ data: JSON.stringify(m) }), players = [0, 1].map(id => ({ id, name: 'p' + id, color: id, on: true })); for (let k = 0; k < 9; k++) { go(now + 40); net.now(); }
  hear({ t: 'joined', v: (await import('../shared/config.js')).CFG.v, you: 0, code: '1234', state: 'racing', host: 0, players, kind: 'war', race: { kind: 'war', mode: 'ffa', no: 1, at: start, states: b.states(), crates: [] } });
  Object.assign(A, { x: 0, y: 0, z: 0, hold: null, hist: [[0, 0, 0, 0, 0]] }); Object.assign(B, { x: -5, y: 0, z: -12, hold: null, hist: [[0, -5, 0, -12, 0]] }); const w = newWalker({ x: -5, z: -12 }); let side = 1, sent = 0, tick = 0, t = 1; go(start + 1);
  while (t < ms) {
    t += 16 * (0.7 + rnd() * 0.6); go(start + t); if (w.x > 14) side = -1; if (w.x < -14) side = 1; stepWalker(w, input ? input(t, w) : { mx: 0, mz: 1, yaw: -side * Math.PI / 2, sprint: true, slide: !(w.slideRest > 0) && Math.floor(t / 20) % 2 === 0 }, Math.min(0.1, (t - (g.t || t - 16)) / 1000), arena); g.t = t; g.truth.push([t, w.x, w.flags & WF.SLIDE]);
    if (t - sent >= 46) { sent = t; const p = packUp(1, t, { x: w.x, y: w.y, z: w.z, h: w.yaw, v: 0, steer: 0, item: 0, flags: w.flags }); upB(() => { b.now = clock(); if (b.move(1, readUp(new DataView(p)))) g.fixes++; }); }
    if (t - tick >= 50) { tick = t; b.tick(t); B.safeTill = 0; B.hp = 1e6; const s = packSnap(1, t, b.cars()); down(() => sock.onmessage({ data: s })); }
    const c = net.cars()[0]; if (c && t > 1500) look(t, c, g);
  }
  go(start + t + 1500); return g;
}
const LAGS = [0, 80, 200];

for (const lag of LAGS) test(`a friend's slide is seen low where they were low, ${lag} ms`, async () => {
  const seen = [], g = await watch(lag, 30000, (t, c) => seen.push([t, c.x, c.flags & WF.SLIDE])); assert.equal(g.fixes, 0);
  const starts = l => l.filter((s, k) => k && s[2] && !l[k - 1][2]), real = starts(g.truth).filter(s => s[0] > 2500 && s[0] < 28500), shown = starts(seen); let wrong = 0, late = 0, back = 0;
  for (const r of real) assert.ok(shown.some(s => s[0] >= r[0] - 60 && s[0] < r[0] + 900 && Math.abs(s[1] - r[1]) < 1.2), 'this slide was not seen where it began ' + r); assert.ok(real.length > 8);
  // At every moment the shown body stands in a place where it really was a little before, held the same way, but for the 60 ms around a change
  for (const [t, x, low] of seen) { const l = g.truth.filter(q => q[0] <= t + 5 && q[0] > t - 900), near = l.reduce((a, q) => (Math.abs(q[1] - x) < Math.abs(a[1] - x) ? q : a)), same = l.filter(q => Math.abs(q[1] - x) < 0.7); if (!same.some(q => q[2] === low)) wrong++; late = Math.max(late, Math.abs(near[1] - x)); }
  for (let k = 1; k < seen.length; k++) { const v = (seen[k][1] - seen[k - 1][1]) / (seen[k][0] - seen[k - 1][0]) * 1000; back = Math.max(back, Math.abs(v)); }
  console.log(lag, 'ms: slides', real.length, 'wrong', (wrong / seen.length * 100).toFixed(2) + '%', 'off the way', late.toFixed(2), 'fastest', back.toFixed(1)); assert.ok(wrong <= seen.length * 0.01, 'held the wrong way ' + wrong); assert.ok(late < 1.5); assert.ok(back < 24, 'jumps');
});
for (const lag of LAGS) test(`what was right on the shooter's screen counts, a head only when it was one, ${lag} ms`, async () => {
  let n = 0, next = 0, head = 0, low = 0, over = 0, turn = 0; const claims = [], g = await watch(lag, 60000, (t, c, { net, b, A }) => {
    if (t < next) return; next = t + 1000 / WEAPONS[0].rate + 12; A.arms[0].clip = 9; const W = shotSpec(0), slide = !!(c.flags & WF.SLIDE), y = [0.5, slide ? 0.85 : 1.55, 1.3][turn++ % 3], yaw0 = Math.atan2(-c.x, -c.z), m = muzzle({ x: 0, y: 0, z: 0, yaw: yaw0 }), a = solve(W, m, { x: c.x, y: c.y + y, z: c.z }), seed = 5, id = net.war.shoot({ w: 0, ...m, ...a, seed }), d = aimDirs(0, a.yaw, a.pitch, seed)[0], s = { w: 0, ...m, vx: d.x * W.speed, vy: d.y * W.speed, vz: d.z * W.speed, age: 0, from: 0, team: -1 };
    const h = stepShot(s, 1, flat, [{ id: 1, x: c.x, y: c.y, z: c.z, team: -1, flags: c.flags }]); n++; if (h.target !== 1) { if (slide && y === 1.3) over++; return; } if (slide) low++; if (h.head) head++; claims.push([id, h.head]); net.war.hit({ shot: id, target: 1, x: h.x, y: h.y, z: h.z, head: h.head });
  });
  const hurt = g.ev.filter(e => e.k === 'hurt'); console.log(lag, 'ms: shots', n, 'claims', claims.length, 'heads', head, 'low', low, 'over', over, 'hurt', hurt.length); assert.equal(g.fixes, 0); assert.ok(low > 15 && over > 8 && head > 20); assert.equal(hurt.length, claims.length, 'true hits are lost'); assert.equal(hurt.filter(e => e.head).length, head, 'heads'); hurt.forEach((e, k) => assert.equal(e.head, claims[k][1]));
});
test('a claim over somebody who is low does not count, nor a head that is only a chest', async () => {
  let next = 0, k = 0; const said = [], g = await watch(80, 40000, (t, c, { net, truth, A }) => {
    if (t < next) return; A.arms[0].clip = 9; const l = truth.filter(q => q[0] > t - 700 && q[0] <= t), long = v => l.every(q => !!q[2] === v); if (!long(true) && !long(false)) return; const slide = long(true), y = slide ? 1.45 : 0.9; next = t + 260; // for 700 ms the same
    const m = muzzle({ x: 0, y: 0, z: 0, yaw: Math.atan2(-c.x, -c.z) }), a = solve(shotSpec(0), m, { x: c.x, y, z: c.z }), id = net.war.shoot({ w: 0, ...m, ...a, seed: 5 }), L = Math.hypot(c.x, c.z), q = (L - 0.45) / L; said.push(slide); net.war.hit({ shot: id, target: 1, x: c.x * q, y, z: c.z * q, head: true }); k++;
  });
  const hurt = g.ev.filter(e => e.k === 'hurt'); assert.ok(said.filter(Boolean).length > 3 && said.some(s => !s)); assert.equal(hurt.length, said.filter(s => !s).length); assert.ok(hurt.every(e => !e.head));
});
for (const lag of LAGS) test(`a slide that stops dead at a wall, ${lag} ms: the friend is hardly shown inside it and comes back softly`, async () => {
  const wall = { ...flat, walls: [{ x: 8, z: -12, hx: 0.5, hz: 30, y0: 0, y1: 4, rot: 0 }] }; let back = 0, was = null, most = -99;
  const g = await watch(lag, 20000, (t, c) => { most = Math.max(most, c.x); if (was !== null && c.x < was) back = Math.max(back, was - c.x); was = c.x; }, { arena: wall, input: (t, w) => ({ mx: 0, mz: t % 4000 < 2600 ? 1 : -1, yaw: -Math.PI / 2, sprint: true, slide: w.x > 1 && t % 60 < 30 }) });
  const real = Math.max(...g.truth.map(q => q[1])); console.log(lag, 'ms: furthest', most.toFixed(2), 'real', real.toFixed(2), 'step back', back.toFixed(2)); assert.equal(g.fixes, 0); assert.ok(g.truth.some(q => q[2])); assert.ok(real < 7.2 && most < real + 0.6, 'in the wall'); assert.ok(back < 0.35);
});
