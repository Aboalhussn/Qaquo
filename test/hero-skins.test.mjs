// The skins of the war people: every one can be built, keeps to the budget of src/skins.md, to the height, and shows its team.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Clay } from '../src/battle/chars/build.js';
import { BONES } from '../src/battle/chars/body.js';
import { PEOPLE } from '../src/battle/chars/people.js';
import { SKINS } from '../src/battle/chars/skins.js';
import { HEROES } from '../shared/skins/heroes.js';
const IDX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), make = (dress, low, dens, team, rich) => { const c = new Clay(low, IDX, team, dens); c.rich = rich; dress(c); return c; }, tris = c => c.I.length / 3, top = c => c.P.reduce((m, v, i) => (i % 3 === 1 ? Math.max(m, v) : m), 0);
const teamArea = (dress, rich) => { const a = make(dress, false, 0.74, 0x000000, rich), b = make(dress, false, 0.74, 0xffffff, rich); let s = 0; const V = [0, 0, 0].map(() => [0, 0, 0]); for (let i = 0; i < a.I.length; i += 3) { if (Math.abs(a.C[a.I[i] * 3] - b.C[b.I[i] * 3]) < 0.05) continue; for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) V[k][j] = a.P[a.I[i + k] * 3 + j]; const [p, q, r] = V, u = q.map((v, j) => v - p[j]), w = r.map((v, j) => v - p[j]); s += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; } return s; };
test('every hero of the list has a dress and drawings', () => { for (const h of HEROES) { const [dress, art] = SKINS[h.of][h.n - 1]; assert.equal(typeof dress, 'function'); assert.ok(art.length > 0 && art.length <= 3); } });
test('budget, height, sound numbers', () => { SKINS.forEach((list, id) => { for (const [low, dens, k] of [[false, 0.74, 1.6], [false, 0.64, 1.6], [true, 0.64, 1.3]]) { const o = make(PEOPLE[id], low, dens, 1, false); list.forEach(([dress], i) => { const c = make(dress, low, dens, 1, true), n = `${id}-${i + 1} ${low ? 'low' : dens}`; assert.ok(tris(c) <= tris(o) * k, `${n}: ${tris(c)} triangles`); assert.ok(top(c) <= top(o) + 0.12, `${n}: too tall`); assert.ok([...c.P, ...c.N, ...c.C, ...c.U, ...c.K].every(Number.isFinite), n); assert.ok(c.J.every(j => j !== undefined), n); assert.equal(c.U.length / 4, c.P.length / 3); assert.equal(c.K.length, c.P.length); }); } }); });
test('the team shows at least as much as on the original', () => { SKINS.forEach((list, id) => { const o = teamArea(PEOPLE[id], false); list.forEach(([dress], i) => { const a = teamArea(dress, true); assert.ok(a >= o * 0.9, `${id}-${i + 1}: ${a.toFixed(3)} of ${o.toFixed(3)} m2`); }); }); });
