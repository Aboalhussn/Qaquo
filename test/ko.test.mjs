// Every royal and legendary war gun has its own knock-out, nothing else has one, and none lasts longer than the body is shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKINS } from '../shared/skins/index.js';
import { RULES } from '../shared/battle/config.js';
import { hasKo } from '../src/skins/ko.js';
import { ACTS as A } from '../src/skins/ko/acts-a.js';
import { ACTS as B } from '../src/skins/ko/acts-b.js';
import { Kit, PARTS } from '../src/skins/ko/kit.js';
test('which skins have a knock-out', () => { for (const s of SKINS) assert.equal(hasKo(s.kind, s.of, s.n), s.kind === 'gun' && s.tier !== 'rare', `${s.kind}-${s.of}-${s.n}`); assert.equal(hasKo('gun', 15, 0), false); });
test('length, parts and triangles', () => { for (const [k, a] of Object.entries({ ...A, ...B })) { assert.ok(a.len >= 1.2 && a.len <= 2.4 && a.len * 1000 < RULES.respawnMs, k); for (const high of [true, false]) { const kit = new Kit(high); a.make(kit); const g = kit.done(), m = g.attributes.aM, tri = g.index.count / 3; for (let i = 0; i < m.count; i++) assert.ok(m.getZ(i) < PARTS, k); for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v), k); assert.ok(tri < (high ? 4200 : 2400), `${k} ${tri}`); } } });
