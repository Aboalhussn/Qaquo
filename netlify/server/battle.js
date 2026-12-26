// The rules of one war match: lives, hits, score, crates, coming back. No sockets, timers or page here, so the
// room server and src/battle/solo.js run the same code. Every time is in ms after the green light.
import { RULES, TEAMS, BODY, SLIDE, WEAPONS, BALLOON, CRATES, SHOP, priceOf, CHARACTERS, WF, shotSpec } from '../../shared/battle/config.js';
import { getArena } from '../../shared/battle/arenas.js';
import { rayHit, standAt, sees, floorY, aimDirs, stepShot, damageAt } from '../../shared/battle/sim.js';

const LAG = 300;                 // what a normal connection may add between the shooter's screen and here
const SEEN = 750;                // a target may be hit where it stood this long ago: lag plus the smoothing on the shooter's screen
const RUN = BODY.sprint * 1.12, GLIDE = SLIDE.top * 1.06; // m/s on foot, and while sliding
// A slide on the server: SLOP = what packets every 50 ms hide of its start, STILL = a frame moves the player's own world this far at the most (src/app/stage.js), so a phone
// that stutters slides longer by the clock. GRACE = ms of trust for what cannot be explained like that; it is used up and grows back slowly, so it helps a bad line and no cheat.
const SLOP = 150, STILL = 100, STALL = 600 /* also: unheard of this long, nobody goes on sliding */, GRACE = 1200, GROW = 0.04;
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e5;
const r2 = v => Math.round(v * 100) / 100, r5 = v => Math.round(v * 1e5) / 1e5;
const segDist = (p, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz;
  const u = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / l)) : 0;
  return Math.hypot(a.x + dx * u - p.x, a.y + dy * u - p.y, a.z + dz * u - p.z);
};

