// Phones as joysticks: seats up to six phones per computer screen and passes everything on at once. It decides nothing else.
// Lives beside Hub (rooms.js) on the same http server. Contract: src/couch/README.md.
import { WebSocketServer } from 'ws';
import { PADS, DOWN_BYTES, UP_BYTES, isKey } from '../../shared/pads.js';

const cleanName = s => (typeof s === 'string' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u115f\u1160\u200b-\u200f\u2028-\u202e\u2060-\u206f\u3164\uffa0<>]/g, '').toWellFormed().trim().slice(0, 14).replace(/[\ud800-\udbff]$/, '');
const cleanToken = s => (typeof s === 'string' && /^[\w-]{12,64}$/.test(s) ? s : null);
const isObj = m => !!m && typeof m === 'object' && !Array.isArray(m);
const safe = f => (...a) => { try { return f(...a); } catch (e) { console.error('pads:', e); } };

const MAX_SOCKETS = 600, MAX_PARTIES = 60, PARTIES_PER_IP = 12, MISSES = 20, MISS_MS = 60000;
const PAD_QUIET = 4000, SCREEN_QUIET = 12000, IDLE_SOCKET = 15000; // ms
const LATE = 65536, MAX_BACKLOG = 1e6; // bytes waiting in one socket: skip joystick packets, give the socket up
// Messages: how many at once, how many a second. A phone sends about 60 packets and a few words, a screen talks to six phones.
const RATE = { bin: [240, 180], text: [60, 15], screen: [2000, 1000] };
const bucket = ([most, perSec], at) => ({ n: most, most, per: perSec / 1000, at });
const take = (b, now) => { b.n = Math.min(b.most, b.n + (now - b.at) * b.per); b.at = now; return b.n >= 1 ? (b.n--, true) : false; };

