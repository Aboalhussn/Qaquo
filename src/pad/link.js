// The phone's line to the computer. No page elements and no imports but shared/pads.js, so the page stays small and node can test it.
// status: 'connecting' | 'on' (seated) | 'reconnecting' | 'elsewhere' (the same phone opened it in another tab) | 'off' (closed or refused, see 'err')
import { PADS, packPad } from '../../shared/pads.js';

const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
export const keep = (where, key) => { // private mode, node and some web views have no storage: then only for this link
  let own = null; return { get() { try { return globalThis[where].getItem(key) ?? own; } catch { return own; } }, set(v) { own = v; try { globalThis[where].setItem(key, v); } catch { /* kept above */ } } };
};
export const tokenIn = store => { let t = store.get(); if (!/^[\w-]{12,64}$/.test(t || '')) store.set(t = newToken()); return t; };
export const emitter = () => { const subs = {}; return { fire: (k, v) => (subs[k] || []).slice().forEach(f => f(v)), on(k, f) { (subs[k] ||= []).push(f); return () => { subs[k] = subs[k].filter(g => g !== f); }; } }; };

// A socket that comes back by itself. hello() is sent first; text(m), bin(buffer) get what arrives; the owner calls ready() when the server let it in.
const PING_MS = 2000, DEAD_MS = 3500, OPEN_MS = 4000;
export function createLine({ url, hello, text, bin, status }) {
  let ws = null, wanted = true, tries = 0, timer = 0, pinged = 0, lastPing = 0, ticked = performance.now(), state = '', been = false; const doc = globalThis.document;
  const set = s => { if (state !== s) { state = s; status(s); } };
  const say = o => { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; };
  const ping = () => { const now = performance.now(); if (say({ t: 'ping', c: now })) { lastPing = now; pinged ||= now; } };
  // On a dead line close() can take a minute to report, so do not wait for it.
  const lost = w => { if (ws === w) { try { w.close(); } catch { /* closed */ } w.onclose({ code: 0 }); } };
  function connect() {
    clearTimeout(timer); if (!wanted) return; set(been || tries ? 'reconnecting' : 'connecting');
    let w; try { w = new WebSocket(url); } catch { tries++; timer = setTimeout(connect, 2000); return; }
    ws = w; w.binaryType = 'arraybuffer'; pinged = 0; const limit = setTimeout(() => w.readyState === 0 && lost(w), OPEN_MS);
    w.onopen = () => { clearTimeout(limit); if (ws !== w) return w.close(); say(hello()); ping(); };
    w.onmessage = e => { if (ws !== w) return; if (typeof e.data !== 'string') return bin?.(e.data); let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'pong') { const r = performance.now() - m.c; pinged = 0; line.rtt = line.rtt ? line.rtt * 0.7 + r * 0.3 : r; return; } text(m); };
    w.onerror = () => {};
    w.onclose = e => { clearTimeout(limit); if (ws !== w) return; ws = null; if (!wanted) return; if (e.code === 4001) { wanted = false; return set('elsewhere'); } // two tabs must not take the seat from each other forever
      set('reconnecting'); timer = setTimeout(connect, Math.min(2000, 200 * 1.6 ** Math.min(tries++, 8)) * (0.8 + Math.random() * 0.4)); };
  }
  const beat = setInterval(() => {
    const now = performance.now(), late = now - ticked > 1500; ticked = now; if (late && pinged) pinged = now; // the page was busy or asleep: the answer may be waiting
    if (ws?.readyState !== 1) return; if (pinged && now - pinged > DEAD_MS) return lost(ws); if (now - lastPing >= PING_MS) ping();
  }, 500);
  const wake = () => {
    if (doc?.hidden || state === 'off') return; if (state === 'elsewhere') wanted = true; if (!wanted) return; if (!ws) { tries = 0; return connect(); }
    if (ws.readyState !== 1) return; const w = ws, at = performance.now(); pinged = 0; ping(); setTimeout(() => { if (ws === w && pinged && pinged <= at + 50) lost(w); }, 1200);
  };
  const ears = [[doc, 'visibilitychange'], [globalThis, 'online'], [globalThis, 'pageshow']]; for (const [o, k] of ears) o?.addEventListener?.(k, wake);
  const line = {
    rtt: 0, say, send: b => { if (ws?.readyState !== 1) return false; ws.send(b); return true; }, get waiting() { return ws?.bufferedAmount || 0; }, get status() { return state; },
    ready() { been = true; tries = 0; set('on'); }, again(ms) { tries = Math.max(tries, 1); const w = ws; ws = null; w?.close(); set('reconnecting'); clearTimeout(timer); timer = setTimeout(connect, ms); },
    stop() { wanted = false; clearTimeout(timer); clearInterval(beat); for (const [o, k] of ears) o?.removeEventListener?.(k, wake); const w = ws; ws = null; w?.close(); set('off'); },
  };
  queueMicrotask(connect); return line; // so the caller can listen first
}

