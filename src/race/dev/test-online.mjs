// node src/race/dev/test-online.mjs  - online rules without a server, on the real world's numbers
import assert from 'node:assert/strict';
import { TRACK, CUTS, groundAt, confine } from '../../../shared/layout.js';
import { BOOSTS, RAMPS, ITEM_ROWS, ITEM_LANES } from '../../../shared/features.js';
import { createEnv } from '../sim/env.js';
import { createSim } from '../sim/index.js';
import { packKart, applyRemote, applyEvent, takeOutgoing } from '../sim/online.js';
import { cpuInput } from '../sim/cpu.js';
const pickupSpots = ITEM_ROWS.flatMap(s => ITEM_LANES.map(d => { const p = TRACK.at(s, d); return { x: p.x, y: p.y + 1, z: p.z }; }));
const env = createEnv({ track: TRACK, groundAt, confine, boosts: BOOSTS, ramps: RAMPS, shortcuts: CUTS, pickupSpots });
const test = (n, f) => { f(); console.log('ok  ', n); };
const device = me => createSim({ env, laps: 3, seed: 5 + me, online: true, players: [0, 1].map(id => ({ id, slot: id, kart: ['sagr', 'fil'][id], name: 'p' + id, remote: id !== me })) });
const kart = (sim, id) => sim.state.karts.find(k => k.id === id);

test('two devices race for 60 s with 100 ms of lag and agree', () => {
  const D = [device(0), device(1)], wire = [], room = []; let off = 0, shields = 0;
  for (let n = 0; n < 60 * 66; n++) {
    const packs = D.map((d, me) => { const k = kart(d, me), e = d.step({ [me]: cpuInput(k, d.state, env) }); for (const m of takeOutgoing(d.state, e, me)) room.push({ at: n + 6, from: me, ...JSON.parse(JSON.stringify(m)) }); return { ...packKart(k), prog: k.progress, pos: 1, finished: false }; });
    wire.push(packs); const old = wire[Math.max(0, n - 6)];
    D.forEach((d, me) => applyRemote(kart(d, 1 - me), old[1 - me], 1 / 60, env, []));
    for (const m of room.filter(m => m.at === n)) D.forEach((d, me) => applyEvent(d.state, m, me, env, []));
    off = Math.max(off, Math.abs(D[0].state.boxes.filter(b => b.wait > 0).length - D[1].state.boxes.filter(b => b.wait > 0).length));
    shields += kart(D[0], 1).shield > 0;
  }
  assert(kart(D[0], 0).progress > 1200 && kart(D[1], 1).progress > 1200); assert(Math.abs(kart(D[0], 1).progress - kart(D[1], 1).progress) < 6); assert(off <= 0, 'same boxes gone on both'); assert(room.length > 10);
});
test('two players touch one box: the first event wins, and only their own device gets an item', () => {
  const d = device(0); applyEvent(d.state, { from: 1, k: 'box', i: 3 }, 0, env, []); applyEvent(d.state, { from: 0, k: 'box', i: 3 }, 0, env, []);
  assert.equal(kart(d, 0).roulette, 0); applyEvent(d.state, { from: 0, k: 'box', i: 4 }, 0, env, []); assert(kart(d, 0).roulette > 0); assert.equal(kart(d, 1).roulette, 0);
});
test('slow from behind lands on us; our shield stops it and the room hears about it', () => {
  const d = device(0), me = kart(d, 0); me.progress = 500; kart(d, 1).progress = 400; d.state.phase = 'racing';
  let e = []; applyEvent(d.state, { from: 1, k: 'use', it: 'slow' }, 0, env, e); assert(me.slow > 0); assert.deepEqual(takeOutgoing(d.state, e, 0), [{ k: 'hit', w: 'slow', by: 1 }]);
  me.slow = 0; me.shield = 5; e = []; applyEvent(d.state, { from: 1, k: 'use', it: 'slow' }, 0, env, e); assert.equal(me.slow, 0); assert.equal(me.shield, 0); assert.deepEqual(takeOutgoing(d.state, e, 0), [{ k: 'hit', w: 'shieldBreak', by: 1 }]);
});
test('broken or hostile events are ignored', () => {
  const d = device(0), was = JSON.stringify(d.state);
  for (const m of [{ from: 9, k: 'box', i: 1 }, { from: 1 }, { from: 1, k: 'box', i: 999 }, { from: 1, k: 'box', i: 'x' }, { from: 1, k: 'use', it: 'nope' }, { from: 1, k: 'use', it: 'constructor' }, { from: 1, k: 'use', it: 'bomb' }, { from: 1, k: 'use', it: 'bomb', a: [1, null, 2] }, { from: 1, k: 'hit', w: 'zzz' }]) applyEvent(d.state, m, 0, env, []);
  assert.equal(JSON.stringify(d.state), was);
});
test('a shortcut can be driven and is not walled off', () => {
  const c = CUTS[0]; for (let t = 0.1; t < 0.95; t += 0.1) { const p = c.at(t); assert.equal(env.keepIn(p.x, p.z, -1, 0.95), null); if (t > 0.35 && t < 0.7) assert.equal(env.ground(p.x, p.z).cut, 0); } // its ends overlap the road
});
console.log('all online rules pass');
