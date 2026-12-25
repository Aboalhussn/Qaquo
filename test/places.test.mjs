import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PLACES, isPlace, placeOf } from '../shared/places/index.js';
import { ARENAS } from '../shared/battle/config.js';
import { Hub } from '../netlify/server/rooms.js';

// Width and height from the head of a WebP file (lossy, lossless or extended)
function webpSize(b) {
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP'); const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}
for (const [kind, list] of Object.entries(PLACES)) test(`${kind}: names, ids and pictures`, () => {
  assert.ok(list.length); assert.equal(new Set(list.map(p => p.id)).size, list.length, 'an id twice'); assert.equal(new Set(list.map(p => p.name)).size, list.length, 'a name twice');
  for (const p of list) {
    assert.match(p.id, /^[a-z0-9-]{1,24}$/); assert.ok(p.name && p.name.length <= 16, p.name); assert.ok(p.line && p.line.length <= 28, p.line);
    const f = new URL(`../src/app/places/${kind}/${p.id}.webp`, import.meta.url), b = fs.readFileSync(f); assert.deepEqual(webpSize(b), [640, 360], p.id); assert.ok(b.length <= 60 * 1024, `${p.id} is ${b.length} bytes`);
  }
});
test('every war map has its data', () => { for (const p of PLACES.war) assert.ok(Object.hasOwn(ARENAS, p.id), p.id); });
test('the host picks the places, nobody else, and only real ones', () => {
  const hub = new Hub(), said = [], sock = () => ({ readyState: 1, bufferedAmount: 0, send: s => typeof s === 'string' && said.push(JSON.parse(s)), close() {} });
  const a = { ws: sock(), ip: 'a', room: null, p: null }, b = { ws: sock(), ip: 'b', room: null, p: null };
  hub.onMsg(a, { t: 'create', token: 'a'.repeat(16), name: 'أ' }); const code = a.room.code; hub.onMsg(b, { t: 'join', code, token: 'b'.repeat(16), name: 'ب' });
  const now = () => { const i = a.room.info(); return [i.track, i.arena, i.map]; }, first = ['race', 'war', 'paint'].map(k => PLACES[k][0].id), last = ['race', 'war', 'paint'].map(k => PLACES[k].at(-1).id);
  assert.deepEqual(now(), first); const [track, arena, map] = last;
  hub.onMsg(b, { t: 'cfg', track, arena, map }); assert.deepEqual(now(), first); hub.onMsg(a, { t: 'cfg', track, arena, map }); assert.deepEqual(now(), last);
  for (const bad of ['nowhere', '__proto__', 'constructor', 5, null, {}, ['city']]) hub.onMsg(a, { t: 'cfg', track: bad, arena: bad, map: bad }); assert.deepEqual(now(), last);
  hub.onMsg(a, { t: 'start' }); assert.equal(said.findLast(m => m.t === 'start').race.track, track); hub.close();
  assert.ok(!isPlace('race', 'x')); assert.equal(placeOf('war', 'x').id, first[1]);
});
