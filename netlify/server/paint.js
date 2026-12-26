// The rules of one paint match: ink, hits, bombs, specials, coming back, who painted what, and the computer players. No sockets,
// timers or page here, so the room server and src/paint/solo.js run the same code. Every time is in ms after the green light.
import { RULES, TEAMS, BODY, WEAPONS, BOMB, SPECIALS, PF, BOT_ID, PAINTERS } from '../../shared/paint/config.js';
import { mapOf, topAt, inside } from '../../shared/paint/map.js';
import { createGrid, packDrop, readDrop, DROP, CELL } from '../../shared/paint/grid.js';
import { newWalker, stepWalker, rayHit, aimDirs, muzzle, flight, bodyHit } from '../../shared/paint/sim.js';
import { createBot } from '../../shared/paint/bots.js';

const LAG = 300;              // what a normal connection may add between the shooter's screen and here
const SEEN = 750;             // a target may be hit where it stood this long ago: lag plus the smoothing on the shooter's screen
const EASE = 1.12;            // speeds may be this much over the numbers
const KEEP = 700;             // after leaving the own paint the higher speed is still believed for this long
export const REFILL_WAIT = 400; // standing refills the tank only this long after the last ink was used; diving at once
export const ROLL_STEP = 0.45;  // the drum leaves a drop every so many metres; rollInk is percent of the tank per metre
export const stepOf = W => Math.min(ROLL_STEP, W.rollWidth * 0.3); // a narrow brush leaves them closer, so its line has no beads
const NAMES = ['حمودي', 'زهراء', 'كرار', 'نور', 'سجاد', 'مريم', 'علاوي', 'رسل', 'حيدر', 'سارة'];
const M2 = CELL * CELL, STORM = SPECIALS.storm, SLAM = SPECIALS.slam, RUSH = SPECIALS.rush, SHIELD = SPECIALS.shield, SLAM_MS = SLAM.riseMs + SLAM.hangMs + SLAM.fallMs;
const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e5, r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 1e4) / 1e4, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const place = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };

// Where somebody in a leap or a slam is, from the event's own numbers; the browser uses these too. at = the event's `at`.
export function leapAt(e, t, out = {}) { const u = clamp((t - e.at - RULES.leap.readyMs) / RULES.leap.flyMs, 0, 1); return place(out, e.x + (e.tx - e.x) * u, e.y + (e.ty - e.y) * u + RULES.leap.height * 4 * u * (1 - u), e.z + (e.tz - e.z) * u); }
export function slamAt(e, t, out = {}) { const a = clamp((t - e.at) / SLAM.riseMs, 0, 1), b = clamp((t - e.at - SLAM.riseMs - SLAM.hangMs) / SLAM.fallMs, 0, 1); return place(out, e.x, e.y + SLAM.height * a * (2 - a) * (1 - b * b), e.z); }
export const okWeapon = w => Number.isInteger(w) && w >= 0 && w < WEAPONS.length;

