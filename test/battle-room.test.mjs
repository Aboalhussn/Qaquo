// War mode: scripted players over real sockets, and the rules one by one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';
import { Hub } from '../netlify/server/rooms.js';
import { solve, meet, helped } from '../shared/battle/aim.js';
import { Battle } from '../netlify/server/battle.js';
import { RULES, WEAPONS, BALLOON, CRATES, SHOP, ARENAS, WF, shotSpec } from '../shared/battle/config.js';
import { getArena } from '../shared/battle/arenas.js';
import { newWalker, stepWalker, canSlide, knock, muzzle, aimDirs, stepShot, standAt, sees } from '../shared/battle/sim.js';
import { packUp, readSnap } from '../shared/protocol.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what = '', ms = 8000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('timeout ' + what); await sleep(5); } };
const aimAt = (a, b, h = 1) => { const m = muzzle({ ...a, yaw: Math.atan2(-(b.x - a.x), -(b.z - a.z)) }), dx = b.x - m.x, dy = b.y + h - m.y, dz = b.z - m.z; return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }; };

// A person who walks with the real physics, shoots with the real shots and reports hits like the game does
class Walker {
  constructor(url, name, now, o = {}) { Object.assign(this, { url, name, now, token: 'war' + Math.random().toString(36).slice(2).padEnd(14, 'x'), log: [], war: [], fixes: 0, n: 0, shots: [], play: false }, o); }
  open(first) {
    return new Promise((ok, bad) => {
      const ws = this.ws = new WebSocket(this.url); ws.binaryType = 'arraybuffer'; ws.on('error', bad); ws.on('open', () => ws.send(JSON.stringify({ name: this.name, token: this.token, v: 4, ...first }))); ws.on('close', c => { this.closed = c; clearInterval(this.loop); });
      const later = (f, q) => { if (!this.lag) return f(); q.push(f); setTimeout(() => q.shift()(), this.lag * (0.6 + Math.random() * 0.8)); }, inn = [], outq = [], raw = ws.send.bind(ws); ws.send = d => later(() => ws.readyState === 1 && raw(d), outq); // an uneven line, in order
      ws.on('message', (d, bin) => later(() => {
        if (bin) { this.last = readSnap(d); if (this.glide) for (const c of this.last.cars) if (c.flags & WF.SLIDE) (this.saw ||= []).push([c.id, c.t]); return; } const m = JSON.parse(d); this.log.push(m); if (m.room) this.room = m.room;
        if (m.t === 'joined') { this.me = m.you; this.code = m.code; this.room = m; if (m.race) this.begin(m.race); ok(m); } if (m.t === 'err') ok(m); if (m.t === 'room') this.room = m;
        if (m.t === 'start') { this.results = null; this.begin(m.race); } if (m.t === 'results') { this.results = m; clearInterval(this.loop); } if (m.t === 'fix') { this.fixes++; if (this.w) Object.assign(this.w, { x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0 }); }
        if (m.t === 'war') this.heard(m.e);
      }, inn));
    });
  }
  say(o) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
  begin(r) {
    this.race = r; this.arena = r.kind === 'war' && getArena(r.arena); const s = r.states?.find(q => q.id === this.me); clearInterval(this.loop); if (!s) return; this.team = s.team; this.w = newWalker(s.spawn); this.out = !!s.back; this.crates = new Set(r.crates); this.clip = WEAPONS[0].clip; this.next = 0; this.say({ t: 'war', k: 'ready' }); let t = this.now() - r.at;
    this.loop = setInterval(() => { const n = this.now() - r.at; while (t < n) { t += 50; if (t > 0) this.step(t); } }, 12);
  }
  heard(e) {
    this.war.push(e); if (!this.w) return; if (e.id === this.me) { if (e.k === 'hurt') knock(this.w, e); if (e.k === 'out') this.out = true; if (e.k === 'spawn') { this.w = newWalker(e); this.out = false; this.clip = WEAPONS[0].clip; } }
    if (e.k === 'go') this.race.at = e.at; if (e.k === 'crate') this.crates.delete(e.c); if (e.k === 'crateBack') this.crates.add(e.c);
  }
  step(t) {
    const others = (this.last?.cars || []).filter(c => c.id !== this.me).map(c => ({ id: c.id, x: c.x, y: c.y, z: c.z, flags: c.flags, team: this.room.players.find(p => p.id === c.id)?.team })); if (this.race.mode !== 'teams') for (const o of others) o.team = -1;
    this.shots = this.shots.filter(s => { const h = stepShot(s, 0.05, this.arena, others); if (h && h.target >= 0) this.claims = (this.claims || 0) + 1; if (h && (h.target >= 0 || shotSpec(s.w).splash)) this.say({ t: 'war', k: 'hit', shot: s.id, target: h.target, x: h.x, y: h.y, z: h.z, head: h.head }); return !h; });
    if (this.glide) return this.wander(t);
    if (this.out) return; const w = this.w, foe = others.filter(o => !(o.flags & (WF.OUT | WF.SAFE)) && (o.team < 0 || o.team !== this.team)).sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z))[0]; let input = { mx: 0, mz: 0, yaw: w.yaw, pitch: 0 };
    if (this.play && foe) {
      const a = aimAt(w, foe), d = Math.hypot(foe.x - w.x, foe.z - w.z), clear = sees(this.arena, w.x, w.y + 1.4, w.z, foe.x, foe.y + 1, foe.z); if (this.stuck > 6) { this.turn = t + 900; this.side = Math.random() * 5 - 2.5; }
      const lost = t < (this.turn || 0); input = { mx: clear && d < 12 ? Math.sin(t / 700 + this.me) : 0, mz: d > 6 || !clear ? 1 : 0, yaw: a.yaw + (lost ? this.side : 0), pitch: a.pitch, jump: this.stuck > 3 || Math.random() < 0.03, sprint: !clear };
      if (clear && d < 25 && !lost && t >= this.next) { if (!this.clip) { this.clip = WEAPONS[0].clip; this.next = t + WEAPONS[0].reload + 50; this.say({ t: 'war', k: 'reload' }); } else { this.next = t + 1000 / WEAPONS[0].rate + 5; this.clip--; w.yaw = a.yaw; w.pitch = a.pitch; this.shoot(0); } }
    }
    const x = w.x, z = w.z; stepWalker(w, input, 0.05, this.arena); this.stuck = input.mz && Math.hypot(w.x - x, w.z - z) < 0.1 ? (this.stuck || 0) + 1 : 0;
    if (this.ws.readyState === 1) this.ws.send(packUp(this.race.no, t, { x: w.x, y: w.y, z: w.z, h: w.yaw, v: w.pitch, steer: 0, item: 0, flags: w.flags }));
    for (const c of this.arena.crates) if (this.crates.has(c.id) && Math.hypot(c.x - w.x, c.z - w.z) < 1.3) { this.crates.delete(c.id); this.say({ t: 'war', k: 'crate', c: c.id }); }
  }
  // Runs about and slides as soon as the rules let anybody, with frames of 16 to 100 ms; keeps every slide of its own and every one it sees
  wander(t) {
    const w = this.w, A = this.arena, own = this.glide, r = Math.random; let left = 0.05 + (this.rest || 0); while (left > 0.016) {
      const dt = Math.min(left, [1 / 60, 1 / 30, 0.1][Math.floor(r() * 3)]); left -= dt; if (r() < dt * 1.5 || this.stuck > 3) { this.way = (this.way ?? w.yaw) + (r() - 0.5) * 3; this.stuck = 0; } if (Math.hypot(w.x - A.x, w.z - A.z) > A.r - 4) this.way = Math.atan2(w.x - A.x, w.z - A.z);
      const was = w.slide, x = w.x, z = w.z; stepWalker(w, { mx: 0, mz: 1, yaw: this.way ?? w.yaw, sprint: true, jump: r() < dt * 0.4, slide: !w.slideHeld && canSlide(w) }, dt, A); this.stuck = Math.hypot(w.x - x, w.z - z) < dt ? (this.stuck || 0) + 1 : 0; if (w.slide && (!was || w.slide < was)) own.push([t, t]); else if (w.slide) own.at(-1)[1] = t;
    }
    this.rest = left; this.ws.send(packUp(this.race.no, t, { x: w.x, y: w.y, z: w.z, h: w.yaw, v: 0, steer: 0, item: 0, flags: w.flags }));
  }
  shoot(g, o = {}) {
    const w = this.w, m = muzzle(w), seed = (Math.random() * 1e9) | 0, n = ++this.n, spec = shotSpec(g), id = this.me * 1e7 + n; this.say({ t: 'war', k: 'shoot', w: g, ...m, yaw: w.yaw, pitch: w.pitch, seed, n, ...o });
    for (const d of aimDirs(g, w.yaw, w.pitch, seed)) this.shots.push({ id, w: g, ...m, vx: d.x * spec.speed, vy: d.y * spec.speed, vz: d.z * spec.speed, age: 0, from: this.me, team: this.team }); return id;
  }
}
async function setup(t, speed = 1) {
  const errors = t.mock.method(console, 'error'), t0 = Date.now(), s = { skip: 0 }, now = s.now = () => t0 + (Date.now() - t0) * speed + s.skip, hub = s.hub = new Hub(now), srv = createServer(); hub.attach(srv); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const all = [];
  t.after(() => { for (const b of all) clearInterval(b.loop); hub.close(); for (const w of hub.wss.clients) w.terminate(); srv.close(); srv.closeAllConnections(); assert.deepEqual(errors.mock.calls.map(c => String(c.arguments[1]?.stack || c.arguments)), [], 'a handler threw'); });
  s.one = (n, o) => { const b = new Walker(`ws://127.0.0.1:${srv.address().port}/ws`, n, now, o); all.push(b); return b; };
  s.group = async (n, cfg, o) => { const l = []; for (let k = 0; k < n; k++) { l.push(s.one('p' + k, o)); await l[k].open(k ? { t: 'join', code: l[0].code } : { t: 'create' }); } l[0].say({ t: 'cfg', kind: 'war', minutes: 3, arena: 'city', ...cfg }); await until(() => l.at(-1).room.kind === 'war', 'config'); s.roomOf = s.hub.rooms.get(l[0].code); return l; };
  s.go = async l => { l[0].say({ t: 'start' }); await until(() => l.every(b => b.race?.kind === 'war' && b.race.no === s.roomOf.raceNo && b.room.state === 'racing'), 'start'); };
  return s;
}

