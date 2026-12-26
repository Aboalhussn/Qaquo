// All sounds of the race. The cars (motor, drift squeal, boost) are recordings in ./sound/cars.mp3, each car with its own, see CARS;
// the rest is made here with WebAudio. Short sounds are drawn once into memory and played by one
// small player each. Three things run on: the engines, the drift squeal and the wheels off the road.
//
//   const sound = createRaceSound();   sound.start() with a race, sound.stop() after it
//   sound.update(dt, state, events, localId, camera, still)   every frame, still = the race is paused
//   sound.update(dt, state, events, localId, null, still, [{ id, camera }, ...])   several people on one screen: everybody's own
//   sounds, one motor in front, and the rest as loud as they are for whoever is nearest
//
// Mute is the war mode's own setting, so one switch counts for the whole game and is remembered.
import { settings, saveSettings } from '../battle/input.js';
import { DRIFT, ITEMS } from './sim/config.js';
import { PARTS, TICK } from './sound/cars.js';
const FILE = new URL('./sound/cars.mp3', import.meta.url).href;

const RATE = 32000, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), N = m => 440 * 2 ** ((m - 69) / 12);
let sd = 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd / 2147483647) * 2 - 1; };

// ---- a small synth that writes into a Float32Array
const env = (t, a, d, c) => (t < a ? t / a : Math.exp((-c * (t - a)) / d));
// one note sliding from f0 to f1. shape 0 round, 1 soft and bright, 2 buzzy
function tone(b, at, len, f0, f1, vol, { a = 0.004, shape = 0, vib = 0, rate = 6, curve = 1, decay = 4 } = {}) {
  const s0 = (at * RATE) | 0, n = Math.min(b.length - s0, (len * 1.25 * RATE) | 0); let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, k = Math.min(1, t / len); ph += (f0 * (f1 / f0) ** (k ** curve) * (1 + vib * Math.sin(t * rate * TAU))) / RATE; const p = ph % 1;
    b[s0 + i] += (shape === 0 ? Math.sin(p * TAU) : shape === 1 ? 1 - 4 * Math.abs(p - 0.5) : Math.tanh(2.4 * Math.sin(p * TAU)) * 0.75) * vol * env(t, a, len, decay);
  }
}
// noise through a band that slides from f0 to f1; low = keep everything under it
function hiss(b, at, len, f0, f1, vol, { a = 0.003, q = 1.2, decay = 4, low = false } = {}) {
  const s0 = (at * RATE) | 0, n = Math.min(b.length - s0, (len * 1.25 * RATE) | 0); let l = 0, h = 0;
  for (let i = 0; i < n; i++) { const t = i / RATE, f = Math.min(7000, f0 * (f1 / f0) ** Math.min(1, t / len)), g = 2 * Math.sin((Math.PI * f) / RATE); h += g * (rnd() - l - h / q); l += g * h; b[s0 + i] += (low ? l : h) * vol * env(t, a, len, decay); }
}
const bell = (b, at, f, len, vol) => { tone(b, at, len, f, f, vol, { decay: 5 }); tone(b, at, len * 0.5, f * 2.76, f * 2.76, vol * 0.25, { decay: 6 }); };
const pluck = (b, at, f, len, vol) => { tone(b, at, len, f, f, vol, { shape: 1, decay: 5 }); tone(b, at, len * 0.5, f * 2, f * 2, vol * 0.3, { decay: 6 }); };
const thud = (b, at, f, vol) => { tone(b, at, 0.13, f, f * 0.45, vol, { decay: 5 }); hiss(b, at, 0.07, f * 5, f * 2, vol * 0.8, { low: true }); };
const tune = (b, notes, bass) => notes.forEach(([t, m, len = 0.26]) => { pluck(b, t, N(m), len, 0.42); if (bass) pluck(b, t, N(m - 12), len, 0.18); });