export const okPainter = c => Number.isInteger(c) && c >= 0 && c < PAINTERS.length;
export class PaintMatch {
  // send(event, onlyId): everyone, or one player when onlyId is given. ink(bytes): new paint, 8 bytes a drop, to be painted in this order.
  constructor({ map = '', minutes = RULES.defaultMinutes, size = RULES.defaultSize, skill = 0.5, send = () => {}, ink = () => {}, random = Math.random } = {}) {
    this.kind = 'paint'; this.minutes = minutes; this.size = size; this.skill = skill; this.endAt = minutes * 60000; this.send = send; this.ink = ink; this.random = random;
    this.map = mapOf(map); this.grid = createGrid(this.map); this.floors = this.map.solids.filter(s => s.kind !== 'gate'); this.gates = this.map.solids.filter(s => s.kind === 'gate');
    this.players = new Map(); this.shots = new Map(); this.rain = []; this.storms = []; this.over = false; this.win = -1; this.left = null; this.bareAt = 0; this.now = -RULES.countdownMs; this.was = 0; this.statAt = 0; this.lastSaid = false; this.serial = 0;
  }
  // ---- people
  addAll(list) { const t = this.now; this.now = 0; for (const p of list) this.put(p.bot ? this.mind(p) : p); this.fill(false); this.now = t; } // a new match
  join(o) { const p = this.put(o); this.fill(); this.tell(p); this.stat(); return p; } // somebody who arrives in the middle
  put({ id, team = 0, char: warChar = 0, pchar: char = warChar, name = '', color = 0, weapon = 0, brain = null }) {
    const p = { id, name, color, team: team ? 1 : 0, char: okPainter(char) ? char : id % PAINTERS.length, want: okWeapon(weapon) ? weapon : 0, weapon: 0, bot: !!brain, brain, cells: 0, splats: 0, outs: 0, special: 0, rushTill: -1e9, shieldTill: -1e9, shieldAt: 0, online: true, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    this.place(p); this.players.set(id, p); this.bareAt = 0; return p;
  }
  tell(p) { this.send({ k: 'spawn', id: p.id, ...p.spawn, weapon: p.weapon, team: p.team, char: p.char, name: p.name, color: p.color, bot: p.bot }); }
  drop(p) { this.players.delete(p.id); for (const [k, s] of this.shots) if (s.from === p.id) this.shots.delete(k); this.rain = this.rain.filter(d => d.from !== p.id); this.send({ k: 'gone', id: p.id }); }
  remove(id) { const p = this.players.get(id); if (!p) return; this.drop(p); if (!this.over && this.people) this.fill(); this.stat(); }
  get people() { let n = 0; for (const p of this.players.values()) if (!p.bot) n++; return n; }
  // A computer player somebody else chose (the cup alone): it keeps its id, name and person, and its weapon when one is given
  mind(p) { const used = okWeapon(p.weapon) ? WEAPONS.map(w => w.id).filter(w => w !== p.weapon) : [...this.players.values()].filter(q => q.team === p.team).map(q => q.want), brain = createBot(p.id, this.map, this.skill, (this.random() * 1e9) | 0, used); return { ...p, weapon: brain.weapon, brain }; }
  // Computer players make both teams equally big: `size`, or as many as the bigger team has people (never more than 3)
  fill(say = true) {
    if (!this.size) return; const all = [...this.players.values()], of = (k, bot) => all.filter(p => p.team === k && p.bot === bot), want = Math.max(this.size, Math.min(3, Math.max(of(0, false).length, of(1, false).length)));
    for (const k of [0, 1]) {
      let bots = of(k, true), n = of(k, false).length + bots.length;
      for (; n > want && bots.length; n--) this.drop(bots.pop());
      for (; n < want; n++) {
        let id = BOT_ID; while (this.players.has(id)) id++; const used = [...this.players.values()], chars = PAINTERS.map(c => c.id).filter(c => !used.some(p => p.team === k && p.char === c)), names = NAMES.filter(s => !used.some(p => p.name === s)), pick = l => l[Math.floor(this.random() * l.length) % l.length];
        const brain = createBot(id, this.map, this.skill, (this.random() * 1e9) | 0, used.filter(p => p.team === k).map(p => p.want)), p = this.put({ id, team: k, char: chars.length ? pick(chars) : id % PAINTERS.length, name: pick(names), color: id % 6, weapon: brain.weapon, brain }); if (say) this.tell(p);
      }
    }
  }
  online(id, on) { const p = this.players.get(id); if (!p || p.online === on) return; p.online = on; if (!on) { p.offAt = this.now; p.rolling = false; } else { p.safeTill = Math.max(p.safeTill, this.now + RULES.safeMs); p.t = -1e9; p.hold = Math.max(p.offAt, this.now - 2500); } } // it may have walked on meanwhile
  enemy(a, b) { return a.team !== b.team; }
  place(p) {
    const t = this.now, near = s => { let n = this.random() * 0.1; for (const q of this.players.values()) if (q !== p && !q.out && Math.hypot(q.x - s.x, q.z - s.z) < 1.2) n++; return n; }; let s = null, low = 1e9; for (const o of this.map.spawns) if (o.team === p.team) { const n = near(o); if (n < low) { low = n; s = o; } }
    p.spawn = { x: s.x, y: s.y, z: s.z, yaw: s.yaw }; p.weapon = p.want;
    Object.assign(p, { ...p.spawn, pitch: 0, hp: RULES.hp, out: false, back: 0, ink: RULES.tank, flags: 0, charge: 0, busy: null, t: t - 1, hold: t, fixAt: -1e9, slack: 1.5, lift: 3, /* the browser lets them drop in from 2.6 m */ lim: BODY.run, limAt: t, airAt: 0, solid: { x: s.x, y: s.y, z: s.z }, hist: [[t, s.x, s.y, s.z]],
      hurtAt: -1e9, hurtBy: null, healAt: 0, wetHurtAt: 0, wetAt: -1e9, spinTill: -1e9, restTill: -1e9, rollT: 0, safeTill: t + RULES.safeMs, next: -1e9, bombAt: -1e9, usedAt: -1e9, shotAt: t, tankAt: -1e9, rolled: 0 });
    if (p.bot) { p.w = newWalker(p.spawn, p.team); p.w.yaw = s.yaw; }
  }
  isSafe(p) { return !p.online || this.now < p.safeTill || this.now < p.shieldTill || (p.busy !== null && (p.busy.k === 'slam' || this.now > p.busy.at + RULES.leap.readyMs)); }
  flags(p) { return (p.flags & ~(PF.OUT | PF.SAFE | PF.BUSY)) | (p.out ? PF.OUT : 0) | (this.isSafe(p) ? PF.SAFE : 0) | (p.busy ? PF.BUSY : 0); }
  home(p) { return this.gates.some(g => g.team === p.team && inside(g, p.x, p.y + 0.5, p.z)); } // behind the own gate nothing of the others reaches
  // The top of the highest thing to stand on that is not above the feet; -99 = only the river
  floorAt(x, y, z, r = 0.35) { let top = -99; for (const s of this.floors) { if (x < s.x0 - r || x > s.x1 + r || z < s.z0 - r || z > s.z1 + r) continue; const h = topAt(s, x, z); if (h > top && h <= y + 0.5) top = h; } return top; }
  // ---- walking. u: { x, y, z, h, v, steer, flags, t }. Returns a place to go back to when the step is not possible.
  climbs(p, x, y, z) { for (const [a, b] of SIDES) if (this.grid.wall(x, y + 0.3, z, a, b) === p.team + 1 || this.grid.wall(x, y - 0.3, z, a, b) === p.team + 1) return true; return false; }
  // The paint under somebody as they feel it: the own deck is as good as paint
  colour(p, x, y, z) { const c = this.grid.under(x, y, z, 0.6); return c < 0 && this.gates.some(g => g.team === p.team && inside(g, x, y + 0.5, z)) ? p.team + 1 : c; }
  // How fast somebody may be here, in this shape
  limit(p, x, y, z, flags, climb) {
    if (climb) return BODY.dive; const c = this.colour(p, x, y, z); if (flags & PF.DIVE) return c === p.team + 1 ? BODY.dive : BODY.crawl;
    return c === 2 - p.team ? BODY.foePaint : flags & PF.ROLL && WEAPONS[p.weapon].kind === 'roll' ? WEAPONS[p.weapon].rollFast || WEAPONS[p.weapon].rollSpeed : BODY.run;
  }
  move(id, u) {
    const p = this.players.get(id), t = this.now; if (!p || p.bot || this.over) return null;
    const at = Math.min(u.t, t + 250); if (!(at > p.t) || at < 0 || !num(u.x) || !num(u.y) || !num(u.z) || p.out) return null;
    if (p.busy) { p.yaw = u.h || 0; p.pitch = u.v || 0; return null; } // the server knows the way of a leap or a slam
    const d = Math.hypot(u.x - p.x, u.z - p.z), up = u.y - p.y;
    if (p.hold !== null) { // just placed by the server: packets from the old place may still be on their way
      if (d > 2 + BODY.dive * EASE * Math.max(0, t - p.hold) / 1000 || Math.abs(up) > 4) return t - p.hold > 700 ? this.fix(p) : null;
      p.hold = null; p.t = Math.max(p.t, at - 100);
    }
    if (u.y < this.map.water) { this.out(p, null, 'river'); return null; }
    const dt = Math.min(1500, at - p.t) / 1000, f = this.floorAt(u.x, u.y, u.z), stands = u.y - f < 0.4, climb = !!(u.flags & PF.CLIMB) && this.climbs(p, u.x, u.y, u.z);
    if (stands || climb) { const lim = Math.max(this.limit(p, u.x, u.y, u.z, u.flags, climb), this.limit(p, p.x, p.y, p.z, u.flags, false), u.flags & PF.AIR ? BODY.run : 0); if (lim >= p.lim || t - p.limAt > KEEP) { p.lim = lim; p.limAt = t; } }
    const allow = p.slack + dt * p.lim * EASE, rise = p.lift + dt * 11; if (d > allow || up > rise) return this.fix(p);
    const b = this.map.box; if (u.x < b.x0 - 12 || u.x > b.x1 + 12 || u.z < b.z0 - 12 || u.z > b.z1 + 12) return this.fix(p);
    for (const g of this.gates) if (g.team !== p.team && inside(g, u.x, u.y + 0.5, u.z)) return this.fix(p); // the others' deck
    for (const s of this.floors) if (inside(s, u.x, u.y + 0.7, u.z, 0.25)) return this.fix(p); // in the middle of something
    if (d > 0.05 && (d < 2 || dt < 0.25)) { const h = rayHit(this.map, p.x, Math.max(p.y, u.y) + 0.9, p.z, (u.x - p.x) / d, 0, (u.z - p.z) / d, d, p.team, true); if (h && Math.abs(h.ny) < 0.3) return this.fix(p); } // through a wall
    if (stands || climb || u.y < p.y - 0.25 || !p.airAt) { p.airAt = stands || climb ? 0 : p.airAt && u.y >= p.y - 0.25 ? p.airAt : t || 1; if (stands) place(p.solid, u.x, u.y, u.z); }
    else if (t - p.airAt > 2000) { place(p, p.solid.x, p.solid.y, p.solid.z); p.airAt = 0; return this.fix(p); } // nobody hangs in the air
    p.slack = clamp(allow - d, 0, 2.5); p.lift = clamp(rise - Math.max(0, up), 0, 1.2); this.spun(p, u, t); p.yaw = u.h || 0; p.pitch = u.v || 0; p.t = at; p.flags = u.flags & 255; p.charge = clamp(u.steer || 0, 0, 1); this.went(p, u.x, u.y, u.z, stands); return null;
  }
  // Has somebody just jumped out of a fast swim into another direction? Read from the steps alone. It takes a little off the next hit.
  spun(p, u, t) {
    if (!(u.flags & PF.AIR) || p.flags & PF.AIR || t - p.wetAt > 300 || t < p.spinTill + 300) return; const dx = u.x - p.x, dz = u.z - p.z, d = Math.hypot(dx, dz); if (d < 0.2) return;
    for (let k = p.hist.length - 1; k > 0 && p.hist[k][0] > t - 380; k--) { const a = p.hist[k - 1], b = p.hist[k], x = b[1] - a[1], z = b[3] - a[3], l = Math.hypot(x, z); if (l > 0.3 && dx * x + dz * z < -0.2 * l * d) { p.spinTill = t + BODY.spinSafeMs; this.send({ k: 'spin', id: p.id }); return; } }
  }
  // A step that is all right: the drum paints, the place is remembered
  went(p, x, y, z, stands) {
    const W = WEAPONS[p.weapon], d = Math.hypot(x - p.x, z - p.z), t = this.now; p.rolling = false;
    if (W.kind === 'roll' && p.flags & PF.ROLL && !(p.flags & PF.DIVE) && stands && d > 0.01 && p.ink > 0) {
      p.rolling = true; p.ink = Math.max(0, p.ink - d * W.rollInk); p.usedAt = t; p.safeTill = Math.min(p.safeTill, t); const fx = -Math.sin(p.yaw) * 0.35, fz = -Math.cos(p.yaw) * 0.35; const step = stepOf(W); let k = step - p.rolled; p.rolled += d;
      for (; p.rolled >= step; p.rolled -= step, k += step) { const u = clamp(k / d, 0, 1); this.paint(t, p.x + (x - p.x) * u + fx, p.y + (y - p.y) * u + 0.12, p.z + (z - p.z) * u + fz, W.rollWidth / 2, p); }
    }
    p.x = x; p.y = y; p.z = z; p.hist.push([t, x, y, z]); while (p.hist.length > 2 && p.hist[1][0] < t - SEEN) p.hist.shift();
  }
  fix(p) { const t = this.now; p.hold = t; if (t - p.fixAt < 250) return null; p.fixAt = t; p.slack = p.lift = 1; p.fixes = (p.fixes || 0) + 1; return { x: p.x, y: p.y, z: p.z, h: p.yaw }; }
  // ---- paint on its way. from: who gets the points; fills: does it fill the special
  paint(at, x, y, z, r, p, fills = true, shot = 0, way = 0, team = p.team) { this.rain.push({ at, x, y, z, r, team, seed: this.serial = (this.serial * 5 + 29) & 127, from: p.id, fills, shot, way }); }
  land(t) {
    let due = 0; for (const d of this.rain) if (d.at <= t) due++; if (!due) return; const now = [], later = []; for (const d of this.rain) (d.at <= t ? now : later).push(d); this.rain = later; now.sort((a, b) => a.at - b.at);
    const out = new Uint8Array(due * DROP), view = new DataView(out.buffer); let o = 0;
    for (const d of now) {
      packDrop(view, o, d); const won = this.grid.splat(readDrop(view, o)), p = this.players.get(d.from); o += DROP; if (!p || !won) continue; p.cells += won;
      if (d.fills && !p.busy && p.special < 100) { p.special = Math.min(100, p.special + won * M2 / RULES.special.need * 100 * (t > this.endAt - 60000 ? RULES.special.lastMinute : 1)); if (p.special >= 100) this.send({ k: 'ready' }, p.id); }
    }
    this.ink(out);
  }
  // ---- what a client asks for. Anything odd is ignored.
  ask(id, m) {
    const p = this.players.get(id); if (!p || !m || typeof m !== 'object' || this.over) return; if (m.k === 'weapon') { if (okWeapon(m.w)) p.want = m.w; if (this.now < 0) p.weapon = p.want; return; }
    if (this.now < 0 || this.now >= this.endAt) return; if (m.k === 'hit') return this.hit(p, m); if (p.out || p.busy) return;
    if (m.k === 'shoot' || m.k === 'bomb') return this.shoot(p, m); if (m.k === 'special') return this.special(p, num(m.yaw) ? m.yaw : p.yaw); if (m.k === 'leap') return this.leap(p, m.to);
  }
  tank(p) { p.tankAt = this.now; p.told = Math.round(p.ink * 10) + p.special; if (!p.bot) this.send({ k: 'tank', ink: Math.round(p.ink * 10) / 10, special: Math.floor(p.special) }, p.id); }
  refuse(p) { if (this.now - p.tankAt > 300) this.tank(p); } // the client believed it could shoot: tell it what it has
  // Is this place beside the player, now or a moment ago, with no wall between?
  beside(p, m) {
    if (!p.hist.some(h => Math.hypot(h[1] - m.x, h[3] - m.z) < 1.8 && m.y > h[2] - 0.5 && m.y < h[2] + 2.8)) return false;
    const ey = p.y + (p.flags & PF.DIVE ? 0.6 : BODY.eye), dx = m.x - p.x, dy = m.y - ey, dz = m.z - p.z, d = Math.hypot(dx, dy, dz); if (d < 0.3) return true;
    const h = rayHit(this.map, p.x, ey, p.z, dx / d, dy / d, dz / d, d, p.team); return !h || h.t > d - 0.5;
  }
  shoot(p, m) {
    const t = this.now; if (!num(m.x) || !num(m.y) || !num(m.z) || !num(m.yaw) || !num(m.pitch) || !Number.isInteger(m.n) || m.n < 0 || m.n >= 1e7) return;
    const sid = p.id * 1e7 + m.n, bomb = m.k === 'bomb', w = bomb ? BOMB.id : p.weapon, W = bomb ? BOMB : WEAPONS[w]; if (this.shots.has(sid)) return; if (!bomb && m.w !== w) return this.refuse(p);
    let charge = 1; if (W.kind === 'charge') { charge = num(m.charge) ? clamp(m.charge, 0, 1) : 0; charge = r2(Math.min(charge, (t - p.shotAt + LAG) / W.chargeMs)); }
    const rush = bomb && t < p.rushTill + LAG, cost = rush ? 0 : W.kind === 'charge' ? W.inkMin + (W.ink - W.inkMin) * charge : W.ink, slow = 1000 / W.rate;
    if (p.ink + 2 < cost || t < (bomb ? p.bombAt : p.next) - LAG || !(p.bot || this.beside(p, m))) return this.refuse(p); // 2 percent: the two tanks never agree exactly
    p.ink = Math.max(0, p.ink - cost); p.usedAt = t; p.safeTill = Math.min(p.safeTill, t); if (bomb && !rush) p.restTill = t + BOMB.restMs; if (bomb) p.bombAt = Math.max(t, p.bombAt) + (rush ? RUSH.gapMs : BOMB.cooldownMs); else { p.next = Math.max(t, p.next) + slow; p.shotAt = t; }
    // everybody works the way out from these rounded numbers
    const s = { id: sid, from: p.id, w, x: r2(m.x), y: r2(m.y), z: r2(m.z), yaw: r4(m.yaw % (Math.PI * 2)), pitch: r4(clamp(m.pitch, -1.55, 1.55)), charge, air: m.air === true || m.air === 1 ? 1 : 0, seed: Number.isSafeInteger(m.seed) ? m.seed >>> 0 : 0, at: Math.round(t) };
    const ways = (aimDirs(w, s.yaw, s.pitch, s.seed, s.air) || []).map(d => flight(this.map, w, s.x, s.y, s.z, d, p.team, charge)); let end = 0;
    ways.forEach((f, i) => { end = Math.max(end, f.end.t); for (const d of f.drops) this.paint(t + d.t * 1000, d.x, d.y, d.z, d.r, p, true, sid, i); });
    this.shots.set(sid, { ...s, t0: t, team: p.team, ways, spent: ways.map(() => false), end: t + end * 1000, bot: p.bot, upTo: 0, blown: false, given: null }); this.send({ k: 'shot', ...s });
  }
  // Reported by the shooter. The place must lie on the way of a pellet that is that far by now, and the target must have been there a moment ago.
  hit(p, m) {
    const s = Number.isSafeInteger(m.shot) ? this.shots.get(m.shot) : null; if (!s || s.from !== p.id || s.w === BOMB.id || !num(m.x) || !num(m.y) || !num(m.z)) return;
    const q = Number.isInteger(m.target) ? this.players.get(m.target) : null; if (!q || q.out || !this.enemy(p, q) || this.isSafe(q)) return;
    let near = BODY.radius + 0.95, was = false; for (const h of q.hist) { const d = Math.hypot(h[1] - m.x, h[3] - m.z); if (d < near && m.y > h[2] - 0.6 && m.y < h[2] + BODY.height + 0.6) { near = d; was = true; } } if (!was) return;
    const age = (this.now - s.t0 + LAG) / 1000; let off = 1.1, way = -1, when = 0;
    s.ways.forEach((f, i) => { if (s.spent[i]) return; for (let k = 1; k < f.pts.length; k++) { const a = f.pts[k - 1], b = f.pts[k]; if (a.t > age) break; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz, u = l ? clamp(((m.x - a.x) * dx + (m.y - a.y) * dy + (m.z - a.z) * dz) / l, 0, 1) : 0, d = Math.hypot(a.x + dx * u - m.x, a.y + dy * u - m.y, a.z + dz * u - m.z); if (d < off) { off = d; way = i; when = a.t + (b.t - a.t) * u; } } });
    if (way >= 0) this.strike(s, way, when, q, m.x, m.y, m.z);
  }
  // A bomb that meets somebody goes off there and then: whoever is hit is out
  bump(s, a, b) {
    const f = s.ways[0]; if (!f || a > f.end.t) return; let best = null, who = null;
    for (const q of this.players.values()) { if (q.team === s.team || q.out || this.isSafe(q)) continue; const h = bodyHit(f, a, Math.min(b, f.end.t), { id: q.id, x: q.x, y: q.y, z: q.z, dive: !!(q.flags & PF.DIVE) }); if (h && (!best || h.t < best.t)) { best = h; who = q; } }
    if (!who) return; s.blown = s.spent[0] = true; this.rain = this.rain.filter(d => d.shot !== s.id); const by = this.players.get(s.from), fl = this.floorAt(best.x, best.y, best.z, 0);
    if (by && best.y - fl < 3) this.paint(this.now, best.x, fl + 0.1, best.z, BOMB.r, by); this.hurt(who, by, BOMB.id, BOMB.dmg, best.x, best.y, best.z); this.blast(s, BOMB, best.x, best.y, best.z, who);
  }
  strike(s, way, when, q, x, y, z) {
    const W = WEAPONS[s.w], by = this.players.get(s.from), through = W.kind === 'charge' && s.charge > 0.96; if (!through) { s.spent[way] = true; this.rain = this.rain.filter(d => d.shot !== s.id || d.way !== way || d.at <= s.t0 + when * 1000); } // a full charge goes on through people
    const dmg = W.kind === 'charge' ? (through ? W.dmg : W.dmgMin + (W.dmgPart - W.dmgMin) * s.charge) : W.far ? W.dmg + (W.far[2] - W.dmg) * clamp((Math.hypot(x - s.x, z - s.z) - W.far[0]) / (W.far[1] - W.far[0]), 0, 1) : W.dmg, had = s.given?.get(q.id) || 0;
    if (W.once || through) { s.took ||= new Set(); if (s.took.has(q.id)) return; s.took.add(q.id); } // one wave or one cut counts once for each person, however many of its drops meet them
    this.hurt(q, by, s.w, dmg - had, x, y, z);
    if (W.splash && !s.blown) { s.blown = true; const f = this.floorAt(x, y, z, 0); if (by && y - f < 3) this.paint(this.now, x, f + 0.1, z, W.r, by); this.blast(s, W, x, y, z, q); }
  }
  // A bomb or a burst goes off
  blast(s, W, x, y, z, not = null) {
    this.send({ k: 'boom', shot: s.id, x: r2(x), y: r2(y), z: r2(z) }); const by = this.players.get(s.from), top = W.splashDmg, edge = W.splashEdge ?? top; s.given = new Map();
    for (const q of [...this.players.values()]) { if (q === not || q.team === s.team || q.out || this.isSafe(q)) continue; const d = this.reach(q, x, y, z, W.splash, s.team); if (d < 0) continue; const dmg = W.kill && d <= W.kill ? W.dmg : Math.round(top + (edge - top) * d / W.splash); s.given.set(q.id, dmg); this.hurt(q, by, s.w, dmg, q.x, q.y + 0.9, q.z); }
  }
  // Distance from a place to a body, -1 when too far or behind something
  reach(q, x, y, z, r, team) {
    const h = q.flags & PF.DIVE ? BODY.diveHeight : BODY.height, cy = clamp(y, q.y + 0.1, q.y + h), dx = q.x - x, dy = cy - y, dz = q.z - z, d = Math.max(0, Math.hypot(dx, dy, dz) - BODY.radius); if (d > r) return -1;
    const a = y + 0.35, b = Math.max(cy, q.y + 0.4) - a, l = Math.hypot(dx, b, dz); if (l < 0.5) return d; const w = rayHit(this.map, x, a, z, dx / l, b / l, dz / l, l - 0.3, team); return w ? -1 : d;
  }
  hurt(q, by, w, dmg, x, y, z) {
    dmg = Math.round(dmg); if (q.out || !(dmg > 0)) return; const t = this.now; if (by && t < q.spinTill) { q.spinTill = -1e9; dmg -= BODY.spinArmour; if (dmg <= 0) return; } q.hp = Math.max(0, q.hp - dmg); q.hurtAt = t; if (by) { q.hurtBy = by.id; q.slack = Math.min(2.5, q.slack + 1.2); q.lift = Math.min(1.8, q.lift + 0.8); } /* the push of a hit moves them */ this.send({ k: 'hurt', id: q.id, from: by ? by.id : -1, w, hp: Math.ceil(q.hp), dmg, x: r2(x), y: r2(y), z: r2(z) }); if (q.hp <= 0) this.out(q, by, w);
  }
  out(p, by, w) {
    const t = this.now; if (p.out) return; if (!by && t - p.hurtAt < 4000) by = this.players.get(p.hurtBy) || null; // pushed into the river
    p.out = true; p.outs++; p.back = t + RULES.respawnMs; p.busy = null; p.rushTill = p.shieldTill = -1e9; p.rolling = false; p.special = Math.min(p.special, 100) * (1 - RULES.special.loseOnOut); if (by && by !== p) { by.splats++; if (w !== 'river') this.paint(t, p.x, p.y + 0.2, p.z, 1.7, by); }
    this.send({ k: 'out', id: p.id, by: by ? by.id : -1, w, back: Math.round(p.back) });
  }
  // ---- specials and leaps
  special(p, yaw) {
    if (p.special < 100) return this.refuse(p); const t = this.now, kind = WEAPONS[p.weapon].special; p.special = 0; p.safeTill = Math.min(p.safeTill, t);
    if (kind === 'rush' || kind === 'shield') { const until = Math.round(t + SPECIALS[kind].ms); p[kind + 'Till'] = until; p.shieldAt = t; if (kind === 'rush') p.bombAt = t; this.send({ k: 'boost', id: p.id, kind, until }); return; }
    if (kind === 'slam') { const f = this.floorAt(p.x, p.y, p.z, 0), y = f > -50 ? f : p.solid.y, o = f > -50 ? p : p.solid; p.busy = { k: 'slam', id: p.id, x: r2(o.x), y: r2(y), z: r2(o.z), at: Math.round(t) }; this.send(p.busy); return; }
    const m = muzzle({ x: p.x, y: p.y, z: p.z, yaw, team: p.team }, this.map), dx = -Math.sin(yaw), dz = -Math.cos(yaw), end = flight(this.map, 'storm', m.x, m.y, m.z, aimDirs('storm', yaw, 0)[0], p.team).end, at = Math.round(t + end.t * 1000); // the flask opens at its first floor
    const e = { k: 'storm', id: ++this.serial * 1000 + this.storms.length, from: p.id, team: p.team, x: r2(end.x), y: r2(Math.max(0, end.y) + STORM.height), z: r2(end.z), vx: r2(dx * STORM.drift), vz: r2(dz * STORM.drift), at, until: at + STORM.ms }; this.storms.push({ e, next: at, bite: at }); this.send(e);
  }
  leap(p, to) {
    const t = this.now; let x, y, z; if (to === -1) { const s = this.map.spawns.filter(q => q.team === p.team)[p.id % 3]; x = s.x; y = s.y; z = s.z; } else { const q = Number.isInteger(to) ? this.players.get(to) : null; if (!q || q === p || q.team !== p.team || q.out || q.busy) return; ({ x, y, z } = q.solid); }
    p.busy = { k: 'leap', id: p.id, x: r2(p.x), y: r2(p.y), z: r2(p.z), tx: r2(x), ty: r2(y), tz: r2(z), at: Math.round(t), land: Math.round(t + RULES.leap.readyMs + RULES.leap.flyMs) }; this.send(p.busy);
  }
  busy(p, t) { // the server moves them; at the end they stand where the event said
    const b = p.busy, slam = b.k === 'slam', end = slam ? b.at + SLAM_MS : b.land; (slam ? slamAt : leapAt)(b, Math.min(t, end), p); p.hist.push([t, p.x, p.y, p.z]); while (p.hist.length > 2 && p.hist[1][0] < t - SEEN) p.hist.shift(); if (t < end) return;
    p.busy = null; p.hold = t; p.t = Math.max(p.t, 0); p.slack = 1.5; p.airAt = 0; p.flags = 0; place(p.solid, p.x, p.y, p.z); if (p.w) { const y = p.w.yaw; p.w = newWalker({ x: p.x, y: p.y, z: p.z, yaw: y }, p.team); } if (!slam) return;
    this.send({ k: 'slammed', id: p.id, x: b.x, y: b.y, z: b.z }); this.paint(t, b.x, b.y + 0.2, b.z, 2.7, p, false);
    for (const [n, far, r] of [[7, 2.9, 2], [11, 5, 1.6]]) for (let k = 0; k < n; k++) { // only as far as it can fly from the middle
      const a = (k + this.random() * 0.4) / n * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); if (rayHit(this.map, b.x, b.y + 1.2, b.z, dx, 0, dz, far, p.team)) continue; const x = b.x + dx * far, z = b.z + dz * far, f = this.floorAt(x, b.y + 1.2, z, 0); if (b.y - f < 3) this.paint(t, x, f + 0.15, z, r, p, false);
    }
    for (const q of [...this.players.values()]) if (q.team !== p.team && !q.out && !this.isSafe(q)) { const d = this.reach(q, b.x, b.y + 0.8, b.z, SLAM.radius, p.team); if (d >= 0) this.hurt(q, p, 'slam', SLAM.dmg + (SLAM.edgeDmg - SLAM.dmg) * d / SLAM.radius, q.x, q.y + 0.9, q.z); }
  }
  storm(s, t) {
    const e = s.e, by = this.players.get(e.from) || null, X = u => e.x + e.vx * (u - e.at) / 1000, Z = u => e.z + e.vz * (u - e.at) / 1000;
    for (; s.next <= Math.min(t, e.until); s.next += STORM.dropEveryMs) { // evenly over the round, not only in its middle
      const a = this.random() * Math.PI * 2, r = Math.sqrt(this.random()) * STORM.radius, x = X(s.next) + Math.cos(a) * r, z = Z(s.next) + Math.sin(a) * r, f = this.floorAt(x, e.y, z, 0); if (f > this.map.water && !this.gates.some(g => g.team !== e.team && inside(g, x, f + 0.5, z))) this.paint(t, x, f + 0.1, z, STORM.dropR, by || { id: -1, team: e.team }, false);
    }
    if (t < s.bite) return; s.bite = Math.max(s.bite + 250, t); const x = X(t), z = Z(t);
    for (const q of [...this.players.values()]) if (q.team !== e.team && !q.out && !this.isSafe(q) && !this.home(q) && q.y < e.y && Math.hypot(q.x - x, q.z - z) < STORM.radius + 0.2) this.hurt(q, by, 'storm', STORM.dps / 4, q.x, q.y + 1.6, q.z);
  }
  // ---- computer players
  think(dt, t) {
    const all = [...this.players.values()], bodies = all.map(p => ({ id: p.id, x: p.x, y: p.y, z: p.z, yaw: p.yaw, team: p.team, hp: p.hp, weapon: p.weapon, flags: this.flags(p), dive: !!(p.flags & PF.DIVE), hidden: p.bot ? !!p.w.hidden : !!(p.flags & PF.DIVE) && this.grid.under(p.x, p.y, p.z, 0.6) === p.team + 1, out: p.out, safe: this.isSafe(p), vx: p.w?.vx || 0, vz: p.w?.vz || 0 })), extra = { endAt: this.endAt, storms: this.storms.map(s => s.e), bombs: [...this.shots.values()].filter(s => s.w === BOMB.id && !s.blown && !s.ways[0].end.faded).map(s => ({ id: s.id, team: s.team, x: s.ways[0].end.x, y: s.ways[0].end.y, z: s.ways[0].end.z, at: s.end })), share: [this.grid.share(0), this.grid.share(1)] };
    for (const p of all) {
      if (!p.bot || p.out || p.busy) continue; const w = p.w, W = WEAPONS[p.weapon]; Object.assign(w, { id: p.id, team: p.team, hp: p.hp, ink: p.ink, special: p.special / 100, weapon: p.weapon });
      const o = p.brain.think(w, bodies.filter(q => q.id !== p.id), dt, t, this.grid, extra) || {}, fire = !!o.fire && !w.dive, roll = fire && W.kind === 'roll'; p.rollT = roll && p.ink > 0 ? p.rollT + dt * 1000 : 0;
      stepWalker(w, o.input || {}, dt, this.grid, { speed: roll ? (p.ink > 0 ? (W.rollFast && p.rollT > W.rollFastMs ? W.rollFast : W.rollSpeed) : W.walk) : fire || o.charge > 0 ? W.walk : null }); if (w.fell || w.y < this.map.water) { this.out(p, null, 'river'); continue; }
      p.yaw = w.yaw; p.pitch = w.pitch; p.t = t; p.flags = (w.flags & 255) | (fire ? PF.FIRE : 0) | (roll ? PF.ROLL : 0); p.charge = W.kind === 'charge' ? clamp(+o.charge || 0, 0, 1) : 0; if (w.ground) place(p.solid, w.x, w.y, w.z); this.went(p, w.x, w.y, w.z, w.ground);
      this.act(p, o, W, fire, t);
    }
  }
  act(p, o, W, fire, t) {
    const w = p.w; if (o.special && p.special >= 100) return this.special(p, w.yaw); if (Number.isInteger(o.leap) && t - p.safeTill > 0) return this.leap(p, o.leap);
    if ((o.bomb && p.ink >= BOMB.ink || t < p.rushTill && !w.dive) && t >= p.bombAt) this.shoot(p, { k: 'bomb', ...muzzle(w, this.map), yaw: w.yaw, pitch: w.pitch, seed: (this.random() * 2 ** 31) | 0, n: p.n = (p.n || 0) + 1 });
    if ((W.kind === 'roll' ? o.fling && fire : fire) && t >= p.next) this.shoot(p, { k: 'shoot', w: p.weapon, ...muzzle(w, this.map), yaw: w.yaw, pitch: w.pitch, charge: o.charge ?? 1, air: !w.ground, seed: (this.random() * 2 ** 31) | 0, n: p.n = (p.n || 0) + 1 });
  }
  // ---- time. Call about 20 times a second with the ms since the green light.
  tick(t) {
    this.now = t; if (t < 0 || this.over) return; const dt = clamp((t - this.was) / 1000, 0.001, 0.25), all = [...this.players.values()]; this.was = t;
    if (!this.lastSaid && t >= this.endAt - 60000) { this.lastSaid = true; this.send({ k: 'last' }); }
    for (const p of all) {
      if (p.out) { if (t >= p.back) { this.place(p); this.tell(p); } continue; } if (p.busy) this.busy(p, t); if (p.busy || p.out) continue;
      if (t < p.shieldTill && t >= p.shieldAt) { p.shieldAt = t + SHIELD.dropEveryMs; const f = this.floorAt(p.x, p.y, p.z); if (p.y - f < 1.5) this.paint(t, p.x, f + 0.1, p.z, SHIELD.dropR, p, false); }
      const c = this.colour(p, p.x, p.y, p.z), dive = !!(p.flags & PF.DIVE), wet = dive && (c === p.team + 1 || (p.flags & PF.CLIMB && this.climbs(p, p.x, p.y, p.z)));
      if (wet) p.wetAt = t; if (t < p.restTill) { /* nothing comes in right after a bomb */ } else if (wet && t - p.usedAt > 100) p.ink = Math.min(RULES.tank, p.ink + RULES.refillDive * dt); else if (t - p.usedAt > REFILL_WAIT) p.ink = Math.min(RULES.tank, p.ink + RULES.refillStand * dt);
      if (c === 2 - p.team && p.y - this.floorAt(p.x, p.y, p.z) < 0.25 && !this.isSafe(p) && p.hp > RULES.foePaintFloor) { p.hurtAt = t; if (t >= p.wetHurtAt) { p.wetHurtAt = t + 500; const by = p.hurtBy; this.hurt(p, null, 'paint', Math.min(RULES.foePaintDps / 2, p.hp - RULES.foePaintFloor), p.x, p.y, p.z); p.hp = Math.max(p.hp, RULES.foePaintFloor); p.hurtBy = by; } }
      else if (p.hp < RULES.hp && t - p.hurtAt >= RULES.regenAfterMs && t - p.healAt >= 200) { p.healAt = t; p.hp = Math.min(RULES.hp, p.hp + (wet ? RULES.regenDive : RULES.regenStand) / 5); this.send({ k: 'heal', id: p.id, hp: Math.ceil(p.hp) }); }
    }
    this.think(Math.min(dt, 0.1), t);
    // the drum runs people over; a person's screen shows the others a little late, so a moment ago counts too
    for (const p of this.players.values()) if (p.rolling && !p.out) { const W = WEAPONS[p.weapon], fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw); for (const q of all) { if (q.team === p.team || q.out || this.isSafe(q) || !this.players.has(q.id)) continue; const old = q.hist.find(h => h[0] >= t - 220); if (![[t, q.x, q.y, q.z], ...(p.bot || !old ? [] : [old])].some(h => { const dx = h[1] - p.x, dz = h[3] - p.z, a = dx * fx + dz * fz, b = dx * fz - dz * fx; return a > -0.2 && a < 1.35 && Math.abs(b) < W.rollWidth / 2 + 0.3 && Math.abs(h[2] - p.y) < 1.1; })) continue; if (t - (p.ranOver || -1e9) < 350) continue; p.ranOver = t; this.hurt(q, p, p.weapon, W.rollDmg, q.x, q.y + 0.8, q.z); } }
    for (const [k, s] of this.shots) {
      if (s.w === BOMB.id && !s.blown) { const a = s.upTo; s.upTo = (t - s.t0) / 1000; this.bump(s, a, s.upTo); }
      if (s.bot && s.w !== BOMB.id) { const a = s.upTo, b = (t - s.t0) / 1000; s.upTo = b; s.ways.forEach((f, i) => { if (s.spent[i] || a > f.end.t) return; let best = null, who = null; for (const q of this.players.values()) { if (q.team === s.team || q.out || this.isSafe(q) || s.took?.has(q.id)) continue; const h = bodyHit(f, a, b, { id: q.id, x: q.x, y: q.y, z: q.z, dive: !!(q.flags & PF.DIVE) }); if (h && (!best || h.t < best.t)) { best = h; who = q; } } if (best) this.strike(s, i, best.t, who, best.x, best.y, best.z); }); }
      if (t >= s.end && !s.blown) { s.blown = true; const W = s.w === BOMB.id ? BOMB : WEAPONS[s.w], e = s.ways[0]?.end; if (W.splash && e && !e.faded && !s.spent[0]) this.blast(s, W, e.x, e.y, e.z); }
      if (t > s.end + LAG * 2) this.shots.delete(k);
    }
    for (const s of this.storms) this.storm(s, t); if (this.storms.some(s => t >= s.e.until)) this.storms = this.storms.filter(s => t < s.e.until);
    this.land(t); if (t >= this.statAt) { this.statAt = t + 500; this.stat(); for (const p of all) if (!p.bot && p.online && !p.out && p.told !== Math.round(p.ink * 10) + p.special) this.tank(p); }
    // Without computer players a team that everyone left has lost, unless a friend joins it soon
    const here = !this.size && this.players.size ? TEAMS.findIndex(T => ![...this.players.values()].some(p => p.team === T.id)) : -1;
    if (here < 0) this.bareAt = 0; else if (!this.bareAt) this.bareAt = t || 1; else if (t - this.bareAt > 10000) { this.left = here; this.whistle(); }
    if (t >= this.endAt) this.whistle();
  }
  whistle() { // the end; the sheet stays as it is now
    if (this.over) return; const [a, b] = this.grid.count; this.over = true; this.rain = []; this.storms = []; this.shots.clear(); this.win = this.left !== null ? 1 - this.left : a === b ? -1 : a > b ? 0 : 1; this.stat(); this.send({ k: 'whistle', share: this.share(), win: this.win });
  }
  // ---- what the others need to know
  points(p) { return Math.round(p.cells * M2); }
  share() { return [r4(this.grid.share(0)), r4(this.grid.share(1))]; }
  stat() { this.send({ k: 'stat', list: [...this.players.values()].map(p => [p.id, this.points(p), p.splats, p.outs, Math.floor(p.special)]), share: this.share() }); }
  states() { return [...this.players.values()].map(p => ({ id: p.id, name: p.name, color: p.color, team: p.team, char: p.char, weapon: p.weapon, hp: Math.ceil(p.hp), ink: Math.round(p.ink), special: Math.floor(p.special), points: this.points(p), splats: p.splats, outs: p.outs, back: p.out ? Math.round(p.back) : 0, bot: p.bot, spawn: this.now < 0 ? p.spawn : { x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw) } })); }
  info() { return { map: this.map.id, minutes: this.minutes, size: this.size, endAt: this.endAt, states: this.states(), storms: this.storms.map(s => s.e), busy: [...this.players.values()].filter(p => p.busy).map(p => p.busy), share: this.share(), over: this.over, win: this.win }; }
  mine(id) { const p = this.players.get(id); return p ? { x: p.x, y: p.y, z: p.z, h: p.yaw, hp: Math.ceil(p.hp), ink: Math.round(p.ink * 10) / 10, special: Math.floor(p.special), weapon: p.weapon, back: p.out ? Math.round(p.back) : 0 } : null; }
  sheet() { return this.grid.pack(); }
  cars() { return this.rank().map((p, k) => ({ id: p.id, bot: p.bot, pos: k + 1, steer: p.charge, item: p.weapon, t: Math.round(p.bot || p.busy ? this.now : p.t < 0 ? Math.min(this.now, 0) : p.t), x: p.x, y: p.y, z: p.z, h: p.yaw, v: p.pitch, flags: this.flags(p), prog: p.hp })); }
  rank() { const w = this.over ? this.win : -1; return [...this.players.values()].sort((a, b) => (b.team === w) - (a.team === w) || this.points(b) - this.points(a) || b.splats - a.splats || a.outs - b.outs || a.id - b.id); }
  results() { return this.rank().map((p, k) => ({ id: p.id, name: p.name, color: p.color, team: p.team, char: p.char, weapon: p.weapon, pos: k + 1, points: this.points(p), splats: p.splats, outs: p.outs, win: p.team === this.win, bot: p.bot })); }
}