test('the host chooses the war; characters, teams and who may start', async t => {
  const s = await setup(t), [a, b, c] = await s.group(3, { mode: 'teams', arena: 'forest', minutes: 8 }), room = s.roomOf;
  assert.deepEqual([a.room.mode, a.room.arena, a.room.minutes], ['teams', 'forest', 8]); assert.deepEqual(a.room.players.map(p => p.team).sort(), [0, 0, 1], 'balanced'); assert.equal(new Set(a.room.players.map(p => p.char)).size, 3);
  b.say({ t: 'cfg', kind: 'race', arena: 'city' }); b.say({ t: 'set', team: 0, char: 5 }); await until(() => a.room.players[1].char === 5 && a.room.players[1].team === 0); assert.equal(room.kind, 'war', 'only the host decides'); assert.equal(a.room.players[1].team, 0);
  for (const q of [a, b, c]) q.say({ t: 'set', team: 1 }); await until(() => room.players.get(c.me).team === 1 && room.players.get(a.me).team === 1); a.say({ t: 'start' }); await sleep(60); assert.equal(room.state, 'lobby', 'an empty team');
  c.say({ t: 'set', team: 0 }); await sleep(30); await s.go([a, b, c]); const st = c.race.states; assert.equal(st.length, 3); assert.equal(c.race.endAt, 8 * 60000); assert.ok(c.race.at > s.now()); assert.equal(st.find(p => p.id === b.me).char, 5); assert.equal(c.race.crates.length, getArena('forest').crates.length);
  const at = p => p.spawn, d = (p, q) => Math.hypot(at(p).x - at(q).x, at(p).z - at(q).z), [A, B, C] = [a, b, c].map(q => st.find(p => p.id === q.me)); assert.ok(d(A, B) < d(A, C), 'a team starts together'); assert.ok(d(A, C) > 25);
  a.say({ t: 'cfg', kind: 'race' }); b.say({ t: 'set', team: 0 }); await sleep(50); assert.equal(room.kind, 'war'); assert.equal(room.players.get(b.me).team, 1, 'nobody changes team in the match');
});
for (const [mode, arena] of [['ffa', 'city'], ['teams', 'oldtown']]) test(`a whole match, ${mode}: real walking and shooting, no false corrections, results, rematch`, { timeout: 60000 }, async t => {
  const s = await setup(t, 8), l = await s.group(4, { mode, arena }, { play: true, lag: 110 / 8 } /* 110 ms each way, uneven */); await s.go(l); const B = s.roomOf.battle, hit = B.hit; let lost = 0; B.hit = (p, m) => { const q = B.players.get(m.target), live = q && !q.out && !p.out && !B.isSafe(q) && B.shots.has(m.shot), hp = q?.hp; hit.call(B, p, m); if (live && q.hp === hp) lost++; };
  await until(() => l.every(b => b.results), 'results', 45000); const r = l[1].results; assert.equal(r.kind, 'war'); assert.equal(r.list.length, 4);
  const kinds = {}; for (const e of l[0].war) kinds[e.k] = (kinds[e.k] || 0) + 1; console.log(mode, JSON.stringify(kinds), JSON.stringify(r.list.map(p => [p.score, p.outs, p.pos, p.win])), 'fixes', l.map(b => b.fixes)); assert.ok(kinds.out > 2, 'people were splashed'); assert.ok(kinds.hurt > 20);
  const claims = l.reduce((n, b) => n + (b.claims || 0), 0); console.log("hits accepted", kinds.hurt, "of", claims); assert.ok(lost <= claims * 0.02, 'true hits are lost: ' + lost); assert.ok(kinds.hurt > claims * 0.5) /* the rest: the target or the shooter was already out */; const reported = kinds.shot; assert.ok(!l.some(b => b.war.filter(e => e.k === 'arms').length > 3), 'normal shooting is not refused'); assert.ok(reported > 100); assert.ok(l.reduce((n, b) => n + b.fixes, 0) <= 2, 'corrections ' + l.map(b => b.fixes));
  assert.equal(r.list.reduce((n, p) => n + p.score, 0), kinds.out); assert.equal(r.list.reduce((n, p) => n + p.outs, 0), kinds.out); for (let k = 1; k < 4; k++) assert.ok(r.list[k - 1].score >= r.list[k].score);
  if (mode === 'teams') { assert.equal(r.teams[0] + r.teams[1], kinds.out); const top = Math.max(...r.teams); for (const p of r.list) assert.equal(p.win, r.teams[p.team] === top); } else assert.ok(r.list[0].win && r.list[0].pos === 1);
  await s.go(l); assert.equal(s.roomOf.raceNo, 2); s.roomOf.startAt = s.now() - 1000; l[0].say({ t: 'end' }); await until(() => l[2].results, 'the host stops it', 9000); l[0].say({ t: 'cfg', kind: 'race' }); l[0].say({ t: 'start' }); await until(() => s.roomOf.state === 'racing' && !s.roomOf.battle, 'racing after a war');
});
test('slides over real lines of 0, 80 and 200 ms: nobody is ever put back, everybody sees every slide', { timeout: 30000 }, async t => {
  const speed = 4, s = await setup(t, speed), all = []; for (const [lag, arena] of [[0, 'city'], [80, 'mountain'], [200, 'ziggurat']]) { const l = await s.group(3, { arena }, { lag: lag / speed }); for (const b of l) b.glide = []; await s.go(l); const room = s.roomOf; room.stop(); room.loop = setInterval(() => room.tick(), 50 / speed); /* its pictures go out as fast as the time runs */ all.push({ lag, arena, l, room }); }
  await until(() => all.every(q => q.room.clock() > 28000), 'time', 20000);
  for (const { lag, arena, l, room } of all) {
    const end = room.clock() - 2500; let n = 0, seen = 0, due = 0; for (const b of l) for (const [from, to] of b.glide) { if (to - from < 350 || to > end) continue; n++; for (const o of l) if (o !== b) { const k = o.saw.filter(q => q[0] === b.me && q[1] >= from && q[1] <= to + 50); assert.ok(k.length, `${arena}, ${lag} ms: nobody saw a slide of ${to - from} ms`); seen += k.length; due += (to - from) / 50 + 1; } }
    console.log(arena, lag, 'ms: slides', n, 'seen', Math.round(seen / due * 100) + '%', 'corrections', l.map(b => b.fixes)); assert.ok(seen > due * 0.5, 'only a moment of them'); assert.ok(n > 15, 'slides ' + n); assert.deepEqual(l.map(b => b.fixes), [0, 0, 0]);
  }
});
test('no slide of an honest player is cut, refused or corrected: every map, any frame rate, a jerky line, stutters', () => {
  let seed = 5, slides = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const arena of Object.keys(ARENAS)) for (const frames of [[16], [100], [16, 33, 80, 125, 250]]) {
    const b = new Battle({ minutes: 99, arena, random: rnd }); b.addAll([{ id: 0 }]); const p = b.players.get(0), w = newWalker(p.spawn), mail = []; let t = 20, acc = 0, sent = 0, line = 0, way = w.yaw, bend = 0;
    while (t < 40000) {
      const f = frames.length > 1 && rnd() < 0.005 ? 300 + rnd() * 700 : frames[Math.floor(rnd() * frames.length)] * (0.8 + rnd() * 0.4); t += f; acc += Math.min(0.1, f / 1000); // the page moves its world 0.1 s a frame at the most
      if (rnd() < f / 700) way += (rnd() - 0.5) * 2.5; if (Math.hypot(w.vx, w.vz) < 1.5 && rnd() < 0.1) way += 2; if (Math.hypot(w.x - b.arena.x, w.z - b.arena.z) > b.arena.r - 4) way = Math.atan2(w.x - b.arena.x, w.z - b.arena.z); if (rnd() < 0.02) bend = (rnd() - 0.5) * 40;
      for (; acc >= 1 / 60; acc -= 1 / 60) { const was = w.slide; stepWalker(w, { mx: 0, mz: 1, yaw: way, sprint: true, jump: rnd() < 0.008, slide: !w.slideHeld && canSlide(w) }, 1 / 60, b.arena); if (!was && w.slide) slides++; }
      if (t - sent >= 46) { sent = t; line = Math.max(line, t + 20 + rnd() * (rnd() < 0.15 ? 300 : 60)); mail.push([line, { x: Math.fround(w.x), y: Math.round(w.y * 100) / 100, z: Math.fround(w.z), h: 0, v: 0, item: 0, flags: w.flags, t: Math.round(t + bend) }]); }
      while (mail.length && mail[0][0] <= t) { const [at, u] = mail.shift(); b.now = at; assert.equal(b.move(0, u), null, `put back in ${arena}, frames ${frames}`); if (p.t === u.t) assert.equal(p.flags & WF.SLIDE, u.flags & WF.SLIDE, `cut in ${arena}, frames ${frames}`); }
    }
  } console.log('honest slides', slides); assert.ok(slides > 300);
});
test('late friend plays at once; a dropped one keeps life and score; host moves; an empty team loses', async t => {
  const s = await setup(t), [a, b, c] = await s.group(3, { mode: 'teams' }), room = s.roomOf; await s.go([a, b, c]); room.startAt = s.now() - 3000; await until(() => room.battle.now > 2000);
  const d = s.one('late'), j = await d.open({ t: 'join', code: a.code, look: [2003, 'x', 99999, 2002] }); await until(() => a.war.some(e => e.k === 'spawn' && e.id === d.me)); { const l = a.log, i = l.findIndex(m => m.t === 'war' && m.e.k === 'spawn' && m.e.id === d.me), r = l.slice(0, i).findLast(m => m.t === 'room'); assert.deepEqual(r?.players.find(p => p.id === d.me)?.look, [2003], 'the skins are known before the newcomer stands there'); } assert.ok(j.race.states.some(p => p.id === d.me), 'in the match'); assert.equal(j.players.find(p => p.id === d.me).racing, true); assert.deepEqual([0, 1].map(k => j.players.filter(p => p.team === k).length), [2, 2]); await until(() => a.war.some(e => e.k === 'spawn' && e.id === d.me));
  const q = room.battle.players.get(b.me); q.hp = 41; q.hurtAt = room.battle.now; q.score = 3; const at = { x: q.x, z: q.z }; b.ws.terminate(); await until(() => !room.players.get(b.me).client); assert.ok(room.battle.isSafe(q), 'nobody shoots an absent friend'); await until(() => a.last.cars.find(k => k.id === b.me)?.flags & 512);
  const r = await b.open({ t: 'rejoin', code: a.code }), me = r.race.states.find(p => p.id === b.me); assert.equal(me.hp, 41); assert.equal(me.score, 3); assert.ok(Math.hypot(r.race.me.x - at.x, r.race.me.z - at.z) < 0.1); assert.equal(r.race.me.arms[0][0], 0);
  a.say({ t: 'leave' }); await until(() => b.room.host !== a.me); assert.ok(!room.battle.players.has(a.me)); const team = room.battle.players.get(b.me).team, foes = [b, c, d].filter(p => room.battle.players.get(p.me).team !== team), mates = [b, c, d].filter(p => !foes.includes(p)); for (const f of foes) f.say({ t: 'leave' });
  await until(() => room.battle.bareAt); room.battle.bareAt -= 9900; await until(() => mates[0].results, 'end', 6000); assert.ok(mates[0].results.list.every(p => p.win)); for (const m of mates) m.say({ t: 'leave' }); await until(() => !room.players.size); assert.equal(room.loop, null);
});
test('flying, running too fast and walls are refused over the socket', async t => {
  const s = await setup(t), [a] = await s.group(1), room = s.roomOf; await s.go([a]); clearInterval(a.loop); room.startAt = s.now() - 1000; const w = { ...a.w }; let T = 1000; const send = (x, y, z) => { T = s.now() - room.startAt; a.ws.send(packUp(1, T, { x, y, z, h: 0, v: 0, steer: 0, flags: 0, item: 3 })); };
  send(w.x, w.y, w.z); await sleep(30); send(w.x + 20, w.y, w.z); await until(() => a.fixes === 1, 'speed'); await sleep(300); send(w.x, w.y, w.z); await sleep(60); send(w.x, w.y + 9, w.z); await until(() => a.fixes === 2, 'up'); const p = room.battle.players.get(a.me); assert.ok(Math.abs(p.x - w.x) < 0.1); assert.equal(p.item, 0, 'only a weapon it holds');
});
test('no message can break the room', async t => {
  const s = await setup(t), [a, b] = await s.group(2, { mode: 'teams' }), room = s.roomOf, junk = [null, true, 0, -1, 1.5, 1e308, '', '__proto__', 'constructor', [], [[]], {}, { toString: 1, valueOf: 1 }, '\ud800'];
  for (const live of [false, true]) {
    if (live) { await s.go([a, b]); room.startAt = s.now() - 2000; await until(() => room.battle.now > 0); }
    for (const j of junk) { a.say({ t: 'cfg', kind: j, mode: j, arena: j, minutes: j }); b.say({ t: 'set', team: j, char: j }); b.say({ t: 'war', k: j }); for (const k of ['shoot', 'hit', 'crate', 'reload']) { b.say({ t: 'war', k, w: j, x: j, y: j, z: j, yaw: j, pitch: j, seed: j, n: j, shot: j, target: j, c: j }); b.say({ t: 'war', k, w: 0, x: b.w?.x ?? 0, y: (b.w?.y ?? 0) + 1.4, z: b.w?.z ?? 0, yaw: 1e4, pitch: j ?? 9, seed: j, n: ++b.n, shot: b.me * 1e7 + b.n - 1, target: j }); } await sleep(25); }
  }
  for (const v of [NaN, Infinity, 1e38]) b.ws.send(packUp(1, 9999, { x: v, z: v, y: v, h: v, v, steer: v, flags: 255, item: 255 })); for (let n = 0; n < 40; n++) { const r = randomBytes(24); r[0] = r[3] = 1; b.ws.send(r); }
  await sleep(150); assert.ok(room.loop && room.players.get(b.me).client); for (const p of room.battle.players.values()) assert.ok(Number.isFinite(p.x + p.y + p.z + p.hp)); assert.equal(room.battle.mode, 'teams');
});

