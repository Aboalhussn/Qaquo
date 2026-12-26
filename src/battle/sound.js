import { PACKS, TICK } from './sound/guns.js';
import file0 from './sound/guns.mp3?url';
import file1 from './sound/pistol-sniper.mp3?url';
import fileSlide from './sound/slide.mp3?url';
const FILES = [file0, file1];
// Sounds that go on: [file, start in seconds, samples at 44100, volume, how far it carries]. The file has the same tick at its start as the others.
const RUNS = { slide: [fileSlide, 0.35, 29988, 0.62, 20] };
// All sounds of war mode. Weapons are recordings (sound/), the small signals of the game are drawn here once into memory, so a
// shot costs one small player. A limiter and a cap on voices keep six players from getting loud.
const T2 = Math.PI * 2, RATE = 32000, clampv = (v, a, b) => Math.max(a, Math.min(b, v));
let sd = 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd / 2147483647) * 2 - 1; };
// ---- tiny synth writing into a Float32Array
const env = (t, a, d, c = 4) => (t < 0 ? 0 : t < a ? t / a : Math.exp((-c * (t - a)) / d));
const tone = (b, at, len, f0, f1, vol, { a = 0.004, shape = 0, vib = 0, curve = 1, decay = 4 } = {}) => { let ph = 0; const s0 = (at * RATE) | 0, n = Math.min(b.length - s0, (len * 1.25 * RATE) | 0); for (let i = 0; i < n; i++) { const t = i / RATE, k = Math.min(1, t / len), f = f0 * (f1 / f0) ** (k ** curve) * (1 + vib * Math.sin(t * 40)); ph += f / RATE; const p = ph % 1, s = shape === 0 ? Math.sin(p * T2) : shape === 1 ? 1 - 4 * Math.abs(p - 0.5) : Math.tanh(3 * Math.sin(p * T2)) * 0.7; b[s0 + i] += s * vol * env(t, a, len, decay); } };
// noise through a resonant band that slides from f0 to f1
const hiss = (b, at, len, f0, f1, vol, { a = 0.003, q = 1.2, decay = 4, low = false, bump = 0 } = {}) => { let l = 0, h = 0; const s0 = (at * RATE) | 0, n = Math.min(b.length - s0, (len * 1.25 * RATE) | 0); for (let i = 0; i < n; i++) { const t = i / RATE, k = Math.min(1, t / len), f = Math.min(7000, f0 * (f1 / f0) ** k), g = 2 * Math.sin((Math.PI * f) / RATE); for (let j = 0; j < 1; j++) { h += g * (rnd() - l - h / q); l += g * h; } b[s0 + i] += (low ? l : h) * vol * env(t, a, len, decay) * (bump ? 0.6 + 0.4 * Math.sin(t * bump) : 1); } };
const bell = (b, at, f, len, vol) => { tone(b, at, len, f, f, vol, { decay: 5 }); tone(b, at, len * 0.6, f * 2.76, f * 2.76, vol * 0.3, { decay: 6 }); tone(b, at, len * 0.4, f * 5.4, f * 5.4, vol * 0.1, { decay: 8 }); };
const pluck = (b, at, f, len, vol) => { tone(b, at, len, f, f, vol, { shape: 1, decay: 5 }); tone(b, at, len * 0.5, f * 2, f * 2, vol * 0.35, { decay: 6 }); }, N = m => 440 * 2 ** ((m - 69) / 12);
// ---- parts of a gun. crack = bright noise that starts at once: what is left of white noise above f. drive = pushes a mix together, softly. room = short dark echoes off the walls around.
const crack = (b, at, len, f, vol, decay = 5) => { let l = 0; const s0 = (at * RATE) | 0, n = Math.min(b.length - s0, (len * 1.25 * RATE) | 0), k = 1 - Math.exp((-T2 * f) / RATE); for (let i = 0; i < n; i++) { const x = rnd(); l += k * (x - l); b[s0 + i] += (x - l) * vol * Math.exp((-decay * i) / RATE / len); } };
const drive = (b, k) => { for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k); };
const room = (b, list, f) => { const d = b.slice(), k = 1 - Math.exp((-T2 * f) / RATE); for (const [at, vol] of list) { let l = 0; for (let i = (at * RATE) | 0, j = 0; i < b.length; i++, j++) { l += k * (d[j] - l); b[i] += l * vol; } } };
const click = (b, at, f, vol) => { crack(b, at, 0.007, 2500, vol * 0.8); tone(b, at, 0.022, f, f * 0.97, vol * 0.5, { a: 0.0004, decay: 5 }); tone(b, at, 0.014, f * 1.83, f * 1.8, vol * 0.3, { a: 0.0004, decay: 5 }); }; // small steel part
const clack = (b, at, f, vol) => { click(b, at, f, vol); tone(b, at, 0.05, f * 0.17, f * 0.1, vol * 0.8, { a: 0.0008, decay: 5 }); hiss(b, at, 0.03, 1300, 700, vol * 0.7, { a: 0.0005, q: 1 }); click(b, at + 0.017, f * 1.22, vol * 0.35); };             // two heavy parts meeting
const slide = (b, at, len, f0, f1, vol) => hiss(b, at, len, f0, f1, vol, { a: len * 0.6, q: 1.6, decay: 6 });
// The weapons are real recordings, cut and mixed by scripts/pack-sounds.py into one file: [volume, most at once, shortest gap in ms, how far it carries in metres]
export const REAL = {
  pistol: [0.6, 4, 55, 55],
  rifle: [0.52, 4, 55, 60],
  sniper: [0.62, 2, 90, 90],
  smg: [0.42, 4, 55, 55],
  shotgun: [0.64, 3, 60, 60],
  launcher: [0.64, 3, 60, 65],
  shock: [0.5, 3, 60, 58],
  frost: [0.58, 3, 60, 55],
  ricochet: [0.58, 3, 60, 58],
  blade: [0.6, 3, 60, 52],
  balloon: [0.42, 2, 80, 25],
  'hit:pistol': [0.46, 3, 50, 30],
  'hit:rifle': [0.44, 3, 50, 30],
  'hit:smg': [0.36, 3, 60, 28],
  'hit:shotgun': [0.34, 3, 35, 28],
  'hit:sniper': [0.6, 3, 50, 45],
  'hit:launcher': [0.74, 3, 50, 75],
  'hit:balloon': [0.72, 3, 50, 70],
  'hit:shock': [0.56, 3, 50, 55],
  'hit:frost': [0.66, 3, 50, 50],
  'hit:ricochet': [0.52, 3, 50, 44],
  'hit:blade': [0.6, 3, 50, 46],
  bounce: [0.5, 4, 45, 40],
  catch: [0.5, 2, 90, 26],
  slowed: [0.4, 1, 300, 20],
  empty: [0.5, 1, 160, 0],
  swap: [0.42, 1, 120, 0],
  'reload:pistol': [0.5, 1, 200, 0],
  'reload:rifle': [0.5, 1, 200, 0],
  'reload:sniper': [0.52, 1, 200, 0],
  'reload:launcher': [0.5, 1, 200, 0],
  'reload:shotgun': [0.5, 1, 200, 0],
  'reload:shock': [0.5, 1, 200, 0],
  'reload:frost': [0.5, 1, 200, 0],
  'reload:ricochet': [0.5, 1, 200, 0],
  'reload:blade': [0.5, 1, 200, 0],
  'reload:smg': [0.48, 1, 200, 0],
};
// name: [seconds, volume, most at once, shortest gap in ms, how far it carries in metres, recipe]
export const SOUNDS = {
  tick: [0.09, 0.7, 3, 45, 0, b => { tone(b, 0, 0.05, 1500, 1750, 0.6, { shape: 1, decay: 6 }); hiss(b, 0, 0.012, 4000, 3000, 0.3); }],                     // I hit somebody
  headtick: [0.24, 0.5, 2, 45, 0, b => { bell(b, 0, 1568, 0.16, 0.5); bell(b, 0.05, 2093, 0.18, 0.4); }],
  hurt: [0.26, 0.55, 2, 90, 0, b => { tone(b, 0, 0.16, 330, 180, 0.7, { shape: 1 }); hiss(b, 0, 0.1, 900, 400, 0.5, { low: true }); }],
  out: [0.95, 0.6, 2, 80, 60, b => { tone(b, 0, 0.36, 740, 58, 0.8, { a: 0.0015, shape: 1, curve: 0.55, decay: 3.4 }); crack(b, 0, 0.022, 1400, 0.9); hiss(b, 0, 0.16, 2600, 420, 1.4, { a: 0.001, q: 0.9 }); drive(b, 1.4); hiss(b, 0.05, 0.6, 1500, 5000, 0.28, { a: 0.12, q: 0.9 }); for (let i = 0; i < 10; i++) { const f = 1900 + ((i * 1373) % 2600), at = 0.09 + i * 0.045 + ((i * 7) % 5) * 0.006; tone(b, at, 0.11, f, f * 0.985, 0.15 - i * 0.011, { a: 0.0006, decay: 5 }); } }],               // breaks up into light
  knock: [0.5, 0.6, 1, 120, 0, b => { [79, 84, 91].forEach((m, i) => bell(b, i * 0.07, N(m), 0.3, 0.4)); }],                                                    // I put somebody out
  back: [0.9, 0.55, 2, 100, 30, b => { hiss(b, 0, 0.5, 500, 3400, 0.22, { a: 0.3, q: 3 }); [67, 71, 74, 79].forEach((m, i) => pluck(b, 0.06 + i * 0.085, N(m), 0.32, 0.4)); }],
  pickup: [0.42, 0.52, 2, 80, 18, b => { clack(b, 0, 1150, 0.8); slide(b, 0.05, 0.06, 1300, 2300, 0.25); [72, 79].forEach((m, i) => pluck(b, 0.05 + i * 0.075, N(m), 0.28, 0.42)); }],
  heal: [0.7, 0.5, 1, 100, 14, b => { click(b, 0, 1700, 0.4); hiss(b, 0.02, 0.16, 5200, 3000, 0.4, { a: 0.02, q: 0.8 }); [69, 73, 76].forEach((m, i) => pluck(b, 0.12 + i * 0.09, N(m), 0.32, 0.42)); }],
  beep: [0.26, 0.6, 1, 200, 0, b => { pluck(b, 0, N(69), 0.2, 0.7); }],
  go: [0.7, 0.6, 1, 200, 0, b => { [81, 85, 88].forEach(m => pluck(b, 0, N(m), 0.55, 0.36)); hiss(b, 0, 0.12, 1500, 3500, 0.2); }],
  win: [2.4, 0.62, 1, 900, 0, b => { const m = [[0, 74], [0.15, 78], [0.3, 81], [0.45, 79], [0.6, 81], [0.9, 86], [1.05, 83], [1.2, 86]]; m.forEach(([t, k], i) => { pluck(b, t, N(k), i === 7 ? 0.95 : 0.3, 0.42); pluck(b, t, N(k - 12), i === 7 ? 0.9 : 0.24, 0.2); }); [0, 0.3, 0.45, 0.6, 0.9, 1.2].forEach((t, i) => { tone(b, t, 0.13, 150, 70, 0.5); if (i % 2) hiss(b, t, 0.05, 3200, 2200, 0.25); }); [74, 78, 81].forEach(k => pluck(b, 1.2, N(k), 1, 0.2)); for (let i = 0; i < 8; i++) bell(b, 1.3 + i * 0.07, N(86 + [0, 4, 7, 12, 7, 12, 16, 19][i]), 0.3, 0.08); }],
  lose: [1.7, 0.5, 1, 900, 0, b => { [[0, 74], [0.22, 72], [0.44, 69], [0.75, 67], [0.97, 69]].forEach(([t, k], i) => { pluck(b, t, N(k), i === 4 ? 0.65 : 0.3, 0.42); pluck(b, t, N(k - 12), 0.3, 0.2); }); tone(b, 0.97, 0.5, N(50), N(50), 0.3, { shape: 1 }); }],
  step: [0.1, 0.34, 4, 90, 16, b => { hiss(b, 0, 0.05, 700, 300, 1, { low: true }); hiss(b, 0.008, 0.03, 2200, 1500, 0.2); }],
  jump: [0.16, 0.36, 2, 120, 16, b => { hiss(b, 0, 0.09, 500, 1100, 0.9, { a: 0.02, q: 0.8 }); tone(b, 0, 0.06, 150, 95, 0.7, { a: 0.002 }); }],
  land: [0.16, 0.32, 3, 120, 18, b => { tone(b, 0, 0.09, 150, 80, 0.8); hiss(b, 0, 0.07, 800, 350, 0.6, { low: true }); }],
};
// Other names the game uses for the same sounds.
export const ALIAS = { hit: 'tick', body: 'tick', head: 'headtick', spawn: 'back', win1: 'knock', end: 'lose', splash: 'hit:balloon' };
export const draw = name => { const [len, , , , , fn] = SOUNDS[name], b = new Float32Array((len * RATE) | 0); sd = 1 + name.length * 977 + name.charCodeAt(0) * 31; fn(b); let p = 0; for (let i = 0; i < b.length; i++) p = Math.max(p, Math.abs(b[i])); const k = 0.9 / (p || 1), tail = Math.min(b.length, 400); for (let i = 0; i < b.length; i++) b[i] *= k * Math.min(1, (b.length - i) / tail); return b; };