const GAP = 14; // ms between steer-only packets: about 60 a second
export function createPadLink({ url, key, name = '' }) {
  const { fire, on } = emitter(), me = tokenIn(keep('localStorage', 'qaquo-pad')), doc = globalThis.document; let seat = null, nokeySince = 0;
  let steer = 0, buttons = 0, sentSteer = 0, sentButtons = 0, sentAt = -1e9, soon = 0, ended = false;
  const steps = v => Math.max(-127, Math.min(127, Math.round(v * 127) || 0));
  const flush = () => { clearTimeout(soon); soon = 0; if (seat !== null && line.send(packPad(steer, buttons))) { sentSteer = steps(steer); sentButtons = buttons; sentAt = performance.now(); } };
  const line = createLine({
    url, hello: () => ({ t: 'pad', k: key, token: me, name }), status: s => { if (s !== 'on') seat = null; fire('status', s); },
    text(m) {
      if (m.t === 'seat') { seat = m.seat; nokeySince = 0; line.ready(); flush(); fire('seat', m.seat); }
      else if (m.t === 'down') { if (m.m?.k === 'state') asked = []; fire('down', m.m); } else if (m.t === 'screen') { if (m.on) again(); fire('screen', !!m.on); }
      else if (m.t === 'err') { const now = performance.now(); // after a restart of the server the computer brings the same key back in a moment
        if (m.e === 'nokey' && sat && now - (nokeySince ||= now) < 10000) { seat = null; return line.again(700); } end(); fire('err', m.e); }
    },
  });
  let asked = []; // what was asked and not yet answered by a new state: asked again when the line is back, or a press in a weak moment would vanish
  const again = () => { const now = performance.now(); asked = asked.filter(a => now - a.at < 4000); for (const a of asked) line.say({ t: 'up', m: a.m }); };
  let sat = false; on('seat', () => { sat = true; });
  // Buttons go out at once. Steering alone waits a few ms, or until the last packets have left, and then only the newest goes.
  function input(s, b) {
    steer = Number.isFinite(s) ? s : 0; buttons = b & 31; if (seat === null) return;
    if (buttons !== sentButtons) return flush(); if (steps(steer) === sentSteer || soon) return;
    const wait = sentAt + GAP - performance.now(); if (wait <= 0 && line.waiting < 64) flush(); else soon = setTimeout(flush, Math.max(4, wait));
  }
  const beat = setInterval(() => { if (seat === null) return; const quiet = performance.now() - sentAt; if (quiet >= PADS.idleMs - 50 || ((buttons || steps(steer) || steps(steer) !== sentSteer || buttons !== sentButtons) && quiet >= PADS.beatMs - 15 && line.waiting < 256)) flush(); }, PADS.beatMs);
  const hide = () => { if (doc.hidden) input(0, 0); }; doc?.addEventListener?.('visibilitychange', hide); // a call came in: let go of everything
  function end() { if (ended) return; ended = true; clearInterval(beat); clearTimeout(soon); doc?.removeEventListener?.('visibilitychange', hide); line.stop(); }
  return {
    on, input, get seat() { return seat; }, get status() { return line.status; }, get ping() { return Math.round(line.rtt); },
    up(m) { if (m?.k === 'name') name = m.name; asked = [...asked.filter(a => a.m.k !== m.k), { m, at: performance.now() }]; return seat !== null && line.say({ t: 'up', m }); }, // false: not connected now; it goes out if the line is back within 4 seconds
    leave() { line.say({ t: 'leave' }); end(); }, close: end,
  };
}
