// node src/race/dev/test-sound.mjs : every sound can be drawn, none is silent or broken, loops close, the motor behaves.
import assert from 'node:assert/strict';
import { SOUNDS, LOOPS, CARS, drawSound, motor } from '../sound.js';
import { PARTS } from '../sound/cars.js';
import { KARTS } from '../karts/index.js';
const rms = b => Math.sqrt(b.reduce((s, v) => s + v * v, 0) / b.length), peak = b => b.reduce((p, v) => Math.max(p, Math.abs(v)), 0);
for (const n in SOUNDS) {
  const b = drawSound(n); assert(b.every(Number.isFinite), n); assert(peak(b) > 0.8 && peak(b) <= 0.91, `${n} peak ${peak(b)}`); assert(rms(b) > 0.03, `${n} is nearly silent`);
  assert(Math.abs(b.at(-1)) < 0.01 && Math.abs(b[0]) < 0.35, `${n} clicks`); assert(rms(b.slice(-800)) < 0.1, `${n} is cut off`);
}
for (const n in LOOPS) { const b = LOOPS[n](); assert(b.every(Number.isFinite) && peak(b) <= 0.96 && rms(b) > 0.08, `${n} ${peak(b)} ${rms(b)}`); let step = 0; for (let i = 1; i < b.length; i++) step = Math.max(step, Math.abs(b[i] - b[i - 1])); assert(Math.abs(b[0] - b.at(-1)) <= step * 1.05, `${n} clicks where it closes`); }
for (let v = 0; v <= 45; v += 0.5) for (const g of [true, false]) { const r = motor(v, g); assert(r > 0.4 && r < 2.6, `motor ${v} ${r}`); }
assert(motor(8, true) > motor(3, true) && motor(31, true) > motor(26, true)); assert(motor(0, true, 1) < motor(0, false));
for (const { meta: { id } } of KARTS) { const c = CARS[id]; assert(c, `${id} has no sound`); assert(PARTS[c.skid] && PARTS[c.boost]); let last = 0; for (let r = 0.5; r < 2.8; r += 0.1) { const m = c.motor(r); assert(m[0][1] > last, id); last = m[0][1]; for (const [n, rate, share] of m) assert(PARTS[n] && rate > 0.1 && rate < 4 && share > -1e-9 && share <= 1, `${id} ${n} ${rate} ${share}`); } }
console.log('sound ok');
