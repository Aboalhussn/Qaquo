// All sounds of war mode, made here with WebAudio: no files. Every sound is drawn once into memory, so a shot costs
// one small player and never a chain of oscillators. A limiter and a cap on voices keep six players from getting loud.
const T2 = Math.PI * 2, RATE = 32000, clampv = (v, a, b) => Math.max(a, Math.min(b, v));
let sd = 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd / 2147483647) * 2 - 1; };
// ---- tiny synth writing into a Float32Array
const env = (t, a, d, c = 4) => (t < 0 ? 0 : t < a ? t / a : Math.exp((-c * (t - a)) / d));
const tone = (b, at, len, f0, f1, vol, { a = 0.004, shape = 0, vib = 0, curve = 1, decay = 4 } = {}) => { let ph = 0; const s0 = (at * RATE) | 0, n = Math.min(b.length - s0, (len * 1.25 * RATE) | 0); for (let i = 0; i < n; i++) { const t = i / RATE, k = Math.min(1, t / len), f = f0 * (f1 / f0) ** (k ** curve) * (1 + vib * Math.sin(t * 40)); ph += f / RATE; const p = ph % 1, s = shape === 0 ? Math.sin(p * T2) : shape === 1 ? 1 - 4 * Math.abs(p - 0.5) : Math.tanh(3 * Math.sin(p * T2)) * 0.7; b[s0 + i] += s * vol * env(t, a, len, decay); } };
// noise through a resonant band that slides from f0 to f1
const hiss = (b, at, len, f0, f1, vol, { a = 0.003, q = 1.2, decay = 4, low = false, bump = 0 } = {}) => { let l = 0, h = 0; const s0 = (at * RATE) | 0, n = Math.min(b.length - s0, (len * 1.25 * RATE) | 0); for (let i = 0; i < n; i++) { const t = i / RATE, k = Math.min(1, t / len), f = Math.min(7000, f0 * (f1 / f0) ** k), g = 2 * Math.sin((Math.PI * f) / RATE); for (let j = 0; j < 1; j++) { h += g * (rnd() - l - h / q); l += g * h; } b[s0 + i] += (low ? l : h) * vol * env(t, a, len, decay) * (bump ? 0.6 + 0.4 * Math.sin(t * bump) : 1); } };
const drip = (b, at, f, vol) => tone(b, at, 0.07, f, f * 1.9, vol, { decay: 5 }), tap = (b, at, f, vol) => { tone(b, at, 0.05, f, f * 0.7, vol, { shape: 1, decay: 6 }); hiss(b, at, 0.02, 2600, 1500, vol * 0.6); };
const bell = (b, at, f, len, vol) => { tone(b, at, len, f, f, vol, { decay: 5 }); tone(b, at, len * 0.6, f * 2.76, f * 2.76, vol * 0.3, { decay: 6 }); tone(b, at, len * 0.4, f * 5.4, f * 5.4, vol * 0.1, { decay: 8 }); };
const pluck = (b, at, f, len, vol) => { tone(b, at, len, f, f, vol, { shape: 1, decay: 5 }); tone(b, at, len * 0.5, f * 2, f * 2, vol * 0.35, { decay: 6 }); }, N = m => 440 * 2 ** ((m - 69) / 12);
// name: [seconds, volume, most at once, shortest gap in ms, how far it carries in metres, recipe]
export const SOUNDS = {
  water: [0.16, 0.62, 4, 55, 34, b => { hiss(b, 0, 0.1, 2400, 900, 0.5, { q: 1.6 }); tone(b, 0, 0.07, 700, 300, 0.4); drip(b, 0.045, 900, 0.16); }],
  cork: [0.42, 0.75, 3, 60, 60, b => { tone(b, 0, 0.09, 260, 900, 0.95, { curve: 0.6, decay: 5 }); hiss(b, 0, 0.04, 1800, 3200, 0.7); tone(b, 0.02, 0.2, 190, 90, 0.5); tone(b, 0.1, 0.25, 520, 480, 0.12, { vib: 0.12, shape: 1 }); }],
  tomato: [0.5, 0.8, 3, 60, 55, b => { tone(b, 0, 0.24, 170, 62, 1, { curve: 0.5 }); hiss(b, 0, 0.12, 700, 260, 0.8, { low: true }); bell(b, 0.01, 310, 0.35, 0.16); hiss(b, 0.03, 0.2, 1500, 500, 0.16); }],
  confetti: [0.45, 0.62, 3, 60, 42, b => { hiss(b, 0, 0.16, 500, 1700, 0.9, { q: 0.8 }); tone(b, 0, 0.13, 233, 262, 0.3, { shape: 2 }); tone(b, 0, 0.13, 294, 330, 0.2, { shape: 2 }); for (let i = 0; i < 9; i++) hiss(b, 0.08 + i * 0.03, 0.015, 5200, 3600, 0.3 - i * 0.025); }],
  pillow: [0.6, 0.72, 3, 60, 45, b => { tone(b, 0, 0.42, 150, 250, 0.6, { vib: 0.16, shape: 1, decay: 3.5 }); tone(b, 0, 0.3, 420, 610, 0.16, { vib: 0.2 }); hiss(b, 0.01, 0.2, 380, 900, 0.7, { low: true }); tap(b, 0, 340, 0.4); }],
  falafel: [0.17, 0.5, 4, 60, 36, b => { tone(b, 0, 0.06, 330, 170, 0.8, { shape: 1, decay: 5 }); hiss(b, 0, 0.03, 1500, 700, 0.5, { low: true }); tap(b, 0.012, 640, 0.22); hiss(b, 0.02, 0.11, 3900, 3000, 0.2, { bump: 190 }); }],              // a pop out of a hot pan, with its sizzle
  syrup: [0.5, 0.69, 3, 60, 46, b => { tone(b, 0, 0.2, 120, 300, 0.85, { curve: 0.7, decay: 3.5 }); hiss(b, 0, 0.16, 480, 240, 0.8, { low: true, q: 2 }); tone(b, 0.1, 0.07, 300, 640, 0.4, { decay: 5 }); tone(b, 0.19, 0.16, 210, 130, 0.25, { vib: 0.14 }); }],
  ball: [0.5, 0.74, 3, 60, 58, b => { tone(b, 0, 0.2, 150, 58, 1, { curve: 0.5 }); hiss(b, 0, 0.09, 850, 300, 0.7, { low: true }); tone(b, 0.015, 0.16, 330, 250, 0.4, { vib: 0.05, shape: 1, decay: 5 }); hiss(b, 0.05, 0.22, 700, 1500, 0.16, { a: 0.05 }); }],
  slipper: [0.55, 0.68, 3, 60, 48, b => { tone(b, 0, 0.12, 190, 420, 0.7, { shape: 1, decay: 4, vib: 0.05 }); tap(b, 0, 420, 0.5); for (let i = 0; i < 4; i++) hiss(b, 0.07 + i * 0.095, 0.075, 700 + i * 90, 1300 + i * 60, 0.5 - i * 0.1, { a: 0.03, q: 1.4 }); }],              // rubber lets go, then the turning
  bubble: [0.24, 0.5, 4, 70, 26, b => { hiss(b, 0, 0.12, 900, 1700, 0.26, { a: 0.04, q: 1 }); drip(b, 0.02, 430, 0.5); drip(b, 0.075, 610, 0.32); }],
  balloon: [0.28, 0.4, 2, 80, 25, b => { hiss(b, 0, 0.22, 400, 1500, 0.6, { a: 0.07, q: 1 }); tone(b, 0.02, 0.12, 180, 260, 0.2, { vib: 0.2 }); }],
  'hit:water': [0.24, 0.45, 3, 60, 26, b => { hiss(b, 0, 0.12, 3000, 1200, 0.5); drip(b, 0.02, 620, 0.35); drip(b, 0.09, 860, 0.2); }],
  'hit:cork': [0.2, 0.6, 3, 40, 34, b => { tap(b, 0, 880, 0.8); tap(b, 0.075, 1100, 0.25); }],
  'hit:tomato': [0.6, 0.8, 3, 50, 45, b => { hiss(b, 0, 0.22, 900, 240, 1, { low: true, q: 2 }); hiss(b, 0.01, 0.16, 2400, 700, 0.5); tone(b, 0, 0.12, 240, 95, 0.6); for (let i = 0; i < 4; i++) { hiss(b, 0.13 + i * 0.075, 0.03, 1300 - i * 160, 700, 0.3 - i * 0.05); drip(b, 0.15 + i * 0.08, 330 + i * 40, 0.1); } }],
  'hit:confetti': [0.3, 0.3, 3, 70, 22, b => { for (let i = 0; i < 8; i++) hiss(b, i * 0.026, 0.02, 4800, 3000, 0.45 - i * 0.04); }],
  'hit:pillow': [0.4, 0.75, 3, 50, 38, b => { hiss(b, 0, 0.2, 520, 180, 1.1, { low: true }); tone(b, 0, 0.14, 130, 75, 0.7); hiss(b, 0.04, 0.26, 2600, 1500, 0.16, { a: 0.04 }); }],
  'hit:falafel': [0.2, 0.52, 3, 45, 30, b => { tap(b, 0, 300, 0.6); for (let i = 0; i < 5; i++) hiss(b, 0.01 + i * 0.022, 0.016, 2600 - i * 200, 1500, 0.5 - i * 0.07); }],                                             // a crust that breaks
  'hit:syrup': [0.62, 0.76, 3, 50, 42, b => { hiss(b, 0, 0.24, 620, 170, 1.1, { low: true, q: 2.2 }); tone(b, 0, 0.13, 190, 80, 0.6); for (let i = 0; i < 3; i++) tone(b, 0.15 + i * 0.12, 0.1, 170 + i * 35, 330 + i * 30, 0.28 - i * 0.06, { decay: 4, a: 0.02 }); }],
  'hit:ball': [0.34, 0.72, 3, 50, 44, b => { tone(b, 0, 0.16, 270, 130, 0.9, { shape: 1, decay: 5 }); hiss(b, 0, 0.05, 1300, 600, 0.7, { low: true }); tone(b, 0, 0.12, 540, 430, 0.22, { decay: 6 }); }],
  'hit:slipper': [0.22, 0.72, 3, 50, 42, b => { hiss(b, 0, 0.05, 2300, 1100, 1, { q: 0.8 }); tone(b, 0, 0.06, 420, 210, 0.7, { shape: 1, decay: 6 }); hiss(b, 0.05, 0.07, 1300, 700, 0.3); }],                                            // a flat slap
  'hit:bubble': [0.2, 0.42, 3, 60, 24, b => { tone(b, 0, 0.035, 700, 1700, 0.7, { decay: 5 }); hiss(b, 0, 0.025, 4200, 3000, 0.45); drip(b, 0.045, 1150, 0.22); drip(b, 0.085, 1480, 0.12); }],
  'hit:balloon': [0.75, 0.85, 3, 50, 50, b => { tone(b, 0, 0.05, 900, 240, 0.7); hiss(b, 0, 0.05, 3000, 1800, 0.8); hiss(b, 0.02, 0.42, 1900, 420, 1, { q: 0.9 }); hiss(b, 0.02, 0.2, 600, 260, 0.7, { low: true }); for (let i = 0; i < 6; i++) drip(b, 0.2 + i * 0.07, 520 + ((i * 7) % 5) * 130, 0.2 - i * 0.02); }],
  bounce: [0.26, 0.5, 3, 60, 34, b => { tone(b, 0, 0.13, 240, 150, 0.8, { shape: 1, decay: 5 }); tone(b, 0, 0.1, 480, 400, 0.25, { decay: 6 }); hiss(b, 0, 0.03, 1100, 500, 0.4, { low: true }); }],
  slowed: [0.6, 0.5, 1, 300, 20, b => { tone(b, 0, 0.36, 300, 115, 0.6, { vib: 0.1, shape: 1, decay: 2.6 }); hiss(b, 0, 0.22, 500, 200, 0.7, { low: true, q: 2 }); tone(b, 0.36, 0.1, 150, 270, 0.3, { a: 0.02 }); }],                       // my feet stick
  tick: [0.09, 0.7, 3, 45, 0, b => { tone(b, 0, 0.05, 1500, 1750, 0.6, { shape: 1, decay: 6 }); hiss(b, 0, 0.012, 4000, 3000, 0.3); }],                     // I hit somebody
  headtick: [0.24, 0.5, 2, 45, 0, b => { bell(b, 0, 1568, 0.16, 0.5); bell(b, 0.05, 2093, 0.18, 0.4); }],
  hurt: [0.26, 0.55, 2, 90, 0, b => { tone(b, 0, 0.16, 330, 180, 0.7, { shape: 1 }); hiss(b, 0, 0.1, 900, 400, 0.5, { low: true }); }],
  out: [1.1, 0.8, 2, 80, 60, b => { tone(b, 0, 0.42, 720, 170, 0.45, { vib: 0.09, shape: 1, decay: 2.2 }); tone(b, 0.4, 0.06, 300, 900, 0.9, { decay: 6 }); hiss(b, 0.4, 0.14, 1400, 3200, 0.7); [84, 88, 91, 96].forEach((m, i) => bell(b, 0.46 + i * 0.06, N(m), 0.35, 0.2)); }],
  knock: [0.5, 0.6, 1, 120, 0, b => { [79, 84, 91].forEach((m, i) => bell(b, i * 0.07, N(m), 0.3, 0.4)); }],                                                    // I put somebody out
  back: [0.9, 0.55, 2, 100, 30, b => { hiss(b, 0, 0.5, 500, 3400, 0.22, { a: 0.3, q: 3 }); [67, 71, 74, 79].forEach((m, i) => pluck(b, 0.06 + i * 0.085, N(m), 0.32, 0.4)); }],
  pickup: [0.42, 0.55, 2, 80, 18, b => { tap(b, 0, 500, 0.4); [72, 79].forEach((m, i) => pluck(b, 0.03 + i * 0.075, N(m), 0.28, 0.5)); }],
  heal: [0.7, 0.5, 1, 100, 14, b => { bell(b, 0, 2349, 0.22, 0.3); bell(b, 0.11, 2349, 0.2, 0.2); [69, 73, 76].forEach((m, i) => pluck(b, 0.14 + i * 0.09, N(m), 0.32, 0.4)); }],                    // spoon in a tea glass
  reload: [0.62, 0.45, 2, 200, 14, b => { for (let i = 0; i < 6; i++) tap(b, i * 0.062, 620 + i * 34, 0.3); hiss(b, 0.38, 0.06, 900, 1800, 0.4); tap(b, 0.45, 420, 0.8); }],
  empty: [0.1, 0.6, 1, 160, 0, b => { tap(b, 0, 360, 0.6); tap(b, 0.04, 300, 0.25); }],
  swap: [0.16, 0.5, 1, 120, 0, b => { tap(b, 0, 520, 0.5); tap(b, 0.06, 760, 0.6); }],
  beep: [0.26, 0.6, 1, 200, 0, b => { pluck(b, 0, N(69), 0.2, 0.7); }],
  go: [0.7, 0.6, 1, 200, 0, b => { [81, 85, 88].forEach(m => pluck(b, 0, N(m), 0.55, 0.36)); hiss(b, 0, 0.12, 1500, 3500, 0.2); }],
  win: [2.4, 0.62, 1, 900, 0, b => { const m = [[0, 74], [0.15, 78], [0.3, 81], [0.45, 79], [0.6, 81], [0.9, 86], [1.05, 83], [1.2, 86]]; m.forEach(([t, k], i) => { pluck(b, t, N(k), i === 7 ? 0.95 : 0.3, 0.42); pluck(b, t, N(k - 12), i === 7 ? 0.9 : 0.24, 0.2); }); [0, 0.3, 0.45, 0.6, 0.9, 1.2].forEach((t, i) => { tone(b, t, 0.13, 150, 70, 0.5); if (i % 2) hiss(b, t, 0.05, 3200, 2200, 0.25); }); [74, 78, 81].forEach(k => pluck(b, 1.2, N(k), 1, 0.2)); for (let i = 0; i < 8; i++) bell(b, 1.3 + i * 0.07, N(86 + [0, 4, 7, 12, 7, 12, 16, 19][i]), 0.3, 0.08); }],
  lose: [1.7, 0.5, 1, 900, 0, b => { [[0, 74], [0.22, 72], [0.44, 69], [0.75, 67], [0.97, 69]].forEach(([t, k], i) => { pluck(b, t, N(k), i === 4 ? 0.65 : 0.3, 0.42); pluck(b, t, N(k - 12), 0.3, 0.2); }); tone(b, 0.97, 0.5, N(50), N(50), 0.3, { shape: 1 }); }],
  step: [0.1, 0.34, 4, 90, 16, b => { hiss(b, 0, 0.05, 700, 300, 1, { low: true }); hiss(b, 0.008, 0.03, 2200, 1500, 0.2); }],
  jump: [0.18, 0.45, 2, 120, 16, b => { tone(b, 0, 0.13, 260, 520, 0.6); hiss(b, 0, 0.08, 600, 1200, 0.3); }],
  land: [0.16, 0.32, 3, 120, 18, b => { tone(b, 0, 0.09, 150, 80, 0.8); hiss(b, 0, 0.07, 800, 350, 0.6, { low: true }); }],
};
// Other names the game uses for the same sounds.
export const ALIAS = { hit: 'tick', body: 'tick', head: 'headtick', spawn: 'back', win1: 'knock', end: 'lose', splash: 'hit:balloon' };
const draw = name => { const [len, , , , , fn] = SOUNDS[name], b = new Float32Array((len * RATE) | 0); sd = 1 + name.length * 977 + name.charCodeAt(0) * 31; fn(b); let p = 0; for (let i = 0; i < b.length; i++) p = Math.max(p, Math.abs(b[i])); const k = 0.9 / (p || 1), tail = Math.min(b.length, 400); for (let i = 0; i < b.length; i++) b[i] *= k * Math.min(1, (b.length - i) / tail); return b; };

