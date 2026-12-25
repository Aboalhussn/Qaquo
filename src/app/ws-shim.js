// Stands in for the npm package `ws` inside the Android app's hub worker, so netlify/server/rooms.js runs there unchanged.
// The real sockets live in the app (GameServer.java). They arrive here as frames: u8 type, u32 player, payload (android/CONTRACT.md).
export const IN = { open: 1, text: 2, bin: 3, closed: 4 }, OUT = { text: 2, bin: 3, close: 4 };
const enc = new TextEncoder(), dec = new TextDecoder();
export function frame(type, player, data = new Uint8Array(0)) {
  const p = typeof data === 'string' ? enc.encode(data) : data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const f = new Uint8Array(5 + p.length); f[0] = type; new DataView(f.buffer).setUint32(1, player); f.set(p, 5); return f;
}
class Emitter {
  subs = {};
  on(k, f) { (this.subs[k] ||= []).push(f); return this; }
  emit(k, ...a) { (this.subs[k] || []).slice().forEach(f => f(...a)); }
}
export class WebSocketServer extends Emitter {
  clients = new Set();
  handleUpgrade() { throw new Error('the app opens the sockets'); }
}
class Socket extends Emitter {
  readyState = 1; bufferedAmount = 0; client = null; // GameServer.java watches the queues of slow players itself
  constructor(put, gone) { super(); this.put = put; this.gone = gone; }
  send(d) { if (this.readyState === 1) this.put(typeof d === 'string' ? OUT.text : OUT.bin, d); }
  close(code = 1000, reason = '') { if (this.readyState !== 1) return; const r = enc.encode(reason), p = new Uint8Array(2 + r.length); new DataView(p.buffer).setUint16(0, code); p.set(r, 2); this.put(OUT.close, p); this.end(); }
  terminate() { this.close(1001); }
  // Like in `ws`, 'close' never comes in the middle of the call that closed it.
  end() { if (this.readyState === 3) return; this.readyState = 3; this.gone(); queueMicrotask(() => this.emit('close')); }
}
// Joins a Hub from rooms.js to the frames; send(Uint8Array) takes the frames that go out.
export function createBridge(hub, send) {
  const all = new Map(); let ending = false;
  const wss = hub.attach({ on() {} }); // no server to listen to: only its list of clients and its sweep timer are wanted
  const bye = ws => ws.send('{"t":"err","e":"closed"}');
  return {
    get size() { return all.size; },
    frame(buf) {
      const b = buf instanceof ArrayBuffer ? new Uint8Array(buf) : buf; if (b.length < 5) return;
      const id = new DataView(b.buffer, b.byteOffset).getUint32(1), data = b.subarray(5), ws = all.get(id);
      if (b[0] === IN.open) {
        ws?.end(); const n = new Socket((type, d) => send(frame(type, id, d)), () => { if (all.get(id) === n) all.delete(id); wss.clients.delete(n); });
        all.set(id, n); if (ending) return bye(n); wss.clients.add(n); hub.onSocket(n, dec.decode(data).slice(0, 64));
      } else if (!ws) return; // closed here a moment ago
      else if (b[0] === IN.text) ws.emit('message', dec.decode(data), false);
      else if (b[0] === IN.bin) ws.emit('message', data, true);
      else if (b[0] === IN.closed) ws.end();
    },
    drop() { for (const ws of [...all.values()]) ws.end(); }, // the line to the app broke and took everybody with it; the rooms wait for them
    bye() { ending = true; for (const ws of all.values()) bye(ws); }, // a player who reads this hangs up, so size 0 = everybody knows
    close() { for (const ws of [...all.values()]) ws.close(1000, 'closed'); hub.close(); },
  };
}
