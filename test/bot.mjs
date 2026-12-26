// A scripted player for tests. It speaks the real protocol and glides along the road (or a shortcut).
import WebSocket from 'ws';
import { TRACK as T, CUTS, groundAt } from '../shared/layout.js';
import { packUp, readSnap } from '../shared/protocol.js';
export class Bot {
  constructor(url, name, o = {}) { Object.assign(this, { url, name, token: 'bot' + Math.random().toString(36).slice(2).padEnd(14, 'x'), now: Date.now, skill: 1, lane: 0, log: [], snaps: 0 }, o); }
  open(first) {
    return new Promise((ok, bad) => {
      const ws = this.ws = new WebSocket(this.url); ws.binaryType = 'arraybuffer';
      ws.on('open', () => { ws.send(JSON.stringify({ v: 2, name: this.name, token: this.token, v: 2, ...first })); this.ping = setInterval(() => ws.readyState === 1 && ws.send('{"t":"ping","c":1}'), 200); });
      ws.on('error', bad); ws.on('close', c => { this.closed = c; clearInterval(this.loop); clearInterval(this.ping); });
      ws.on('message', (d, bin) => {
        if (bin) { this.snaps++; this.last = readSnap(d); return; }
        const m = JSON.parse(d); if (m.t === 'pong') return; this.log.push(m);
        if (m.t === 'joined') { this.me = m.you; this.code = m.code; this.room = m; if (m.race) this.race(m.race); ok(m); }
        if (m.t === 'err') ok(m); if (m.t === 'room') this.room = m; if (m.t === 'fix') this.fixes = (this.fixes || 0) + 1;
        if (m.t === 'start') { this.fin = this.results = null; this.race(m.race); } if (m.t === 'fin' && m.id === this.me) this.fin = m; if (m.t === 'results') this.results = m;
      });
    });
  }
  say(o) { this.ws.send(JSON.stringify(o)); }
  race(r) {
    clearInterval(this.loop); if (r.grid[this.me] === undefined) return; this.racing = true;
    let s = r.me ? r.me.prog : T.grid(r.grid[this.me]).prog, t = Math.max(0, this.now() - r.at), hint = -1;
    const cut = CUTS[this.cut];
    this.loop = setInterval(() => {
      const now = this.now() - r.at; if (now < 0 || this.fin || this.idle) return;
      while (t < now) {
        t += 50; const L = T.length, m = ((s % L) + L) % L, on = cut && m >= cut.s0 && m < cut.s1, v = 42 * this.skill; s += v * 0.05 * (on ? (cut.s1 - cut.s0) / cut.length : 1);
        const p = on ? cut.at((m - cut.s0) / (cut.s1 - cut.s0)) : T.at(s, cut && Math.abs(m - cut.s0) < 40 ? 0 : this.lane), g = groundAt(p.x, p.z, hint); hint = g.i;
        if (this.ws.readyState === 1) this.ws.send(packUp(r.no, t, { x: p.x, z: p.z, y: g.y, h: Math.atan2(-Math.sin(p.h), -Math.cos(p.h)), v, steer: 0, flags: 0, item: 0 }));
      }
    }, 16);
  }
}
