// The splat effects of the paint weapons' skins: every skin has one, small enough, and no moment of it breaks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMS } from '../shared/skins/arms.js';
import { ACTS } from '../src/skins/ko-paint/acts.js';
import { Kit } from '../src/skins/ko-paint/shapes.js';
test('every skin of a paint weapon has its splat effect', () => { assert.deepEqual(Object.keys(ACTS).map(Number).sort((a, b) => a - b), ARMS.map(s => s.of * 10 + s.n).sort((a, b) => a - b)); });
test('light enough, and every number is a number at every moment', () => {
  for (const [k, act] of Object.entries(ACTS)) for (const low of [false, true]) {
    const kit = new Kit(low), o = act.build(kit, low); assert.ok(kit.n <= 64, `${k} pieces ${kit.n}`); assert.ok(kit.I.length / 3 <= (low ? 3600 : 11000), `${k} ${low ? 'low' : 'high'} triangles ${kit.I.length / 3}`); assert.ok(act.time >= 1 && act.time <= 2, k + ' time'); for (const a of [kit.P, kit.N, kit.D, kit.C]) assert.ok(a.every(Number.isFinite), k + ' shape');
    for (const calm of [false, true]) for (const victim of [null, {}]) { let used = 0, soft = 0; const ok = what => (...a) => { const n = a.filter(v => typeof v === 'number'); assert.ok(n.every(Number.isFinite), `${k} ${what} ${a}`); }, piece = (i, ...a) => { ok('piece')(i, ...a); assert.ok(i >= 0 && i < kit.n); used++; }, s = { calm, low, victim, vy: 1, high: 0.8, at: piece, one: piece, along: piece, soft: (...a) => { ok('soft')(...a); soft++; }, line: ok('line'), body: ok('body'), stuck: ok('stuck') };
      for (let t = 0; t < act.time; t += 0.02) { soft = 0; act.step(o, t, s); assert.ok(soft <= 60, `${k} soft lights ${soft}`); } assert.ok(used > 50, k); }
  }
});
