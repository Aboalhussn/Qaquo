import { WebSocketServer } from 'ws';
import { CFG, COLORS, FLAG } from '../../shared/config.js';
import { layoutOf } from '../../shared/race/index.js';
import { readUp, packSnap } from '../../shared/protocol.js';
import { RULES, TEAMS, CHARACTERS } from '../../shared/battle/config.js';
import { PLACES, isChoice, drawPlace } from '../../shared/places/index.js';
import { CUP, Cup } from '../../shared/cup.js';
import { RULES as PAINT, PAINTERS } from '../../shared/paint/config.js';
import { cleanLook } from '../../shared/skins/index.js';
import { Battle, smallTeam, okChar } from './battle.js';
import { PaintMatch, okWeapon, okPainter } from './paint.js';
import { RULES as BOMB, LEVELS } from '../../shared/bomb/config.js';
import { TOYS, okToy } from '../../shared/bomb/cast.js';
import { BombMatch } from './bomb.js';

const cleanName = s => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u115f\u1160\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\uffa0<>]/g, '').toWellFormed().trim().slice(0, 14).replace(/[\ud800-\udbff]$/, '');
const cleanToken = s => (typeof s === 'string' && /^[\w-]{12,64}$/.test(s) ? s : null);
const isCode = s => typeof s === 'string' && /^\d{4}$/.test(s);
const int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d);

const MAX_ROOMS = 400, ROOMS_PER_IP = 40, MAX_BACKLOG = 1e6;
// One process holds every game, so a bug in one handler must not end the others.
const safe = (f, failed) => (...a) => { try { return f(...a); } catch (e) { console.error('rooms:', e); failed?.(); } };

export class Hub {
  constructor(now = Date.now) { this.rooms = new Map(); this.now = now; this.misses = new Map(); }
  newCode() {
    for (let k = 0; k < 200; k++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!this.rooms.has(c)) return c; }
    return null;
  }
  // Four digits are easy to guess, so wrong codes are limited per address.
  tooManyMisses(ip) { const m = this.misses.get(ip); return m && this.now() - m.at < 60000 && m.n >= 15; }
  miss(ip) {
    const m = this.misses.get(ip);
    if (this.misses.size > 5000) this.misses.clear();
    if (!m || this.now() - m.at > 60000) this.misses.set(ip, { n: 1, at: this.now() }); else m.n++;
  }
  open(code, ip) {
    if (!code || this.rooms.size >= MAX_ROOMS) return null;
    const mine = [...this.rooms.values()].filter(r => r.ip === ip);
    if (mine.length >= ROOMS_PER_IP) { const old = mine.find(r => !r.players.size); if (!old) return null; old.stop(); this.rooms.delete(old.code); }
    const room = new Room(this, code); room.ip = ip; this.rooms.set(code, room); return room;
  }
  attach(server, path = '/ws') {
    const wss = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 2048 });
    server.on('upgrade', (req, socket, head) => {
      if (req.url.split('?')[0] === path) return wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
      socket.on('error', () => {}); if (server.listenerCount('upgrade') === 1) socket.destroy(); // the dev server has its own sockets
    });
    wss.on('connection', (ws, req) => this.onSocket(ws, String(req.headers['x-nf-client-connection-ip'] || req.socket.remoteAddress).slice(0, 64)));
    this.wss = wss;
    this.timer = setInterval(safe(() => this.sweep()), 2000); this.timer.unref?.();
    return wss;
  }
  onSocket(ws, ip) {
    const c = { ws, ip, room: null, p: null, seen: this.now(), budget: 120, budgetAt: this.now() };
    ws.client = c; ws.binaryType = 'nodebuffer';
    ws.on('message', safe((data, bin) => {
      if (ws.readyState !== 1) return; // replaced or closing
      const now = c.seen = this.now();
      c.budget = Math.min(160, c.budget + (now - c.budgetAt) * 0.08); c.budgetAt = now;
      if (--c.budget < 0) return; // flooding: drop
      if (bin) { if (c.room) c.room.onState(c.p, data); return; }
      let m; try { m = JSON.parse(data); } catch { return; }
      if (m && typeof m === 'object') this.onMsg(c, m);
    }));
    ws.on('close', safe(() => { if (c.p && c.p.client === c) c.room.dropped(c.p); }));
    ws.on('error', () => {});
  }
  onMsg(c, m) {
    const say = o => c.ws.readyState === 1 && c.ws.send(JSON.stringify(o));
    if (m.t === 'ping') return say({ t: 'pong', c: m.c, s: this.now() });
    if (m.t === 'create' || m.t === 'join' || m.t === 'rejoin') {
      const token = cleanToken(m.token), name = cleanName(m.name);
      if (!token) return say({ t: 'err', e: 'bad' });
      if (!name) return say({ t: 'err', e: 'name' });
      if (c.room && !(m.t !== 'create' && m.code === c.room.code && token === c.p.token)) c.room.leave(c.p);
      let room; const other = m.v !== CFG.v && (m.v > CFG.v ? 'newer' : 'old');
      if (m.t === 'create') {
        if (other) return say({ t: 'err', e: other });
        room = this.open(this.newCode(), c.ip);
        if (!room) return say({ t: 'err', e: 'busy' });
      } else {
        if (!isCode(m.code)) return say({ t: 'err', e: 'noroom' });
        room = this.rooms.get(m.code);
        if (this.tooManyMisses(c.ip) && !room?.seat(token)) return say({ t: 'err', e: 'slow' });
        if (other) { if (!room) this.miss(c.ip); else if (other === 'old') room.outdated(name); return say({ t: 'err', e: room || m.t === 'rejoin' ? other : 'noroom' }); }
        // After a server restart the friends' phones bring the same room back.
        if (!room && m.t === 'rejoin' && (room = this.open(m.code, c.ip))) this.miss(c.ip); // counts as a guess
        if (!room) { this.miss(c.ip); return say({ t: 'err', e: 'noroom' }); }
      }
      const e = room.enter(c, token, name, m);
      if (e) return say({ t: 'err', e });
      return;
    }
    if (c.room) c.room.onMsg(c.p, m);
  }
  sweep() {
    const now = this.now();
    for (const ws of this.wss?.clients || []) if (now - ws.client.seen > 15000 || ws.bufferedAmount > MAX_BACKLOG) ws.terminate();
    for (const [ip, m] of this.misses) if (now - m.at > 60000) this.misses.delete(ip);
    for (const r of this.rooms.values()) r.sweep(now);
  }
  close(code = 1012) { clearInterval(this.timer); for (const r of this.rooms.values()) r.stop(); for (const ws of this.wss?.clients || []) ws.close(code, 'restart'); }
}