// ---- rules without sockets
function field(mode = 'ffa', teams = [0, 1, 0]) { // three people in the open: b 8 m from a, c beside b
  const ev = [], b = new Battle({ mode, arena: 'meadow', minutes: 3, send: (e, only) => ev.push(only === undefined ? e : { ...e, only }) }), A = b.arena; b.addAll(teams.map((team, id) => ({ id, team, char: id, name: 'n' + id, color: id }))); let spot = null;
  for (let r = 0; r < A.r - 14 && !spot; r += 2) for (let k = 0; k < 24 && !spot; k++) { const x = A.x + Math.cos(k) * r, z = A.z + Math.sin(k) * r, l = [[x, z], [x + 8, z], [x + 8, z + 2]].map(([px, pz]) => { for (let y = 30; y > -3; y -= 0.4) { const f = standAt(A, px, pz, y); if (f !== null) return { x: px, y: f, z: pz }; } return null; }); if (l.every(Boolean) && l.every(p => l.every(q => sees(A, p.x, p.y + 1.2, p.z, q.x, q.y + 0.9, q.z)))) spot = l; }
  assert.ok(spot, 'open ground'); const at = t => b.tick(t), g = { b, ev, at, P: k => b.players.get(k) }; at(5000); spot.forEach((q, k) => { Object.assign(b.players.get(k), q, { solid: { ...q }, hist: [[5000, q.x, q.y, q.z]] }); }); let n = 0;
  g.shoot = (id, w, to, h = 1, o = {}) => { const p = b.players.get(id), a = aimAt(p, to, h), m = muzzle({ ...p, yaw: a.yaw }); b.ask(id, { k: 'shoot', w, ...m, ...a, seed: 5, n: ++n, ...o }); return id * 1e7 + n; };
  g.land = id => { const s = b.shots.get(id); if (!s) return null; const ts = [...b.players.values()].map(p => ({ id: p.id, x: p.x, y: p.y, z: p.z, team: p.team, flags: b.flags(p) })), spec = shotSpec(s.w); return aimDirs(s.w, s.yaw, s.pitch, s.seed).map(d => { const q = { ...s, vx: d.x * spec.speed, vy: d.y * spec.speed, vz: d.z * spec.speed, age: 0 }; let h = null; while (!(h = stepShot(q, 0.02, b.arena, ts))); return { ...h, age: q.age }; }); };
  g.report = (id, sid, h) => b.ask(id, { k: 'hit', shot: sid, target: h.target, x: h.x, y: h.y, z: h.z, head: h.head }); return g;
}
test('a true hit counts once; false ones never', () => {
  const g = field(), [a, b] = [g.P(0), g.P(1)]; let s = g.shoot(0, 0, b), h = g.land(s)[0]; assert.equal(h.target, 1); g.at(5200); g.report(0, s, h); assert.equal(b.hp, 100 - WEAPONS[0].dmg); g.report(0, s, h); assert.equal(b.hp, 100 - WEAPONS[0].dmg, 'twice');
  g.at(6000); s = g.shoot(0, 0, b); g.report(1, s, h); g.report(0, s, { ...h, target: 2 }); g.report(0, s, { ...h, x: h.x + 30 }); g.report(0, 12345, h); g.report(0, s, { ...h, y: h.y + 4 }); assert.equal(b.hp, 100 - WEAPONS[0].dmg); assert.equal(g.P(2).hp, 100);
  s = g.shoot(0, 0, { x: a.x - 8, y: a.y, z: a.z }); g.at(6300); g.report(0, s, h); assert.equal(b.hp, 100 - WEAPONS[0].dmg, 'shot the other way'); b.safeTill = 9e9; g.at(6500); s = g.shoot(0, 0, b); g.report(0, s, h); assert.equal(b.hp, 100 - WEAPONS[0].dmg, 'safe'); b.safeTill = 0; g.at(9000); g.report(0, s, h); assert.equal(b.hp, 100 - WEAPONS[0].dmg, 'too late');
  b.hist = [[8900, b.x + 9, b.y, b.z]]; s = g.shoot(0, 0, b); g.at(9100); g.report(0, s, h); assert.equal(b.hp, 100 - WEAPONS[0].dmg, 'it was not there');
});
test('rate, clip, reload and the weapon really held', () => {
  const W = WEAPONS[0], g = field(), b = g.P(1), far = { x: b.x, y: b.y + 5, z: b.z }, count = () => g.ev.filter(e => e.k === 'shot').length; g.shoot(0, 1, far); g.shoot(0, 9, far); g.shoot(0, BALLOON.id, far); g.shoot(0, 10, far); g.shoot(0, 'x', far); assert.equal(count(), 0); assert.ok(g.ev.some(e => e.k === 'arms' && e.only === 0));
  for (let k = 0; k < 100; k++) { g.at(6000 + k * 10); g.shoot(0, 0, far); } assert.ok(count() >= Math.floor(W.rate) && count() <= Math.ceil(W.rate) + 2, 'in one second ' + count()); for (let k = 0; k < 400; k++) { g.at(7000 + k * 10); g.shoot(0, 0, far); } assert.ok(count() <= W.clip + Math.ceil(W.rate * 2), 'the clip and one reload ' + count()); assert.ok(count() > W.clip);
  g.at(20000); const n = count(); g.shoot(0, 0, far, 1, { x: g.P(0).x + 6 }); assert.equal(count(), n, 'from another place');
});
test('splash: falls off, halves for oneself, never a team mate', () => {
  const g = field('teams', [0, 1, 0]), [a, b, c] = [0, 1, 2].map(g.P); a.balloons = 2; const s = g.shoot(0, BALLOON.id, b, 2.6), h = g.land(s)[0]; assert.equal(h.target, 1); g.at(5000 + h.age * 1000); g.report(0, s, h); assert.equal(b.hp, 100 - BALLOON.dmg); assert.equal(c.hp, 100, 'team mate beside'); assert.equal(a.hp, 100);
  g.at(8000); const f = g.shoot(0, BALLOON.id, { x: a.x + 0.9, y: a.y, z: a.z }, 0), l = g.land(f)[0]; assert.equal(l.target, -1); g.at(8000 + l.age * 1000); g.report(0, f, l); assert.ok(a.hp < 100 && a.hp >= 100 - BALLOON.dmg / 2, 'own ' + a.hp); assert.equal(a.balloons, 0);
  a.hp = 1; a.balloons = 1; g.at(11000); const z = g.shoot(0, BALLOON.id, { x: a.x + 0.9, y: a.y, z: a.z }, 0), y = g.land(z)[0]; g.at(11000 + y.age * 1000); g.report(0, z, y); assert.ok(a.out); assert.equal(a.score, 0, 'no point for that'); assert.equal(a.outs, 1);
  const F = field('ffa'); F.P(0).balloons = 1; const q = F.shoot(0, BALLOON.id, F.P(1), 2.6), k = F.land(q)[0]; F.at(5000 + k.age * 1000); F.report(0, q, k); assert.ok(F.P(2).hp < 100 && F.P(2).hp > F.P(1).hp, 'beside');
});
test('out, back far away and safe, recovery, crates, time, shared places', () => {
  const g = field(), [a, b] = [g.P(0), g.P(1)]; b.hp = 5; const s = g.shoot(0, 0, b), h = g.land(s)[0]; g.at(5300); g.report(0, s, h); assert.ok(b.out); assert.equal(a.score, 1); const o = g.ev.find(e => e.k === 'out'); assert.deepEqual([o.id, o.by, o.back], [1, 0, 8300]); assert.equal(g.b.move(1, { x: b.x + 1, y: b.y, z: b.z, t: 5400 }), null);
  g.at(8310); assert.ok(!b.out && b.hp === 100 && g.b.isSafe(b)); assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > 20); g.at(8310 + RULES.safeMs + 1); assert.ok(!g.b.isSafe(b));
  a.hp = 50; a.hurtAt = 10000; for (let t = 10000; t <= 18000; t += 50) g.at(t); assert.ok(a.hp >= 64 && a.hp <= 70, 'recovery ' + a.hp);
  for (const c of g.b.arena.crates) { const n = g.b.taken.size; g.b.ask(0, { k: 'crate', c: c.id }); if (Math.hypot(c.x - a.x, c.z - a.z) > 3) assert.equal(g.b.taken.size, n); }
  a.own.push(5); a.arms[5] = { clip: 3, spare: 0, next: -1e9, reload: 0 };
  for (const kind of ['ammo', 'health', 'balloon']) { const c = g.b.arena.crates.find(c => c.kind === kind); a.hist = [[18000, c.x, c.y, c.z]]; g.b.ask(0, { k: 'crate', c: c.id }); assert.ok(g.b.taken.has(c.id), kind); const e = g.ev.findLast(e => e.k === 'gain'); if (kind === 'ammo') { assert.equal(e.ammo, true); assert.equal(a.arms[5].spare, WEAPONS[5].clip * SHOP.extraClips); } if (kind === 'health') assert.equal(e.hp, 100); if (kind === 'balloon') assert.equal(a.balloons, 2); }
  g.at(40000); assert.equal(g.b.taken.size, 0); assert.ok(g.ev.some(e => e.k === 'crateBack')); g.P(2).score = 1; g.at(g.b.endAt); assert.ok(g.b.over); const r = g.b.results(); assert.deepEqual(r.map(p => [p.pos, p.win]), [[1, true], [1, true], [3, false]]);
});
test('the shop: money, prices, kills, coming back, no cheating', () => {
  const g = field(), a = g.P(0), b = g.P(1), last = (k, id) => g.ev.findLast(e => e.k === k && e.id === id), ask = (k, w) => g.b.ask(0, { k, w }); assert.equal(a.money, SHOP.start); assert.deepEqual(a.own, []);
  for (const w of WEAPONS) assert.ok(w.start ? SHOP.price[w.id] === undefined : SHOP.price[w.id] > 0, w.key); assert.ok(WEAPONS.filter(w => SHOP.price[w.id] <= SHOP.start).length >= 2, 'a choice at the start');
  for (const w of [0, -1, 99, 3.5, '3', null, undefined, NaN, 'constructor', {}, []]) ask('buy', w); assert.equal(a.money, SHOP.start); assert.deepEqual(a.own, []);
  ask('buy', 1); assert.equal(a.money, SHOP.start); assert.ok(!a.arms[1], 'too dear'); ask('buy', 3); assert.equal(a.money, SHOP.start - SHOP.price[3]); assert.equal(a.arms[3].clip, WEAPONS[3].clip); assert.equal(last('wallet', 0).bought, 3); ask('buy', 3); assert.equal(a.money, SHOP.start - SHOP.price[3], 'only once'); ask('undo'); assert.equal(a.money, SHOP.start - SHOP.price[3], 'nothing goes back during the match');
  const only = []; g.b.send = (e, id) => { g.ev.push(e); if (e.k === 'wallet' || e.k === 'cash') only.push([e.id, id]); };
  b.hp = 1; const s = g.shoot(0, 0, b), h = g.land(s)[0]; g.at(5300); g.report(0, s, h); assert.ok(b.out); assert.equal(a.money, SHOP.start - SHOP.price[3] + SHOP.kill); assert.equal(last('cash', 0).add, SHOP.kill); assert.equal(b.money, SHOP.start, 'losing costs nothing');
  b.money = 5000; g.b.ask(1, { k: 'buy', w: 5 }); assert.ok(b.out && !b.arms[5]); g.at(8400); assert.ok(!b.out); assert.equal(b.arms[5].clip, WEAPONS[5].clip, 'bought while out, there on return'); b.arms[5].spare = 0; b.balloons = 1; g.b.place(b); assert.equal(b.arms[5].spare, WEAPONS[5].clip * SHOP.extraClips); assert.equal(b.balloons, 1);
  b.money = 5000; for (let k = 0; k < 5; k++) g.b.ask(1, { k: 'buy', w: BALLOON.id }); assert.equal(b.balloons, BALLOON.carry); assert.equal(b.money, 5000 - SHOP.price[15]); assert.ok(only.length && only.every(([x, y]) => x === y), 'nobody else hears of it');
  a.money = SHOP.max; b.hp = 1; b.safeTill = 0; b.hist = [[8400, b.x, b.y, b.z]]; g.b.hurt(b, a, { w: 0 }, shotSpec(0), { x: b.x, y: b.y + 1, z: b.z, target: 1, dx: 1, dy: 0, dz: 0 }, { id: 1, x: b.x, y: b.y, z: b.z, flags: 0 }); assert.equal(a.money, SHOP.max);
});
test('before the match things go back, and a room starts when everybody is ready', () => {
  const ev = [], b = new Battle({ mode: 'ffa', arena: 'city', send: e => ev.push(e) }); b.addAll([{ id: 0 }, { id: 1 }]); b.now = -9000; const p = b.players.get(0), q = b.players.get(1);
  b.ask(0, { k: 'buy', w: 9 }); b.ask(0, { k: 'buy', w: 15 }); assert.equal(p.money, SHOP.start - SHOP.price[9] - SHOP.price[15]); b.ask(0, { k: 'undo' }); assert.equal(p.balloons, 0); b.ask(0, { k: 'undo' }); assert.deepEqual([p.money, p.own.length, p.arms[9]], [SHOP.start, 0, undefined]); b.ask(0, { k: 'undo' }); assert.equal(p.money, SHOP.start);
  b.ask(0, { k: 'shoot', w: 0, x: p.x, y: p.y + 1, z: p.z, yaw: 0, pitch: 0, n: 1 }); assert.equal(b.shots.size, 0, 'no shooting yet'); b.ask(0, { k: 'ready' }); assert.ok(!b.allReady()); b.ask(1, { k: 'ready' }); assert.ok(b.allReady()); q.ready = false; q.online = false; assert.ok(b.allReady(), 'nobody waits for who is gone');
});
test('slow in the hurt event', () => {
  const g = field(), [a, b, c] = [0, 1, 2].map(g.P), give = w => { a.arms[w] = { clip: 9, spare: 9, next: -1e9, reload: 0 }; }, last = id => g.ev.findLast(e => e.k === 'hurt' && e.id === id); give(6); give(9); give(1); assert.equal(b.slowTill, 0);
  let s = g.shoot(0, 6, b), h = g.land(s)[0], t = 5000 + h.age * 1000; g.at(t); g.report(0, s, h); assert.equal(last(1).slow, WEAPONS[6].slow); assert.equal(b.slowTill, t + WEAPONS[6].slow); assert.equal(last(2).slow, WEAPONS[6].slow, 'the splash is cold too'); assert.ok(c.hp < 100 && c.hp > b.hp);
  g.at(6500); s = g.shoot(0, 9, b); h = g.land(s)[0]; assert.equal(h.target, 1); g.at(6500 + h.age * 1000); g.report(0, s, h); assert.equal(last(1).w, 9); assert.ok(!('slow' in last(1))); assert.equal(b.slowTill, t + WEAPONS[6].slow, 'another weapon changes nothing');
  b.hp = 1; g.at(9000); s = g.shoot(0, 1, b); h = g.land(s)[0]; g.at(9100); g.report(0, s, h); assert.ok(b.out); g.at(13000); assert.ok(!b.out && b.slowTill === 0, 'clean again');
});
test('the blast: every pellet that lands counts once, and never more than it has', () => {
  const g = field(), a = g.P(0), b = g.P(1), W = WEAPONS[3]; a.arms[3] = { clip: 6, spare: 0, next: -1e9, reload: 0 }; b.x = a.x + 4; b.hist = [[5000, b.x, b.y, b.z]]; const s = g.shoot(0, 3, b), l = g.land(s).filter(h => h.target === 1); assert.ok(l.length >= 6, l.length + ' pellets'); g.at(5000 + l[0].age * 1000); for (const h of l) g.report(0, s, h);
  assert.equal(b.hp, Math.max(0, 100 - l.reduce((n, h) => n + Math.round(W.dmg * (h.head ? W.head : 1)), 0))); assert.ok(b.hp > 0, 'not in one blast'); b.hp = 100; for (let k = 0; k < 9; k++) g.report(0, s, l[0]); assert.ok(100 - b.hp <= (W.pellets - l.length) * W.dmg * W.head, 'eight at the most');
});
for (const w of [9, 5]) test(`${WEAPONS[w].key} on an uneven line: nothing fired in time is refused, no true hit is lost`, () => {
  const W = WEAPONS[w], g = field(), a = g.P(0), b = g.P(1); let seed = 11, shots = 0, hits = 0, at = 6000, line = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), mail = [], send = (t, f) => { line = Math.max(line, t + 40 + rnd() ** 3 * 250); mail.push([line, f]); }; // in order, sometimes held up and then all at once
  a.arms[w] = { clip: W.clip, spare: W.clip * 3, next: -1e9, reload: 0 }; const flown = []; g.b.endAt = 1e12; b.hp = 1e6; const hp = b.hp;
  for (let c = 0; c < 4; c++) { for (let k = 0; k < W.clip; k++) { const id = ++shots, t = at + k * 1000 / W.rate, aim = aimAt(a, b, 1), m = muzzle({ ...a, yaw: aim.yaw }), sd = Math.floor(rnd() * 1e9); flown.push({ t, id, m, aim, sd }); } at += (W.clip - 1) * 1000 / W.rate + W.reload + 20; }
  const todo = []; for (const f of flown) { const d = aimDirs(w, f.aim.yaw, f.aim.pitch, f.sd)[0], q = { w, ...f.m, vx: d.x * W.speed, vy: d.y * W.speed, vz: d.z * W.speed, age: 0, from: 0, team: -1 }; let h = null; while (!h) h = stepShot(q, 1 / 60, g.b.arena, [{ id: 1, x: b.x, y: b.y, z: b.z, team: -1, flags: 0 }]); todo.push([f.t, () => g.b.ask(0, { k: 'shoot', w, ...f.m, ...f.aim, seed: f.sd, n: f.id })]); if (h.target === 1) { hits++; todo.push([f.t + q.age * 1000, () => g.report(0, f.id, h)]); } }
  todo.sort((x, y) => x[0] - y[0]); for (const [t, f] of todo) send(t, f); for (const [t, f] of mail) { for (let u = g.b.now + 50; u < t; u += 50) g.at(u); g.at(t); b.hurtAt = t; f(); }
  assert.equal(g.ev.filter(e => e.k === 'shot').length, shots, 'refused'); assert.ok(hits > shots * 0.7, hits + ' of ' + shots); assert.equal(g.ev.filter(e => e.k === 'hurt').length, hits, 'lost'); assert.ok(b.hp <= hp - hits * W.dmg);
});
// People at random places, shots at random: what the shooter's screen calls a hit must count here, at any frame rate, with an uneven line.
for (const id in ARENAS) test('every honest hit of the new weapons counts, false ones do not: ' + id, () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), ev = [], B = new Battle({ arena: id, minutes: 3, random: rnd, send: e => ev.push(e) }), A = B.arena, tally = {}; B.addAll([0, 1, 2, 3, 4, 5].map(k => ({ id: k, char: k }))); B.endAt = 1e12; let now = 5000, n = 0; B.tick(now);
  const put = (p, x, y, z) => { Object.assign(p, { x, y, z, hp: 100, out: false, safeTill: 0, airAt: 0, hist: [[now, x, y, z]] }); }, me = B.players.get(0);
  for (const w of [5, 6, 7, 8, 9]) {
    const S = WEAPONS[w], T = tally[S.key] = { hits: 0, bounced: 0, back: 0, lies: 0 };
    for (let k = 0; k < 220 || (k < 1500 && ((w === 7 && T.bounced < 12) || (w === 8 && T.back < 6) || T.hits < 25)); k++) {
      now += 10000; B.tick(now); const s0 = A.spawns[Math.floor(rnd() * A.spawns.length)]; put(me, s0.x, s0.y, s0.z); me.arms[w] = { clip: 9, spare: 9, next: -1e9, reload: 0 };
      for (let q = 1; q < 6; q++) { let f = null, x, z; for (let u = 0; u < 40 && f === null; u++) { const an = rnd() * 6.28, d = 2 + rnd() * 14; x = s0.x + Math.cos(an) * d; z = s0.z + Math.sin(an) * d; f = standAt(A, x, z, s0.y + 0.3); } if (f === null) { x = s0.x + 1.5; z = s0.z; f = s0.y; } put(B.players.get(q), x, f, z); }
      const ts = [...B.players.values()].map(p => ({ id: p.id, x: p.x, y: p.y, z: p.z, team: -1, flags: 0 })), o = ts[1 + Math.floor(rnd() * 5)], late = w === 8 && k % 2, g = late ? { yaw: rnd() * 6.28, pitch: 0.02 } : aimAt(me, o, 1), yaw = g.yaw + (rnd() - 0.5) * 0.3, pitch = g.pitch + (rnd() - 0.3) * 0.2, m = muzzle({ ...me, yaw }), sd = Math.floor(rnd() * 1e9), sid = ++n;
      const from = now + rnd() * 120; B.tick(from); ev.length = 0; B.ask(0, { k: 'shoot', w, ...m, yaw, pitch, seed: sd, n: sid }); assert.ok(ev.some(e => e.k === 'shot'), 'refused ' + S.key);
      const d = aimDirs(w, yaw, pitch, sd)[0], q = { w, ...m, vx: d.x * S.speed, vy: d.y * S.speed, vz: d.z * S.speed, age: 0, from: 0, team: -1 }, dt = [1 / 144, 1 / 60, 1 / 30, 0.1][k % 4]; let h = null; // for a blade on its way home the people only step in once it has turned
      const turned = S.turn ? S.speed / S.turn : 0; if (late) { while (!h && q.age < turned) h = stepShot(q, dt, A, []); if (h) continue; const u = 0.2 + rnd() * 0.7, z = ts[1], bx = m.x + (q.x - m.x) * u, bz = m.z + (q.z - m.z) * u, by = m.y + (q.y - m.y) * u - 1.1; Object.assign(z, { x: bx, y: by, z: bz }); put(B.players.get(1), bx, by, bz); }
      while (!h) h = stepShot(q, dt, A, ts); const at = from + q.age * 1000 + (rnd() * 240 - 120), say = (x, tar = x.target) => B.ask(0, { k: 'hit', shot: sid, target: tar, x: x.x, y: x.y, z: x.z, head: h.head }), hurt = () => ev.filter(e => e.k === 'hurt');
      B.tick(Math.max(from, at)); ev.length = 0;
      if (h.target < 0) { // a lie: somebody well away from all of its way
        const far = ts.slice(1).find(p => { const c = { w, ...m, vx: d.x * S.speed, vy: d.y * S.speed, vz: d.z * S.speed, age: 0, from: 0 }; for (let e = null; !e;) { e = stepShot(c, Math.min(0.02, 1 / S.speed), A, []); /* looked at every metre */ if (Math.hypot(p.x - c.x, p.y + 1 - c.y, p.z - c.z) < 3.2) return false; } return true; }); if (far) { say({ x: far.x, y: far.y + 1, z: far.z }, far.id); assert.equal(hurt().filter(e => e.id === far.id && !S.splash).length, 0, 'a lie counted'); T.lies++; } continue;
      }
      say(h); const e = hurt().find(e => e.id === h.target); assert.ok(e, `${S.key}: a true hit was refused after ${q.age.toFixed(2)} s, ${q.bounced} bounces`); assert.ok(e.dmg >= S.dmg); T.hits++; if (q.bounced) T.bounced++;
      if (q.age > 0.4 && Math.hypot(e.px, e.pz) > 0.3 && Math.hypot(h.dx, h.dz) > 0.5) { const c = (e.px * h.dx + e.pz * h.dz) / Math.hypot(e.px, e.pz) / Math.hypot(h.dx, h.dz); if (S.turn) { assert.ok(c > 0.9, 'knocked the wrong way'); } } if (S.turn && q.age > turned) T.back++;
      ev.length = 0; say(h); assert.equal(hurt().length, 0, 'twice');
    }
    assert.ok(T.hits >= 25, `${S.key} hit ${T.hits}`); if (S.bounce) assert.ok(T.bounced > 5, 'after bounces ' + T.bounced); if (S.turn) assert.ok(T.back > 3, 'on the way back ' + T.back);
  }
  console.log(id, JSON.stringify(tally));
});
test('a shot cannot hit before it can have got there', () => {
  const g = field(), a = g.P(0), b = g.P(1); a.arms[8] = { clip: 9, spare: 9, next: -1e9, reload: 0 }; const far = { x: a.x + 22, y: b.y, z: a.z }; b.hist = [[5000, far.x, far.y, far.z]]; const s = g.shoot(0, 8, b, 1.2), sh = g.b.shots.get(s), d = aimDirs(8, sh.yaw, sh.pitch, 5)[0]; const say = () => g.b.ask(0, { k: 'hit', shot: s, target: 1, x: sh.x + d.x * 21.6, y: sh.y + d.y * 21.6, z: sh.z + d.z * 21.6, head: false });
  Object.assign(b, { x: far.x, z: far.z }); b.hist = [[5000, far.x, sh.y + d.y * 21.6 - 1, far.z]]; say(); assert.equal(b.hp, 100, 'at once'); g.at(5800); b.hist = [[5800, far.x, sh.y + d.y * 21.6 - 1, far.z]]; say(); assert.ok(b.hp < 100, 'in time');
});
for (const id in ARENAS) test('alone with bots: ' + id, async () => {
  const { createSolo } = await import('../src/battle/solo.js'); let T = 0; const guns = new Set(), s = createSolo({ name: 'me', arena: id, minutes: 3, bots: 3, mode: id === 'forest' ? 'teams' : 'ffa', skill: 0.6, clock: () => T, manual: true }), k = {}; let list = null; s.on('war', e => { k[e.k] = (k[e.k] || 0) + 1; if (e.k === 'shot') guns.add(e.w); if (e.k === 'shot') assert.ok(s.race.states.length === 4); }); s.on('results', l => { list = l; }); s.start(); assert.ok(s.raceTime() < 0 && s.race.spawn);
  const w = newWalker(s.race.spawn), f0 = Date.now(); while (!list && T < 220000) { T += 50; s.tick(); s.send({ ...w, h: 0, v: 0, item: 0 }); if (T % 5000 === 0) await null; } console.log(id, JSON.stringify(k), 'weapons', [...guns].join(), JSON.stringify(list?.map(p => [p.score, p.outs])), Date.now() - f0 + ' ms'); assert.ok(list, 'ends'); assert.ok(k.out > 0, 'bots splash someone'); assert.ok([...guns].some(w => w && w < 10), 'they went shopping'); assert.equal(s.room.state, 'results');
});
// The rule of the guns: what the crosshair is on when somebody fires is hit, however fast they run; the slower weapons are sent to where they will be.
test('whoever is under the crosshair is hit: guns at once, the others at a runner who keeps going', () => {
  const flat = { x: 0, z: 0, r: 90, walls: [], own: true, ground: () => ({ y: 0, surface: 'grass' }) }, m = muzzle({ x: 0, y: 0, z: 0, yaw: 0 });
  for (const W of WEAPONS) for (const d of [8, 15, 22]) for (const v of [-8.6, 0, 6.4]) {
    const t = { id: 1, x: 0, y: 0, z: -d, team: -1, flags: 0 }, a = solve(W, m, meet(W, m, { x: t.x, y: 1.05, z: t.z }, v, 0)), c = Math.cos(a.pitch), q = { w: W.id, ...m, vx: -Math.sin(a.yaw) * c * W.speed, vy: Math.sin(a.pitch) * W.speed, vz: -Math.cos(a.yaw) * c * W.speed, age: 0, from: 0, team: -1 };
    let h = null; while (!h) { if (!W.instant) t.x += v / 60; h = stepShot(q, W.instant ? 1 : 1 / 60, flat, [t]); } assert.equal(h.target, 1, `${W.key} at ${d} m, ${v} m/s`); if (W.instant) assert.ok(q.age < 0.05);
  }
});
test('the help for thumbs: only close beside a body, and never a head', () => {
  const o = { x: 0, y: 1.6, z: 0 }, d = { x: 0, y: 0, z: -1 }, at = (x, z, y = 0) => [{ id: 1, x, y, z }], W = WEAPONS[5]; assert.ok(helped(W, o, d, at(0.7, -20))); assert.equal(helped(W, o, d, at(1.2, -20)), null); assert.equal(helped(W, o, d, at(1.2, -60)), null, 'far away it does not grow'); assert.equal(helped(W, o, d, at(0.5, 20)), null, 'behind');
  assert.ok(helped(W, o, d, at(0.6, -20)).y < 1.2); assert.equal(helped({ ...W, help: 0 }, o, d, at(0.6, -20)), null);
});
test('shots taken with the sights stay closer together', () => {
  const wide = (aim, w = 9) => { let r = 0; for (let k = 0; k < 400; k++) { const q = aimDirs(w, 0, 0, k, aim)[0]; r = Math.max(r, Math.hypot(q.x, q.y)); } return r; }; assert.ok(Math.abs(wide(true) / wide(false) - 0.6) < 0.02);
});