export function createSound({ ctx: given = null } = {}) {
  let ctx = given, bus, master, quiet = false, lx = 0, ly = 0, lz = 0, rx = 1, rz = 0, live = 0; const VOICES = 18, bufs = {}, busy = {}, lastAt = {}, todo = Object.keys(SOUNDS); for (const n of todo) { busy[n] = 0; lastAt[n] = -9; }
  const make = n => { if (bufs[n]) return bufs[n]; const d = draw(n), a = ctx.createBuffer(1, d.length, RATE); a.copyToChannel(d, 0); return bufs[n] = a; };
  const build = () => { bus = ctx.createGain(); bus.gain.value = 1.05; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 10; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.16; const clip = ctx.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 1.1) * 0.62; } clip.curve = c; master = ctx.createGain(); master.gain.value = quiet ? 0 : 1; bus.connect(lim).connect(clip).connect(master).connect(ctx.destination); };
  if (ctx) build();
  const warm = () => { const n = todo.shift(); if (!n) return; make(n); setTimeout(warm, 8); };
  return {
    // Call from a tap or a key press; browsers keep sound off until then.
    unlock() { if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } build(); warm(); } if (ctx.state !== 'running' && ctx.resume) ctx.resume().catch(() => {}); },
    // name from SOUNDS. No x, y, z = my own sound, in the middle. vol 0..1.
    play(name, o) {
      const here = o && o.x !== undefined; name = ALIAS[name] || name; if (name === 'tick' && here) name = 'hit:water'; /* a shot landing somewhere, not my hit mark */ const s = SOUNDS[name]; if (!s || !ctx || quiet || (!given && ctx.state !== 'running')) return false; const at = (o && o.at) || ctx.currentTime; // `at` is only for tests
      if ((at - lastAt[name]) * 1000 < s[3] || busy[name] >= s[2]) return false; let g = s[1] * (o && o.vol !== undefined ? clampv(o.vol, 0, 1) : 1), pan = 0;
      if (here) { const far = s[4] || 26; const dx = o.x - lx, dy = (o.y ?? ly) - ly, dz = o.z - lz, d = Math.hypot(dx, dy, dz); if (d > far) return false; const k = 1 - d / far; g *= 0.75 * k * k; pan = d > 0.5 ? clampv(((dx * rx + dz * rz) / d) * Math.min(1, d / 6), -1, 1) * 0.75 : 0; }
      if (g < 0.008 || (live >= VOICES && g < 0.3) || live >= VOICES + 6) return false;
      const n = ctx.createBufferSource(), v = ctx.createGain(); n.buffer = make(name); n.playbackRate.value = s[4] ? 0.94 + Math.random() * 0.12 : 1; v.gain.value = g / Math.sqrt(1 + busy[name]); n.connect(v); if (ctx.createStereoPanner && pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(bus); } else v.connect(bus);
      lastAt[name] = at; busy[name]++; live++; n.onended = () => { busy[name]--; live--; n.disconnect(); v.disconnect(); }; n.start(at); return true;
    },
    listener(x, y, z, yaw) { lx = x; ly = y; lz = z; rx = Math.cos(yaw); rz = -Math.sin(yaw); },
    mute(b) { quiet = !!b; if (master) master.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.02); },
    get muted() { return quiet; }, get voices() { return live; },
  };
}
