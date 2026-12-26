// The dances of the podium, measured on the bones of all ten people: feet that stand do not slide, hands stay out of the head, no jumps in the movement, and the game's own animation comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createPainter } from '../src/paint/people.js';
import { createCharacter } from '../src/battle/characters.js';
import { createDance, crewStyles, STYLES, BPM } from '../src/cup/dance.js';
import { DANCES } from '../src/cup/dance/dances.js';
const all = [...[0, 1, 2, 3].map(id => ['paint', id]), ...[0, 1, 2, 3, 4, 5].map(id => ['war', id])], make = ([rig, id]) => (rig === 'war' ? createCharacter(id, { quality: 'low' }) : createPainter(id, { quality: 'low' })), HZ = 60, STEP = BPM / 60 / HZ;
const at = (c, n, v, o) => (o ? v.set(...o) : v.set(0, 0, 0)).applyMatrix4(c.root.getObjectByName(n).matrixWorld);
for (const style of Object.keys(DANCES)) test(`dance ${style}`, () => {
  for (const who of all) {
    const [rig] = who, name = who.join(' '), c = make(who), d = createDance(c, { rig, style, seed: 1 }), v = new THREE.Vector3(), w = new THREE.Vector3(), last = {}, war = rig === 'war', ank = war ? 0.09 : c.dancer.mover.R.ANK, toe = [0, -ank, war ? -0.11 : -0.14], n = Math.round(33 / STEP); assert.equal(d.style, style);
    for (let i = 0; i < n; i++) {
      d.update(1 / HZ, i * STEP); c.root.updateMatrixWorld(true); const beat = (i * STEP).toFixed(2);
      for (const f of ['footR', 'footL']) { at(c, f, v, toe); assert.ok(v.y > -0.012, `${name}: ${f} under the floor at ${beat}: ${v.y}`); const p = last[f]; if (i > 40 && p && v.y < 0.004 && p.y < 0.004) assert.ok(Math.hypot(v.x - p.x, v.z - p.z) * HZ < 0.3, `${name}: ${f} slides at ${beat}: ${Math.hypot(v.x - p.x, v.z - p.z) * HZ}`); last[f] = v.clone(); assert.ok(Math.hypot(v.x, v.z) < 0.62, `${name} leaves the step at ${beat}`); }
      const head = c.root.getObjectByName('head'); for (const h of ['handR', 'handL']) { at(c, h, v); assert.ok(Number.isFinite(v.x)); if (i > 40) { assert.ok(v.distanceTo(last[h]) * HZ < 14, `${name}: ${h} jumps at ${beat}: ${v.distanceTo(last[h]) * HZ}`); for (const o of [null, [0, war ? -0.08 : -0.1, 0]]) { head.worldToLocal(at(c, h, w, o)); const k = Math.hypot(w.x / (war ? 0.15 : 0.24), (w.y - 0.2) / (war ? 0.17 : 0.24), w.z / (war ? 0.15 : 0.23)); assert.ok(k > 1, `${name}: ${h} in the head at ${beat}: ${k.toFixed(2)}`); } } last[h] = v.clone(); }
    }
    d.stop(); for (let i = 0; i < 30; i++) { c.update(1 / HZ, {}); d.update(1 / HZ, 40 + i * STEP); } const other = make(who); c.update(1 / HZ, {}); assert.ok(!c.dancer.mover.led); assert.equal(c.root.getObjectByName('armR').position.y, other.root.getObjectByName('armR').position.y); assert.equal(c.root.children.length, other.root.children.length); c.dispose(); other.dispose();
  }
});
test('everybody on the steps dances something else', () => { for (let s = 0; s < 9; s++) assert.equal(new Set(crewStyles(5, s)).size, 5); assert.equal(STYLES.includes('champion'), false); const c = createPainter(0, { quality: 'low' }), y = () => c.root.getObjectByName('hips').position.y, d = createDance(c, { style: 'chobi' }), a = y(); for (let i = 0; i < 20; i++) c.update(1 / 60, { air: true, speed: 5 }); assert.notEqual(y(), a, 'before its first update the dance leaves the character alone'); d.stop(); d.update(0.1, 0); d.dispose(); assert.equal(createDance(c, { winner: true }).style, 'champion'); });