class Room {
  constructor(hub, code) {
    this.hub = hub; this.code = code; this.players = new Map(); this.state = 'lobby'; this.host = -1; this.raceNo = 0;
    this.laps = CFG.laps; this.track = PLACES.race[0].id; this.emptySince = 0; this.startAt = 0;
    this.kind = 'race'; this.mode = RULES.modes[0]; this.arena = PLACES.war[0].id; this.minutes = RULES.defaultMinutes; this.battle = null; // war, or the paint or bomb match
    this.last = {}; // the place each mode played last
    this.map = PLACES.paint[0].id; this.pminutes = PAINT.defaultMinutes; this.size = PAINT.defaultSize; this.skill = 0.5; // paint
    this.yard = PLACES.bomb[0].id; this.fill = BOMB.defaultFill; this.bombs = 0; this.bombAt = 0; // bomb: rounds played to their end; bombAt: a level that something else decides (the cup), 0 = the room's own
    this.cup = null; this.own = null; this.nextT = null; // the cup while it is chosen or runs; the host's own settings meanwhile
  }
  now() { return this.hub.now(); }
  // Somebody with an older game knocked: their own game can't say it well, so the people inside are told
  outdated(name) { const now = this.now(); if (now - (this.toldOld || 0) < 3000) return; this.toldOld = now; this.all({ t: 'old', name }); }
  seat(token) { return [...this.players.values()].find(q => q.token === token); }
  enter(c, token, name, m) {
    let p = this.seat(token); const fresh = !p;
    if (!p) {
      if (this.players.size >= CFG.maxPlayers) return 'full';
      let id = 0; while (this.players.has(id)) id++;
      p = { id, token, name, color: id, racing: false, team: smallTeam([...this.players.values()].map(q => q.team)), ownTeam: false, char: this.freeChar(), pchar: this.freeChar(PAINTERS, 'pchar', id), weapon: 0, look: [], bchar: this.freeChar(TOYS, 'bchar', id) }; // look: the skins they wear; pchar: who they are in paint mode, bchar: in bomb mode
      this.players.set(id, p); this.setColor(p, id); // someone may have picked this seat's colour
    } else if (p.client && p.client !== c) { const old = p.client; p.client = null; old.room = old.p = null; old.ws.close(4001, 'replaced'); }
    p.name = name; if (m.look) p.look = cleanLook(m.look); p.client = c; p.offSince = 0; c.room = this; c.p = p; this.emptySince = 0;
    if (Number.isInteger(m.color)) this.setColor(p, m.color);
    this.war?.online(p.id, true); const meet = () => { const m = JSON.stringify({ t: 'room', ...this.info() }); for (const q of this.players.values()) if (q !== p) this.to(q, m); }; // the others know name and skins before the match puts somebody new among them
    if (fresh) { this.setWar(p, m); if (okPainter(m.char) && !okPainter(m.pchar)) p.pchar = m.char; if (this.paint) p.team = smallTeam([...this.players.values()].filter(q => q !== p).map(q => q.team)); if (this.war && !this.war.over) { p.racing = true; meet(); this.war.join(p); } } // war: a late friend plays at once
    if (!fresh && this.war && (this.paint || this.cup) && !this.war.over && !this.war.players.has(p.id)) { p.racing = true; meet(); this.war.join(p); } // was away when it started
    if (!fresh && this.bomb && !this.bomb.over && !this.bomb.players.has(p.id)) { p.racing = true; meet(); this.bomb.join(p); }
    this.cupBack(p);
    if (!this.players.has(this.host) || !this.players.get(this.host).client) this.host = p.id;
    this.to(p, { t: 'joined', v: CFG.v, you: p.id, ...this.info(), race: this.raceInfo(p) }); if (this.paint) this.bin(p, this.packet(4, this.paint.sheet()));
    if (this.state === 'results' && this.lastResults) this.to(p, { t: 'results', ...this.lastWar, list: this.lastResults, room: this.info() });
    this.sync();
    return null;
  }
  setColor(p, color) {
    if (int(color, 0, COLORS.length - 1, -1) < 0) return;
    if (![...this.players.values()].some(q => q !== p && q.color === color)) p.color = color;
    else if ([...this.players.values()].some(q => q !== p && q.color === p.color)) { let k = 0; while ([...this.players.values()].some(q => q !== p && q.color === k)) k++; p.color = k; }
  }
  // ---- war, paint and bomb: the same calls, other rules
  get war() { return this.state === 'racing' ? this.battle : null; }
  get paint() { return this.war?.kind === 'paint' ? this.battle : null; }
  get bomb() { return this.war?.kind === 'bomb' ? this.battle : null; }
  get bombLevel() { return Math.min(LEVELS.length, this.bombAt || 1 + this.bombs); }
  freeChar(list = CHARACTERS, key = 'char', id = 0) { const used = [...this.players.values()].map(p => p[key]), c = list.find(k => !used.includes(k.id)); return c ? c.id : id % list.length; }
  setWar(p, m) { if (okToy(m.bchar)) p.bchar = m.bchar; if (this.kind === 'bomb') { if (okToy(m.char)) p.bchar = m.char; } else if (this.kind === 'paint') { if (okPainter(m.char)) p.pchar = m.char; } else if (okChar(m.char)) p.char = m.char; if (okChar(m.wchar)) p.char = m.wchar; if (okPainter(m.pchar)) p.pchar = m.pchar; if (okWeapon(m.weapon)) p.weapon = m.weapon; if (TEAMS.some(T => T.id === m.team)) { p.team = m.team; p.ownTeam = true; } }
  // People who did not choose a team move over when the teams are uneven
  balance() {
    const all = [...this.players.values()], n = k => all.filter(p => p.team === k).length;
    for (let k = 0; k < 6; k++) { const big = n(0) > n(1) ? 0 : 1; if (n(big) - n(1 - big) < 2) return; const p = all.findLast(q => q.team === big && !q.ownTeam); if (!p) return; p.team = 1 - big; }
  }
  // ---- the cup. While it is chosen its rounds are ordinary matches with the cup's settings; `kind` is the round that runs or comes next.
  setCup(on, length) {
    this.lift(); if (!on) return; this.own = Object.fromEntries(['kind', 'laps', 'minutes', 'pminutes', 'size', 'mode', 'track', 'arena', 'map', 'yard', 'fill', 'bombAt'].map(k => [k, this[k]]));
    this.cup = new Cup({ length: length ?? this.cupLength, last: this.last, random: this.hub.random }); this.cupLength = this.cup.length; this.fit();
  }
  lift() { if (!this.cup) return; clearTimeout(this.nextT); this.cup = null; Object.assign(this, this.own); this.own = null; }
  fit() { Object.assign(this, this.cup.settings, { kind: this.cup.kind, bombAt: CUP.bombLevel, fill: BOMB.defaultFill }); }
  // Somebody came in while it runs. When everybody's line was broken, the others get a moment to come back too
  cupBack(p) { const c = this.cup; if (!c?.on) return; c.seat(p.token, p); if (this.state === 'results' && !c.over && c.times.drawAt - this.now() < CUP.backMs && ![...this.players.values()].some(q => q !== p && q.client)) this.comes(CUP.backMs); }
  // The host's start: a new cup begins with its first draw; in a break the points are put away and the draw comes at once
  startCup(here) {
    let c = this.cup; if (c.on && !c.over) { if (this.state === 'results' && this.now() < c.times.drawAt) { this.comes(0); this.sync(); } return; }
    if (here.length < CUP.least) return; if (c.over) this.setCup(true); c = this.cup; c.begin(); this.fit(); for (const p of this.players.values()) { p.lastPos = undefined; p.racing = false; c.seat(p.token, p); }
    this.state = 'results'; this.lastResults = this.lastWar = null; this.comes(500); this.sync();
  }
  playCup(here) {
    this.fit(); if (this.kind === 'paint') { const t = this.cup.teams(here.map(p => p.id)); for (const p of this.players.values()) { p.team = t.get(p.id) ?? 0; p.ownTeam = false; } } this.play(here);
  }
  // A round is over: its points, and the next one comes by itself even when the host is away
  scored(list, win) {
    const c = this.cup; if (!c?.on) return; for (const p of this.players.values()) c.seat(p.token, p); c.finish(list.filter(r => !r.bot), win); if (c.over) return; this.kind = c.kind; this.comes(CUP.tableMs);
  }
  // The draw begins after `wait` ms; everybody sees it land at the same moment, then the round starts, also when the host is away
  comes(wait) { this.cup.rest(this.now(), wait); this.wake(this.cup.times.nextAt - this.now()); }
  wake(ms) { clearTimeout(this.nextT); this.nextT = setTimeout(safe(() => { if (!this.cup?.on || this.cup.over || this.state !== 'results') return; const here = [...this.players.values()].filter(p => p.client); if (here.length) this.playCup(here); else if (this.players.size) this.wake(CUP.retryMs); }), ms); this.nextT.unref?.(); }
  startWar(here) {
    if (this.mode === 'teams' && TEAMS.some(T => !here.some(p => p.team === T.id))) return;
    let battle = null; battle = new Battle({ mode: this.mode, arena: this.place('war', this.arena), minutes: this.minutes, send: (e, only) => { if (this.battle === battle) this.told('war', e, only); } }); this.begin(battle, here, RULES.buyMs);
  }
  startPaint(here) {
    if (!this.size && [0, 1].some(k => !here.some(p => p.team === k))) return;
    let match = null; match = new PaintMatch({ map: this.place('paint', this.map), minutes: this.pminutes, size: this.size, skill: this.skill, send: (e, only) => { if (this.battle === match) this.told('paint', e, only); }, ink: d => { if (this.battle === match) { const b = this.packet(3, d); for (const p of this.players.values()) this.bin(p, b); } } }); this.begin(match, here, PAINT.countdownMs);
  }
  startBomb(here) {
    if (here.length < 2 && !this.fill) return; // nobody to hand it to
    let match = null; match = new BombMatch({ yard: this.place('bomb', this.yard), level: this.bombLevel, fill: this.fill, send: (e, only) => { if (this.battle === match) this.told('bomb', e, only); } }); this.begin(match, here, BOMB.countdownMs);
  }
  // The chosen place, or a drawn one when the choice is random; everybody hears it with the start
  place(kind, choice) { return (this.last[kind] = drawPlace(kind, choice, this.last[kind], this.hub.random)); }
  told(t, e, only) { const o = JSON.stringify({ t, e }); if (only === undefined) this.all(o); else { const p = this.players.get(only); if (p) this.to(p, o); } }
  // Paint: 3 = new drops [3, race, count16, drops], 4 = the whole sheet [4, race, packed]
  packet(kind, d) { const h = kind === 3 ? 4 : 2, b = new Uint8Array(h + d.length); b[0] = kind; b[1] = this.raceNo & 255; if (kind === 3) { const n = d.length / 8; b[2] = n >> 8; b[3] = n & 255; } b.set(d, h); return b; }
  bin(p, b) { const w = p.client?.ws; if (w && w.readyState === 1) w.send(b); } // never skipped: the sheets must stay equal
  begin(battle, here, countdownMs) {
    battle.addAll(here); this.battle = battle;
    this.state = 'racing'; this.raceNo++; this.startAt = this.now() + countdownMs; this.endAt = 0; this.evNo = 0; this.grid = null;
    for (const p of this.players.values()) p.racing = here.includes(p);
    this.all({ t: 'start', race: this.raceInfo(), room: this.info() }); this.run();
  }
  run() { this.stop(); this.loop = setInterval(safe(() => this.tick(), () => this.toLobby()), 1000 / CFG.tickHz); }
  // Everybody has done their shopping: no need to wait for the rest of the time
  hurry() { const b = this.war, at = this.now() + RULES.readyMs; if (!b?.allReady || at >= this.startAt || !b.allReady()) return; this.startAt = at; b.now = this.clock(); this.all({ t: 'war', e: { k: 'go', at } }); }
  clock() { return this.now() - this.startAt; }
  tickWar() {
    const b = this.battle, now = this.now(), t = now - this.startAt, paint = b.kind === 'paint', bomb = b.kind === 'bomb'; if (!(paint || bomb ? b.people : b.players.size)) return this.toLobby();
    b.tick(t); const buf = packSnap(this.raceNo, t, b.cars().map(c => ({ ...c, flags: c.flags | (c.bot || this.players.get(c.id)?.client ? 0 : FLAG.OFFLINE) })));
    for (const p of this.players.values()) { const w = p.client?.ws; if (w && w.readyState === 1 && w.bufferedAmount < 16000) w.send(buf); }
    if (b.over && !this.endAt) this.endAt = now + (bomb ? BOMB : paint ? PAINT : { endShowMs: RULES.resultsDelayMs }).endShowMs;
    if (!this.endAt || now < this.endAt) return;
    this.stop(); this.state = 'results'; const list = this.lastResults = b.results(); this.lastWar = bomb ? { kind: 'bomb', level: b.level } : paint ? { kind: 'paint', share: b.share(), win: b.win } : { kind: 'war', mode: b.mode, teams: b.teams ? [...b.total] : null }; this.battle = null; this.scored(list, b.win);
    if (bomb && b.lost?.length && !this.bombAt) this.bombs++; // the next round is a level harder; one that was stopped does not count
    for (const p of this.players.values()) p.racing = false;
    this.all({ t: 'results', ...this.lastWar, list, room: this.info() });
  }
  info() {
    return { code: this.code, state: this.state, host: this.host, laps: this.laps, track: this.track, map: this.map, max: CFG.maxPlayers, kind: this.kind, mode: this.mode, arena: this.arena, minutes: this.minutes, pminutes: this.pminutes, size: this.size, skill: this.skill, cup: this.cup && this.cup.info(),
      yard: this.yard, fill: this.fill, level: this.bombLevel,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, color: p.color, on: !!p.client, racing: p.racing, team: p.team, char: this.kind === 'bomb' ? p.bchar : this.kind === 'paint' ? p.pchar : p.char, bchar: p.bchar, wchar: p.char, pchar: p.pchar, weapon: p.weapon, look: p.look })) };
  }
  raceInfo(p) {
    if (this.state !== 'racing') return null;
    if (this.paint) return { kind: 'paint', no: this.raceNo, at: this.startAt, map: this.last.paint, ...this.battle.info(), me: p ? this.battle.mine(p.id) : null };
    if (this.bomb) return { kind: 'bomb', no: this.raceNo, at: this.startAt, ...this.battle.info(), me: p ? this.battle.mine(p.id) : null };
    if (this.battle) { const q = p && this.battle.players.get(p.id); return { kind: 'war', no: this.raceNo, at: this.startAt, ...this.battle.info(), me: q ? { x: q.x, y: q.y, z: q.z, h: q.yaw, hp: q.hp, ...this.battle.arms(q) } : null }; }
    const me = p && p.racing && !p.fin ? { x: p.x, y: p.y, z: p.z, h: p.h, prog: p.prog, laps: p.lapTimes } : null;
    return { no: this.raceNo, at: this.startAt, track: this.last.race, laps: this.laps, me, grid: this.grid, fin: this.finishers() };
  }
  to(p, o) { const w = p.client?.ws; if (w && w.readyState === 1) w.send(typeof o === 'string' ? o : JSON.stringify(o)); }
  all(o) { const s = typeof o === 'string' ? o : JSON.stringify(o); for (const p of this.players.values()) this.to(p, s); }
  sync() { this.all({ t: 'room', ...this.info() }); }
  onMsg(p, m) {
    const host = p.id === this.host;
    if (m.t === 'leave') return this.leave(p);
    // Race events (item used, box taken, hit...). The racing code gives them meaning; the server only passes them on in one order.
    if (m.t === 'ev') { if (this.state !== 'racing' || !p.racing || !m.e || typeof m.e !== 'object' || JSON.stringify(m.e).length > 400) return; return this.all({ t: 'ev', from: p.id, at: this.now() - this.startAt, n: ++this.evNo, e: m.e }); }
    if (m.t === 'war' || m.t === 'paint') { if (this.war && p.racing && m.t === (this.battle.kind || 'war')) { if (m.t === 'paint' && m.k === 'weapon' && okWeapon(m.w)) p.weapon = m.w; // also for the next match
      this.war.now = this.clock(); this.war.ask(p.id, m); if (m.t === 'war' && m.k === 'ready') this.hurry(); } return; }
    if (m.t === 'bomb') { if (this.bomb && p.racing) { this.bomb.now = this.clock(); this.bomb.ask(p.id, m); } return; }
    if (m.t === 'set') { if (this.state !== 'racing' && Number.isInteger(m.color)) this.setColor(p, m.color); if (this.state !== 'racing') { this.setWar(p, m); this.balance(); } const n = m.name && cleanName(m.name); if (n) p.name = n; if (m.look) p.look = cleanLook(m.look); if (this.cup?.on) this.cup.seat(p.token, p); return this.sync(); }
    if (m.t === 'cfg' && host && this.state !== 'racing') { if (this.cup?.on && !this.cup.over) return; // its rounds are fixed
      const length = CUP.lengths.includes(m.length) ? m.length : undefined;
      if (m.kind === 'cup' || (this.cup && length)) { if (!this.cup || this.cup.on) this.setCup(true, length); else { if (length) { this.cupLength = length; const { places } = this.cup; this.cup = new Cup({ length, places, random: this.hub.random }); } this.fit(); } return this.sync(); }
      if (this.cup) { if (m.places) { if (this.cup.on) this.setCup(true); else { this.cup.redraw(); this.fit(); } return this.sync(); } if (!CUP.modes.includes(m.kind)) return; this.lift(); }
      if (CFG.lapChoices.includes(m.laps)) this.laps = m.laps;
      if (m.kind === 'bomb') this.kind = m.kind; if (isChoice('bomb', m.yard)) this.yard = m.yard; if (BOMB.fills.includes(m.fill)) this.fill = m.fill;
      if (m.kind === 'race' || m.kind === 'war' || m.kind === 'paint') this.kind = m.kind; if (RULES.modes.includes(m.mode)) this.mode = m.mode; if (isChoice('race', m.track)) this.track = m.track; if (isChoice('war', m.arena)) this.arena = m.arena; if (isChoice('paint', m.map)) this.map = m.map; if (RULES.minutes.includes(m.minutes)) this.minutes = m.minutes;
      if (PAINT.minutes.includes(m.pminutes)) this.pminutes = m.pminutes; if (m.size === 0 || PAINT.sizes.includes(m.size)) this.size = m.size; if (typeof m.skill === 'number' && m.skill >= 0 && m.skill <= 1) this.skill = m.skill; return this.sync(); }
    if (m.t === 'has') { if (typeof m.track !== 'string') return; p.has = m.track.slice(0, 24); this.go(); return; }
    if (m.t === 'start' && host && this.state !== 'racing') return this.start();
    if (m.t === 'end' && host && this.state === 'racing' && this.now() > this.startAt) { if (this.paint || this.bomb) { this.war.now = this.clock(); this.war.whistle(); } else this.endAt = this.now(); return; } // the host may stop a race
    if (m.t === 'lobby' && host && this.state === 'results') { this.state = 'lobby'; if (this.cup?.on) this.setCup(true); return this.sync(); } // a cup that is left ends here
  }
  allHave(here) { const id = this.road.id; return here.every(p => id === 'island' || p.has === id); }
  start() {
    const here = [...this.players.values()].filter(p => p.client);
    if (!here.length) return; if (this.cup) this.startCup(here); else this.play(here);
  }
  play(here) {
    if (this.kind === 'war') return this.startWar(here); if (this.kind === 'paint') return this.startPaint(here);
    if (this.kind === 'bomb') return this.startBomb(here);
    this.battle = null; this.lastWar = null;
    this.state = 'racing'; this.raceNo++; this.startAt = this.now() + CFG.countdownMs; this.firstFin = 0; this.endAt = 0; this.evNo = 0;
    for (const p of this.players.values()) p.racing = false;
    // Phones that still have to build the track get time for it; the green light comes as soon as everybody has it.
    this.road = layoutOf(this.place('race', this.track)); if (!this.allHave(here)) { this.startAt = this.now() + CFG.trackWaitMs; this.waiting = true; } else this.waiting = false;
    // Last race's winner starts at the back, which keeps rematches close.
    here.sort((a, b) => (b.lastPos ?? 1.5) - (a.lastPos ?? 1.5) || a.id - b.id);
    this.grid = {};
    here.forEach((p, k) => {
      const g = this.road.TRACK.grid(k), h = Math.atan2(-Math.sin(g.h), -Math.cos(g.h)); this.grid[p.id] = k;
      Object.assign(p, { racing: true, x: g.x, y: g.y, z: g.z, h, v: 0, steer: 0, item: 0, flags: 0, i: g.i, prog: g.prog, maxProg: 0, t: -CFG.trackWaitMs, fin: 0, lapTimes: [], lapAt: 0, pos: k + 1 });
    });
    this.all({ t: 'start', race: this.raceInfo(), room: this.info() });
    this.run();
  }
  // Everybody has the track now: the usual countdown from here
  go() { if (!this.waiting || this.state !== 'racing' || this.battle) return; const at = this.now() + CFG.countdownMs; if (at >= this.startAt || !this.allHave([...this.players.values()].filter(p => p.racing && p.client))) return; this.waiting = false; this.startAt = at; for (const p of this.players.values()) p.t = -CFG.countdownMs; this.all({ t: 'at', no: this.raceNo, at }); }
  onState(p, buf) {
    if (this.state !== 'racing' || !p.racing) return;
    const u = readUp(new DataView(buf.buffer, buf.byteOffset, buf.byteLength));
    if (!u || u.race !== (this.raceNo & 255)) return;
    if (this.battle) { this.battle.now = this.clock(); const f = this.battle.move(p.id, u); if (f) this.to(p, { t: 'fix', ...f }); return; }
    const now = this.now() - this.startAt;
    if (u.t > now + 250) u.t = now;
    if (u.t <= p.t) return;
    if (p.fin) { if (Math.hypot(u.x - p.x, u.z - p.z) < (u.t - p.t) * 0.085 + 12) Object.assign(p, { x: u.x, y: u.y, z: u.z, h: u.h, v: u.v, steer: u.steer, flags: u.flags | FLAG.FINISHED, t: u.t }); return; } // rolls out after the line, only for show
    if (u.t < 0) { p.t = u.t; return; } // nobody moves before the green light
    const T = this.road.TRACK, dist = Math.hypot(u.x - p.x, u.z - p.z), dt = Math.min(2000, u.t - Math.max(0, p.t));
    if (dist > dt * 0.085 + 12) { this.to(p, { t: 'fix', x: p.x, y: p.y, z: p.z, h: p.h }); p.t = u.t; return; }
    const q = this.road.groundAt(u.x, u.z, p.i), was = p.prog, before = p.t;
    p.prog += T.wrap(q.s - ((p.prog % T.length) + T.length) % T.length);
    Object.assign(p, { x: u.x, y: u.y, z: u.z, h: u.h, v: u.v, steer: u.steer, item: u.item, flags: u.flags, i: q.i, t: u.t });
    if (p.prog > p.maxProg) {
      const L = T.length, lap = Math.floor(p.maxProg / L), nl = Math.floor(p.prog / L);
      p.maxProg = p.prog;
      if (nl > lap && nl >= 1 && p.lapTimes.length < nl) {
        const f = p.prog > was ? (nl * L - was) / (p.prog - was) : 1, at = Math.round(before + (u.t - before) * Math.max(0, Math.min(1, f)));
        const ms = at - p.lapAt; p.lapAt = at; p.lapTimes.push(ms);
        if (nl >= this.laps) this.finish(p, at);
        else this.all({ t: 'lap', id: p.id, lap: nl, ms });
      }
    }
  }
  finishers() { return [...this.players.values()].filter(p => p.racing && p.fin).sort((a, b) => a.fin - b.fin).map(p => ({ id: p.id, ms: p.fin })); }
  finish(p, at) {
    p.fin = at; p.flags |= FLAG.FINISHED;
    if (!this.firstFin) this.firstFin = this.now();
    this.all({ t: 'fin', id: p.id, ms: at, pos: this.finishers().findIndex(f => f.id === p.id) + 1, grace: CFG.finishGraceMs });
  }
  rank() {
    const r = [...this.players.values()].filter(p => p.racing).sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.prog - a.prog));
    r.forEach((p, k) => { p.pos = k + 1; });
    return r;
  }
  tick() {
    if (this.battle) return this.tickWar();
    const now = this.now(), r = this.rank();
    if (!r.length) return this.toLobby();
    const buf = packSnap(this.raceNo, now - this.startAt, r.map(p => ({ ...p, flags: p.flags | (p.client ? 0 : FLAG.OFFLINE) })));
    for (const p of this.players.values()) { const w = p.client?.ws; if (w && w.readyState === 1 && w.bufferedAmount < 16000) w.send(buf); }
    const left = r.filter(p => !p.fin && p.client);
    if (!this.endAt && this.firstFin && !left.length) this.endAt = now + CFG.resultsDelayMs;
    if (!this.endAt && this.firstFin && now - this.firstFin > CFG.finishGraceMs) this.endAt = now;
    if (!this.endAt && now - this.startAt > 15 * 60000) this.endAt = now;
    if (this.endAt && now >= this.endAt) this.results(r);
  }
  results(r) {
    this.stop(); this.state = 'results';
    r.forEach(p => { p.lastPos = p.pos; });
    const list = this.lastResults = r.map(p => ({ id: p.id, name: p.name, color: p.color, pos: p.pos, ms: p.fin || 0, best: p.lapTimes.length ? Math.min(...p.lapTimes) : 0 })); this.lastWar = null; this.scored(list);
    for (const p of this.players.values()) p.racing = false;
    this.all({ t: 'results', list, room: this.info() });
  }
  toLobby() { this.stop(); this.battle = null; if (this.cup?.on) this.setCup(true); for (const p of this.players.values()) p.racing = false; this.state = 'lobby'; this.sync(); }
  stop() { clearInterval(this.loop); clearTimeout(this.nextT); this.loop = null; }
  dropped(p) { p.client = null; p.has = null; this.go(); this.war?.online(p.id, false); p.offSince = this.now(); this.pickHost(); this.sync(); }
  leave(p) {
    if (p.client) { p.client.room = p.client.p = null; p.client = null; }
    this.players.delete(p.id); this.cup?.drop(p.token); this.war?.remove(p.id); if (this.state !== 'racing') this.balance(); if (this.grid) delete this.grid[p.id]; this.pickHost(); this.sync(); this.go();
    if (!this.players.size) this.emptySince = this.now();
  }
  pickHost() {
    if (this.players.get(this.host)?.client) return;
    const n = [...this.players.values()].find(p => p.client); if (n) this.host = n.id;
  }
  sweep(now) {
    for (const p of [...this.players.values()]) if (!p.client && now - p.offSince > CFG.reconnectKeepMs) this.leave(p);
    if (!this.players.size) { this.emptySince ||= now; if (now - this.emptySince > CFG.emptyRoomMs) { this.stop(); this.hub.rooms.delete(this.code); } }
  }
}
