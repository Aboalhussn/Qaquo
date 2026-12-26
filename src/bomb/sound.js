// All sounds of the bomb mode, ready-made recordings in one small file (sound/bomb.mp3, cut by scripts/bomb/pack-sounds.py, names in sound/CREDITS.md).
//   const sound = createSound(); sound.unlock() from a press; sound.listener(x, y, z, yaw) every frame
//   sound.play('step', { x, y, z, vol, rate, heavy }) at a place, or without a place in the middle (my own); true when it is heard. heavy: a holder's feet, lower and louder
//   const fuse = sound.loop('fuse', { x, y, z, vol, rate }); fuse.set({ x, y, z }) every frame, fuse.stop(). May start before the file is there
//   sound.mute(bool), sound.still(bool) = the round waits, sound.dispose(). A name nobody knows is silent.
// In first person one has to hear the bomb coming: left and right are wide apart, things behind sound duller, and far things too.
import { LOOPS, PARTS, TICK } from './sound/parts.js';
import file from './sound/bomb.mp3?url';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), VOICES = 20;
// name: [volume, most at once, shortest gap in ms, how far it carries in metres, how much the speed varies, 1 = never left out when much is going on]
export const SOUNDS = {
  tick: [0.8, 3, 40, 25, 0, 1], tock: [0.95, 3, 40, 28, 0, 1], pass: [0.85, 3, 60, 34, 0.04, 1], got: [0.95, 1, 200, 24, 0, 1], throw: [0.75, 2, 80, 26, 0.04, 1], back: [0.55, 2, 120, 24, 0.02, 0], no: [0.6, 1, 150, 0, 0, 0],
  boom: [1, 2, 0, 90, 0.02, 1], sky: [0.75, 2, 0, 90, 0.03, 1], count: [0.6, 1, 150, 0, 0, 1], go: [0.7, 1, 300, 0, 0, 1], win: [0.8, 1, 900, 0, 0, 1], lose: [0.75, 1, 900, 0, 0, 1],
  star: [0.6, 2, 80, 20, 0.02, 0], box: [0.65, 2, 80, 18, 0.03, 0], push: [0.95, 2, 80, 36, 0.03, 1], pushed: [0.95, 1, 250, 16, 0.04, 1], spring: [0.8, 2, 80, 30, 0.03, 0], smoke: [0.8, 2, 100, 30, 0.03, 0],
  jump: [0.5, 3, 70, 14, 0.06, 0], land: [0.65, 3, 70, 18, 0.06, 0], step: [0.45, 5, 55, 15, 0.07, 0], climb: [0.55, 2, 90, 14, 0.05, 0], pad: [0.8, 2, 90, 26, 0.03, 0], shake: [0.75, 3, 120, 30, 0.05, 0], fall: [1, 3, 80, 60, 0.05, 1],
};
// Names that borrow another one's recording: [whose, how fast it plays]. pushed: the pull at the clothes and the dull knock of climbing, a little slower = heavier
export const SAME = { pushed: ['climb', 0.82] };
export const RUNS = { fuse: [0.62, 13], whoosh: [0.8, 24], slide: [0.6, 16], near: [0.75, 0] }; // [volume, how far it carries]

