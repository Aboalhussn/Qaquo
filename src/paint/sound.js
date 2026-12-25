// All sounds of paint mode, made here with WebAudio, no files. Paint is thick, so most of it is built from bubbles (a tone that jumps up as it closes),
// wet noise through a sliding band, and a low push of air. Every sound is drawn once into memory; a limiter keeps a full fight from getting loud.
const RATE = 32000, P2 = Math.PI * 2, clampv = (v, a, b) => Math.max(a, Math.min(b, v)), N = m => 440 * 2 ** ((m - 69) / 12);
let sd = 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd / 2147483647) * 2 - 1; }, U = (a, b) => a + (b - a) * (rnd() * 0.5 + 0.5);
const run = (b, at, len, fn) => { const s0 = Math.max(0, (at * RATE) | 0), n = Math.min(b.length - s0, (len * RATE) | 0); for (let i = 0; i < n; i++) b[s0 + i] += fn(i / RATE, i / n); };
const env = (t, len, a, c) => Math.min(1, t / a) * Math.exp((-c * t) / len) * Math.min(1, (len - t) / 0.006);
// bubble: starts at f, climbs by k as it closes
const bub = (b, at, f, vol, len = 0.07, k = 1.8) => { let ph = 0; run(b, at, len, (t, q) => { ph += (f * (1 + (k - 1) * q * q)) / RATE; return Math.sin(ph * P2) * vol * env(t, len, 0.0025, 5); }); };
const push = (b, at, f0, f1, len, vol, c = 4, drive = 0) => { let ph = 0; run(b, at, len, (t, q) => { ph += (f0 * (f1 / f0) ** Math.sqrt(q)) / RATE; const s = Math.sin(ph * P2); return (drive ? Math.tanh(s * drive) / Math.tanh(drive) : s) * vol * env(t, len, 0.002, c); }); };
// wet noise: two poles, band slides f0 -> f1; mode 'b' band, 'l' low
const wash = (b, at, len, f0, f1, vol, { q = 1.4, a = 0.003, c = 4, mode = 'b', wob = 0, rate = 0 } = {}) => { let l = 0, h = 0; run(b, at, len, (t, k) => { const f = Math.min(9000, f0 * (f1 / f0) ** k * (wob ? 1 + wob * Math.sin(t * rate) : 1)), g = 2 * Math.sin((Math.PI * f) / (RATE * 2)); for (let j = 0; j < 2; j++) { h += g * (rnd() - l - h / q); l += g * h; } return (mode === 'l' ? l : h) * vol * env(t, len, a, c); }); };
const drops = (b, at, n, gap, f0, f1, vol) => { for (let i = 0; i < n; i++) bub(b, at + i * gap * U(0.7, 1.3), U(f0, f1), vol * U(0.4, 1) * (1 - (i / n) * 0.5), U(0.03, 0.07), U(1.5, 2.3)); };
const slap = (b, at, vol, low = 150) => { push(b, at, low * 1.7, low * 0.6, 0.09, vol, 5); wash(b, at, 0.07, 1900, 500, vol * 0.9, { q: 1.1, c: 5 }); };
const tine = (b, at, f, len, vol) => { let ph = 0; run(b, at, len, t => { ph += f / RATE; return (Math.sin(ph * P2 + 1.6 * Math.exp((-9 * t) / len) * Math.sin(ph * P2 * 2)) + 0.22 * Math.sin(ph * P2 * 3) * Math.exp((-8 * t) / len)) * vol * env(t, len, 0.003, 4.5); }); }; // soft mallet
const chord = (b, at, l, len, vol) => l.forEach(m => tine(b, at, N(m), len, vol)), kick = (b, at, vol) => push(b, at, 150, 48, 0.2, vol, 5, 1.6), clap = (b, at, vol) => { for (let i = 0; i < 3; i++) wash(b, at + i * 0.011, 0.05, 1500, 1100, vol, { q: 2, c: 6 }); };
// Two ends laid over each other, so a loop has no seam.
const seam = (d, over) => { const o = (over * RATE) | 0, n = d.length - o, b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = d[i]; for (let i = 0; i < o; i++) { const k = i / o; b[i] = d[i] * Math.sqrt(k) + d[n + i] * Math.sqrt(1 - k); } return b; };
const S = (len, vol, most, gap, far, draw, loop = false) => ({ len, vol, most, gap, far, draw, loop });
// length s, loudness, most at once, shortest gap ms, how far it carries m
export const SOUNDS = {
  spray: S(0.17, 0.5, 5, 55, 32, b => { push(b, 0, 230, 88, 0.07, 0.7, 4, 1.5); wash(b, 0, 0.09, 3200, 900, 0.55, { q: 1, c: 5 }); bub(b, 0.012, 420, 0.5, 0.055, 2.1); bub(b, 0.05, 690, 0.22, 0.045); }),
  fling: S(0.5, 0.75, 3, 90, 36, b => { wash(b, 0, 0.24, 380, 2100, 0.7, { q: 1.2, a: 0.07, c: 3 }); slap(b, 0.12, 0.7, 120); drops(b, 0.15, 9, 0.028, 260, 760, 0.32); }),
  swish: S(0.34, 0.6, 3, 70, 28, b => { wash(b, 0, 0.13, 900, 3400, 0.75, { q: 1.1, a: 0.03, c: 3 }); wash(b, 0.02, 0.11, 2600, 5200, 0.22, { q: 0.9, a: 0.03 }); slap(b, 0.075, 0.42, 190); drops(b, 0.09, 6, 0.026, 420, 1100, 0.26); }),
  slosh: S(0.72, 0.8, 3, 90, 40, b => { push(b, 0, 120, 62, 0.16, 0.7, 4, 1.5); wash(b, 0, 0.05, 4200, 2400, 0.4, { q: 0.8, c: 5 }); wash(b, 0.02, 0.36, 330, 1500, 1, { mode: 'l', q: 1.8, a: 0.09, c: 3 }); for (let i = 0; i < 6; i++) bub(b, 0.05 + i * 0.05, 190 + i * 38, 0.42 - i * 0.05, 0.11, 1.9); wash(b, 0.2, 0.34, 2300, 600, 0.36, { q: 1.2, a: 0.06 }); drops(b, 0.24, 9, 0.04, 300, 900, 0.22); }),
  snipe: S(0.7, 0.85, 3, 90, 70, b => { push(b, 0, 420, 52, 0.26, 1, 5, 2.4); wash(b, 0, 0.05, 6200, 2600, 0.9, { q: 0.8, c: 5 }); wash(b, 0.012, 0.42, 2600, 380, 0.5, { q: 2.4, c: 5 }); bub(b, 0.03, 300, 0.4, 0.12, 3); drops(b, 0.12, 5, 0.05, 500, 1100, 0.12); }),
  blast: S(0.62, 0.85, 3, 90, 55, b => { push(b, 0, 190, 42, 0.3, 1.1, 4.5, 2.2); wash(b, 0, 0.16, 900, 260, 1, { mode: 'l', q: 1.6 }); bub(b, 0.02, 170, 0.7, 0.13, 2.4); wash(b, 0.004, 0.3, 1900, 420, 0.75, { q: 1.3 }); drops(b, 0.09, 6, 0.04, 320, 800, 0.25); }),
  pop: S(0.5, 0.8, 3, 60, 50, b => { bub(b, 0, 240, 0.9, 0.06, 3.4); wash(b, 0.035, 0.2, 2600, 480, 0.9, { q: 1 }); push(b, 0.035, 170, 58, 0.18, 0.8, 5, 1.4); drops(b, 0.08, 9, 0.032, 380, 1200, 0.28); }),
  splat: S(0.28, 0.5, 5, 45, 26, b => { slap(b, 0, 0.7, 170); bub(b, 0.02, 360, 0.35, 0.06); drops(b, 0.06, 4, 0.035, 500, 1100, 0.2); }),
  bomb: S(0.36, 0.55, 2, 100, 26, b => { wash(b, 0, 0.2, 500, 1700, 0.55, { a: 0.05, q: 1.4 }); bub(b, 0.05, 210, 0.6, 0.12, 1.7); tine(b, 0.12, 1250, 0.09, 0.18); }),
  boom: S(1.1, 1, 3, 90, 80, b => { push(b, 0, 150, 34, 0.55, 1.2, 4.5, 2.6); wash(b, 0, 0.09, 4200, 1500, 0.8, { q: 0.8 }); wash(b, 0.015, 0.6, 1500, 210, 1, { mode: 'l', q: 1.3, c: 4.5 }); bub(b, 0.03, 130, 0.7, 0.2, 2.6); drops(b, 0.18, 16, 0.045, 260, 950, 0.32); wash(b, 0.2, 0.7, 2400, 700, 0.13, { q: 1.6, a: 0.05 }); }),
  dive: S(0.42, 0.6, 3, 90, 18, b => { push(b, 0, 300, 82, 0.15, 0.7, 4); wash(b, 0, 0.2, 1800, 320, 0.6, { mode: 'l', q: 2 }); for (let i = 0; i < 5; i++) bub(b, 0.06 + i * 0.045, 230 + i * 45, 0.34 - i * 0.045, 0.08, 1.7); }),
  step: S(0.14, 0.32, 4, 90, 14, b => { wash(b, 0, 0.06, 900, 340, 0.9, { mode: 'l', q: 1.6, c: 5 }); bub(b, 0.014, 280, 0.35, 0.05); wash(b, 0.045, 0.05, 1700, 2600, 0.16, { a: 0.015 }); }),
  hurt: S(0.28, 0.6, 2, 90, 0, b => { push(b, 0, 260, 95, 0.15, 0.9, 4, 1.8); wash(b, 0, 0.15, 1800, 480, 1.1, { q: 1.2 }); bub(b, 0.05, 330, 0.35, 0.08, 0.6); }),
  hit: S(0.13, 0.6, 3, 40, 0, b => { bub(b, 0, 820, 0.7, 0.05, 1.7); wash(b, 0, 0.025, 4200, 2600, 0.5, { c: 5 }); tine(b, 0.012, 1660, 0.1, 0.3); }),
  out: S(1.0, 0.9, 3, 80, 55, b => { push(b, 0, 210, 40, 0.34, 1, 4.5, 2); wash(b, 0, 0.4, 2200, 260, 0.95, { q: 1.2 }); for (let i = 0; i < 7; i++) bub(b, 0.09 + i * 0.062, 620 - i * 62, 0.42 - i * 0.03, 0.1, 1.5); drops(b, 0.3, 9, 0.055, 500, 1200, 0.16); }),
  win1: S(0.55, 0.6, 2, 110, 0, b => { bub(b, 0, 300, 0.6, 0.06, 2.6); [76, 83, 88].forEach((m, i) => tine(b, 0.03 + i * 0.065, N(m), 0.34, 0.42)); }),
  ready: S(0.95, 0.6, 1, 400, 0, b => { wash(b, 0, 0.4, 500, 3600, 0.3, { a: 0.28, q: 2.4, c: 2.5 }); [69, 73, 76, 81].forEach((m, i) => tine(b, 0.1 + i * 0.075, N(m), 0.5, 0.36)); push(b, 0.32, 110, 110, 0.4, 0.4, 4); }),
  slam: S(1.25, 1, 2, 120, 90, b => { push(b, 0, 130, 29, 0.7, 1.3, 4.5, 3); wash(b, 0, 0.1, 3200, 1200, 0.8, { q: 0.8 }); wash(b, 0.02, 0.85, 900, 150, 1.1, { mode: 'l', q: 1.2 }); wash(b, 0.1, 0.75, 3000, 900, 0.22, { a: 0.08 }); drops(b, 0.25, 15, 0.055, 220, 800, 0.3); }),
  leap: S(0.75, 0.65, 2, 150, 34, b => { push(b, 0, 90, 330, 0.24, 0.55, 3); wash(b, 0.02, 0.6, 420, 3000, 0.75, { a: 0.14, q: 1.4, c: 3 }); drops(b, 0.02, 6, 0.035, 280, 700, 0.3); }),
  land: S(0.45, 0.8, 2, 110, 40, b => { push(b, 0, 170, 44, 0.26, 1.1, 4.5, 1.8); wash(b, 0, 0.2, 1500, 300, 0.8, { mode: 'l' }); drops(b, 0.06, 6, 0.04, 330, 800, 0.24); }),
  spawn: S(0.95, 0.55, 2, 120, 30, b => { wash(b, 0, 0.55, 380, 2700, 0.42, { a: 0.32, q: 2.2, c: 2.4 }); for (let i = 0; i < 9; i++) bub(b, 0.04 + i * 0.05, 240 * 1.13 ** i, 0.3, 0.08, 1.5); chord(b, 0.48, [69, 76, 81], 0.42, 0.26); }),
  empty: S(0.17, 0.55, 1, 170, 0, b => { wash(b, 0, 0.03, 2600, 1500, 0.8, { c: 6 }); push(b, 0, 190, 120, 0.04, 0.5, 5); wash(b, 0.05, 0.09, 1000, 380, 0.4, { q: 3 }); bub(b, 0.06, 190, 0.3, 0.07, 0.7); }),
  count: S(0.3, 0.6, 1, 250, 0, b => { tine(b, 0, N(69), 0.26, 0.7); kick(b, 0, 0.5); bub(b, 0, 380, 0.3, 0.05); }),
  go: S(0.9, 0.7, 1, 300, 0, b => { chord(b, 0, [69, 76, 81, 85], 0.75, 0.32); kick(b, 0, 0.9); slap(b, 0.01, 0.4); drops(b, 0.08, 8, 0.035, 400, 1000, 0.2); }),
  last: S(1.1, 0.6, 1, 900, 0, b => { [0, 0.16, 0.32].forEach((t, i) => { tine(b, t, N([81, 81, 88][i]), i === 2 ? 0.65 : 0.18, 0.5); tine(b, t, N([69, 69, 76][i]), 0.22, 0.3); kick(b, t, 0.5); }); }),
  whistle: S(1.15, 0.5, 1, 900, 0, b => { let p = 0, q = 0; const w = (at, len) => run(b, at, len, t => { const tr = 1 + 0.025 * Math.sin(t * P2 * 27); p += (2150 * tr) / RATE; q += (2310 * tr) / RATE; return (Math.sin(p * P2) * 0.4 + Math.sin(q * P2) * 0.32 + rnd() * 0.05) * (0.72 + 0.28 * Math.sin(t * P2 * 27)) * Math.min(1, t / 0.012, (len - t) / 0.05); }); w(0, 0.17); w(0.24, 0.85); }),
  tally: S(0.09, 0.42, 2, 35, 0, b => { bub(b, 0, 520, 0.7, 0.06, 1.6); wash(b, 0, 0.02, 3000, 2000, 0.3, { c: 5 }); }),
  win: S(3.0, 0.62, 1, 900, 0, b => { [[0, 69], [0.16, 73], [0.32, 76], [0.48, 81], [0.8, 78], [0.96, 81], [1.28, 85], [1.44, 83], [1.6, 88]].forEach(([t, m], i) => { tine(b, t, N(m), i === 8 ? 1.3 : 0.32, 0.42); tine(b, t, N(m - 12), i === 8 ? 1.2 : 0.28, 0.2); }); [[0, 45], [0.32, 45], [0.64, 50], [0.96, 50], [1.28, 52], [1.6, 45]].forEach(([t, m], i) => { push(b, t, N(m), N(m), i === 5 ? 1 : 0.26, 0.42, 3.5, 1.4); kick(b, t, 0.55); if (i < 5) clap(b, t + 0.16, 0.34); }); chord(b, 1.6, [76, 81, 85], 1.3, 0.2); drops(b, 1.65, 14, 0.06, 500, 1300, 0.12); slap(b, 1.6, 0.4); }),
  lose: S(2.1, 0.5, 1, 900, 0, b => { [[0, 74], [0.26, 73], [0.52, 69], [0.86, 66], [1.12, 64]].forEach(([t, m], i) => { tine(b, t, N(m), i === 4 ? 0.9 : 0.36, 0.42); tine(b, t, N(m - 12), 0.4, 0.2); }); [[0, 50], [0.52, 47], [1.12, 45]].forEach(([t, m]) => push(b, t, N(m), N(m), 0.6, 0.4, 3.5, 1.3)); for (let i = 0; i < 4; i++) bub(b, 1.3 + i * 0.1, 420 - i * 60, 0.16, 0.1, 0.8); }),
  // held sounds
  roll: S(1.5, 0.4, 1, 0, 20, b => { wash(b, 0, 1.5, 520, 520, 0.7, { mode: 'l', q: 1.6, a: 0.0001, c: 0, wob: 0.25, rate: P2 * 4 }); for (let i = 0; i < 20; i++) { bub(b, i * 0.075, U(170, 330), 0.2, 0.08, 1.5); wash(b, i * 0.075, 0.05, 1500, 900, 0.16, { c: 3 }); } }, true),
  sweep: S(1.2, 0.34, 1, 0, 18, b => { wash(b, 0, 1.2, 1900, 1900, 0.5, { q: 1.1, a: 0.0001, c: 0, wob: 0.3, rate: P2 * 5 }); wash(b, 0, 1.2, 620, 620, 0.4, { mode: 'l', q: 1.4, a: 0.0001, c: 0, wob: 0.25, rate: P2 * 7.5 }); for (let i = 0; i < 14; i++) bub(b, i * 0.08, U(380, 720), 0.12, 0.05, 1.5); }, true),
  swim: S(1.6, 0.34, 1, 0, 0, b => { wash(b, 0, 1.6, 700, 700, 0.6, { q: 2.6, a: 0.0001, c: 0, wob: 0.35, rate: P2 * 2.5 }); for (let i = 0; i < 16; i++) bub(b, i * 0.1 + U(0, 0.03), U(240, 560), 0.26, 0.09, 1.6); }, true),
  storm: S(2.2, 0.42, 1, 0, 34, b => { wash(b, 0, 2.2, 2100, 2100, 0.34, { q: 0.9, a: 0.0001, c: 0 }); wash(b, 0, 2.2, 260, 260, 0.6, { mode: 'l', a: 0.0001, c: 0, wob: 0.2, rate: P2 * 1.5 }); for (let i = 0; i < 70; i++) bub(b, U(0, 2.12), U(420, 1500), U(0.06, 0.22), U(0.03, 0.07)); }, true),
  charge: S(1.0, 0.34, 1, 0, 0, b => { let p = 0; run(b, 0, 1.0, t => { p += 220 / RATE; return (Math.sin(p * P2) * 0.4 + Math.sin(p * P2 * 2) * 0.22 + Math.sin(p * P2 * 5) * 0.07) * (0.8 + 0.2 * Math.sin(t * P2 * 15)); }); wash(b, 0, 1.0, 1600, 1600, 0.2, { q: 4, a: 0.0001, c: 0 }); }, true),
};
export const ALIAS = { back: 'spawn', body: 'hit', end: 'whistle', beep: 'count' }, OVER = { charge: 0.2 };
// One sound as numbers, its loudest point at 0.9.
export function drawSound(name) { const s = SOUNDS[name]; let b = new Float32Array((s.len * RATE) | 0); sd = 1 + name.length * 977 + name.charCodeAt(0) * 31 + name.charCodeAt(1) * 7; s.draw(b); if (s.loop) b = seam(b, OVER[name] || 0.12); let m = 0, p = 0; for (const v of b) m += v; m /= b.length; for (let i = 0; i < b.length; i++) { b[i] -= m; p = Math.max(p, Math.abs(b[i])); } const k = 0.9 / (p || 1), tail = Math.min(b.length, 320); for (let i = 0; i < b.length; i++) b[i] *= k * (s.loop ? 1 : Math.min(1, (b.length - 1 - i) / tail, (i + 1) / 24)); return b; }