export function createSound({ ctx: given = null } = {}) {
  let ctx = given, bus, master, quiet = false, lx = 0, ly = 0, lz = 0, rx = 1, rz = 0, live = 0, loading = null; const VOICES = 18, bufs = {}, busy = {}, lastAt = {}, todo = Object.keys(SOUNDS); const packs = []; let asked = false, over = false, still = false; const loops = new Set(), runs = {}, page = typeof document !== 'undefined' && !given; const turnOf = {}; for (const n of [...todo, ...Object.keys(REAL)]) { busy[n] = 0; lastAt[n] = -9; }
  const make = n => { if (bufs[n]) return bufs[n]; const d = draw(n), a = ctx.createBuffer(1, d.length, RATE); a.copyToChannel(d, 0); return bufs[n] = a; };
  const build = () => { bus = ctx.createGain(); bus.gain.value = 1.05; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 10; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.16; const clip = ctx.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 1.1) * 0.62; } clip.curve = c; master = ctx.createGain(); master.gain.value = quiet ? 0 : 1; bus.connect(lim).connect(clip).connect(master).connect(ctx.destination); };
  // Loops: a recording that runs on while something lasts. They are silent while the match waits or nobody looks at the page.
  const fetchRuns = () => { for (const [name, [url, start, len]] of Object.entries(RUNS)) if (runs[name] === undefined) { runs[name] = null; (async () => { try { const r = await fetch(url); if (!r.ok) throw r.status; const d = await r.arrayBuffer(); if (over) return; const a = await new Promise((ok, no) => ctx.decodeAudioData(d, ok, no)?.catch(no)); if (over) return; const c = a.getChannelData(0), hz = a.sampleRate, n = Math.min(c.length, (0.17 * hz) | 0); let k = 0; for (let j = 1; j < n; j++) if (Math.abs(c[j]) > Math.abs(c[k])) k = j;
    const i = Math.round(start * hz + (Math.abs(c[k]) > 0.05 ? k - TICK * hz : 0)), b = ctx.createBuffer(1, Math.round(len / 44100 * hz), hz); b.copyToChannel(c.subarray(i, i + b.length), 0); runs[name] = b; } catch (e) { if (over) return; console.warn('loop sound missing', name, e); setTimeout(() => { runs[name] = undefined; }, 5000); } })(); } };
  const hush = () => still || (page && document.hidden), again = () => { for (const l of loops) l.set(); }; if (page) document.addEventListener('visibilitychange', again);
  function loop(name, o = {}) {
    const run = Object.hasOwn(RUNS, name) ? RUNS[name] : null, q = { x: o.x, y: o.y, z: o.z, vol: o.vol ?? 1, rate: o.rate ?? 1 }; let n = null, v = null, p = null, done = !run; const to = (k, x, t) => k.setTargetAtTime(x, ctx.currentTime, t);
    const h = {
      set(u) { if (done) return; if (u) for (const k in q) if (u[k] !== undefined) q[k] = u[k]; if (!ctx) return;
        if (!n) { if (!runs[name] || hush() || (!given && ctx.state !== 'running')) return; n = ctx.createBufferSource(); v = ctx.createGain(); p = ctx.createStereoPanner?.() || null; n.buffer = runs[name]; n.loop = true; v.gain.value = 0; n.connect(v); (p ? v.connect(p) : v).connect(bus); n.start(ctx.currentTime, Math.random() * n.buffer.duration); }
        let g = run[3] * clampv(q.vol, 0, 1.5), pan = 0; if (q.x !== undefined) { const dx = q.x - lx, dz = q.z - lz, d = Math.hypot(dx, (q.y ?? ly) - ly, dz), k = Math.max(0, 1 - d / run[4]); g *= k * k; pan = d > 0.5 ? clampv((dx * rx + dz * rz) / d * Math.min(1, d / 6), -1, 1) * 0.75 : 0; } // my own has no place: it is always the same, wherever the camera is
        to(v.gain, hush() ? 0 : g, 0.035); if (p) to(p.pan, pan, 0.05); to(n.playbackRate, clampv(q.rate, 0.25, 4), 0.05); },
      stop() { if (done) return; done = true; loops.delete(h); if (!n) return; to(v.gain, 0, 0.05); const a = n, b = v, c = p; n.onended = () => { a.disconnect(); b.disconnect(); c?.disconnect(); }; n.stop(ctx.currentTime + 0.3); n = null; },
    };
    if (!done) { loops.add(h); h.set(); } return h;
  }
  // the recordings, one buffer for all; the tick at its start shows how much this browser's decoder shifted them
  const fetchGuns = () => { if (asked) return; asked = true; FILES.forEach(async (url, i) => { if (packs[i]) return; try { const r = await fetch(url); if (!r.ok) throw r.status; const d = await r.arrayBuffer(), a = await new Promise((ok, no) => ctx.decodeAudioData(d, ok, no)?.catch(no)), c = a.getChannelData(0), n = Math.min(c.length, (0.17 * a.sampleRate) | 0); let k = 0; for (let j = 1; j < n; j++) if (Math.abs(c[j]) > Math.abs(c[k])) k = j; packs[i] = { a, takes: PACKS[i], late: Math.abs(c[k]) > 0.05 ? k / a.sampleRate - TICK : 0 }; } catch (e) { console.warn('weapon sounds missing', e); setTimeout(() => { asked = false; }, 5000); } }); };
  if (ctx) { build(); fetchGuns(); fetchRuns(); }
  const warm = () => { const n = todo.shift(); if (!n || over) return; make(n); setTimeout(warm, 8); };
  return {
    // Call from a tap or a key press; browsers keep sound off until then.
    unlock() { if (over) return; if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } build(); warm(); } fetchGuns(); fetchRuns(); if (ctx.state !== 'running' && ctx.resume) ctx.resume().catch(() => {}); },
    // name from SOUNDS. No x, y, z = my own sound, in the middle. vol 0..1.
    play(name, o) {
      const here = o && o.x !== undefined; name = ALIAS[name] || name; if (name === 'tick' && here) name = 'hit:pistol'; /* a shot landing somewhere, not my hit mark */ let from; const real = REAL[name], s = real ? [0, ...real] : SOUNDS[name]; if (!s || (real && !(from = packs.find(q => q?.takes[name]))) || !ctx || over || quiet || (!given && ctx.state !== 'running')) return false; const at = (o && o.at) || ctx.currentTime; // `at` is only for tests
      if ((at - lastAt[name]) * 1000 < s[3] || busy[name] >= s[2]) return false; let g = s[1] * (o && o.vol !== undefined ? clampv(o.vol, 0, 1) : 1), pan = 0;
      if (here) { const far = s[4] || 26; const dx = o.x - lx, dy = (o.y ?? ly) - ly, dz = o.z - lz, d = Math.hypot(dx, dy, dz); if (d > far) return false; const k = 1 - d / far; g *= 0.75 * k * k; pan = d > 0.5 ? clampv(((dx * rx + dz * rz) / d) * Math.min(1, d / 6), -1, 1) * 0.75 : 0; }
      if (g < 0.008 || (live >= VOICES && g < 0.3) || live >= VOICES + 6) return false;
      if (name === 'swap' && loading) { try { loading.stop(); } catch { /* over already */ } loading = null; } /* the magazine is left alone */ const n = ctx.createBufferSource(), v = ctx.createGain(); if (name.startsWith('reload')) loading = n; const list = real && from.takes[name], take = real && list[turnOf[name] = ((turnOf[name] ?? -1) + 1) % list.length]; n.buffer = real ? from.a : make(name); n.playbackRate.value = real ? (s[4] ? 0.97 + Math.random() * 0.06 : 1) : s[4] ? 0.94 + Math.random() * 0.12 : 1; v.gain.value = g / Math.sqrt(1 + busy[name]); n.connect(v); if (ctx.createStereoPanner && pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(bus); } else v.connect(bus);
      lastAt[name] = at; busy[name]++; live++; n.onended = () => { busy[name]--; live--; n.disconnect(); v.disconnect(); }; real ? n.start(at, Math.max(0, take[0] + from.late - 0.001), take[1] + 0.02) : n.start(at); return true;
    },
    listener(x, y, z, yaw) { lx = x; ly = y; lz = z; rx = Math.cos(yaw); rz = -Math.sin(yaw); },
    mute(b) { quiet = !!b; if (master) master.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.02); },
    // const s = sound.loop('slide', { x, y, z, vol, rate }); s.set({ ... }) every frame, s.stop(). Without a place it is my own, in the middle.
    loop, still(b) { if (still !== !!b) { still = !!b; again(); } },
    dispose() { over = true; if (page) document.removeEventListener('visibilitychange', again); for (const l of [...loops]) l.stop(); if (ctx && !given) { const c = ctx; setTimeout(() => c.close().catch(() => {}), 3000); } }, // the tune of the end may ring out
    get loops() { return loops.size; }, get muted() { return quiet; }, get ready() { return packs.filter(Boolean).length === FILES.length; }, get voices() { return live; },
  };
}
