// Paint mode physics, shots and computer players. Run: node --test test/paint-sim.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BODY, WEAPONS, BOMB, PF } from '../shared/paint/config.js';
import { MAP, topAt, inside } from '../shared/paint/map.js';
import { createGrid, roundDrop } from '../shared/paint/grid.js';
import { newWalker, stepWalker, rayHit, aimDirs, muzzle, flight, flightAt, bodyHit, floorUnder, rng } from '../shared/paint/sim.js';
import { createBot, graphOf } from '../shared/paint/bots.js';

const IN = { mx: 0, mz: 0, yaw: 0, pitch: 0, jump: false, dive: false }, at = (x, y, z, yaw = 0, team = 0) => newWalker({ x, y, z, yaw }, team);
const go = (w, g, secs, input = {}, dt = 1 / 60, each) => { for (let t = 0; t < secs - 1e-9; t += dt) { stepWalker(w, { ...IN, yaw: w.yaw, ...input }, dt, g); each?.(w, t); } return w; };
const flood = (g, team, x0, x1, z0, z1, y = 0) => { for (let x = x0; x <= x1; x += 0.8) for (let z = z0; z <= z1; z += 0.8) g.splat(roundDrop({ x, y: y + 0.05, z, r: 1, team, seed: 3 })); };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ''} ${a} is not ${b} +- ${e}`);
// Written apart from sim.js on purpose: is the middle of the body inside something solid, or the body deep in it?
function trouble(w) {
  for (const s of MAP.solids) { if (s.kind === 'grate' || s.kind === 'gate' && s.team === w.team) continue; if (inside(s, w.x, w.y + BODY.step + 0.02, w.z, 0.001)) return 'middle in ' + s.tag; const cx = Math.max(s.x0, Math.min(s.x1, w.x)), cz = Math.max(s.z0, Math.min(s.z1, w.z)); if (w.ground && s.y0 < w.y + 1 && topAt(s, cx, cz) > w.y + BODY.step + 0.02 && Math.hypot(w.x - cx, w.z - cz) < BODY.radius - 0.13) return "body in " + s.tag; }
  return [w.x, w.y, w.z, w.vx, w.vy, w.vz].every(Number.isFinite) ? null : 'not a number';
}

test('runs, brakes and turns with the look', () => {
  const g = createGrid(), w = go(at(-9.7, 0, 22), g, 1, { mz: 1 }); near(Math.hypot(w.vx, w.vz), BODY.run, 0.01); assert.ok(w.z < 16.5 && Math.abs(w.x + 9.7) < 0.01); go(w, g, 0.4); near(w.vz, 0, 0.01); const r = go(at(-9.7, 0, 18, Math.PI / 2), g, 0.5, { mx: 1 }); assert.ok(r.z < 17, 'right of -X is -Z');
});
test('ramps: up, down, side wall, off the high end', () => {
  const g = createGrid(); let w = go(at(0, 0, 15, Math.PI), g, 2, { mz: 1 }, 1 / 60, w => assert.ok(w.ground, 'left the ramp at z ' + w.z)); near(w.y, 2, 0.01); assert.ok(w.z > 25);
  w = go(at(0, 2, 26), g, 1.8, { mz: 1 }, 1 / 60, w => assert.ok(w.ground, 'hops down the ramp')); near(w.y, 0, 0.01);
  w = go(at(5.5, 0, 22.5, Math.PI / 2), g, 1, { mz: 1 }); near(w.x, 4 + BODY.radius, 0.01, 'side wall'); w = go(at(5.5, 0, 18, Math.PI / 2), g, 0.6, { mz: 1 }); assert.ok(w.x < 4 && w.y < 0.5, 'low part of the side is a step');
  w = go(at(9.6, 0, 0, Math.PI / 2), g, 1.4, { mz: 1 }); near(w.y, 1.6, 0.02, 'onto the middle block'); w = go(at(3.8, 1.6, 0, -Math.PI / 2), g, 1.3, { mz: 1 }); near(w.y, 0, 0.02);
});
test('edges and the river', () => { const g = createGrid(); let w = go(at(15, 2, 30, Math.PI), g, 0.1); near(w.y, 2, 0.01); w = go(at(16.5, 2, 25.5, -Math.PI / 2), g, 1.5, { mz: 1 }); assert.ok(w.fell, 'off the plaza into the river'); w = go(at(-19.5, 2, 30, Math.PI / 2).x < -18 ? at(-17, 2, 30, Math.PI / 2) : null, g, 1.2, { mz: 1 }, 1 / 60, w => assert.equal(trouble(w), null)); near(w.y, 0, 0.01); assert.ok(!w.fell); });
test('grate carries, lets a diver and shots through', () => {
  const g = createGrid(); let w = go(at(8, 2.4, 11), g, 0.5); near(w.y, 2.4, 1e-6); go(w, g, 0.6, { dive: true }); near(w.y, 0, 1e-6); go(w, g, 1, { jump: true }); near(w.y, 0, 1e-6); assert.equal(rayHit(MAP, 8, 4, 11, 0, -1, 0, 9).y, 0);
});
test('gates: closed for the others, bodies and shots', () => {
  const g = createGrid(); let w = go(at(0, 2, 34, Math.PI, 1), g, 1.5, { mz: 1 }); near(w.z, 38.8 - BODY.radius, 0.02); w = go(at(0, 3.5, 42), g, 1.2, { mz: 1 }); assert.ok(w.z < 38); assert.ok(rayHit(MAP, 0, 5, 30, 0, 0, 1, 30, 1).z < 39); assert.ok(rayHit(MAP, 0, 5, 30, 0, 0, 1, 30, 0).z > 46); assert.ok(rayHit(MAP, 0, 5, 30, 0, 0, 1, 30).z > 46);
});
test('paint: fast and hidden in the own colour, slow in the other, no diving there', () => {
  const g = createGrid(); flood(g, 0, -11, -8, -8, 23); let w = go(at(-9.7, 0, 22), g, 1, { mz: 1, dive: true }); near(Math.hypot(w.vx, w.vz), BODY.dive, 0.05); assert.ok(w.hidden && w.flags & PF.DIVE); let last = BODY.dive; go(w, g, 0.4, { mz: 1 }, 1 / 60, w => { const v = Math.hypot(w.vx, w.vz); assert.ok(last - v < 1, 'speed jumps'); last = v; }); near(last, BODY.run, 0.05);
  const f = go(at(-9.7, 0, 22, 0, 1), g, 1, { mz: 1, dive: true }); near(Math.hypot(f.vx, f.vz), BODY.foePaint, 0.05); assert.ok(!f.dive && !f.hidden); const c = go(at(8, 0, -14), g, 1, { mx: 1, dive: true }); near(Math.hypot(c.vx, c.vz), BODY.crawl, 0.05); assert.ok(c.dive && !c.hidden);
  w = at(-9.7, 0, 22); go(w, g, 0.6, { mz: 1, dive: true }); go(w, g, 0.3, { mz: 1, dive: true, jump: true }); assert.ok(!w.ground && Math.hypot(w.vx, w.vz) > 10, 'a jump keeps the speed');
});
test('climbs a painted wall while diving, comes over the edge softly, not a bare one', () => {
  for (const [x, z, yaw, h, wx, wy] of [[-16, 21.5, Math.PI, 2, 0, 24], [10.5, 15, -Math.PI / 2, 2.4, 12, 0], [-9.7, 21.5, Math.PI, 2, 0, 24]]) for (const dt of [1 / 60, 0.05, 0.1]) {
    const g = createGrid(); let w = go(at(x, 0, z, yaw), g, 1.5, { mz: 1, dive: true }, dt); near(w.y, 0, 0.01, 'bare wall'); for (let y = 0.3; y < h; y += 0.5) for (let k = -1; k <= 1; k++) g.splat(roundDrop({ x: wx ? wx - 0.1 : x + k, y, z: wx ? z + k : wy - 0.1, r: 0.9, team: 0, seed: 5 }));
    w = at(x, 0, z, yaw); let top = 0, climbed = false; go(w, g, 1.8, { mz: 1, dive: true }, dt, w => { top = Math.max(top, w.y); climbed ||= w.climb; assert.equal(trouble(w), null); }); assert.ok(climbed); near(w.y, h, 0.01); assert.ok(w.ground && top < h + 0.4, `overshoot ${top - h}`);
    w = at(x, 0, z, yaw); for (let t = 0; t < 1.5 && w.y <= 0.2; t += dt) go(w, g, dt, { mz: 1, dive: true }, dt); assert.ok(w.y > 0.2 && w.y < h); go(w, g, 2, { dive: true }, dt); near(w.y, 0, 0.01, 'slides down and stands on the floor');
  }
});
test('nobody gets through a wall, at any step', () => {
  const r = rng(5); for (const dt of [1 / 60, 0.033, 0.1]) { const g = createGrid(); for (let k = 0; k < 900; k++) g.splat(roundDrop({ x: r() * 52 - 26, y: r() * 3, z: r() * 94 - 47, r: 1.6, team: k & 1, seed: k & 127 }));
    for (let n = 0; n < 60; n++) { const s = MAP.spawns[n % 6]; let w = newWalker(s, s.team), i = { ...IN }; for (let t = 0; t < 30; t += dt) { if (r() < dt * 1.5) i = { mx: r() * 2 - 1, mz: r() * 2 - 0.6, yaw: r() * 6.3, pitch: 0, jump: false, dive: r() < 0.5 }; i.jump = r() < dt; stepWalker(w, i, dt, g); if (w.fell) { w = newWalker(s, s.team); continue; } const e = trouble(w); assert.equal(e, null, `${e} at ${w.x} ${w.y} ${w.z}`); assert.ok(Math.abs(w.x) < 40 && Math.abs(w.z) < 60); } } }
});
test('rays meet the same surface as a slow walk along them', () => {
  const r = rng(9), solids = MAP.solids.filter(s => s.kind !== 'grate' && s.kind !== 'gate' && s.kind !== 'rail'); let n = 0; for (let k = 0; k < 400; k++) { const o = [r() * 50 - 25, 0.3 + r() * 5, r() * 90 - 45]; if (solids.some(s => inside(s, ...o))) continue; const a = r() * 6.3, p = r() * 2 - 1.2, d = [Math.cos(a) * Math.cos(p), Math.sin(p), Math.sin(a) * Math.cos(p)], h = rayHit(MAP, ...o, ...d, 40); let t = 0; while (t < 40 && !solids.some(s => inside(s, o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t))) t += 0.01; if (h) { n++; assert.ok(t >= h.t - 1e-6 && t < h.t + 0.6, `${t} ${h.t}`); near(Math.hypot(h.nx, h.ny, h.nz), 1, 1e-9); assert.ok(h.nx * d[0] + h.ny * d[1] + h.nz * d[2] < 0); } else assert.ok(t >= 39.9); } assert.ok(n > 120, n + " hits");
});
test('every weapon paints from the feet to its end, twice the same', () => {
  for (const s of WEAPONS) { const w = at(-9.7, 0, 20), m = muzzle(w, MAP), all = []; for (let k = 0; k < 24; k++) for (const d of aimDirs(s.id, 0, 0, k)) { const f = flight(MAP, s.id, m.x, m.y, m.z, d, 0, 1); assert.deepEqual(f, flight(MAP, s.id, m.x, m.y, m.z, d, 0, 1)); all.push(...f.drops.map(d => ({ ...d, l: Math.hypot(d.x - w.x, d.z - w.z) }))); assert.ok(!f.end.faded); assert.ok(f.pts.every((p, i) => !i || p.t >= f.pts[i - 1].t)); if (s.kind !== 'roll') assert.ok(Math.min(...f.drops.map(d => Math.hypot(d.x - w.x, d.z - w.z))) < 1.5, s.key + ' feet'); assert.ok(f.drops.at(-1).t < 1.6); }
    all.sort((a, b) => a.l - b.l); if (s.kind !== 'roll') for (let i = 1; i < all.length; i++) assert.ok(all[i].l - all[i - 1].l < 2.6, `${s.key} gap ${all[i].l - all[i - 1].l}`); const end = all.at(-1).l; assert.ok(s.kind === 'slosh' ? end > 6 && end < 11 : end > s.range * 0.9 && end < s.range * 1.45 + (s.windupMs === 0 ? 1.5 : 0), `${s.key} ends at ${end}`); }
});
test('painting speed of the weapons, level shots while walking', t => {
  const res = {}; for (const s of WEAPONS) { const g = createGrid(), w = at(-9.7, 0, 22); let ink = 100, n = 0, sum = 0, time = 0, cd = 0, roll = 0; const dt = 1 / 30; while (ink > 0) { time += dt; cd -= dt; stepWalker(w, { ...IN, mz: 1 }, dt, g, { speed: s.rollSpeed || s.walk }); const yaw = Math.sin(time * 1.9) * 0.12; if (w.z < -9) { w.z = 22; sum += g.count[0]; g.clear(); }
      if (s.kind === 'roll') { ink -= s.rollInk * s.rollSpeed * dt; roll += s.rollSpeed * dt; const every = Math.min(0.45, s.rollWidth * 0.3); if (roll > every) { roll -= every; g.splat(roundDrop({ x: w.x, y: 0.12, z: w.z - 0.35, r: s.rollWidth / 2, team: 0, seed: n++ & 127 })); } } else if (cd <= 0) { cd += s.kind === 'charge' ? s.chargeMs / 1000 + 0.15 : 1 / s.rate; ink -= s.ink; const m = muzzle(w, MAP); for (const d of aimDirs(s.id, yaw, 0, n++)) for (const f of flight(MAP, s.id, m.x, m.y, m.z, d, 0, 1).drops) g.splat(roundDrop({ ...f, team: 0, seed: n * 5 & 127 })); } }
    sum += g.count[0]; res[s.key] = sum / 16 / time; t.diagnostic(`${s.key}: ${res[s.key].toFixed(1)} m2/s, ${(sum / 16).toFixed(0)} m2 per tank in ${time.toFixed(1)} s`); }
  for (const k in res) assert.ok(res[k] > 5 && res[k] < 21, k); assert.ok(Math.max(res.blaster, res.brush) < Math.max(res.sprayer, res.roller));
});
test('bombs bounce, stay above the floor and go off after the fuse', () => {
  const r = rng(3); for (let k = 0; k < 200; k++) { const w = at(-9.7, 0, 16, r() * 6.3), m = muzzle(w, MAP), f = flight(MAP, BOMB.id, m.x, m.y, m.z, aimDirs(BOMB.id, w.yaw, r() * 1.4 - 0.5, 0)[0], 0); if (f.end.faded) continue; assert.ok(f.end.t >= BOMB.fuseMs / 1000 && f.end.t <= BOMB.life + 0.01); for (const p of f.pts) assert.ok(!MAP.solids.some(s => s.kind !== 'grate' && s.kind !== 'gate' && inside(s, p.x, p.y, p.z, 0.01)), 'in a wall'); assert.equal(f.drops.length, 1); assert.ok(f.end.y - floorUnder(MAP, f.end.x, f.end.y, f.end.z) < 2.5); }
});
test('bodyHit and flightAt', () => { const f = flight(MAP, 0, -9.7, 1.2, 20, { x: 0, y: 0, z: -1 }, 0), o = { x: -9.5, y: 0, z: 12, dive: false }, h = bodyHit(f, 0, 2, o); near(h.z, 12.5, 0.1); near(flightAt(f, h.t).z, h.z, 1e-6); assert.equal(bodyHit(f, 0, 2, { ...o, dive: true }), null); assert.equal(bodyHit(f, h.t + 0.1, 2, o), null); assert.equal(bodyHit(f, 0, 2, { ...o, x: -8.8 }), null); });
test('the muzzle never lies in a wall', () => { for (let a = 0; a < 6.3; a += 0.1) { const m = muzzle(at(12 - BODY.radius, 0, 15, a), MAP); assert.ok(m.x < 12); } });

test('computer players: three against three for a minute', t => {
  const g = createGrid(), r = rng(4), ps = MAP.spawns.map((s, k) => { const b = createBot(10 + k, MAP, 0.5, 40 + k); return { ...{ id: 10 + k, team: s.team, s, b }, w: Object.assign(newWalker(s, s.team), { id: 10 + k, hp: 100, ink: 100, special: 0, weapon: b.weapon }), next: 0, roll: 0, mid: false, fell: 0 }; }), rain = []; let time = 0, n = 0, outs = 0;
  graphOf(MAP); for (let ms = 0; ms < 60000; ms += 50) { const seen = ps.map(p => ({ id: p.id, team: p.team, x: p.w.x, y: p.w.y, z: p.w.z, vx: p.w.vx, vz: p.w.vz, flags: p.w.flags, dive: p.w.dive, hidden: p.w.hidden, hp: 100 }));
    for (const p of ps) { const w = p.w, W = WEAPONS[p.b.weapon], q = performance.now(), o = p.b.think(w, seen.filter(x => x.id !== p.id), 0.05, ms, g, {}); time += performance.now() - q; n++; const fire = o.fire && !w.dive, roll = fire && W.kind === 'roll'; stepWalker(w, o.input, 0.05, g, { speed: roll ? W.rollSpeed : fire || o.charge > 0 ? W.walk : null }); if (Math.abs(w.z) < 10) p.mid = true; if (w.fell) { p.fell++; Object.assign(w, newWalker(p.s, p.team)); }
      w.ink = Math.min(100, w.ink + (w.hidden ? 38 : fire ? 0 : 9) * 0.05); if (roll && w.ground) { w.ink -= W.rollInk * 0.33; g.splat(roundDrop({ x: w.x, y: w.y + 0.12, z: w.z, r: W.rollWidth / 2, team: p.team, seed: n & 127 })); }
      if (fire && (!roll || o.fling) && ms >= p.next && w.ink > 3) { p.next = ms + 1000 / W.rate; w.ink -= W.ink; const m = muzzle(w); for (const d of aimDirs(W.id, w.yaw, w.pitch, n, !w.ground)) { const f = flight(MAP, W.id, m.x, m.y, m.z, d, p.team, o.charge || 1); for (const v of ps) if (v.team !== p.team && bodyHit(f, 0, 9, v.w) && (v.w.hp -= W.dmg) <= 0) { outs++; Object.assign(v.w, newWalker(v.s, v.team), { hp: 100, ink: 100 }); } for (const e of f.drops) rain.push({ ...e, at: ms + e.t * 1000, team: p.team, seed: n & 127 }); } } }
    for (let k = rain.length - 1; k >= 0; k--) if (rain[k].at <= ms) { g.splat(roundDrop(rain[k])); rain.splice(k, 1); } }
  const sum = g.share(0) + g.share(1); t.diagnostic(`floor covered ${(sum * 100).toFixed(0)} %, ${outs} outs, think ${(time / n).toFixed(3)} ms`); assert.ok(sum > 0.4 && sum < 0.9); assert.ok(ps.every(p => p.mid), 'all reach the middle'); assert.equal(ps.reduce((a, p) => a + p.fell, 0), 0); assert.ok(time / n < 0.6);
});