export class Battle {
  // send(event, onlyId): everyone, or one player when onlyId is given
  constructor({ mode = 'ffa', arena = 'city', minutes = RULES.defaultMinutes, send = () => {}, random = Math.random }) {
    this.mode = mode; this.teams = mode === 'teams'; this.arena = getArena(arena); this.minutes = minutes; this.endAt = minutes * 60000;
    this.send = send; this.random = random; this.players = new Map(); this.shots = new Map(); this.total = TEAMS.map(() => 0);
    this.taken = new Map(); this.crateOf = new Map(this.arena.crates.map(c => [c.id, c])); this.over = false; this.now = -RULES.countdownMs; this.left = null; this.bareAt = 0;
  }
  // ---- people
  addAll(list) { // a new match: one after the other, each as far from the enemies (or as near to the team) as possible
    const t = this.now; this.now = 0; for (const p of list) this.put(p); this.now = t;
  }
  join(o) { const p = this.put(o); this.send({ k: 'spawn', id: p.id, ...p.spawn, team: p.team, char: p.char }); this.score(); return p; } // a friend who arrives in the middle
  put({ id, team = 0, char = 0, name = '', color = 0 }) {
    const p = { id, name, color, team: this.teams ? team : -1, char, score: 0, outs: 0, online: true, money: SHOP.start, own: [], bills: [], ready: false, balloons: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    this.place(p); this.players.set(id, p); this.bareAt = 0; return p;
  }
  remove(id) { const p = this.players.get(id); if (!p) return; this.players.delete(id); for (const [k, s] of this.shots) if (s.from === id) this.shots.delete(k); this.score(); }
  online(id, on) { const p = this.players.get(id); if (!p || p.online === on) return; p.online = on; if (!on) p.offAt = this.now; else { p.safeTill = Math.max(p.safeTill, this.now + RULES.safeMs); p.t = -1e9; p.low = 0; p.hold = Math.max(p.offAt, this.now - 2500); } } // it may have walked on meanwhile
  enemy(a, b) { return a.id !== b.id && (!this.teams || a.team !== b.team); }
  // Far from enemies, not on top of anyone, at the start near the own team; on the maps of their own also out of sight
  pickSpawn(p) {
    let best = null, top = -Infinity;
    for (const s of this.arena.spawns) {
      let far = 60, mate = 0, seen = 0;
      for (const q of this.players.values()) {
        if (q === p || q.out) continue; const d = Math.hypot(q.x - s.x, q.z - s.z);
        if (this.enemy(p, q)) far = Math.min(far, d); else mate = Math.max(mate, d); if (this.arena.own && this.enemy(p, q) && sees(this.arena, q.x, q.y + 1.55, q.z, s.x, s.y + 1.2, s.z)) seen = 22; if (d < 2) far -= 40;
      }
      if (this.arena.own && far < 21) seen += (21 - far) * 3; // out of sight is no help right beside somebody
      const v = far - seen - mate * 0.15 + this.random() * 2; if (v > top) { top = v; best = s; }
    }
    return best;
  }
  place(p) {
    const s = this.pickSpawn(p), t = this.now; p.spawn = { x: s.x, y: s.y, z: s.z, yaw: s.yaw };
    Object.assign(p, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: 0, hp: RULES.hp, out: false, back: 0, item: 0, flags: 0, t: t - 1, hold: t, fixAt: -1e9, slack: 1.5, knock: 0, kick: 0, knockAt: -1e9, airAt: 0, solid: { x: s.x, y: s.y, z: s.z },
      hurtAt: -1e9, healAt: 0, slowTill: 0, safeTill: t + RULES.safeMs, arms: { 0: { clip: WEAPONS[0].clip, spare: Infinity, next: -1e9, reload: 0 }, ...Object.fromEntries(p.own.map(w => [w, this.full(w)])) }, balloonAt: -1e9, armsAt: -1e9, hist: [[t, s.x, s.y, s.z, 0]], low: 0, lowFree: -1e9, lowStall: 0, lowPaid: 0, lowPath: 0, lowY: 0, grace: GRACE, graceAt: t });
  }
  full(w) { return { clip: WEAPONS[w].clip, spare: WEAPONS[w].clip * SHOP.extraClips, next: -1e9, reload: 0 }; }
  isSafe(p) { return !p.online || this.now < p.safeTill; }
  flags(p) { return (p.flags & ~(WF.OUT | WF.SAFE)) | (p.out ? WF.OUT : 0) | (this.isSafe(p) ? WF.SAFE : 0); }
  // ---- walking. u: { x, y, z, h, v, item, flags, t }. Returns a place to go back to when the step is not possible.
  move(id, u) {
    const p = this.players.get(id), t = this.now; if (!p || this.over) return null;
    let at = Math.min(u.t, t + 250); if (!(at > p.t) || at < 0 || !num(u.x) || !num(u.y) || !num(u.z)) return null;
    if (p.out) return null;
    const d = Math.hypot(u.x - p.x, u.z - p.z), up = u.y - p.y, slid = p.low, gap = at - p.t; if (slid && !(u.flags & WF.SLIDE)) this.lowOver(p, at); // also when the step itself is not taken: the rest has begun
    if (p.hold !== null) { // just placed by the server: packets from the old place may still be on their way
      if (d > 2 + RUN * Math.max(0, t - p.hold) / 1000 || Math.abs(up) > 4) return t - p.hold > 700 ? this.fix(p) : null;
      p.hold = null; p.t = Math.max(p.t, at - 100);
    }
    let flags = u.flags & 255; if (flags & WF.SLIDE && !this.lowNow(p, at, gap, slid)) flags &= ~WF.SLIDE; if (p.low && p.low !== slid) { p.lowPath = 0; p.lowY = p.y; }
    const dt = Math.min(1500, at - p.t) / 1000, allow = p.slack + dt * ((slid || p.low) && this.runsOn(p, u, d) ? GLIDE + p.kick : RUN); if (t - p.knockAt > 2500) p.knock = 0; if (p.kick && t - p.knockAt > 4000) p.kick = 0; // a blast carries somebody who slides much further than the feet would let it
    if (d > allow + p.knock || up > dt * 11 + 1.2 + p.knock) return this.fix(p);
    const a = this.arena; if (Math.hypot(u.x - a.x, u.z - a.z) > a.r + 1.5 || u.y < floorY(a, u.x, u.z) - 1.5) return this.fix(p);
    if (d > 0.05 && d < 2) { const h = rayHit(a, p.x, p.y + 1, p.z, (u.x - p.x) / d, 0, (u.z - p.z) / d, d); if (h && Math.abs(h.ny) < 0.3 && Math.abs(up) < 0.6) return this.fix(p); } // through a wall
    const f = standAt(a, u.x, u.z, u.y), h = f === null ? u.y - floorY(a, u.x, u.z) < 0.4 : u.y - f < 0.4; // nobody hangs in the air
    if (h || u.y < p.y - 0.25 || !p.airAt) { p.airAt = h ? 0 : p.airAt && u.y >= p.y - 0.25 ? p.airAt : t || 1; if (h) { p.solid.x = u.x; p.solid.y = u.y; p.solid.z = u.z; } }
    else if (t - p.airAt > (t - p.knockAt < 4000 ? 3500 : 1800)) { p.x = p.solid.x; p.y = p.solid.y; p.z = p.solid.z; p.airAt = 0; return this.fix(p); }
    if (d > allow) p.knock -= d - allow; p.slack = Math.max(0, Math.min(2.5, allow - d));
    p.x = u.x; p.y = u.y; p.z = u.z; p.yaw = u.h || 0; p.pitch = u.v || 0; p.t = at; p.flags = flags; p.lowPath += d; p.item = p.arms[u.item] || (u.item === BALLOON.id && p.balloons) ? u.item : 0;
    p.hist.push([t, p.x, p.y, p.z, p.flags & WF.SLIDE]); while (p.hist.length > 2 && p.hist[1][0] < t - SEEN) p.hist.shift();
    return null;
  }
  // Somebody says they slide: only as long and as often as the rules let anybody, so nobody stays small. gap = ms since the packet before this one.
  lowNow(p, at, gap, was) {
    if (was && gap > SLIDE.rest * 1000 - STILL * 2) { p.low = 0; p.lowFree = at + 400; } // so long unheard of: the old slide is over, this is another one or the end of a pause
    if (!p.low) { if (at < p.lowFree && !this.trust(p, at, p.lowFree - at)) return false; p.low = at || 1; p.lowStall = p.lowPaid = 0; return true; }
    p.lowStall = Math.min(STALL, p.lowStall + Math.max(0, gap - STILL)); const over = at - p.low - SLIDE.max * 1000 - SLOP - p.lowStall - p.lowPaid; if (over <= 0) return true;
    if (this.trust(p, at, over)) { p.lowPaid += over; return true; } this.lowOver(p, at); p.lowFree = at + SLIDE.rest * 1000; return false;
  }
  lowOver(p, at) { p.low = 0; p.lowFree = Math.max(p.lowFree, at + SLIDE.rest * 1000 - SLOP); }
  trust(p, at, ms) { p.grace = Math.min(GRACE, p.grace + Math.max(0, at - p.graceAt) * GROW); p.graceAt = at; if (p.grace < ms) return false; p.grace -= ms; return true; }
  // May this slide still be faster than feet? The ground takes its speed on every metre and only a way down gives some back: v2 = speed2 - 2 drag way + 2 pull drop.
  runsOn(p, u, d) { return p.kick > 0 || (p.lowPath + d - 2) * 2 * SLIDE.drag < SLIDE.speed ** 2 + Math.max(0, p.lowY - u.y) * BODY.gravity * 1.1; }
  fix(p) { const t = this.now; p.hold = t; if (t - p.fixAt < 250) return null; p.fixAt = t; p.slack = 1; p.fixes = (p.fixes || 0) + 1; return { x: p.x, y: p.y, z: p.z, h: p.yaw }; }
  // ---- what a client asks for. Anything odd is ignored.
  ask(id, m) {
    const p = this.players.get(id); if (!p || this.over || this.now >= this.endAt || !m || typeof m !== 'object') return;
    if (m.k === 'buy') return this.buy(p, m); if (m.k === 'undo') return this.undo(p); if (m.k === 'ready') { p.ready = true; return; } if (this.now < 0) return;
    if (m.k === 'shoot') return this.shoot(p, m); if (m.k === 'hit') return this.hit(p, m); if (m.k === 'crate') return this.crate(p, m); if (m.k === 'reload') return this.reload(p, m);
  }
  arms(p) { return { arms: Object.entries(p.arms).map(([w, a]) => [Number(w), a.clip, a.spare === Infinity ? -1 : a.spare]), balloons: p.balloons, money: p.money, own: [...p.own] }; }
  // ---- the shop. Money and what somebody owns are only ever changed here; the answer says what it is now, also after a no.
  wallet(p, o = {}) { this.send({ k: 'wallet', id: p.id, ...this.arms(p), ...o }, p.id); }
  buy(p, m) {
    const w = m.w, cost = Number.isInteger(w) ? priceOf(w) : null, nade = w === BALLOON.id; if (cost === null) return;
    if (p.money < cost || (nade ? p.balloons >= BALLOON.carry : p.own.includes(w))) return this.wallet(p);
    p.money -= cost; if (nade) p.balloons++; else { p.own.push(w); if (!p.out) p.arms[w] = this.full(w); } if (this.now < 0) p.bills.push(w); this.wallet(p, { bought: w });
  }
  undo(p) { // before the match only: the last thing goes back, all of its money too
    if (this.now >= 0 || !p.bills.length) return this.wallet(p); const w = p.bills.pop(); p.money += priceOf(w); if (w === BALLOON.id) p.balloons--; else { p.own = p.own.filter(o => o !== w); delete p.arms[w]; } this.wallet(p, { back: w });
  }
  allReady() { const l = [...this.players.values()].filter(p => p.online); return l.length > 0 && l.every(p => p.ready); }
  refuse(p) { if (this.now - p.armsAt < 500) return; p.armsAt = this.now; this.send({ k: 'arms', id: p.id, ...this.arms(p) }, p.id); } // the client believed it could shoot: tell it what it has
  load(w, a) { const n = Math.min(WEAPONS[w].clip - a.clip, a.spare); a.clip += n; a.spare -= n; a.reload = 0; }
  startReload(w, a) { if (!a.reload && a.clip < WEAPONS[w].clip && a.spare > 0) a.reload = this.now + WEAPONS[w].reload; }
  reload(p, m) { const w = Number.isInteger(m.w) ? m.w : p.item, a = Object.hasOwn(p.arms, w) ? p.arms[w] : null; if (a && !p.out) this.startReload(w, a); }
  // Is this place beside the player, now or a moment ago, with no wall between?
  beside(p, m) {
    if (!p.hist.some(h => Math.hypot(h[1] - m.x, h[3] - m.z) < 1.7 && m.y > h[2] - 0.5 && m.y < h[2] + 2.8)) return false;
    const ey = p.y + BODY.eye, dx = m.x - p.x, dy = m.y - ey, dz = m.z - p.z, d = Math.hypot(dx, dy, dz); if (d < 0.3) return true;
    const h = rayHit(this.arena, p.x, ey, p.z, dx / d, dy / d, dz / d, d); return !h || h.t > d - 0.5;
  }
  shoot(p, m) {
    const t = this.now; if (p.out || !num(m.x) || !num(m.y) || !num(m.z) || !num(m.yaw) || !num(m.pitch) || !Number.isInteger(m.n) || m.n < 0 || m.n >= 1e7) return;
    const sid = p.id * 1e7 + m.n, seed = Number.isSafeInteger(m.seed) ? m.seed : 0, w = m.w; if (this.shots.has(sid)) return;
    if (w === BALLOON.id) {
      if (!p.balloons || t < p.balloonAt - LAG || !this.beside(p, m)) return this.refuse(p);
      p.balloons--; p.balloonAt = Math.max(t, p.balloonAt) + BALLOON.cooldownMs;
    } else {
      const a = Number.isInteger(w) && Object.hasOwn(p.arms, w) ? p.arms[w] : null; if (!a) return this.refuse(p);
      if (a.reload && t >= a.reload - LAG) this.load(w, a);
      if (a.reload || a.clip < 1 || t < a.next - LAG || !this.beside(p, m)) return this.refuse(p);
      a.clip--; a.next = Math.max(t, a.next) + 1000 / WEAPONS[w].rate; if (!a.clip) this.startReload(w, a);
    }
    p.safeTill = Math.min(p.safeTill, t); // no shooting from behind the shield
    const pitch = Math.max(-1.55, Math.min(1.55, m.pitch)), spec = shotSpec(w), s = { id: sid, from: p.id, w, x: m.x, y: m.y, z: m.z, yaw: m.yaw, pitch, seed, aim: m.aim === true, at: t };
    this.shots.set(sid, { ...s, team: p.team, hits: spec.pellets || 1, path: null }); this.send({ k: 'shot', ...s, ...(spec.bounce ? { x: r5(s.x), y: r5(s.y), z: r5(s.z) } : { x: r2(s.x), y: r2(s.y), z: r2(s.z) }), at: Math.round(t) }); // a centimetre can change a bounce
  }
  // The way each pellet really flies, from the same numbers the browsers use
  fly(s) {
    const spec = shotSpec(s.w), dt = spec.bounce ? 1 / 120 : 1 / 30; // never two bounces in one step
    return aimDirs(s.w, s.yaw, s.pitch, s.seed, s.aim).map(d => {
      const q = { w: s.w, x: s.x, y: s.y, z: s.z, vx: d.x * spec.speed, vy: d.y * spec.speed, vz: d.z * spec.speed, age: 0, from: s.from }, way = [{ x: q.x, y: q.y, z: q.z, t: 0 }];
      for (let k = 0, b = 0; k * dt < spec.life + dt; k++) { const e = stepShot(q, dt, this.arena, []), t = q.age; if (q.bounced > b) { b = q.bounced; way.push({ x: q.bx, y: q.by, z: q.bz, t: q.t0 }); } way.push(e ? { x: e.x, y: e.y, z: e.z, nx: e.nx, ny: e.ny, nz: e.nz, t } : { x: q.x, y: q.y, z: q.z, t }); if (e) break; }
      return way;
    });
  }
  hit(p, m) {
    const s = Number.isSafeInteger(m.shot) ? this.shots.get(m.shot) : null; if (!s || s.from !== p.id || s.hits < 1 || !num(m.x) || !num(m.y) || !num(m.z)) return;
    const spec = shotSpec(s.w), age = Math.max(0, this.now - s.at + LAG) / 1000, reach = spec.speed * Math.min(age, spec.life + 0.1) + 1;
    if (Math.hypot(m.x - s.x, m.z - s.z) > reach) return;
    s.path ||= this.fly(s); // the place must lie on the way of a pellet, before the first wall
    const flown = (this.now - s.at) / 1000; let off = Infinity, A = null, B = null, end = null;
    for (const w of s.path) { const z = w[w.length - 1]; if (!end || Math.hypot(z.x - m.x, z.y - m.y, z.z - m.z) < Math.hypot(end.x - m.x, end.y - m.y, end.z - m.z)) end = z; for (let k = 1; k < w.length; k++) { if (w[k - 1].t > age) break; const d = segDist(m, w[k - 1], w[k]); if (d >= 1.1) continue; const v = d + Math.abs((w[k - 1].t + w[k].t) / 2 - flown) * 0.5; if (v < off) { off = v; A = w[k - 1]; B = w[k]; } } } // not before it can be there; the time tells the way out from the way back
    if (!A) return;
    let q = Number.isInteger(m.target) ? this.players.get(m.target) : null, was = null;
    if (q) { was = this.stood(q, m, spec.fat || 0); if (!was || q.out || this.isSafe(q) || !this.enemy(p, q)) q = null; } // near a place where the target was a moment ago?
    if (!q && !spec.splash) return;
    const stop = Math.hypot(end.x - m.x, end.y - m.y, end.z - m.z) < 1.3; if (!q && !stop && !(m.target >= 0)) return; // a splash on the ground is where the shot ends
    s.hits--; const l = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) || 1, dx = (B.x - A.x) / l, dy = (B.y - A.y) / l, dz = (B.z - A.z) / l;
    const hit = !q && stop ? { x: end.x, y: end.y, z: end.z, nx: end.nx ?? 0, ny: end.ny ?? 1, nz: end.nz ?? 0, target: -1, head: false, dx, dy, dz } : { x: m.x, y: m.y, z: m.z, nx: -dx, ny: -dy, nz: -dz, target: q ? q.id : -1, head: !!q && m.head === true && m.y > was.y + was.head, dx, dy, dz };
    if (q) this.hurt(q, p, s, spec, hit, { id: q.id, x: was.x, y: was.y, z: was.z, team: q.team, flags: was.flags });
    if (spec.splash) for (const o of [...this.players.values()]) if (o !== q && !o.out && !this.isSafe(o) && (o === p || this.enemy(p, o)) && Math.hypot(o.x - hit.x, o.z - hit.z) < spec.splash + 1.5) this.hurt(o, p, s, spec, hit, { id: o.id, x: o.x, y: o.y, z: o.z, team: o.team, flags: o.flags & WF.SLIDE });
  }
  // Where somebody was when a shot met them at m, or null. Other people see them between two of their packets, there low or upright (either may be on a screen), and for a
  // moment a little too far along their way. Somebody low has to be hit low, and has the head low.
  stood(q, m, fat) {
    let near = BODY.radius + 0.95 + fat, out = null, when = 0; const l = q.hist;
    for (let k = 0; k < l.length; k++) {
      const b = l[k], a = k && Math.hypot(b[1] - l[k - 1][1], b[3] - l[k - 1][3]) < 4 ? l[k - 1] : b, x = b[1] - a[1], z = b[3] - a[3], w = x * x + z * z, u = w > 1e-6 ? Math.max(0, Math.min(1, ((m.x - a[1]) * x + (m.z - a[3]) * z) / w)) : 1;
      const px = a[1] + x * u, py = a[2] + (b[2] - a[2]) * u, pz = a[3] + z * u, d = Math.hypot(px - m.x, pz - m.z), low = a[4] && b[4]; if (d >= near || m.y <= py - 0.6 || m.y >= py + (low ? SLIDE.height + 0.3 : BODY.height + 0.6)) continue;
      near = d; when = b[0]; out = { x: px, y: py, z: pz, flags: (u < 0.5 ? a : b)[4] || 0, head: 1.2 };
    }
    if (out && l.some((h, k) => h[4] && h[0] >= when - 150 && (l[k - 1]?.[0] ?? h[0]) <= when)) out.head = SLIDE.head - 0.1; return out;
  }
  hurt(q, by, s, spec, hit, body) {
    const h = damageAt(spec, hit, body, this.arena); if (!h || !(h.dmg > 0) || q.out) return;
    const dmg = Math.max(1, Math.round(h.dmg * (q === by ? 0.5 : 1))), t = this.now; q.hp = Math.max(0, q.hp - dmg); q.hurtAt = t;
    q.knock = Math.min(36, (t - q.knockAt < 2500 ? q.knock : 0) + Math.hypot(h.px, h.py, h.pz) * 1.1); q.kick = Math.min(24, (t - q.knockAt < 4000 ? q.kick : 0) + Math.hypot(h.px, h.pz)); q.knockAt = t; if (spec.slow) q.slowTill = t + spec.slow;
    this.send({ k: 'hurt', id: q.id, from: by.id, w: s.w, hp: q.hp, dmg, px: r2(h.px), py: r2(h.py), pz: r2(h.pz), x: r2(hit.x), y: r2(hit.y), z: r2(hit.z), head: hit.head && q.id === hit.target, ...(spec.slow ? { slow: spec.slow } : {}) });
    if (q.hp > 0) return;
    q.out = true; q.outs++; q.back = t + RULES.respawnMs; if (q !== by && this.players.get(by.id) === by) by.score++; if (q !== by && this.teams) this.total[by.team]++;
    if (q !== by && this.players.get(by.id) === by) { by.money = Math.min(SHOP.max, by.money + SHOP.kill); this.send({ k: 'cash', id: by.id, money: by.money, add: SHOP.kill }, by.id); }
    this.send({ k: 'out', id: q.id, by: by.id, w: s.w, back: Math.round(q.back) }); this.score();
  }
  score() { this.send({ k: 'score', ...(this.teams ? { teams: [...this.total] } : {}), players: [...this.players.values()].map(p => [p.id, p.score, p.outs]) }); }
  crate(p, m) {
    const c = this.crateOf.get(m.c); if (!c || p.out || this.taken.has(c.id) || !p.hist.some(h => Math.hypot(h[1] - c.x, h[3] - c.z) < 2.2 && Math.abs(h[2] - c.y) < 2.5)) return;
    const g = { k: 'gain', id: p.id };
    if (c.kind === 'ammo') { const l = p.own.filter(w => p.arms[w].spare < WEAPONS[w].clip * SHOP.extraClips); if (!l.length) return; for (const w of l) p.arms[w].spare = WEAPONS[w].clip * SHOP.extraClips; g.ammo = true; }
    else if (c.kind === 'health') { if (p.hp >= RULES.hp) return; g.hp = p.hp = Math.min(RULES.hp, p.hp + CRATES.health.hp); }
    else { if (p.balloons >= BALLOON.carry) return; g.balloon = p.balloons = Math.min(BALLOON.carry, p.balloons + CRATES.balloon.n); }
    this.taken.set(c.id, this.now + CRATES[c.kind].everyMs); this.send({ k: 'crate', c: c.id, by: p.id }); this.send(g);
  }
  // ---- time. Call about 20 times a second with the ms since the green light.
  tick(t) {
    this.now = t; if (t < 0 || this.over) return;
    for (const [k, s] of this.shots) if (t - s.at > shotSpec(s.w).life * 1000 + LAG * 2) this.shots.delete(k);
    for (const [c, at] of this.taken) if (t >= at) { this.taken.delete(c); this.send({ k: 'crateBack', c }); }
    for (const p of this.players.values()) {
      if (p.out) { if (t >= p.back) { this.place(p); this.send({ k: 'spawn', id: p.id, ...p.spawn }); } continue; }
      if (p.flags & WF.SLIDE && t - p.hist[p.hist.length - 1][0] > STALL) { p.flags &= ~WF.SLIDE; p.hist.push([t, p.x, p.y, p.z, 0]); } // the line or the page went away in the middle of a slide: up again for the others, or it would scrape on and on
      for (const w in p.arms) { const a = p.arms[w]; if (a.reload && t >= a.reload) this.load(w, a); }
      if (p.hp < RULES.hp && t - p.hurtAt >= RULES.regenAfterMs && t - p.healAt >= 500) { p.healAt = t; p.hp = Math.min(RULES.hp, p.hp + RULES.regenPerSec / 2); this.send({ k: 'heal', id: p.id, hp: p.hp }); }
    }
    // A team that everyone left has lost, unless a friend joins it soon
    const here = this.teams && this.players.size ? TEAMS.findIndex(T => ![...this.players.values()].some(p => p.team === T.id)) : -1;
    if (here < 0) this.bareAt = 0; else if (!this.bareAt) this.bareAt = t || 1; else if (t - this.bareAt > 10000) { this.left = here; this.over = true; }
    if (t >= this.endAt) this.over = true;
  }
  // ---- what the others need to know
  states() { return [...this.players.values()].map(p => ({ id: p.id, team: p.team, char: p.char, hp: p.hp, score: p.score, outs: p.outs, back: p.out ? Math.round(p.back) : 0, spawn: this.now < 0 ? p.spawn : { x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw) } })); }
  info() { return { mode: this.mode, arena: this.arena.id, minutes: this.minutes, endAt: this.endAt, states: this.states(), crates: [...this.crateOf.keys()].filter(c => !this.taken.has(c)), teams: this.teams ? [...this.total] : null }; }
  cars() { this.rank(); return [...this.players.values()].map(p => ({ id: p.id, pos: p.pos, steer: 0, item: p.item, t: Math.round(p.t < 0 ? Math.min(this.now, 0) : p.t), x: p.x, y: p.y, z: p.z, h: p.yaw, v: p.pitch, flags: this.flags(p), prog: p.hp })); }
  rank() { const r = [...this.players.values()].sort((a, b) => b.score - a.score || a.outs - b.outs || a.id - b.id); for (const p of r) p.pos = 1 + r.filter(q => q.score > p.score).length; return r; } // the same score shares the place
  results() {
    const r = this.rank(), top = Math.max(...this.total), won = p => (!this.teams ? p.pos === 1 && p.score > 0 : this.left !== null ? p.team !== this.left : top > 0 && this.total[p.team] === top);
    return r.map(p => ({ id: p.id, name: p.name, color: p.color, team: p.team, char: p.char, pos: p.pos, score: p.score, outs: p.outs, win: won(p) }));
  }
}
// The team that needs a player, for the room and for bots
export const smallTeam = teams => { const n = TEAMS.map(T => teams.filter(t => t === T.id).length); return n.indexOf(Math.min(...n)); };
export const okChar = c => Number.isInteger(c) && c >= 0 && c < CHARACTERS.length;