// name: [seconds, volume, most at once, shortest gap in ms, how far it carries in metres, recipe]
export const SOUNDS = {
  beep: [0.34, 0.5, 1, 300, 0, b => { pluck(b, 0, N(67), 0.26, 0.7); pluck(b, 0, N(55), 0.2, 0.3); }],
  go: [0.95, 0.62, 1, 300, 0, b => { [79, 83, 86].forEach(m => pluck(b, 0, N(m), 0.7, 0.34)); pluck(b, 0, N(55), 0.5, 0.4); hiss(b, 0, 0.2, 1400, 3800, 0.25); }],
  boost: [0.95, 0.62, 2, 160, 42, b => { hiss(b, 0, 0.6, 420, 2600, 0.8, { a: 0.03, q: 1.1, decay: 3 }); tone(b, 0, 0.45, 150, 520, 0.42, { shape: 1, curve: 0.6, decay: 3 }); tone(b, 0.02, 0.4, 225, 780, 0.2, { curve: 0.6 }); thud(b, 0, 130, 0.5); }],
  rocket: [1.25, 0.72, 1, 300, 45, b => { thud(b, 0, 150, 0.9); hiss(b, 0, 0.9, 300, 3000, 0.85, { a: 0.02, q: 0.9, decay: 3 }); [67, 71, 74, 79].forEach((m, i) => pluck(b, 0.05 + i * 0.06, N(m), 0.34, 0.26)); }],
  drift1: [0.4, 0.42, 1, 90, 0, b => { bell(b, 0, N(76), 0.28, 0.6); bell(b, 0.05, N(83), 0.24, 0.35); }],
  drift2: [0.45, 0.46, 1, 90, 0, b => { bell(b, 0, N(79), 0.28, 0.55); bell(b, 0.05, N(83), 0.26, 0.4); bell(b, 0.1, N(86), 0.26, 0.35); }],
  drift3: [0.6, 0.5, 1, 90, 0, b => { [83, 86, 90, 95].forEach((m, i) => bell(b, i * 0.045, N(m), 0.34, 0.5 - i * 0.05)); hiss(b, 0, 0.3, 3000, 6000, 0.12, { a: 0.05 }); }],
  hop: [0.18, 0.36, 2, 90, 14, b => { tone(b, 0, 0.12, 240, 480, 0.6, { shape: 1 }); thud(b, 0, 150, 0.4); }],
  land: [0.26, 0.5, 3, 110, 20, b => { thud(b, 0, 135, 0.9); hiss(b, 0.02, 0.1, 1500, 700, 0.25); tone(b, 0.05, 0.14, 330, 260, 0.12, { vib: 0.2, rate: 22 }); }],
  trick: [0.55, 0.42, 1, 150, 24, b => { tone(b, 0, 0.36, 520, 1250, 0.5, { vib: 0.05, rate: 14, curve: 0.8, decay: 3 }); bell(b, 0.2, N(88), 0.26, 0.25); }],
  bump: [0.3, 0.62, 3, 120, 32, b => { thud(b, 0, 210, 0.9); tone(b, 0.01, 0.2, 410, 300, 0.32, { vib: 0.18, rate: 26, shape: 1 }); hiss(b, 0, 0.05, 2400, 1200, 0.3); }],
  wall: [0.34, 0.62, 2, 160, 32, b => { thud(b, 0, 120, 1); hiss(b, 0, 0.2, 1300, 420, 0.6); tone(b, 0, 0.12, 300, 170, 0.35, { shape: 1 }); }],
  spin: [1.15, 0.6, 2, 250, 40, b => { thud(b, 0, 170, 0.7); tone(b, 0, 1, 760, 230, 0.4, { vib: 0.16, rate: 7, shape: 1, decay: 2.4 }); hiss(b, 0, 0.7, 1500, 700, 0.3, { q: 4, decay: 2.5 }); }],
  slow: [0.95, 0.52, 2, 250, 32, b => { tone(b, 0, 0.75, 440, 120, 0.55, { vib: 0.07, rate: 9, shape: 1, decay: 2.4 }); tone(b, 0.05, 0.75, 330, 90, 0.35, { decay: 2.6 }); }],
  cast: [0.5, 0.45, 1, 200, 26, b => { hiss(b, 0, 0.35, 2600, 700, 0.5, { a: 0.03, q: 3 }); tone(b, 0, 0.3, 900, 420, 0.35, { vib: 0.08, rate: 12 }); }],
  shieldOn: [0.75, 0.48, 2, 200, 24, b => { [64, 71, 76].forEach((m, i) => tone(b, i * 0.05, 0.5, N(m), N(m), 0.34, { a: 0.05, decay: 3, vib: 0.006 })); hiss(b, 0, 0.4, 900, 3600, 0.16, { a: 0.12, q: 3 }); }],
  shieldBreak: [0.7, 0.62, 2, 200, 36, b => { thud(b, 0, 260, 0.6); for (let i = 0; i < 7; i++) bell(b, 0.01 + i * 0.045, N(95 - ((i * 5) % 12)), 0.22, 0.32 - i * 0.03); hiss(b, 0, 0.12, 4200, 2600, 0.5); }],
  box: [0.5, 0.52, 2, 120, 24, b => { thud(b, 0, 330, 0.5); hiss(b, 0, 0.06, 2600, 4200, 0.4); [79, 84, 88].forEach((m, i) => bell(b, 0.03 + i * 0.05, N(m), 0.24, 0.34)); }],
  tick: [0.06, 0.3, 2, 40, 0, b => { tone(b, 0, 0.035, 1150, 900, 0.7, { shape: 1, decay: 6 }); hiss(b, 0, 0.012, 3600, 2600, 0.25); }],
  ready: [0.6, 0.5, 1, 200, 0, b => { bell(b, 0, N(84), 0.3, 0.5); bell(b, 0.08, N(91), 0.42, 0.5); }],
  throw: [0.6, 0.55, 2, 150, 34, b => { tone(b, 0, 0.12, 190, 420, 0.7, { curve: 0.6 }); hiss(b, 0, 0.2, 500, 1700, 0.5, { a: 0.02 }); tone(b, 0.1, 0.4, 900, 1500, 0.16, { vib: 0.04, rate: 16 }); }],
  blast: [1.2, 0.9, 2, 120, 75, b => { tone(b, 0, 0.5, 150, 42, 1, { curve: 0.5, decay: 4 }); hiss(b, 0, 0.6, 1400, 160, 1.1, { low: true, q: 0.9, decay: 3.4 }); hiss(b, 0, 0.12, 3200, 1500, 0.6); for (let i = 0; i < 6; i++) hiss(b, 0.25 + i * 0.09, 0.03, 2200 - i * 180, 900, 0.22 - i * 0.03); }],
  stall: [0.8, 0.52, 1, 400, 22, b => { [0, 0.13, 0.29, 0.5].forEach((t, i) => { tone(b, t, 0.1, 130 - i * 14, 62, 0.8 - i * 0.12, { shape: 2 }); hiss(b, t, 0.07, 700, 300, 0.4, { low: true }); }); }],
  respawn: [0.8, 0.45, 1, 300, 20, b => { for (let i = 0; i < 5; i++) tone(b, i * 0.08, 0.09, 380 + i * 90, 640 + i * 120, 0.4); bell(b, 0.42, N(84), 0.3, 0.3); }],
  lap: [0.6, 0.5, 1, 500, 0, b => tune(b, [[0, 74], [0.09, 79, 0.36]], true)],
  finalLap: [1.35, 0.6, 1, 500, 0, b => { tune(b, [[0, 74, 0.14], [0.12, 74, 0.14], [0.24, 74, 0.14], [0.38, 81, 0.6]], true); [78, 86].forEach(m => pluck(b, 0.38, N(m), 0.6, 0.2)); }],
  finish: [2.3, 0.62, 1, 900, 0, b => { tune(b, [[0, 67], [0.12, 71], [0.24, 74], [0.36, 79, 0.36], [0.6, 76], [0.75, 79], [0.9, 83, 0.9]], true); [74, 79].forEach(m => pluck(b, 0.9, N(m), 0.9, 0.2)); [0, 0.24, 0.6, 0.9].forEach(t => thud(b, t, 140, 0.45)); for (let i = 0; i < 7; i++) bell(b, 1 + i * 0.07, N(91 + [0, 4, 7, 12, 7, 4, 12][i]), 0.28, 0.08); }],
  finishLate: [1.5, 0.52, 1, 900, 0, b => { tune(b, [[0, 71], [0.16, 74], [0.32, 72], [0.5, 74, 0.7]], true); pluck(b, 0.5, N(67), 0.7, 0.22); }],
  results: [2, 0.5, 1, 900, 0, b => { tune(b, [[0, 79, 0.2], [0.15, 78, 0.2], [0.3, 79, 0.2], [0.45, 83, 0.3], [0.75, 81, 0.2], [0.9, 86, 0.8]], true); [74, 78].forEach(m => pluck(b, 0.9, N(m), 0.8, 0.18)); [0, 0.45, 0.9].forEach(t => thud(b, t, 130, 0.35)); }],
};
export function drawSound(name) {
  const [len, , , , , fn] = SOUNDS[name], b = new Float32Array((len * RATE) | 0); sd = 1 + name.length * 977 + name.charCodeAt(0) * 31; fn(b);
  let p = 0; for (const v of b) p = Math.max(p, Math.abs(v)); const k = 0.9 / (p || 1), tail = Math.min(b.length, 400); for (let i = 0; i < b.length; i++) b[i] *= k * Math.min(1, (b.length - i) / tail); return b;
}
const level = (b, rms) => { let s = 0, p = 0; for (const v of b) { s += v * v; p = Math.max(p, Math.abs(v)); } const k = Math.min(rms / Math.sqrt(s / b.length || 1), 0.95 / p); for (let i = 0; i < b.length; i++) b[i] *= k; return b; };
// ---- the sounds that run on. Each buffer closes on itself without a click.
export const LOOPS = {
  // Only if cars.mp3 cannot be read. A small motor: soft pops, every second one weaker, so it putters when slow and hums when fast. 50 pops a second at speed 1.
  engine() {
    const C = 640, n = C * 24, b = new Float32Array(n); sd = 77;
    for (let c = 0; c < 24; c++) { const v = (c % 2 ? 0.72 : 1) * (1 + 0.1 * rnd()), w = 1 + 0.02 * rnd(); for (let i = 0; i < C * 3; i++) { const t = i / RATE, a = Math.min(1, i / 24); b[(c * C + i) % n] += v * a * (Math.exp(-t * 75) * Math.sin(TAU * 118 * w * t) + 0.55 * Math.exp(-t * 120) * Math.sin(TAU * 262 * w * t) + 0.22 * Math.exp(-t * 210) * Math.sin(TAU * 610 * t)); } }
    return level(b, 0.25);
  },
  squeal() { return round(1.3, 0.25, b => { band(b, 980, 14, 1); band(b, 1475, 18, 0.5); band(b, 520, 2, 0.35); for (let i = 0; i < b.length; i++) b[i] *= 0.8 + 0.2 * Math.sin((TAU * 10 * i) / RATE); }); },
  dirt() { return round(1.7, 0.25, b => { band(b, 190, 1, 1); band(b, 620, 1.4, 0.4); }); },
};
function band(b, f, q, vol) { let l = 0, h = 0, s = 0; const g = 2 * Math.sin((Math.PI * f) / RATE), o = new Float32Array(b.length); for (let i = -4000; i < b.length; i++) { h += g * (rnd() - l - h / q); l += g * h; if (i >= 0) { o[i] = h; s += h * h; } } const k = vol / Math.sqrt(s / b.length); for (let i = 0; i < b.length; i++) b[i] += o[i] * k; }
function round(len, mix, fn) { const n = (len * RATE) | 0, m = (mix * RATE) | 0, b = new Float32Array(n + m), o = new Float32Array(n); sd = 4242; fn(b); for (let i = 0; i < n; i++) { const k = i / m; o[i] = i < m ? b[i] * Math.sin(k * TAU / 4) + b[n + i] * Math.cos(k * TAU / 4) : b[i]; } return level(o, 0.2); }

