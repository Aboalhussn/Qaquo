// The sounds of the shop and the chests: real recordings in one small file (sound/CREDITS.md). play(name, { vol, rate, wait }), rate up = higher.
// Quiet while the game's sound switch is off. The browser allows sound only after a press; everything here comes after one.
import { soundOn } from '../app/music.js';
import { PARTS, TICK } from './sound/shop.js';
import url from './sound/shop.mp3?url';
let ctx = null, out = null, buf = null, lead = 0, job = null; const live = new Set();
function wake() {
  const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return false;
  if (!ctx) { try { ctx = new A({ latencyHint: 'interactive' }); } catch { return false; } const c = ctx.createDynamicsCompressor(); c.threshold.value = -9; c.ratio.value = 6; out = ctx.createGain(); out.gain.value = 0.62; out.connect(c).connect(ctx.destination); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  job ||= fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { const d = b.getChannelData(0), n = b.sampleRate * 0.16; let i = 0; while (i < n && Math.abs(d[i]) < 0.05) i++; lead = i < n ? Math.max(0, i / b.sampleRate - TICK) : 0; buf = b; }).catch(() => { job = null; }); return true;
}
export const sound = {
  wake() { if (soundOn()) wake(); },
  play(name, { vol = 1, rate = 1, wait = 0 } = {}) {
    if (!soundOn() || !PARTS[name] || !wake() || !buf || document.hidden || live.size > 14) return; const [at, len] = PARTS[name], s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(out);
    live.add(s); s.onended = () => live.delete(s); s.start(ctx.currentTime + wait, at + lead, len);
  },
  rest() { for (const s of live) try { s.stop(); } catch { /* already over */ } live.clear(); if (ctx?.state === 'running') ctx.suspend().catch(() => {}); },
};
