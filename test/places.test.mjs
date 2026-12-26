import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PLACES, PLACE_KEY, RANDOM, choiceOf, drawPlace, isPlace, placeOf } from '../shared/places/index.js';
import { ARENAS } from '../shared/battle/config.js';
import { Hub } from '../netlify/server/rooms.js';
import { CFG } from '../shared/config.js';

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
test('the random choice: a picture per mode, no place has its id, and it never gives the same place twice in a row', () => {
  assert.equal(choiceOf('war', RANDOM.id), RANDOM); assert.equal(choiceOf('war', 'x').id, PLACES.war[0].id);
  for (const [kind, list] of Object.entries(PLACES)) {
    const b = fs.readFileSync(new URL(`../src/app/places/${kind}/${RANDOM.id}.webp`, import.meta.url)); assert.deepEqual(webpSize(b), [640, 360]); assert.ok(b.length <= 60 * 1024); assert.ok(!isPlace(kind, RANDOM.id));
    const seen = new Set(); let last = null; for (let i = 0; i < 400; i++) { const id = drawPlace(kind, RANDOM.id, last); assert.ok(isPlace(kind, id)); if (list.length > 1) assert.notEqual(id, last); seen.add(last = id); } assert.equal(seen.size, list.length);
    assert.equal(drawPlace(kind, list.at(-1).id, list.at(-1).id), list.at(-1).id, 'a chosen place may come again'); assert.equal(drawPlace(kind, 'x'), list[0].id);
  }
});
test('random in a room: everybody hears one real place, a rematch another one, and the choice stays random', () => {
  const hub = new Hub(), box = () => { const got = []; return { got, ws: { readyState: 1, bufferedAmount: 0, send: s => typeof s === 'string' && got.push(JSON.parse(s)), close() {} }, room: null, p: null }; }, a = { ip: 'a', ...box() }, b = { ip: 'b', ...box() };
  hub.onMsg(a, { t: 'create', v: 3, token: 'a'.repeat(16), name: 'أ' }); hub.onMsg(b, { t: 'join', code: a.room.code, v: 3, token: 'b'.repeat(16), name: 'ب' }); const r = a.room;
  for (const kind of ['race', 'war', 'paint', 'bomb']) {
    const key = PLACE_KEY[kind]; hub.onMsg(a, { t: 'cfg', kind, mode: 'ffa', [key]: 'random' }); let last = null;
    for (let i = 0; i < 12; i++) {
      hub.onMsg(a, { t: 'start' }); const [x, y] = [a, b].map(c => c.got.findLast(m => m.t === 'start')); assert.ok(isPlace(kind, x.race[key]), kind + ' ' + x.race[key]); assert.equal(x.race[key], y.race[key]); if (PLACES[kind].length > 1) assert.notEqual(x.race[key], last); assert.equal(x.room[key], 'random');
      if (kind === 'race') assert.equal(r.road.id, x.race.track); else assert.equal(r.raceInfo(b.p)[key], x.race[key]); last = x.race[key]; r.stop(); r.battle = null; r.state = 'results';
    }
  }
  hub.close();
});
test('every war map has its data', () => { for (const p of PLACES.war) assert.ok(Object.hasOwn(ARENAS, p.id), p.id); });
test('the host picks the places, nobody else, and only real ones', () => {
  const hub = new Hub(), said = [], sock = () => ({ readyState: 1, bufferedAmount: 0, send: s => typeof s === 'string' && said.push(JSON.parse(s)), close() {} });
  const a = { ws: sock(), ip: 'a', room: null, p: null }, b = { ws: sock(), ip: 'b', room: null, p: null };
  hub.onMsg(a, { t: 'create', v: 3, token: 'a'.repeat(16), name: 'أ' }); const code = a.room.code; hub.onMsg(b, { t: 'join', code, v: 3, token: 'b'.repeat(16), name: 'ب' });
  const now = () => { const i = a.room.info(); return [i.track, i.arena, i.map]; }, first = ['race', 'war', 'paint'].map(k => PLACES[k][0].id), last = ['race', 'war', 'paint'].map(k => PLACES[k].at(-1).id);
  assert.deepEqual(now(), first); const [track, arena, map] = last;
  hub.onMsg(b, { t: 'cfg', track, arena, map }); assert.deepEqual(now(), first); hub.onMsg(a, { t: 'cfg', track, arena, map }); assert.deepEqual(now(), last);
  for (const bad of ['nowhere', '__proto__', 'constructor', 5, null, {}, ['city']]) hub.onMsg(a, { t: 'cfg', track: bad, arena: bad, map: bad }); assert.deepEqual(now(), last);
  hub.onMsg(a, { t: 'start' }); assert.equal(said.findLast(m => m.t === 'start').race.track, track); hub.close();
  assert.ok(!isPlace('race', 'x')); assert.equal(placeOf('war', 'x').id, first[1]);
});
test('a friend with another version of the game is told so, and the room hears it', () => {
  const hub = new Hub(), sock = () => { const c = { ws: { readyState: 1, bufferedAmount: 0, send: s => typeof s === 'string' && c.log.push(JSON.parse(s)), close() {} }, ip: '1', room: null, p: null, log: [] }; return c; }, a = sock(), b = sock(), last = c => c.log.at(-1);
  hub.onMsg(a, { t: 'create', token: 'a'.repeat(16), name: 'أ', v: CFG.v }); assert.equal(a.log[0].v, CFG.v); const { code } = a.room, say = o => hub.onMsg(b, { t: 'join', code, token: 'b'.repeat(16), name: 'ب', ...o });
  say({}); assert.equal(last(b).e, 'old'); assert.deepEqual(last(a), { t: 'old', name: 'ب' }); assert.equal(a.room.players.size, 1);
  say({ v: CFG.v + 1 }); assert.equal(last(b).e, 'newer'); say({ code: '0000' }); assert.equal(last(b).e, 'noroom'); say({ v: CFG.v }); assert.equal(b.log.find(m => m.t === 'joined').you, 1);
  hub.onMsg(b, { t: 'create', token: 'c'.repeat(16), name: 'ب' }); assert.equal(last(b).e, 'old'); for (const r of hub.rooms.values()) r.stop();
});