// Which recordings a car uses. motor(r) gives [part, speed of the recording, share of the mix] for r from motor() below.
const one = (part, k) => r => [[part, r * k, 1]];
const real = k => r => { const f = 44 * (r / 0.72) ** 1.3, m = clamp(Math.log(f / 78) / Math.log(135 / 78), 0, 1) * Math.PI / 2; return [['slow', (f * k) / 67, Math.cos(m)], ['fast', (f * k) / 168, Math.sin(m)]]; }; // a slow and a fast recording of one car, melting into each other
export const CARS = {
  zarafa: { motor: one('light', 1.05), skid: 'skidA', boost: 'boostA' },                                          // small and light
  tuktuk: { motor: one('moto', 1.2), skid: 'skidB', boost: 'boostB' },                                            // a motorbike's motor
  antar: { motor: one('moto', 0.8), skid: 'skidB', boost: 'boostA' },                                             // the same, much deeper: a hot rod's grumble
  sagr: { motor: r => [['smooth', 0.56 + (r - 0.72) * 0.5, 1]], skid: 'skidA', boost: 'boostB' },                 // clean and steady
  fil: { motor: real(1), skid: 'skidB', boost: 'boostA' },                                                        // a real car, heavy
  jamal: { motor: real(0.76), skid: 'skidA', boost: 'boostB' },                                                   // the same, lower still: a lorry
};
const carOf = k => CARS[k.kart] ?? CARS.zarafa;
const GEARS = [0, 9, 17, 25], ROUGH = { shoulder: 0.45, path: 0.7, dirt: 0.8, sand: 0.8, grass: 0.8, rock: 1, water: 0.9 }, NEAR = 26, VOICES = 16;
const MOTOR = 2.1, SKID = 2.3, BOOST = 1; // how loud the recordings are against the sounds made here
// How fast the motor turns (1 = the drawn sound). Four gears, so a long straight is not one long note.
export function motor(speed, gas, stalled = 0) {
  if (stalled > 0) return 0.5; const v = Math.abs(speed); if (v < 1.5) return gas ? 1.5 : 0.72;
  let g = GEARS.length - 1; while (g && v < GEARS[g]) g--; const top = GEARS[g + 1] ?? 34, k = (v - GEARS[g]) / (top - GEARS[g]);
  return (g ? 1.18 : 0.85) + g * 0.09 + clamp(k, 0, 1.4) * (g ? 0.55 : 0.95) + (gas ? 0.05 : -0.08);
}

