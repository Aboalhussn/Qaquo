// node src/race/dev/test-items.mjs
import assert from 'node:assert/strict';
import { TRACK } from '../../../shared/layout.js';
import { createEnv } from '../sim/env.js';
import { STEP, ITEMS, BOOST, SPIN_TIME } from '../sim/config.js';
import { createKart, createRaceState } from '../sim/state.js';
import { initItems, stepItems, drawItem, ITEM_DEFS } from '../sim/items/index.js';

const env = createEnv({ track: TRACK });
function race(n = 6, seed = 7) {
  const state = createRaceState({ seed }); state.phase = 'racing'; state.clock = 1;
  state.karts = Array.from({ length: n }, (_, i) => createKart({ id: `k${i}`, kart: 'x' }));
  initItems(state, env);
  state.karts.forEach((k, i) => put(k, 1000 - i * 20)); // k0 leads; clear of the rows
  return state;
}
function put(k, s, d = 0) { const p = env.track.at(s, d); Object.assign(k, { s, d, progress: s }); Object.assign(k.position, { x: p.x, y: p.y, z: p.z }); }
function run(state, seconds, inputs = {}) {
  const all = []; for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const ev = []; stepItems(state, inputs, STEP, env, ev); all.push(...ev);
    for (const k of state.karts) k.prev.item = !!inputs[k.id]?.item;
  } return all;
}
const press = (state, id) => { const e = run(state, STEP, { [id]: { item: true } }); state.karts.forEach(k => k.prev.item = false); return e; };
const types = e => e.map(x => x.type);
const atBox = (state, k, i) => { const b = state.boxes[i]; Object.assign(k.position, { x: b.x, y: b.y - 1, z: b.z }); };
const away = k => put(k, k.progress);
const rival = (s, ahead) => { put(s.karts[1], s.karts[0].s + ahead); s.karts[1].progress = s.karts[0].progress + ahead; };
const test = (name, f) => { f(); console.log('ok  ', name); };

