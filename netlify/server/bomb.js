// The rules of one round of the bomb mode: who holds a bomb, handing over, throwing, the bang, stars, boxes, the computer players. No sockets,
// timers or page here, so the room server and src/bomb/solo.js run the same code. Every time is in ms after people can move.
import { RULES, LEVELS, levelOf, bombsFor, shape, FRONT, THROW, STARS, ITEMS, BOXES, BODY, BF, BOT_ID } from '../../shared/bomb/config.js';
import { TOYS } from '../../shared/bomb/cast.js';
import { getYard } from '../../shared/bomb/map.js';
import { newRunner, stepRunner, spring, push, floorOf, isFree, sees, rayHit } from '../../shared/bomb/sim.js';
import { createBot } from '../../shared/bomb/bots.js';

const SEEN = 420;       // a tap counts when the two were near on the holder's own screen, at most this long ago
const LATE = 160;       // a tap from before the lock may arrive this much later
const FAST = BODY.slideTop * 1.15, NAMES = ['حمودي', 'زهراء', 'كرار', 'نور', 'سجاد', 'مريم', 'علاوي', 'رسل'];
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e4, r2 = v => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), norm = a => Math.atan2(Math.sin(a), Math.cos(a));

export class BombMatch {
  // send(event, onlyId): everyone, or one player when onlyId is given. fill: computer players make it at least this many people.
  constructor({ yard = 'garage', level = 1, fill = 0, send = () => {}, random = Math.random } = {}) {
    this.kind = 'bomb'; this.level = levelOf(level).id; this.rules = levelOf(level); this.yard = getYard(yard, this.rules.layout); this.fill = fill; this.send = send; this.random = random;
    this.players = new Map(); this.bombs = []; this.stars = []; this.boxes = []; this.clouds = []; this.over = false; this.now = -RULES.countdownMs; this.was = this.now; this.boomAt = RULES.countMs + RULES.fuseMs; this.fallen = 0; this.serial = 0;
    for (let i = 0; i < STARS.alive; i++) this.lay('stars', false); for (let i = 0; i < BOXES.alive; i++) this.lay('boxes', false);
  }
  get endAt() { return this.boomAt; }
  shape(t = this.now) { return shape(this.boomAt - t, this.yard.r); }
  pick(l) { return l[Math.floor(this.random() * l.length) % l.length]; }
  // ---- people
  get people() { let n = 0; for (const p of this.players.values()) if (!p.bot) n++; return n; }
  addAll(list) { for (const p of list) this.put(p); while (this.players.size < Math.min(this.fill, 6)) this.addBot(); }
  addBot(who = null) { // who: { id, name, color, char }, or anybody
    if (who) return this.put({ id: who.id, name: who.name, color: who.color, char: who.char, look: null, brain: createBot(who.id, this.yard, this.rules.skill, (this.random() * 1e9) | 0) });
    let id = BOT_ID; while (this.players.has(id)) id++; const all = [...this.players.values()], colors = [0, 1, 2, 3, 4, 5].filter(c => !all.some(p => p.color === c)), chars = TOYS.map(c => c.id).filter(c => !all.some(p => p.char === c)), names = NAMES.filter(n => !all.some(p => p.name === n));
    return this.put({ id, name: this.pick(names), color: colors[0] ?? id % 6, char: chars.length ? this.pick(chars) : id % TOYS.length, brain: createBot(id, this.yard, this.rules.skill, (this.random() * 1e9) | 0) });
  }
  join(o) { // a friend who comes late plays when the bomb is not out yet, or watches till the next round
    if (!this.lit && this.players.size >= Math.max(this.fill, 2)) { const bot = [...this.players.values()].findLast(p => p.bot); if (bot) this.remove(bot.id); } // a computer player gives them its place
    const p = this.put(o); if (this.lit) p.watch = p.out = true; this.send({ k: 'spawn', ...this.state(p) }); return p;
  }
  put({ id, name = '', color = 0, char: other = 0, bchar: char = other, look = null, brain = null }) { // bchar: who a friend in a room is in this mode
    let s = null, best = -1; for (const o of this.yard.spawns) { let d = 50; for (const q of this.players.values()) d = Math.min(d, Math.hypot(q.x - o.x, q.z - o.z)); d += this.random() * 3; if (d > best) { best = d; s = o; } }
    const p = { id, name, color, char, look, bot: !!brain, brain, spawn: { x: s.x, y: s.y, z: s.z, yaw: s.yaw }, x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: 0, flags: 0, t: -1e9, slack: 1.5, airAt: 0, fixAt: -1e9, hold: this.now, online: true, offAt: 0, out: false, watch: false, stunTill: -1e9, stars: 0, passes: 0, held: 0, item: 0, spot: { x: s.x, y: s.y, z: s.z }, hist: [[this.now, s.x, s.y, s.z]], w: brain ? newRunner(s) : null };
    this.players.set(id, p); return p;
  }
  remove(id) { const p = this.players.get(id); if (!p) return; this.players.delete(id); this.send({ k: 'gone', id }); for (const b of [...this.bombs]) if (b.id === id) this.rehome(b, 'left'); if (this.lit && !this.two) this.finish([]); }
  get two() { let n = 0; for (const p of this.players.values()) if (this.playing(p)) n++; return n > 1; } // one alone has nobody to hand it to
  online(id, on) { const p = this.players.get(id); if (!p || p.online === on) return; p.online = on; if (!on) p.offAt = this.now; else { p.t = -1e9; p.hold = this.now; } }
  playing(p) { return !p.watch && !p.out; }
  bombOf(id) { return this.bombs.find(b => b.id === id) || null; }
  // ---- the bombs
  light() { // the count is over: a bomb in somebody's hand
    this.lit = true; if (!this.two) return this.finish([]);
    const all = [...this.players.values()].filter(p => this.playing(p) && p.online), n = Math.min(bombsFor(this.level, all.length), Math.max(1, all.length - 1));
    for (let i = 0; i < n && all.length; i++) { const p = all.splice(Math.floor(this.random() * all.length) % all.length, 1)[0]; this.bombs.push({ n: i, id: p.id, from: -1, guardTill: 0, fly: null, restTill: 0 }); this.send({ k: 'bomb', n: i, id: p.id, boomAt: this.boomAt }); }
  }
  // The holder went away: somebody else has it now, with some time left to do something about it
  rehome(b, why) {
    if (this.over) return; const l = [...this.players.values()].filter(p => p.id !== b.id && this.playing(p) && p.online && !this.bombOf(p.id)); if (!l.length) { this.bombs = this.bombs.filter(q => q !== b); if (!this.bombs.length) this.finish([]); return; }
    const p = this.pick(l), was = b.id; b.fly = null; b.from = -1; this.give(b, p); const at = Math.max(this.boomAt, this.now + RULES.leastMs); this.boomAt = at; this.send({ k: 'pass', n: b.n, from: was, to: p.id, at: Math.round(this.now), stun: RULES.stunMs, why, boomAt: at });
  }
  give(b, p) { b.id = p.id; b.since = this.now; b.guardTill = this.now + RULES.guardMs; p.stunTill = this.now + RULES.stunMs; }
  get locked() { return this.now > this.boomAt - RULES.lockMs; }
  hand(p, q, how) { const b = this.bombOf(p.id), from = p.id; b.from = from; b.fly = null; this.give(b, q); p.passes++; this.send({ k: 'pass', n: b.n, from, to: q.id, at: Math.round(this.now), stun: RULES.stunMs, how }); }
  hidden(q) { return this.clouds.some(c => this.now < c.till && Math.hypot(q.x - c.x, q.z - c.z) < c.r && Math.abs(q.y - c.y) < 3); }
  // May p give the bomb to q now? slack: metres and ms that a connection may cost
  can(p, q, slack = 0, back = 0) {
    const b = this.bombOf(p.id); if (!b || b.fly || !q || q === p || !this.playing(q) || !q.online || this.bombOf(q.id) || this.now < p.stunTill - 60 || (q.id === b.from && this.now < b.guardTill)) return false;
    let near = false; const sh = this.shape(); const last = q.hist[q.hist.length - 1]; /* where they are now, however old: a friend on a slow line is heard of seldom */ for (const h of q.hist) if ((h === last || h[0] >= this.now - back - 60) && Math.abs(h[2] - p.y) < RULES.high + slack * 0.6 && Math.hypot(h[1] - p.x, h[3] - p.z) < RULES.reach + slack) { near = true; break; }
    return near && (sees(this.yard, p.x, p.y + 1.2, p.z, q.x, q.y + 1.1, q.z, sh) || sees(this.yard, p.x, p.y + (p.flags & BF.SLIDE ? 0.5 : 1.6), p.z, q.x, q.y + (q.flags & BF.SLIDE ? 0.4 : 1.5), q.z, sh));
  }
  throwBomb(p, yaw, pitch) {
    const b = this.bombOf(p.id), t = this.now; if (!b || b.fly || t < this.boomAt - RULES.throwMs || this.locked || t < b.restTill || t < p.stunTill) return; const a = clamp(pitch + THROW.up, -1.2, 1.3), c = Math.cos(a);
    b.fly = { x: p.x, y: p.y + THROW.eye, z: p.z, vx: -Math.sin(yaw) * c * THROW.speed, vy: Math.sin(a) * THROW.speed, vz: -Math.cos(yaw) * c * THROW.speed, at: t, back: 0 };
    const f = b.fly; this.send({ k: 'throw', n: b.n, id: p.id, x: r2(f.x), y: r2(f.y), z: r2(f.z), vx: r2(f.vx), vy: r2(f.vy), vz: r2(f.vz), at: Math.round(t) });
  }
  flyBombs(dt) {
    for (const b of this.bombs) {
      const f = b.fly; if (!f) continue; if (f.back) { if (this.now >= f.back) { b.fly = null; b.restTill = this.now + THROW.restMs; } continue; }
      const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; let miss = false, got = null;
      for (let k = 0; k < n && !miss && !got; k++) {
        const x = f.x + f.vx * h, y = f.y + f.vy * h, z = f.z + f.vz * h, l = Math.hypot(x - f.x, y - f.y, z - f.z); f.vy -= THROW.gravity * h; if (rayHit(this.yard, f.x, f.y, f.z, (x - f.x) / l, (y - f.y) / l, (z - f.z) / l, l, this.shape())) miss = true; f.x = x; f.y = y; f.z = z;
        for (const q of this.players.values()) if (q.id !== b.id && this.playing(q) && q.online && !this.bombOf(q.id) && !(q.id === b.from && this.now < b.guardTill) && Math.hypot(q.x - x, q.z - z) < THROW.hit && y > q.y - 0.2 && y < q.y + (q.flags & BF.SLIDE ? BODY.low : BODY.height) + 0.25) { got = q; break; }
      }
      if (got && !this.locked) { this.hand(this.players.get(b.id), got, 'throw'); continue; }
      if (miss || got || this.now - f.at > THROW.life * 1000 || this.locked) { f.back = this.now + THROW.backMs; this.send({ k: 'back', n: b.n, id: b.id, x: r2(f.x), y: r2(f.y), z: r2(f.z), at: Math.round(this.now), ms: THROW.backMs }); }
    }
  }
  bang() {
    const lost = []; for (const b of this.bombs) { const p = this.players.get(b.id); if (!p) continue; lost.push(p.id); p.out = true; const away = []; for (const q of this.players.values()) if (q !== p && this.playing(q)) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 6 && Math.abs(q.y - p.y) < 4) { const f = 9 * (1 - d / 7), u = d > 0.1 ? 1 / d : 0; away.push([q.id, r2(dx * u * f), 5, r2(dz * u * f)]); } } for (const [id, x, y, z] of away) { const q = this.players.get(id); if (q?.w) push(q.w, x, y, z); if (q) q.slack += 3; } this.send({ k: 'boom', n: b.n, id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), push: away }); }
    this.finish(lost);
  }
  finish(lost) { if (this.over) return; this.over = true; this.lost = lost; this.send({ k: 'over', lost, at: Math.round(this.now) }); }
  whistle() { this.finish([]); } // the host stops it: nobody lost
  // ---- stars and boxes
  lay(kind, say = true) {
    const spots = this.yard[kind], live = this[kind], sh = this.shape(this.now + 4000), ok = spots.map((s, i) => i).filter(i => !live.some(s => s.i === i) && !(sh && (spots[i].wave && spots[i].wave <= sh.fallen || Math.hypot(spots[i].x, spots[i].z) > sh.r - 0.8))); if (!ok.length) return;
    let i = this.pick(ok); if (kind === 'stars') { const far = j => { let d = 99; for (const s of live) d = Math.min(d, Math.hypot(spots[j].x - spots[s.i].x, spots[j].z - spots[s.i].z)); return d; }; const k = this.pick(ok); if (far(k) > far(i)) i = k; }
    const o = { i, at: this.now, item: kind === 'boxes' ? this.pick(ITEMS).id : 0 }; live.push(o); if (say) this.send({ k: kind === 'stars' ? 'star' : 'box', i });
  }
  pickups(p) {
    if (!this.playing(p) || this.now < 0) return; const holds = this.bombOf(p.id);
    for (const [kind, reach] of [['stars', STARS.reach], ['boxes', BOXES.reach]]) for (const o of this[kind]) { const s = this.yard[kind][o.i]; if (Math.hypot(s.x - p.x, s.z - p.z) > reach || Math.abs(s.y - p.y) > 1.3 || (kind === 'stars' ? holds : p.item)) continue; this[kind] = this[kind].filter(q => q !== o); this.later(kind, kind === 'stars' ? STARS.backMs : BOXES.backMs); if (kind === 'stars') { p.stars++; this.send({ k: 'gotStar', i: o.i, id: p.id, stars: p.stars }); } else { p.item = o.item; this.send({ k: 'gotBox', i: o.i, id: p.id, item: o.item }); } break; }
  }
  later(kind, ms) { (this.due ||= []).push([this.now + ms, kind]); }
  use(p) {
    const I = ITEMS.find(i => i.id === p.item); if (!I || !this.playing(p) || this.now < p.stunTill || this.now < 0) return; p.item = 0; const e = { k: 'use', id: p.id, item: I.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), at: Math.round(this.now) };
    if (I.key === 'push') { e.push = []; for (const q of this.players.values()) if (q !== p && this.playing(q)) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > I.radius || Math.abs(q.y - p.y) > 2.5 || !sees(this.yard, p.x, p.y + 1, p.z, q.x, q.y + 1, q.z, this.shape())) continue; const u = d > 0.1 ? 1 / d : 0, f = I.push * (1 - d / I.radius * 0.4); e.push.push([q.id, r2(dx * u * f), I.lift, r2(dz * u * f)]); q.slack += 4; if (q.w) push(q.w, dx * u * f, I.lift, dz * u * f); } }
    else if (I.key === 'spring') { p.slack += 1; p.airAt = 0; if (p.w) spring(p.w, I.jump); } else if (I.key === 'smoke') { e.till = Math.round(this.now + I.ms); this.clouds.push({ x: p.x, y: p.y, z: p.z, r: I.radius, till: e.till }); }
    this.send(e);
  }
  // ---- walking. u: { x, y, z, h, v, flags, t }. Returns a place to go back to when the step is not possible.
  move(id, u) {
    const p = this.players.get(id), t = this.now; if (!p || p.bot || p.watch) return null; const at = Math.min(u.t, t + 250); if (!(at > p.t) || at < 0 || !num(u.x) || !num(u.y) || !num(u.z)) return null;
    if (p.out) return null; if (p.home && t - p.fixAt < 3000 && Math.hypot(u.x - p.x, u.z - p.z) > 1.2 && Math.hypot(u.x - p.home.x, u.y - p.home.y, u.z - p.home.z) < 1.2) { Object.assign(p, p.home); p.home = null; } /* on a slow line they went on for a while before they heard of the correction: that is them, back there */ const dt = Math.min(1200, p.t < 0 ? 100 : at - p.t) / 1000, d = Math.hypot(u.x - p.x, u.z - p.z), allow = p.slack + dt * FAST;
    if (p.hold !== null) { if (at < p.fixAt) return null; /* sent before they could know of the correction */ if (d > 3 + FAST * Math.max(0, t - p.hold) / 1000) return t - p.hold > 700 ? this.fix(p) : null; p.hold = null; }
    const up = !!(u.flags & BF.CLIMB), leg = Math.min(0.5, 0.12 + Math.max(0, p.y - u.y) / 2); // who falls fast past an edge, or climbs in a corner, touches it for a moment
    const sh = this.shape(), lim = (sh ? sh.r + 1.5 : this.yard.r) + 0.05; if (d > allow || u.y - p.y > 1.6 + dt * 15 || u.y < -0.5 || Math.hypot(u.x, u.z) > lim || !isFree(this.yard, u.x, u.y + leg, u.z, up ? 0.3 : BODY.low - 0.08 - leg, sh, up ? BODY.radius * 0.1 : undefined)) return this.fix(p);
    const stands = u.y - floorOf(this.yard, u.x, u.z, u.y, sh) < 0.35 || !!(u.flags & BF.CLIMB); if (stands || u.y < p.y - 0.2) p.airAt = 0; else p.airAt ||= t || 1; if (p.airAt && t - p.airAt > 2600) return this.fix(p); // nobody hangs in the air
    p.slack = clamp(allow - d, 0, 2.5); p.yaw = u.h || 0; p.pitch = u.v || 0; p.flags = u.flags & 15; p.t = at; this.went(p, u.x, u.y, u.z); return null;
  }
  went(p, x, y, z) { p.x = x; p.y = y; p.z = z; const t = this.now; p.hist.push([t, x, y, z]); while (p.hist.length > 2 && p.hist[1][0] < t - SEEN - 100) p.hist.shift(); this.pickups(p); }
  fix(p) { const t = this.now; p.hold = t; if (t - p.fixAt < 250) return null; p.fixAt = t; p.slack = 1.5; p.fixes = (p.fixes || 0) + 1; p.home = { x: p.x, y: p.y, z: p.z }; return { x: p.x, y: p.y, z: p.z, h: p.yaw }; }
  // ---- what a client asks for: { k: 'pass', to, at } (a tap on somebody near, at: the race time of the tap), { k: 'throw', yaw, pitch }, { k: 'use' }. Anything odd is ignored.
  ask(id, m) {
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object' || this.over || !this.playing(p)) return; if (m.k === 'use') return this.use(p); if (!this.lit) return;
    if (m.k === 'pass') { const q = this.players.get(m.to), late = Number.isFinite(m.at) && m.at <= this.boomAt - RULES.lockMs && this.now - m.at < LATE + 250 && this.now < this.boomAt; if (this.locked && !late) return this.no(p); if (q && this.can(p, q, 1.1, SEEN)) this.hand(p, q, 'tap'); else this.no(p); return; }
    if (m.k === 'throw' && num(m.yaw) && num(m.pitch)) this.throwBomb(p, m.yaw, m.pitch);
  }
  no(p) { this.send({ k: 'no', id: p.id }, p.id); } // too far, hidden or too late: the page takes its guess back
  // ---- time
  tick(t) { // a busy server or a weak phone looks seldom: in small steps, or the computer players are half blind and nobody hands the bomb over
    const gap = Math.min(250, t - this.was), n = Math.ceil(gap / 70); if (n > 1) this.was = t - gap; for (let k = n - 1; k > 0; k--) this.step(t - gap * k / n); this.step(t);
  }
  step(t) {
    const dt = clamp((t - this.was) / 1000, 0, 0.25); this.now = t; this.was = t; if (t >= RULES.countMs && !this.lit && !this.over) this.light();
    if (this.due) { const now = this.due.filter(d => d[0] <= t); if (now.length) { this.due = this.due.filter(d => d[0] > t); if (!this.over) for (const [, kind] of now) this.lay(kind); } }
    const sh = this.shape(); if (sh && sh.fallen > this.fallen) { this.fallen = sh.fallen; this.send({ k: 'fall', wave: sh.fallen }); for (const kind of ['stars', 'boxes']) for (const o of [...this[kind]]) if (this.yard[kind][o.i].wave && this.yard[kind][o.i].wave <= sh.fallen) { this[kind] = this[kind].filter(q => q !== o); this.send({ k: kind === 'stars' ? 'starGone' : 'boxGone', i: o.i }); this.later(kind, 100); } }
    this.clouds = this.clouds.filter(c => t < c.till); if (t >= 0) this.thinkAll(dt, sh);
    for (const b of this.bombs) { const p = this.players.get(b.id); if (p) { if (!this.over) p.held += dt; if (!p.online && !this.over && t - p.offAt > RULES.awayMs) this.rehome(b, 'away'); } }
    if (!this.over && this.lit) { this.flyBombs(dt); if (t >= this.boomAt) this.bang(); }
  }
  thinkAll(dt, sh) {
    if (dt <= 0) return; for (const p of this.players.values()) if (p.bot && !p.out) {
      const w = p.w, b = this.bombOf(p.id), o = p.brain.think(this.view(p, b, sh), dt) || {}, haste = b ? this.rules.haste : 1; stepRunner(w, this.over ? { yaw: w.yaw } : { ...o, haste, still: this.now < p.stunTill }, dt, this.yard, sh);
      p.yaw = w.yaw; p.pitch = w.pitch; p.flags = w.flags & 15; this.went(p, w.x, w.y, w.z); if (this.over || !this.lit) { if (o.use && !this.over) this.use(p); continue; }
      if (o.pass !== undefined && b && !this.locked) { const q = this.players.get(o.pass); if (this.can(p, q)) this.hand(p, q, 'tap'); } else if (o.throw && b) this.throwBomb(p, o.throw.yaw, o.throw.pitch); if (o.use) this.use(p);
    }
  }
  // What a computer player knows. Somebody inside smoke is not in `others`.
  view(p, b, sh) {
    return { t: this.now, left: this.boomAt - this.now, me: p.w, id: p.id, bomb: b, guard: b && this.now < b.guardTill ? b.from : -1, stunned: this.now < p.stunTill, item: p.item, shape: sh, canThrow: !!b && !b.fly && this.now > this.boomAt - RULES.throwMs && !this.locked && this.now > b.restTill,
      others: [...this.players.values()].filter(q => q !== p && this.playing(q) && !this.hidden(q)).map(q => ({ id: q.id, x: q.x, y: q.y, z: q.z, holds: !!this.bombOf(q.id), vx: q.w ? q.w.vx : speed(q, 1), vz: q.w ? q.w.vz : speed(q, 3) })), stars: this.stars.map(s => this.yard.stars[s.i]), boxes: this.boxes.map(s => this.yard.boxes[s.i]) };
  }
  // ---- for the packets and the screens
  flagsOf(p) { return p.flags | (this.bombOf(p.id) ? BF.HOLD : 0) | (this.now < p.stunTill ? BF.STUN : 0) | (p.out ? BF.OUT : 0); }
  cars() { return [...this.players.values()].filter(p => !p.watch).map(p => ({ id: p.id, bot: p.bot, pos: 1, steer: 0, item: (this.bombOf(p.id)?.n ?? -1) + 1, t: Math.round(p.bot ? this.now : Math.max(0, p.t)), x: p.x, y: p.y, z: p.z, h: p.yaw, v: p.pitch, flags: this.flagsOf(p), prog: p.stars })); }
  state(p) { return { id: p.id, name: p.name, color: p.color, char: p.char, look: p.look, bot: p.bot, out: p.out, watch: p.watch, stars: p.stars, passes: p.passes, item: p.item, spawn: p.spawn }; }
  info() { return { yard: this.yard.id, level: this.level, boomAt: this.boomAt, over: this.over, lost: this.lost || null, bombs: this.bombs.map(b => ({ n: b.n, id: b.id, guard: this.now < b.guardTill ? b.from : -1, guardTill: Math.round(b.guardTill) })), stars: this.stars.map(s => s.i), boxes: this.boxes.map(s => s.i), clouds: this.clouds, states: [...this.players.values()].map(p => this.state(p)) }; }
  mine(id) { const p = this.players.get(id); return p ? { x: p.x, y: p.y, z: p.z, h: p.yaw, item: p.item, watch: p.watch, out: p.out } : null; }
  // Everybody whose hand was empty wins and shares the first place. away: the line was gone at the end, neither won nor lost.
  results() {
    const l = [...this.players.values()].filter(p => !p.watch).map(p => { const lost = !!this.lost?.includes(p.id), away = !p.online && !lost; return { id: p.id, name: p.name, color: p.color, char: p.char, look: p.look, bot: p.bot, win: !lost && !away && !!this.lost?.length, lost, away, stars: p.stars, passes: p.passes, held: Math.round(p.held * 10) / 10 }; });
    const first = l.filter(p => !p.lost).length; for (const p of l) p.pos = p.lost ? first + 1 : 1; return l.sort((a, b) => a.pos - b.pos || a.away - b.away || b.stars - a.stars || a.held - b.held || a.id - b.id);
  }
}
const speed = (p, k) => { const a = p.hist[p.hist.length - 1], b = p.hist[Math.max(0, p.hist.length - 4)], d = a[0] - b[0]; return d > 0 ? (a[k] - b[k]) / d * 1000 : 0; };
export { LEVELS, norm, FRONT };
