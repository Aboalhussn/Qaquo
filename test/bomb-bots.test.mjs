// The computer players of the bomb mode: their ways fit the map, they reach everything, use the parkour, never stand still for long, and the sounds are all there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { LEVELS } from '../shared/bomb/config.js';
import { MAPS, getYard } from '../shared/bomb/map.js';
import { newRunner, stepRunner, isFree } from '../shared/bomb/sim.js';
import { JUMP, Nav, legOf, legState, loadNav, navHash, runLeg, wish } from '../shared/bomb/nav.js';
import { createBot } from '../shared/bomb/bots.js';
import { duel } from '../scripts/bomb/duel.mjs';
import { LOOPS, PARTS } from '../src/bomb/sound/parts.js';
const layouts = [...new Set(LEVELS.map(l => l.layout))], every = Object.keys(MAPS).flatMap(id => layouts.map(l => [id, l])), fileOf = (id, l) => new URL(`../shared/bomb/nav/${id}-${l}.js`, import.meta.url);

test('the ways belong to the map as it is now (else: node scripts/bomb/nav.mjs)', async () => {
  for (const [id, l] of every) { const y = getYard(id, l), n = await loadNav(y); assert.ok(n instanceof Nav, `${id}-${l} is missing`); assert.equal(n.hash, navHash(y), `${id}-${l} is old`); assert.ok(statSync(fileOf(id, l)).size < 80 * 1024, `${id}-${l} is too big`); }
});
test('every star and box can be reached from every place to start, and one gets away from there', async () => {
  for (const [id, l] of every) { const y = getYard(id, l), n = await loadNav(y), f = n.field(); for (const s of y.spawns) { n.fill(f, s.x, s.y, s.z, { yard: y }); for (const q of [...y.stars, ...y.boxes]) { const k = n.near(q.x, q.y, q.z); assert.ok(k >= 0 && f.t[k] < 9, `${id}-${l}: ${q.x},${q.z} from ${s.x},${s.z}`); } } for (const q of y.stars) { n.fill(f, q.x, q.y, q.z, { yard: y }); assert.ok(n.inField(f, y.spawns[0].x, y.spawns[0].y, y.spawns[0].z) < 9); } }
});
test('the ways really work: one in five of the hard ones, run again', async () => {
  for (const [id, l] of every) {
    const y = getYard(id, l), n = await loadNav(y), out = {}, i = {}; let ran = 0; for (let e = 0; e < n.m; e++) if (n.kind[e] >= JUMP && e % 5 === 0) { const g = legOf(n, e, y), st = legState(), w = newRunner({ x: g.ax, y: g.ay, z: g.az }); let r = 0; for (let k = 0; k < 150 && !r; k++) { r = runLeg(w, g, st, 1 / 30, out); i.yaw = Math.atan2(-out.x, -out.z); wish(out, i.yaw, i); i.jump = out.jump; i.slide = out.slide; if (!r) stepRunner(w, i, 1 / 30, y); } assert.equal(r, 1, `${id}-${l} way ${e} ${JSON.stringify(g)}`); ran++; } assert.ok(ran > 50);
  }
});
test('whole rounds: they hand it over, take stars up high, use boxes, throw, and nobody is stuck', async () => {
  for (const L of [1, 5]) { const R = await duel(L, 4, { seed: 3, hz: L === 1 ? 30 : 20 }), n = R.passes.length, sum = l => l.reduce((a, b) => a + b, 0); assert.ok(sum(R.passes) / n >= 3, `passes ${R.passes}`); assert.ok(sum(R.stars) / n > 8); assert.ok(R.high / R.all > 0.15); assert.ok(R.used.push + R.used.spring + R.used.smoke > 4); assert.ok(R.thrown > 0); assert.ok(R.still / n < 1.5, `still ${R.still} s, longest ${R.worst}`); assert.equal(R.fixes, 0); }
});
test('a bot answers sensibly before its ways are loaded, when alone, and gives only finite numbers', async () => {
  const y = { ...getYard('garage', 'a'), id: 'nowhere' }, b = createBot(3, y, 0.5, 1), w = newRunner(y.spawns[0]); for (let t = 0; t < 40; t++) { const o = b.think({ t: t * 33, left: 60000, me: w, id: 3, bomb: null, guard: -1, others: [], stars: [], boxes: [], shape: null }, 1 / 30); for (const k of ['mx', 'mz', 'yaw', 'pitch']) assert.ok(Number.isFinite(o[k]), k); stepRunner(w, o, 1 / 30, y); }
  assert.ok(isFree(y, w.x, w.y, w.z));
});
test('every sound of the list has its recording, and they are named in the credits', () => {
  for (const n of 'tick tock pass got throw back no boom sky count go star box push spring smoke jump land climb step pad shake fall win lose'.split(' ')) assert.ok(PARTS[n]?.length && PARTS[n].every(([a, l]) => a > 0 && l > 0.05), n); for (const n of ['fuse', 'whoosh', 'slide', 'near']) assert.ok(LOOPS[n]?.[1] > 8000, n);
  const f = new URL('../src/bomb/sound/', import.meta.url); assert.ok(statSync(new URL('bomb.mp3', f)).size < 700 * 1024); assert.match(readFileSync(new URL('CREDITS.md', f), 'utf8'), /Oculus VR, LLC[\s\S]*CC0/);
});