export function createSound({ ctx: given = null } = {}) {
  let ctx = given, bus = null, master = null, quiet = false, lx = 0, ly = 0, lz = 0, rx = 1, rz = 0, pack = null, late = 0, asked = false, live = 0, over = false; const busy = {}, lastAt = {}, turn = {}, bufs = {}, loops = new Set();
  for (const n of Object.keys(SOUNDS)) { busy[n] = 0; lastAt[n] = -9; }
  // A limiter and a soft edge, the same as in the other modes, so all are equally loud
  function build() {
    bus = ctx.createGain(); const lim = ctx.createDynamicsCompressor(), clip = ctx.createWaveShaper(), c = new Float32Array(1025); master = ctx.createGain(); lim.threshold.value = -16; lim.knee.value = 10; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.16;
    for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 1.1) * 0.62; clip.curve = c; master.gain.value = quiet ? 0 : 1; bus.gain.value = 1.5; bus.connect(lim).connect(clip).connect(master).connect(ctx.destination);
  }
  async function load() {
    if (asked || pack || !ctx) return; asked = true;
    try {
      const r = await fetch(file); if (!r.ok) throw r.status; const d = await r.arrayBuffer(); if (over) return; const a = await new Promise((ok, no) => ctx.decodeAudioData(d, ok, no)?.catch(no)), c = a.getChannelData(0), hz = a.sampleRate; let k = 0; for (let j = 1, n = Math.min(c.length, (0.17 * hz) | 0); j < n; j++) if (Math.abs(c[j]) > Math.abs(c[k])) k = j;
      late = Math.abs(c[k]) > 0.05 ? k / hz - TICK : 0; for (const [n, [at, len]] of Object.entries(LOOPS)) { const i = Math.round((at + late) * hz), b = ctx.createBuffer(1, Math.round((len / 44100) * hz), hz); b.copyToChannel(c.subarray(i, i + b.length), 0); bufs[n] = b; } if (over) return; pack = a; for (const l of loops) l.begin();
    } catch (e) { if (over) return; console.warn('bomb sounds missing', e); setTimeout(() => { asked = false; }, 5000); }
  }
  // Where something is for the ears: how loud, how far left or right, how dull
  const P = { g: 0, pan: 0, hz: 20000 };
  function place(o, far) {
    if (!o || o.x === undefined) { P.g = 1; P.pan = 0; P.hz = 20000; return true; } const dx = o.x - lx, dy = (o.y ?? ly) - ly, dz = o.z - lz, d = Math.hypot(dx, dy, dz), reach = far || 26; if (d > reach) { P.g = 0; return false; }
    const flat = Math.hypot(dx, dz) || 1, side = (dx * rx + dz * rz) / flat, front = (dx * rz - dz * rx) / flat, near = Math.min(1, flat / 1.6), u = 1 - d / reach, back = Math.max(0, -front) * near;
    P.g = Math.pow(u, 1.45) * (1 - 0.18 * back); P.pan = clamp(side * near * 0.92, -0.92, 0.92); P.hz = (20000 - 18000 * Math.pow(back, 0.6)) * (0.35 + 0.65 * Math.sqrt(u)); return true;
  }
  const chain = dull => { const v = ctx.createGain(), f = dull ? ctx.createBiquadFilter() : null, p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; let out = v; if (f) { f.type = 'lowpass'; f.Q.value = 0.5; out = out.connect(f); } if (p) out = out.connect(p); out.connect(bus); return { v, f, p, end() { v.disconnect(); f?.disconnect(); p?.disconnect(); } }; };
  if (ctx) { build(); load(); }
  // Silent while nobody plays: the page is hidden, or the menu stopped the round. Otherwise the fuse would hiss on during a phone call.
  let still = false; const page = typeof document !== 'undefined' && !given, quietNow = () => still || (page && document.hidden);
  function power() { if (!ctx || given || over) return; if (quietNow()) ctx.suspend?.().catch(() => {}); else if (ctx.state !== 'running') ctx.resume?.().catch(() => {}); }
  if (page) document.addEventListener('visibilitychange', power);
  const api = {
    // Call from a tap or a key press; browsers keep sound off until then.
    unlock() { if (over) return; if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } build(); } load(); power(); },
    still(b) { if (still !== !!b) { still = !!b; power(); } },
    play(name, o = null) {
      const s = SOUNDS[name]; if (!s || !Object.hasOwn(SOUNDS, name) || !pack || quiet || (!given && ctx.state !== 'running')) return false; const now = o?.at || ctx.currentTime, heavy = o?.heavy; if ((now - lastAt[name]) * 1000 < s[2] || busy[name] >= s[1] || !place(o, s[3] * (heavy ? 1.6 : 1))) return false; // `at` is only for tests
      const g = s[0] * P.g * clamp(o?.vol ?? 1, 0, 1.5) * (heavy ? 1.55 : 1); if (g < 0.008 || (live >= VOICES && !s[5])) return false; const same = SAME[name], list = PARTS[same ? same[0] : name], [at, len] = list[turn[name] = ((turn[name] ?? -1) + 1) % list.length], n = ctx.createBufferSource(), c = chain(P.hz < 17000);
      const rate = clamp(o?.rate ?? 1, 0.25, 4) * (same ? same[1] : 1) * (heavy ? 0.8 : 1) * (1 + (Math.random() * 2 - 1) * s[4]); n.buffer = pack; n.playbackRate.value = rate; c.v.gain.value = g; if (c.p) c.p.pan.value = P.pan; if (c.f) c.f.frequency.value = P.hz; n.connect(c.v); lastAt[name] = now; busy[name]++; live++;
      n.onended = () => { busy[name]--; live--; n.disconnect(); c.end(); }; n.start(now, Math.max(0, at + late), len + 0.01); return true;
    },
    loop(name, o = {}) {
      const s = Object.hasOwn(RUNS, name) ? RUNS[name] : null, q = { x: o.x, y: o.y, z: o.z, vol: o.vol ?? 1, rate: o.rate ?? 1 }; let n = null, c = null, done = !s; const to = (p, v, t = 0.05) => p.setTargetAtTime(v, ctx.currentTime, t);
      const h = {
        begin() { if (done || n || !pack || !ctx || (!given && ctx.state !== 'running')) return; n = ctx.createBufferSource(); c = chain(true); n.buffer = bufs[name]; n.loop = true; c.v.gain.value = 0; c.f.frequency.value = 20000; n.connect(c.v); place(q, s[1]); if (c.p) c.p.pan.value = P.pan; n.start(ctx.currentTime, name === 'near' ? 0 : Math.random() * n.buffer.duration); h.set(); },
        set(v) { if (done) return; if (v) for (const k in q) if (v[k] !== undefined) q[k] = v[k]; if (!n) return h.begin(); place(q, s[1]); to(c.v.gain, s[0] * P.g * clamp(q.vol, 0, 1.5), 0.04); if (P.g > 0) { if (c.p) to(c.p.pan, P.pan); to(c.f.frequency, P.hz); } to(n.playbackRate, clamp(q.rate, 0.25, 4)); },
        stop() { if (done) return; done = true; loops.delete(h); if (!n) return; to(c.v.gain, 0, 0.03); const e = c; n.onended = () => e.end(); try { n.stop(ctx.currentTime + 0.2); } catch { /* never started */ } n = null; },
      };
      if (s) { loops.add(h); h.begin(); } return h;
    },
    listener(x, y, z, yaw) { lx = x; ly = y; lz = z; rx = Math.cos(yaw); rz = -Math.sin(yaw); },
    mute(b) { quiet = !!b; if (master) master.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.02); },
    dispose() { over = true; if (page) document.removeEventListener('visibilitychange', power); for (const l of [...loops]) l.stop(); loops.clear(); pack = null; for (const k in bufs) delete bufs[k]; if (ctx && !given) ctx.close().catch(() => {}); ctx = null; },
    get muted() { return quiet; }, get ready() { return !!pack; }, get voices() { return live + loops.size; },
  };
  return api;
}
