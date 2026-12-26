// Every place has a good spot for the podium: flat, dry, free, and with a clear way for the camera, by the numbers people and karts move by.
import test from 'node:test'; import assert from 'node:assert/strict';
import { PLACES } from '../shared/places/index.js'; import { spotOf, hasSpot, addSpots } from '../src/cup/spots.js';
import { getArena } from '../shared/battle/arenas.js'; import { floorY, rayHit } from '../shared/battle/sim.js'; import { groundAt } from '../shared/layout.js';
import { mapOf } from '../shared/paint/map.js'; import { floorUnder, rayHit as paintRay } from '../shared/paint/sim.js'; import { layoutOf } from '../shared/race/index.js';
const STAGE = 3.5, disc = []; for (const r of [0, 1.2, 2.4, STAGE]) for (let i = 0; i < (r ? 16 : 1); i++) disc.push([Math.sin(i * Math.PI / 8) * r, Math.cos(i * Math.PI / 8) * r]);
// The same few questions to each kind of map: how high is the floor near y, is it water or outside, how far does a ray go
const ASK = {
  race(id) { const L = layoutOf(id); return { floor: (x, z) => L.groundAt(x, z).y, bad: (x, z) => L.groundAt(x, z).surface === 'water', ray: (x, y, z, dx, dy, dz, far) => { for (let t = 0; t < far; t += 0.25) if (L.groundAt(x + dx * t, z + dz * t).y > y + dy * t) return t; return far; } }; },
  war(id) { const A = getArena(id), wet = (x, z) => (A.ground || groundAt)(x, z).surface === 'water', ray = (x, y, z, dx, dy, dz, far) => rayHit(A, x, y, z, dx, dy, dz, far)?.t ?? far; // roofs: from a little above, straight down
    return { floor: (x, z, y) => Math.max(floorY(A, x, z), y + 0.7 - ray(x, y + 0.7, z, 0, -1, 0, 6)), bad: (x, z) => Math.hypot(x - A.x, z - A.z) > A.r || (wet(x, z) && id !== 'marsh'), ray }; },
  paint(id) { const M = mapOf(id), B = M.box; return { floor: (x, z, y) => { const f = floorUnder(M, x, y + 0.7, z); return typeof f === 'number' ? f : f?.y ?? -99; }, bad: (x, z) => x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1, ray: (x, y, z, dx, dy, dz, far) => { const h = paintRay(M, x, y, z, dx, dy, dz, far); return typeof h === 'number' ? (h < 0 ? far : h) : h?.t ?? far; } }; },
};
for (const [kind, list] of Object.entries(PLACES)) if (ASK[kind]) for (const { id } of list) test(`${kind} ${id}: the podium stands well`, () => {
  assert.ok(hasSpot(kind, id), 'has a spot of its own'); const s = spotOf(kind, id), q = ASK[kind](id); assert.ok(s.back >= 11);
  for (const [a, b] of disc) { const x = s.x + a, z = s.z + b, f = q.floor(x, z, s.y); assert.ok(!q.bad(x, z), `dry and inside at ${x.toFixed(1)}, ${z.toFixed(1)}`); assert.ok(f < s.y + 0.2, `nothing comes through the stage: ${f.toFixed(2)} at ${s.y}`); assert.ok(f > s.y - 1.1, `the skirt reaches the ground: ${f.toFixed(2)} at ${s.y}`); }
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw); // people: a wall of rays up and across; the camera: from every place of its walk to every face
  for (let u = -3.2; u <= 3.2; u += 0.8) assert.ok(q.ray(s.x + c * u, s.y + 0.5, s.z - n * u, 0, 1, 0, 3) >= 3, `head room at ${u}`);
  for (const m of [-2.6, 0, 2.6]) for (let k = 0; k <= 8; k++) { const t = k / 8, a = (0.66 - 0.62 * t) * (s.side ?? 1), D = 8.4 + 2.2 * t, X = s.x + Math.sin(s.yaw + a) * D + c * m * t, Y = s.y + 2.5, Z = s.z + Math.cos(s.yaw + a) * D - n * m * t; // m: it ends to one side, by the side the words are on
    for (const [u, h] of [[-3, 1.2], [-1.6, 2], [0, 2.4], [1.6, 1.8], [3, 1.2]]) { const dx = s.x + c * u - X, dy = s.y + h - Y, dz = s.z - n * u - Z, l = Math.hypot(dx, dy, dz); assert.ok(q.ray(X, Y, Z, dx / l, dy / l, dz / l, l - 0.6) >= l - 0.61, `free sight from ${(a * 57).toFixed()} degrees, ${m} aside, to ${u}`); } }
});
test('spots for places nobody knows, and for modes with maps of their own', () => {
  assert.deepEqual(spotOf('race', 'nowhere'), spotOf('race', 'island')); for (const s of [spotOf('what', 'ever'), spotOf('bomb', 'x', { x: 3, z: 4 })]) for (const k of ['x', 'y', 'z', 'yaw', 'back']) assert.ok(Number.isFinite(s[k]));
  assert.equal(spotOf('bomb', 'x', { podium: { x: 7, y: 1, z: 2, yaw: 0.5 } }).x, 7); addSpots('bomb', { yard: { x: 1, y: 2, z: 3, yaw: 0, back: 11 } }); assert.equal(spotOf('bomb', 'yard').z, 3); assert.ok(hasSpot('bomb', 'yard'));
  const s = spotOf('war', 'city'); s.x = 0; assert.notEqual(spotOf('war', 'city').x, 0);
});