export function createPaintSound({ ctx: given = null } = {}) {
  let ctx = given, bus, master, quiet = false, lx = 0, ly = 0, lz = 0, rx = 1, rz = 0, live = 0; const VOICES = 18, bufs = {}, busy = {}, lastAt = {}, todo = Object.keys(SOUNDS), held = new Map(); for (const n of todo) { busy[n] = 0; lastAt[n] = -9; }
  const make = n => { if (bufs[n]) return bufs[n]; const d = drawSound(n), a = ctx.createBuffer(1, d.length, RATE); a.copyToChannel(d, 0); return bufs[n] = a; };
  const build = () => { bus = ctx.createGain(); bus.gain.value = 1; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.006; lim.release.value = 0.15; const clip = ctx.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 1.25) * 0.8; clip.curve = c; master = ctx.createGain(); master.gain.value = quiet ? 0 : 1; bus.connect(lim).connect(clip).connect(master).connect(ctx.destination); };
  if (ctx) build(); const warm = () => { const n = todo.shift(); if (!n) return; make(n); setTimeout(warm, 8); }, ok = () => ctx && (given || ctx.state === 'running');
  // loudness and side of a place
  const spot = { g: 1, pan: 0 }, place = (s, o) => { spot.g = 1; spot.pan = 0; if (!o || o.x === undefined) return true; const far = s.far || 24, dx = o.x - lx, dy = (o.y ?? ly) - ly, dz = o.z - lz, d = Math.hypot(dx, dy, dz); if (d > far) return false; const k = 1 - d / far; spot.g = 0.8 * k * k; spot.pan = d > 0.5 ? clampv(((dx * rx + dz * rz) / d) * Math.min(1, d / 6), -1, 1) * 0.75 : 0; return true; };
  const api = {
    // From a tap or a key press; browsers keep sound off until then.
    unlock() { if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } build(); warm(); } if (ctx.state !== 'running' && ctx.resume) ctx.resume().catch(() => {}); },
    // No x, y, z = my own sound, in the middle. vol 0..1, rate = pitch.
    play(name, o) {
      name = ALIAS[name] || name; const s = SOUNDS[name]; if (!s || s.loop || quiet || !ok()) return false; const at = (o && o.at) || ctx.currentTime; if ((at - lastAt[name]) * 1000 < s.gap || busy[name] >= s.most || !place(s, o)) return false;
      const g = s.vol * spot.g * (o && o.vol !== undefined ? clampv(o.vol, 0, 1) : 1), pan = spot.pan; if (g < 0.008 || (live >= VOICES && g < 0.3) || live >= VOICES + 6) return false;
      const n = ctx.createBufferSource(), v = ctx.createGain(); n.buffer = make(name); n.playbackRate.value = (o && o.rate) || (s.far ? 0.93 + Math.random() * 0.14 : 1); v.gain.value = g / Math.sqrt(1 + busy[name]); n.connect(v); let p = null; if (pan && ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(bus); } else v.connect(bus);
      lastAt[name] = at; busy[name]++; live++; n.onended = () => { busy[name]--; live--; n.disconnect(); v.disconnect(); p?.disconnect(); }; n.start(at); return true; },
    // Held sounds: roll, sweep, swim, storm, charge. Call as often as you like; vol 0..1, the pitch of charge climbs with vol. o = { x, y, z } for a sound with a place.
    loop(name, on, vol = 1, o = null) { const s = SOUNDS[name]; if (!s) return; if (!s.loop) { if (on) api.play(name, o); return; } let h = held.get(name); const t = ctx ? ctx.currentTime : 0, g = on && !quiet && place(s, o) ? s.vol * spot.g * clampv(vol, 0, 1) : 0;
      if (g > 0.004) { if (!ok()) return; if (!h) { const n = ctx.createBufferSource(), v = ctx.createGain(); n.buffer = make(name); n.loop = true; v.gain.value = 0; n.connect(v).connect(bus); n.start(t); held.set(name, h = { n, v, was: -1 }); } if (Math.abs(g - h.was) > 0.004) { h.was = g; h.v.gain.setTargetAtTime(g, t, 0.05); if (name === 'charge') h.n.playbackRate.setTargetAtTime(0.7 + 0.9 * vol, t, 0.04); } }
      else if (h) { held.delete(name); h.v.gain.setTargetAtTime(0, t, 0.05); h.n.stop(t + 0.35); h.n.onended = () => { h.n.disconnect(); h.v.disconnect(); }; } },
    listener(x, y, z, yaw) { lx = x; ly = y; lz = z; rx = Math.cos(yaw); rz = -Math.sin(yaw); },
    mute(b) { quiet = !!b; if (master) master.gain.setTargetAtTime(quiet ? 0 : 1, ctx.currentTime, 0.02); if (quiet) for (const n of [...held.keys()]) api.loop(n, false); },
    dispose() { for (const n of [...held.keys()]) api.loop(n, false); if (ctx && !given) ctx.close?.().catch(() => {}); ctx = given; },
    get muted() { return quiet; }, get voices() { return live; },
  };
  return api;
}
