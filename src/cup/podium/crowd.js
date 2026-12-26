// The people at the podium: they jump up onto their step and dance there (src/cup/dance.js).
// After a war it is their war people, after a round with the bomb their toys, otherwise their painters.
import * as THREE from 'three';
import { createPainter } from '../../paint/people.js';
import { createCharacter } from '../../battle/characters.js';
import { worn } from '../../../shared/skins/index.js';
import { createDance } from '../dance.js';
const JUMP = 0.72, sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
let createToy = null; // the toys come only when a cup ends with the bomb; without them the painters stand there
export const fetchToys = async () => { if (!createToy) try { ({ createToy } = await import('../../bomb/cast/index.js')); } catch (e) { console.warn(e); } };
// A toy has a dance of its own, on its own clock
const standToy = (char, quality, seed) => { const toy = createToy(char, { quality, seed }), s = {}; return { root: toy.root, update(dt, o) { s.air = o.air; toy.update(dt, s); }, dance: { update(dt) { s.air = false; s.win = true; toy.update(dt, s); } }, dispose: () => toy.dispose() }; };
export class Person {
  // x, y, z: where they stand, from: seconds when they jump up (null = they are there from the start), style: of the dance
  constructor(row, { war, toys = false, x, y, z, turn = 0, from = null, style = null, winner = false, quality, color, seed }) {
    const toy = toys && createToy && row.bchar >= 0, c = this.c = toy ? standToy(row.bchar, quality, seed) : war ? createCharacter(row.char ?? 0, { teamColor: color, quality, skin: worn(row.look, 'hero', row.char ?? 0) }) : createPainter(row.pchar ?? 0, { teamColor: color, quality, ring: false, seed, skin: worn(row.look, 'painter', row.pchar ?? 0) });
    if (war) for (const o of [...c.root.children]) if (o.isMesh) o.removeFromParent(); // the ring on the floor is for the match
    c.root.traverse(o => { if (o.isLOD) o.levels[1].distance = 60; if (o.isMesh) o.receiveShadow = quality !== 'low'; }); // the camera is far away but looks through a long lens
    Object.assign(this, { row, x, y, z, turn, from, seed, s: { speed: 0, air: false, cheer: false }, up: from === null }); c.root.rotation.y = Math.PI + turn; this.place(this.up ? 1 : 0); c.root.visible = this.up;
    this.dance = toy ? c.dance : createDance(c, { rig: war ? 'war' : 'paint', style, seed, winner, color });
  }
  place(e) { const r = this.c.root; if (e >= 1) return r.position.set(this.x, this.y, this.z); r.position.set(this.x, this.y * sm(0, 0.8, e) + Math.sin(Math.PI * Math.min(1, e * 1.02)) * 0.75 * (1 - e * 0.2), this.z - 1.5 * (1 - e)); }
  // time: of the whole show, beat: everybody's one clock
  update(dt, time, beat, calm) {
    const s = this.s; if (!this.up) { const p = (time - this.from) / JUMP; this.c.root.visible = p > 0; if (p <= 0) return; this.place(Math.min(1, p)); s.air = p < 0.97; if (p < 1) return void this.c.update(dt, s); this.up = true; s.air = false; }
    if (calm) this.c.update(dt, s); else this.dance.update(dt, beat);
  }
  dispose() { this.dance.dispose?.(); this.c.dispose(); }
}