export class PadHub {
  constructor(now = () => performance.now()) { this.now = now; this.parties = new Map(); this.misses = new Map(); this.socks = new Set(); this.sweptAt = now(); }
  attach(server, path = PADS.path) {
    const wss = this.wss = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 2048 });
    server.on('upgrade', (req, socket, head) => {
      if (req.url.split('?')[0] === path) { socket.setNoDelay?.(true); return wss.handleUpgrade(req, socket, head, ws => this.onSocket(ws, String(req.socket.remoteAddress).slice(0, 64))); }
      // Not ours: the rooms or the dev server take it at once. What nobody answered must not stay open.
      socket.on('error', () => {}); const drop = () => { if (!socket.bytesWritten) socket.destroy(); };
      if (server.listenerCount('upgrade') === 1) drop(); else setTimeout(drop, 3000).unref?.();
    });
    this.timer = setInterval(safe(() => this.sweep()), 500); this.timer.unref?.();
    return wss;
  }
  onSocket(ws, ip) {
    if (this.socks.size >= MAX_SOCKETS) return ws.terminate();
    const now = this.now(), c = { ws, ip, party: null, seat: null, screen: false, born: now, seen: now, bin: bucket(RATE.bin, now), text: bucket(RATE.text, now) }; // party with a seat: a phone. With screen: the computer
    ws.client = c; ws.binaryType = 'nodebuffer'; this.socks.add(c);
    ws.on('message', safe((data, bin) => {
      if (ws.readyState !== 1) return; const t = c.seen = this.now();
      if (bin) { if (take(c.bin, t)) this.onInput(c, data); return; }
      if (!take(c.text, t)) return;
      let m; try { m = JSON.parse(data); } catch { return; } if (isObj(m)) this.onMsg(c, m);
    }));
    ws.on('pong', () => { if (c.screen) c.seen = this.now(); }); // a hidden tab's timers sleep, but the browser still answers
    ws.on('close', safe(() => { this.socks.delete(c); this.dropped(c); }));
    ws.on('error', () => {});
  }
  // The fast path: [1, steer, buttons] from a phone -> [1, seat, steer, buttons] to its screen, in the same tick.
  onInput(c, d) { if (c.seat && d.length === UP_BYTES && d[0] === 1) this.input(c.party, c.seat.seat, d[1], d[2] & 31); }
  input(party, seat, steer, buttons, must = false) {
    const w = party.screen?.ws; if (w?.readyState !== 1 || (!must && w.bufferedAmount > LATE)) return;
    const b = Buffer.allocUnsafe(DOWN_BYTES); b[0] = 1; b[1] = seat; b[2] = steer; b[3] = buttons; w.send(b);
  }
  say(c, o) { if (c?.ws.readyState === 1) c.ws.send(typeof o === 'string' ? o : JSON.stringify(o)); }
  refuse(c, e) { this.say(c, { t: 'err', e }); }
  onMsg(c, m) {
    if (m.t === 'ping') return Number.isFinite(m.c) ? this.say(c, { t: 'pong', c: m.c }) : undefined;
    if (m.t === 'screen') return this.enterScreen(c, m);
    if (m.t === 'pad') return this.enterPad(c, m);
    const P = c.party; if (!P) return;
    if (c.screen) {
      if (m.t === 'down' && isObj(m.m)) { const s = JSON.stringify({ t: 'down', m: m.m }); for (const p of P.pads.values()) if (m.seat === undefined || p.seat === m.seat) this.say(p.client, s); }
      else if (m.t === 'kick') { const p = P.pads.get(m.seat); if (p) { this.part(P, p, 'kicked', 4003); this.tell(P); } }
    } else if (c.seat) {
      if (m.t === 'up' && isObj(m.m)) { if (m.m.k === 'name') c.seat.name = cleanName(m.m.name) || c.seat.name; /* a reloaded screen gets it from here */ this.say(P.screen, { t: 'up', seat: c.seat.seat, m: m.m }); }
      else if (m.t === 'leave') { const p = c.seat; this.input(P, p.seat, 0, 0, true); this.part(P, p); this.tell(P); }
    }
  }
  // ---- the computer
  enterScreen(c, m) {
    const token = cleanToken(m.token); if (!token || c.seat) return this.refuse(c, 'bad');
    let P = [...this.parties.values()].find(q => q.token === token);
    if (c.party && c.party !== P) return this.refuse(c, 'bad');
    if (!P && !(P = this.open(token, c.ip, m.key))) return this.refuse(c, 'busy');
    const old = P.screen; if (old && old !== c) { old.party = null; old.screen = false; old.ws.close(4001, 'replaced'); }
    P.screen = c; P.offSince = 0; c.party = P; c.screen = true; if (c.text.most !== RATE.screen[0]) c.text = bucket(RATE.screen, this.now());
    this.say(c, { t: 'party', key: P.key, pads: this.list(P) }); this.toPads(P, { t: 'screen', on: true });
  }
  // want: the key this screen had before the server was restarted, so the QR code on it stays right
  open(token, ip, want) {
    const all = [...this.parties.values()], mine = all.filter(P => P.ip === ip);
    if (all.length >= MAX_PARTIES || mine.length >= PARTIES_PER_IP) { const old = mine.find(P => !P.screen); if (!old) return null; this.end(old); }
    let key = isKey(want) && !this.parties.has(want) ? want : null;
    for (let k = 0; !key && k < 200; k++) { const s = String(1000 + Math.floor(Math.random() * 9000)); if (!this.parties.has(s)) key = s; }
    if (!key) return null; const P = { key, token, ip, screen: null, offSince: this.now(), pads: new Map() }; this.parties.set(key, P); return P;
  }
  end(P) { for (const p of [...P.pads.values()]) this.part(P, p, 'over', 4004); this.parties.delete(P.key); }
  list(P) { return [...P.pads.values()].sort((a, b) => a.seat - b.seat).map(p => ({ seat: p.seat, name: p.name, on: !!p.client })); }
  tell(P) { this.say(P.screen, { t: 'pads', pads: this.list(P) }); }
  toPads(P, o) { const s = JSON.stringify(o); for (const p of P.pads.values()) this.say(p.client, s); }
  // ---- the phones
  // Four digits are easy to guess. Phones may share an address, so only different wrong keys count, not one phone asking again.
  slow(ip) { const m = this.misses.get(ip); return !!m && this.now() - m.at < MISS_MS && m.keys.size >= MISSES; }
  miss(ip, key) {
    const m = this.misses.get(ip), now = this.now(); if (this.misses.size > 5000) this.misses.clear();
    if (!m || now - m.at >= MISS_MS) this.misses.set(ip, { at: now, keys: new Set([key]) }); else m.keys.add(key);
  }
  enterPad(c, m) {
    const token = cleanToken(m.token); if (!token || c.screen) return this.refuse(c, 'bad'); if (!isKey(m.k)) return this.refuse(c, 'nokey');
    const P = this.parties.get(m.k); let p = P && [...P.pads.values()].find(q => q.token === token);
    if (!p && this.slow(c.ip)) return this.refuse(c, 'slow');
    if (!P) { this.miss(c.ip, m.k); return this.refuse(c, 'nokey'); }
    if (!p && P.pads.size >= PADS.max) return this.refuse(c, 'full');
    for (const Q of this.parties.values()) if (Q !== P) for (const q of Q.pads.values()) if (q.token === token) { this.part(Q, q); this.tell(Q); } // one phone, one screen
    if (c.seat && c.seat !== p) { const Q = c.party; this.part(Q, c.seat); this.tell(Q); }
    if (!p) { let seat = 0; while (P.pads.has(seat)) seat++; p = { seat, token, name: '', client: null, offSince: 0 }; P.pads.set(seat, p); }
    else if (p.client && p.client !== c) { const old = p.client; old.party = old.seat = null; old.ws.close(4001, 'replaced'); this.input(P, p.seat, 0, 0, true); }
    p.name = cleanName(m.name) || p.name; p.client = c; p.offSince = 0; c.party = P; c.seat = p;
    this.say(c, { t: 'seat', seat: p.seat }); this.say(c, { t: 'screen', on: !!P.screen }); this.tell(P);
  }
  // Takes a phone's seat away
  part(P, p, why, code) { const c = p.client; P.pads.delete(p.seat); p.client = null; if (!c) return; c.party = c.seat = null; if (why) { this.refuse(c, why); c.ws.close(code, why); } }
  dropped(c) {
    const P = c.party, p = c.seat; c.party = c.seat = null; if (!P) return;
    if (c.screen) { if (P.screen !== c) return; P.screen = null; P.offSince = this.now(); return this.toPads(P, { t: 'screen', on: false }); }
    if (p?.client !== c) return; p.client = null; p.offSince = this.now(); this.input(P, p.seat, 0, 0, true); this.tell(P); // nobody keeps the gas down for a lost phone
  }
  sweep() {
    const now = this.now(), slept = now - this.sweptAt > 3000; this.sweptAt = now;
    for (const c of [...this.socks]) {
      if (slept) c.seen = now; // this computer was asleep or stuck, so nobody could be heard
      const quiet = c.screen ? (c.ws.ping ? SCREEN_QUIET : 90000) : PAD_QUIET;
      if (now - c.seen > quiet || c.ws.bufferedAmount > MAX_BACKLOG || (!c.party && now - c.born > IDLE_SOCKET)) { this.socks.delete(c); this.dropped(c); c.ws.terminate(); } // 'close' can come late on a dead line
      else if (c.screen && c.ws.ping && now - (c.pinged || 0) > 3000) { c.pinged = now; c.ws.ping(); }
    }
    for (const [ip, m] of this.misses) if (now - m.at >= MISS_MS) this.misses.delete(ip);
    for (const P of [...this.parties.values()]) {
      let gone = false; for (const p of [...P.pads.values()]) if (!p.client && now - p.offSince > PADS.keepMs) { this.part(P, p); gone = true; } if (gone) this.tell(P);
      if (!P.screen && now - P.offSince > PADS.screenKeepMs) this.end(P);
    }
  }
  close(code = 1012) { clearInterval(this.timer); for (const c of this.socks) c.ws.close(code, 'restart'); this.parties.clear(); }
}