export function createRaceSound({ ctx: given = null } = {}) {
  let crowd = null, ears = [], lead = null;
  let ctx = given, bus = null, master = null, active = false, still = false, live = 0, sleep = 0, lx = 0, ly = 0, lz = 0, rx = 1, rz = 0, tickIn = 0, steady = 0, lastMotor = 0, finishAt = -99, muted = settings.mute;
  const bufs = {}, busy = {}, lastAt = {}, cars = new Map(), todo = Object.keys(SOUNDS); let squeal = null, dirt = null, rec = null, asked = false, failed = false; for (const n of todo) { busy[n] = 0; lastAt[n] = -99; }

  // Limiter and soft edge, the same as in war mode, so both modes are equally loud.
  function build() {
    bus = ctx.createGain(); const lim = ctx.createDynamicsCompressor(), clip = ctx.createWaveShaper(), c = new Float32Array(1025); master = ctx.createGain();
    lim.threshold.value = -16; lim.knee.value = 10; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.16;
    for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 1.1) * 0.62; clip.curve = c; master.gain.value = muted ? 0 : 1; bus.connect(lim).connect(clip).connect(master).connect(ctx.destination);
  }
  // The recordings, cut out of the one file. A loop must stay exactly as long as it was, or it clicks.
  async function fetchCars() {
    if (rec || asked || !ctx) return; asked = true;
    try {
      const r = await fetch(FILE); if (!r.ok) throw r.status; const d = await r.arrayBuffer(), a = await new Promise((ok, no) => ctx.decodeAudioData(d, ok, no)?.catch(no)), c = a.getChannelData(0), hz = a.sampleRate;
      let k = 0; for (let j = 1, n = Math.min(c.length, (0.17 * hz) | 0); j < n; j++) if (Math.abs(c[j]) > Math.abs(c[k])) k = j; const late = Math.abs(c[k]) > 0.05 ? k / hz - TICK : 0, out = {};
      for (const [name, [at, len]] of Object.entries(PARTS)) { const i = Math.round((at + late) * hz), b = ctx.createBuffer(1, Math.round((len / 44100) * hz), hz); b.copyToChannel(c.subarray(i, i + b.length), 0); out[name] = b; }
      rec = out; failed = false;
    } catch (e) { console.warn('car sounds missing', e); failed = true; asked = false; }
  }
  const buffer = (n, draw) => { if (!bufs[n]) { const d = draw(n), a = bufs[n] = ctx.createBuffer(1, d.length, RATE); a.copyToChannel(d, 0); } return bufs[n]; };
  const warm = () => { const n = todo.shift(); if (n && ctx) { buffer(n, drawSound); setTimeout(warm, 8); } };
  const quiet = () => !ctx || muted || (!given && ctx.state !== 'running');
  // The motor of the sound card runs only while there is something to hear.
  function power() {
    if (!ctx || given) return; clearTimeout(sleep); const on = !document.hidden && !still && !muted;
    if (on && active) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); } else if (ctx.state === 'running') { if (on) sleep = setTimeout(() => ctx.suspend().catch(() => {}), 3500); else ctx.suspend().catch(() => {}); } // after a race the last tune may end
  }
  function unlock() { // browsers keep sound off until a press
    if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } build(); warm(); fetchCars(); ctx.resume().catch(() => {}); }
    if (active && ctx.state !== 'running') power();
  }
  const set = (p, v, t = 0.05) => { if (Math.abs((p.want ?? 1e9) - v) > Math.max(1e-4, Math.abs(v) * 0.004)) { p.want = v; p.setTargetAtTime(v, ctx.currentTime, t); } };
  // name = one of LOOPS, or a list of recordings that share one filter, one volume and one place
  function loop(name, filter = 0) {
    const names = [name].flat(), gain = ctx.createGain(), low = filter ? ctx.createBiquadFilter() : null, pan = ctx.createStereoPanner?.() ?? null; gain.gain.value = 0;
    if (low) { low.type = 'lowpass'; low.frequency.value = filter; low.Q.value = 0.4; low.connect(gain); } let out = gain; if (pan) out = out.connect(pan); out.connect(bus);
    const parts = {}; let left = names.length;
    for (const n of names) { const src = ctx.createBufferSource(), mix = ctx.createGain(); src.buffer = rec?.[n] ?? buffer(n, LOOPS[n]); src.loop = true; src.connect(mix).connect(low ?? gain); src.start(ctx.currentTime, Math.random() * src.buffer.duration); src.onended = () => { mix.disconnect(); if (!--left) { gain.disconnect(); pan?.disconnect(); } }; parts[n] = { src, rate: src.playbackRate, mix: mix.gain }; }
    return { parts, rate: parts[names[0]].rate, gain: gain.gain, tone: low?.frequency, pan: pan?.pan, end() { set(gain.gain, 0, 0.04); for (const n of names) parts[n].src.stop(ctx.currentTime + 0.3); } };
  }
  const motorOf = (k, filter) => (rec ? Object.assign(loop(carOf(k).motor(1).map(m => m[0]), filter), { made: carOf(k).motor }) : loop('engine', filter));
  // r = how fast the motor turns. The first time it jumps there, after that it glides.
  function turn(c, r, t) { if (!c.made) return set(c.rate, r, t); for (const [n, rate, share] of c.made(r)) { const p = c.parts[n]; if (!c.on) { p.rate.value = p.rate.want = rate; p.mix.value = p.mix.want = share; } set(p.rate, rate, t); set(p.mix, share, t); } c.on = true; }
  const side = (x, z, d) => (d > 0.5 ? clamp(((x - lx) * rx + (z - lz) * rz) / Math.max(6, d), -1, 1) * (crowd ? 0.3 : 0.7) : 0);
  // How far p is from the nearest listener, who then counts for left and right.
  const reach = p => { let best = Infinity; for (const e of ears) { const d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (d < best) { best = d; lx = e.x; ly = e.y; lz = e.z; rx = e.rx; rz = e.rz; } } return best; };
  const ear = (i, p, camera) => { const e = ears[i] ??= { rx: 1, rz: 0 }, m = camera?.matrixWorld?.elements; e.x = p.x; e.y = p.y; e.z = p.z; if (m) { const l = Math.hypot(m[0], m[2]) || 1; e.rx = m[0] / l; e.rz = m[2] / l; } };
  // p = { x, y, z } somewhere on the track; none = my own, in the middle. wait = seconds from now
  function play(name, { p = null, vol = 1, wait = 0, kart = null } = {}) {
    if (quiet()) return false; const s = SOUNDS[name], at = ctx.currentTime + wait; if ((at - lastAt[name]) * 1000 < s[3] || busy[name] >= s[2]) return false;
    let g = s[1] * clamp(vol, 0, 1) * (crowd && s[4] ? 0.8 : 1), pan = 0; if (p) { const d = reach(p); if (d > (s[4] || 25)) return false; const k = 1 - d / (s[4] || 25); g *= 0.7 * k * k; pan = side(p.x, p.z, d); }
    if (g < 0.01 || (live >= VOICES && g < 0.3) || live >= VOICES + 6) return false;
    const n = ctx.createBufferSource(), v = ctx.createGain(), own = kart && rec?.[carOf(kart).boost]; n.buffer = own || buffer(name, drawSound); n.playbackRate.value = (s[4] ? 0.95 + Math.random() * 0.1 : 1) * (own && name === 'rocket' ? 0.85 : 1); v.gain.value = g * (own ? BOOST : 1); n.connect(v); let out = v; if (pan && ctx.createStereoPanner) { out = ctx.createStereoPanner(); out.pan.value = pan; v.connect(out); } out.connect(bus);
    lastAt[name] = at; busy[name]++; live++; n.onended = () => { busy[name]--; live--; n.disconnect(); out.disconnect(); }; n.start(at); return true;
  }

  function hear(events, state, me) {
    const own = id => (crowd ? crowd.some(e => e.id === id) : id === me.id), has = (t, id) => events.some(e => e.type === t && e.kart === id);
    for (const e of events) {
      if (e.type === 'countdown') { play(e.n ? 'beep' : 'go'); continue; }
      if (e.type === 'raceEnd') { play('results', { wait: Math.max(0.1, finishAt + 2.1 - ctx.currentTime) }); continue; }
      const mine = own(e.kart), k = state.karts.find(q => q.id === e.kart), p = mine ? null : k?.position; if (!k && e.type !== 'bombBlast') continue;
      switch (e.type) {
        case 'hop': case 'trick': case 'spin': case 'slow': case 'shieldOn': case 'shieldBreak': case 'stall': case 'respawn': play(e.type, { p }); break;
        case 'land': if (e.power > 3) play('land', { p, vol: 0.35 + e.power / 18 }); break;
        case 'driftLevel': if (mine) play('drift' + clamp(e.level, 1, 3)); break;
        case 'boost': if (e.kind !== 'rocket') play('boost', { p, kart: k, vol: e.kind === 'item' ? 1 : e.kind === 'drift' ? 0.85 : 0.7 }); break;
        case 'rocket': play('rocket', { p, kart: k }); break;
        case 'bump': if (mine || !own(e.other)) play('bump', { p: mine ? null : e, vol: 0.3 + e.power / 14 }); else play('bump', { vol: 0.3 + e.power / 14 }); break;
        case 'wall': play('wall', { p: mine ? null : e, vol: 0.25 + e.power / 16 }); break;
        case 'boxHit': play('box', { p }); tickIn = mine ? 0.12 : tickIn; break;
        case 'itemReady': if (mine) play('ready'); break;
        case 'itemUse': if (e.item === 'slow') play('cast', { p }); break;
        case 'bombThrow': play('throw', { p }); break;
        case 'bombBlast': play('blast', { p: e }); break;
        case 'lap': if (mine && !has('finalLap', k.id) && !has('finish', k.id) && !k.finished) play('lap'); break;
        case 'finalLap': if (mine) play('finalLap'); break;
        case 'finish': if (mine) { finishAt = ctx.currentTime; play((e.place ?? k.place) <= 3 ? 'finish' : 'finishLate'); } break;
      }
    }
  }
  function engines(dt, state, me) {
    const all = crowd ? crowd.map(e => state.karts.find(k => k.id === e.id)).filter(Boolean) : [me]; if (crowd) { if (!all.includes(lead) || lead.finished) lead = all.find(k => !k.finished) ?? me; me = lead; } // one motor in front
    const over = state.phase === 'finished', gas = me.prev?.throttle > 0 && !me.finished, r = motor(me.speed, gas, me.stall) * (me.boost.time > 0 ? 1.12 : 1) * (me.grounded ? 1 : 1.08) * (me.spin > 0 ? 0.8 : 1);
    steady = gas && Math.abs(r - lastMotor) < 0.02 && me.boost.time <= 0 ? Math.min(1, steady + dt / 3) : Math.max(0, steady - dt * 1.5); lastMotor = r; // a long even drive gets quieter
    for (const k of rec || failed ? state.karts : []) { // not before the recordings are read
      let c = cars.get(k.id); const mine = k === me;
      if (!c) cars.set(k.id, c = Object.assign(motorOf(k, mine ? 1200 : 700), { tune: mine ? 1 : rec ? 0.96 + ((cars.size * 0.03) % 0.08) : 0.86 + ((cars.size * 0.13) % 0.42) })); // two of the same car never hum on one note
      const loud = c.made ? MOTOR : 1;
      if (mine) { turn(c, r * c.tune, 0.045); set(c.tone, c.made ? 900 + (gas ? 1500 : 300) + Math.abs(me.speed) * 35 + (me.boost.time > 0 ? 1500 : 0) : 420 + (gas ? 900 : 150) + Math.abs(me.speed) * 14 + (me.boost.time > 0 ? 700 : 0), 0.08); set(c.gain, over || me.respawn > 0 ? 0 : loud * (me.finished ? 0.06 : me.stall > 0 ? 0.08 : (gas ? 0.2 - 0.07 * steady : 0.12) * (crowd ? 0.75 : 1)), 0.08); continue; }
      const p = k.position, d = reach(p), n = over || k.offline || k.respawn > 0 ? 0 : Math.max(0, 1 - d / NEAR); set(c.gain, loud * 0.085 * n * n, 0.08); if (n > 0) { turn(c, motor(k.speed, Math.abs(k.speed) > 2) * c.tune * (k.boost.time > 0 ? 1.12 : 1), 0.06); if (c.made) set(c.tone, 1500, 0.1); if (c.pan) set(c.pan, side(p.x, p.z, d), 0.06); }
    }
    for (const [id, c] of cars) if (!state.karts.some(k => k.id === id)) { c.end(); cars.delete(id); }
    if (rec || failed) squeal ??= rec ? { skidA: loop('skidA'), skidB: loop('skidB') } : { squeal: loop('squeal') }; dirt ??= loop('dirt', 1400);
    const slider = crowd ? all.reduce((a, k) => (k.drift.on && k.grounded && (!a?.drift.on || k.drift.level > a.drift.level) ? k : a), me) : me; // one squeal: whoever is furthest into a drift
    const dr = slider.drift, on = dr.on && slider.grounded && !over, L = DRIFT.levels, from = dr.level ? L[dr.level - 1].at : 0, next = L[dr.level]?.at, k = next ? clamp((dr.charge - from) / (next - from), 0, 1) : 0;
    for (const [name, q] of Object.entries(squeal ?? {})) { // the tyres of the car that drifts, the other kind silent
      const now = on && (!rec || name === carOf(slider).skid || !!squeal.squeal); set(q.gain, now ? (squeal.squeal ? 1 : SKID) * (0.085 + dr.level * 0.008) : 0, now ? 0.05 : 0.07);
      if (now) { set(q.rate, squeal.squeal ? 0.86 * 2 ** ((dr.level * 3 + k * 1.2) / 12) : 0.9 * 2 ** ((dr.level * 1.5 + k) / 12), 0.05); if (q.pan) set(q.pan, dr.side * 0.15); }
    }
    let rough = 0, fast = Math.abs(me.speed); for (const k of all) { const r = k.grounded && !over && k.respawn <= 0 ? (ROUGH[k.surface] ?? 0) * clamp(Math.abs(k.speed) / 18, 0, 1) : 0; if (r > rough) { rough = r; fast = Math.abs(k.speed); } } set(dirt.gain, 0.17 * rough, 0.07); set(dirt.rate, 0.7 + fast / 40, 0.1);
    const rolls = all.find(k => k.roulette > 0); if (rolls) { tickIn -= dt; if (tickIn <= 0) { play('tick'); tickIn = 0.06 + 0.12 * (1 - rolls.roulette / ITEMS.roulette) ** 2; } } // slower and slower
  }
  function endLoops() { for (const c of cars.values()) c.end(); cars.clear(); for (const q of Object.values(squeal ?? {})) q.end(); dirt?.end(); squeal = dirt = null; }

  const presses = ['pointerdown', 'pointerup', 'touchend', 'keydown'], page = globalThis.document && !given;
  if (page) { for (const n of presses) addEventListener(n, unlock, { capture: true, passive: true }); document.addEventListener('visibilitychange', power); }
  if (ctx) { build(); fetchCars(); }
  const api = {
    play, unlock,
    start() { active = true; still = false; tickIn = steady = 0; finishAt = -99; fetchCars(); power(); },
    stop() { if (!active) return; active = still = false; crowd = lead = null; if (ctx) endLoops(); power(); },
    results() { play('results', { wait: 0.15 }); },       // online the room says when it is over
    update(dt, state, events, localId, camera, paused = false, people = null) {
      if (muted !== settings.mute) api.mute(settings.mute);   // changed in the war menu
      if (paused !== still) { still = paused; power(); }
      const me = state.karts.find(k => k.id === localId); if (!me || still || !active || !ctx) return;
      crowd = people?.length > 1 ? people : null; if (crowd) { ears.length = crowd.length; crowd.forEach((e, i) => { const k = state.karts.find(q => q.id === e.id); ear(i, k.position, e.camera); }); } else { ears.length = 1; ear(0, me.position, people?.[0].camera ?? camera); }
      lx = ears[0].x; ly = ears[0].y; lz = ears[0].z; rx = ears[0].rx; rz = ears[0].rz;
      if (quiet()) return; hear(events, state, me); engines(dt, state, me);
    },
    mute(b) { muted = !!b; if (settings.mute !== muted) { settings.mute = muted; saveSettings(); } if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02); power(); },
    get cars() { return !!rec; }, get muted() { return settings.mute; }, get voices() { return live; }, get state() { return ctx?.state ?? 'none'; },
    dispose() { api.stop(); if (page) { for (const n of presses) removeEventListener(n, unlock, { capture: true }); document.removeEventListener('visibilitychange', power); clearTimeout(sleep); ctx?.close().catch(() => {}); ctx = null; } },
  };
  return api;
}