test('what each place draws', () => {
  const s = race(), N = 20000, table = {};
  s.karts.forEach((k, i) => { const c = { boost: 0, slow: 0, shield: 0, bomb: 0 }; for (let j = 0; j < N; j++) c[drawItem(k, s)]++; for (const x in c) c[x] = Math.round(c[x] / N * 100); table[`place ${i + 1}`] = c; });
  console.table(table);
  const a = table['place 1'], z = table['place 6'];
  assert.equal(a.slow, 0); assert(a.shield + a.bomb > 80); assert(z.slow + z.boost > 80);
});
test('only finished karts ahead: still never slow', () => {
  const s = race(3); s.karts[0].finished = true; s.karts[1].place = 2;
  for (let i = 0; i < 5000; i++) assert.notEqual(drawItem(s.karts[1], s), 'slow');
});
test('box, roulette, ready, respawn', () => {
  const s = race(1), k = s.karts[0]; atBox(s, k, 1);
  let e = run(s, STEP); assert(types(e).includes('boxHit')); assert(k.roulette > 0 && k.rolling && !k.held);
  away(k); const u = press(s, 'k0'); assert(!types(u).includes('itemUse'), 'no use while rolling');
  e = run(s, ITEMS.roulette + STEP); assert.equal(e.filter(x => x.type === 'itemReady').length, 1); assert(k.held && !k.rolling);
  assert(s.boxes[1].wait > 0); run(s, ITEMS.boxRespawn - ITEMS.roulette + STEP); assert.equal(s.boxes[1].wait, 0);
});
test('a full kart breaks the box but gets nothing', () => {
  const s = race(1), k = s.karts[0]; k.held = 'shield'; atBox(s, k, 5);
  assert(types(run(s, STEP)).includes('boxHit')); assert.equal(k.held, 'shield'); assert.equal(k.roulette, 0); assert(s.boxes[5].wait > 0);
});
test('box reach and height', () => {
  const s = race(1), k = s.karts[0], b = s.boxes[0]; s.boxes.length = 1;
  Object.assign(k.position, { x: b.x + 2.35, y: b.y - 1, z: b.z }); assert.equal(run(s, STEP).length, 0);
  Object.assign(k.position, { x: b.x + 2.25, y: b.y + 3 }); assert.equal(run(s, STEP).length, 0);
  k.position.y = b.y - 0.6; assert.equal(run(s, STEP).length, 1);
});
test('taking the lead while slow is rolling draws again', () => {
  const s = race(2), k = s.karts[1]; k.rolling = 'slow'; k.roulette = 0.1; k.progress = 5000; run(s, 0.2); assert(k.held && k.held !== 'slow');
});
test('boost', () => { const s = race(1), k = s.karts[0]; k.held = 'boost'; press(s, 'k0'); assert.equal(k.boost.mult, BOOST.item.mult); assert.equal(k.boost.kind, 'item'); assert.equal(k.held, null); });
test('slow hits only unfinished karts ahead', () => {
  const s = race(5); s.karts[0].finished = true; s.karts[3].held = 'slow'; press(s, 'k3');
  assert.deepEqual(s.karts.map(k => k.slow), [0, ITEMS.slow.time, ITEMS.slow.time, 0, 0]);
});
test('shield blocks one hit, and runs out', () => {
  const s = race(3); s.karts[0].held = 'shield'; s.karts[2].held = 'slow'; press(s, 'k0');
  const e = press(s, 'k2'); assert(e.some(x => x.type === 'shieldBreak' && x.kart === 'k0' && x.by === 'k2'));
  assert.equal(s.karts[0].slow, 0); assert.equal(s.karts[0].shield, 0); assert(s.karts[1].slow > 0);
  s.karts[2].held = 'slow'; press(s, 'k2'); assert(s.karts[0].slow > 0, 'second one lands');
  s.karts[1].held = 'shield'; press(s, 'k1'); run(s, ITEMS.shield.time + STEP); assert.equal(s.karts[1].shield, 0);
});
test('no use: spinning, respawning, finished, before go, held button', () => {
  for (const set of [(s, k) => k.spin = 1, (s, k) => k.respawn = 1, (s, k) => k.finished = true, s => { s.phase = 'countdown'; s.clock = -1; }, (s, k) => k.prev.item = true]) {
    const s = race(1), k = s.karts[0]; k.held = 'shield'; set(s, k);
    const e = []; stepItems(s, { k0: { item: true } }, STEP, env, e); assert.equal(e.length, 0); assert.equal(k.held, 'shield');
  }
});
test('bomb lands ahead on the road, on every stretch, and only reaches its radius', () => {
  for (let at = 0; at < TRACK.length; at += 37) for (const d of [-9, 0, 9]) for (const speed of [0, 31]) {
    const s = race(2), k = s.karts[0]; s.boxes = []; put(k, at, d); rival(s, 90); k.speed = speed; k.held = 'bomb'; press(s, 'k0');
    const { to } = s.things[0], q = TRACK.nearest(to.x, to.z), gone = TRACK.wrap(q.s - at) - speed * ITEMS.bomb.flight;
    assert(Math.abs(q.d) <= TRACK.half, 'on the road'); assert(Math.abs(gone - ITEMS.bomb.ahead) < 1.5, `ahead ${gone}`);
  }
  const s = race(4), [a, b, c, d] = s.karts; s.boxes = []; put(a, 1000); put(b, 1090); a.held = 'bomb'; const thrown = press(s, 'k0'), to = s.things[0].to;
  assert(thrown.some(x => x.type === 'bombThrow'));
  const near = (k, r) => Object.assign(k.position, { x: to.x + r, y: to.y, z: to.z });
  near(b, ITEMS.bomb.radius - 0.05); near(c, ITEMS.bomb.radius + 0.05); near(d, 1); d.shield = 5;
  const e = run(s, ITEMS.bomb.flight + STEP), blast = e.find(x => x.type === 'bombBlast');
  assert.equal(blast.radius, ITEMS.bomb.radius); assert.equal(s.things.length, 0);
  assert.deepEqual([a.spin, b.spin, c.spin, d.spin], [0, SPIN_TIME, 0, 0]); assert.equal(d.shield, 0);
});
test('the leader lobs it back at the closest chaser and is never caught in it', () => {
  for (const gap of [4, 12, 25, 40, 80]) {
    const s = race(2), [a, b] = s.karts, v = 31, move = v * ITEMS.bomb.flight; s.boxes = []; rival(s, -gap); a.speed = b.speed = v; a.held = 'bomb'; press(s, 'k0');
    put(a, 1000 + move); put(b, 1000 - gap + move); run(s, ITEMS.bomb.flight);
    assert.equal(a.spin, 0, `leader safe, gap ${gap}`); if (gap >= 4 && gap <= 40) assert(b.spin > 0, `chaser hit, gap ${gap}`);
  }
});
test('a thrower who drives into it spins; one holding top speed does not', () => {
  for (const [speed, moved, spun] of [[31, 31 * ITEMS.bomb.flight, false], [31, 31 * ITEMS.bomb.flight + 22, true]]) {
    const s = race(2), k = s.karts[0]; s.boxes = []; rival(s, 90); k.speed = speed; k.held = 'bomb'; press(s, 'k0'); put(k, 1000 + moved);
    run(s, ITEMS.bomb.flight); assert.equal(k.spin > 0, spun);
  }
});
test('JSON copy in mid-flight gives the same future', () => {
  const s = race(4); s.karts[0].held = 'bomb'; atBox(s, s.karts[3], 2); press(s, 'k0'); run(s, 0.3); assert.equal(s.things.length, 1);
  const c = JSON.parse(JSON.stringify(s)); assert.deepEqual(c, s);
  assert.deepEqual(run(c, 6), run(s, 6)); assert.deepEqual(c, s);
});
assert.deepEqual(Object.keys(ITEM_DEFS), ['boost', 'slow', 'shield', 'bomb']);
console.log('all item rules pass');
