// War mode physics, arenas and bots. Run: node --test test/battle-sim.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_IDS, getArena } from '../shared/battle/arenas.js';
import { RULES, BODY, WEAPONS, BALLOON, CRATES, WF, shotSpec } from '../shared/battle/config.js';
import { newWalker, stepWalker, push, rayHit, aimDirs, muzzle, stepShot, damageAt, standAt, isFree, sees, rng } from '../shared/battle/sim.js';
import { createBot, findPath } from '../shared/battle/bots.js';
import { groundAt } from '../shared/layout.js';

// Written apart from sim.js on purpose. How deep the body is in a solid it could not have stepped on, and whether its middle is inside one.
function trouble(a, w) {
  for (const b of a.walls) {
    if (b.y1 <= w.y + 0.02 || b.y0 >= w.y + BODY.height) continue;
    const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = w.x - b.x, dz = w.z - b.z, u = Math.abs(c * dx - s * dz) - b.hx, q = Math.abs(s * dx + c * dz) - b.hz;
    if (u < 0 && q < 0) return `middle inside a solid, top ${(b.y1 - w.y).toFixed(2)} above the feet`;
    if (b.y1 > w.y + BODY.step + 0.01 && Math.hypot(Math.max(u, 0), Math.max(q, 0)) < BODY.radius - 0.02) return 'body in a solid';
  }
  const g = groundAt(w.x, w.z).y; if (w.y < g - 0.01) return 'below ground ' + (g - w.y).toFixed(2);
  if (Math.hypot(w.x - a.x, w.z - a.z) > a.r) return 'outside'; if (![w.x, w.y, w.z, w.vx, w.vy, w.vz].every(Number.isFinite)) return 'not a number'; return null;
}
const inBox = (a, x, y, z) => a.walls.some(b => { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z; return Math.abs(c * dx - s * dz) < b.hx - 0.01 && Math.abs(s * dx + c * dz) < b.hz - 0.01 && y > b.y0 + 0.01 && y < b.y1 - 0.01; });
const flatArena = walls => ({ id: 't', x: -175, z: 130, r: 50, walls }), FY = groundAt(-175, 130).y;

for (const id of ARENA_IDS) {
  const a = getArena(id);
  test(`${id}: places to come back, crates and cover are free and connected`, () => {
    assert.ok(a.spawns.length >= 10 && a.crates.length >= 8 && a.crates.length <= 10 && a.covers.length >= 10);
    assert.equal(a.crates.filter(c => c.kind === 'weapon').length, 5); assert.equal(new Set(a.crates.filter(c => c.weapon).map(c => c.weapon)).size, 4); assert.equal(a.crates.filter(c => c.kind === 'health').length, 2); assert.equal(a.crates.filter(c => c.kind === 'balloon').length, 2);
    for (const s of a.spawns) { const w = newWalker(s); for (let k = 0; k < 20; k++) stepWalker(w, { yaw: s.yaw }, 0.05, a); assert.equal(trouble(a, w), null); assert.ok(Math.hypot(w.x - s.x, w.z - s.z) < 0.05 && Math.abs(w.y - s.y) < 0.05, 'a spawn moves'); }
    for (const p of [...a.spawns.slice(1), ...a.crates, ...a.covers]) { const s = a.spawns[0]; assert.ok(findPath(a, s.x, s.y, s.z, p.x, p.z, 1e5), `no way to ${JSON.stringify(p)}`); assert.ok(findPath(a, p.x, p.y, p.z, s.x, s.z, 1e5), `no way back from ${JSON.stringify(p)}`); }
  });
  test(`${id}: nobody ends in a solid, below ground or outside`, () => {
    const r = rng(id.length * 77 + 5);
    for (let run = 0; run < 24; run++) {
      const w = newWalker(a.spawns[run % a.spawns.length]), dts = [1 / 60, 1 / 30, 0.1, 0.3][run % 4]; let inp = {};
      for (let k = 0; k < 40 / Math.max(dts, 1 / 30); k++) {
        if (k % 12 === 0) inp = { mx: r() * 2 - 1, mz: r() < 0.8 ? 1 : -1, yaw: r() < 0.4 ? r() * 6.28 : w.yaw + r() - 0.5, pitch: r() - 0.5, jump: r() < 0.35, sprint: r() < 0.6, aim: r() < 0.1 };
        if (r() < 0.03) push(w, (r() - 0.5) * 50, r() * 14, (r() - 0.5) * 50);
        const old = { ...w }; stepWalker(w, inp, dts, a); const bad = trouble(a, w); assert.equal(bad, null, `${bad} at ${w.x.toFixed(2)},${w.y.toFixed(2)},${w.z.toFixed(2)} from ${old.x.toFixed(2)},${old.y.toFixed(2)},${old.z.toFixed(2)} dt ${dts}`);
        const m = muzzle(w); assert.ok(!inBox(a, m.x, m.y, m.z), 'muzzle in a wall');
      }
      // still able to walk away from wherever it is
      let far = 0; const x = w.x, z = w.z; for (let d = 0; d < 16 && far < 0.8; d++) { const q = { ...w }; for (let k = 0; k < 40; k++) { stepWalker(q, { mz: 1, yaw: d * Math.PI / 8, jump: k > 4 }, 0.05, a); far = Math.max(far, Math.hypot(q.x - x, q.z - z)); } }
      assert.ok(far > 0.8, `trapped at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  });
  test(`${id}: shots stop at the first solid, whatever the time step`, () => {
    const r = rng(9);
    for (let n = 0; n < 400; n++) {
      const s = a.spawns[n % a.spawns.length], w = newWalker(s); w.yaw = r() * 6.28; w.pitch = r() * 0.5 - 0.2; const m = muzzle(w), weapon = [0, 1, 2, 3, 4, 9][n % 6], sp = shotSpec(weapon), d = aimDirs(weapon, w.yaw, w.pitch, n)[0], ends = [];
      for (const dt of [1 / 60, 0.1, 5]) { const q = { w: weapon, ...m, vx: d.x * sp.speed, vy: d.y * sp.speed, vz: d.z * sp.speed, age: 0, from: 1 }; let e = null, px = q.x, py = q.y, pz = q.z; for (let k = 0; k < 2000 && !e; k++) { e = stepShot(q, dt, a, []); const x = e ? e.x : q.x, y = e ? e.y : q.y, z = e ? e.z : q.z; if (dt < 0.02) for (let u = 0.1; u < 1; u += 0.1) assert.ok(!inBox(a, px + (x - px) * u, py + (y - py) * u, pz + (z - pz) * u), 'flew through a solid'); px = x; py = y; pz = z; } assert.ok(e, 'never ends'); ends.push(e); }
      assert.ok(Math.hypot(ends[0].x - ends[2].x, ends[0].y - ends[2].y, ends[0].z - ends[2].z) < 0.25 && Math.hypot(ends[0].x - ends[1].x, ends[0].z - ends[1].z) < 0.25, 'the time step changes where a shot ends');
    }
  });
  test(`${id}: a match of bots has outs and nobody stuck`, () => {
    const r = match(a, 6, 150, 0.6, id === 'oldtown' || id === 'forest'); console.log(id, r.text);
    assert.ok(r.outs >= 5, `only ${r.outs} outs`); assert.ok(r.worst < 12, `a bot stood within 1 m for ${r.worst} s while wanting to move`); assert.equal(r.mates, 0, 'shot at team mates'); assert.ok(r.taken > 4);
  });
}
// A small match with the rules that matter here
function match(a, n, seconds, skill, teams) {
  const taken = new Map(), r = rng(3), ps = Array.from({ length: n }, (_, i) => ({ ...newWalker(a.spawns[i * 2 % a.spawns.length]), id: i + 1, team: teams ? i % 2 : -1, hp: 100, item: 0, balloons: 0, back: 0, next: 0, arms: { 0: { clip: 30, spare: Infinity, reload: 0 } }, bot: createBot(i + 1, a, skill, 5), ax: 0, az: 0, at: 0, asked: 0 })), shots = [];
  let outs = 0, worst = 0, fired = 0, hits = 0, mates = 0, got = 0, slow = 0, wall = 0; const dt = 0.05;
  for (let t = 0; t < seconds; t += dt) {
    const crates = a.crates.filter(c => !(taken.get(c.id) > t)).map(c => c.id);
    for (const p of ps) {
      if (p.flags & WF.OUT) { if (t < p.back) continue; const s = a.spawns[Math.floor(r() * a.spawns.length)]; Object.assign(p, newWalker(s), { hp: 100, item: 0, balloons: 0, arms: { 0: { clip: 30, spare: Infinity, reload: 0 } }, at: t, ax: s.x, az: s.z, asked: 0 }); }
      p.crates = crates; const t0 = performance.now(), o = p.bot.think(p, ps, dt, t * 1000); slow = Math.max(slow, performance.now() - t0); wall += performance.now() - t0;
      if (Math.hypot(p.x - p.ax, p.z - p.az) > 1) { p.ax = p.x; p.az = p.z; p.asked = 0; } else if (Math.hypot(o.input.mx, o.input.mz) > 0.2) { p.asked += dt; if (p.asked > worst) worst = p.asked; }
      stepWalker(p, o.input, dt, a); const bad = trouble(a, p); assert.equal(bad, null);
      for (const w in p.arms) { const m = p.arms[w]; if (m.reload && t >= m.reload) { const k = Math.min(WEAPONS[w].clip - m.clip, m.spare); m.clip += k; m.spare -= k; m.reload = 0; } }
      if (p.arms[o.wantWeapon]) p.item = o.wantWeapon; const m = p.arms[p.item], W = WEAPONS[p.item]; if ((o.reload || !m.clip) && !m.reload && m.spare > 0) m.reload = t + W.reload / 1000;
      const shoot = w => { const S = shotSpec(w), z = muzzle(p); for (const d of aimDirs(w, p.yaw, p.pitch, fired++)) shots.push({ w, ...z, vx: d.x * S.speed, vy: d.y * S.speed, vz: d.z * S.speed, age: 0, from: p.id, team: p.team }); };
      if (o.fire && m.clip && !m.reload && t >= p.next) { m.clip--; p.next = t + 1 / W.rate; shoot(p.item); if (teams) for (const q of ps) if (q !== p && q.team === p.team && !(q.flags & WF.OUT)) { const d = Math.hypot(q.x - p.x, q.z - p.z), e = Math.atan2(-(q.x - p.x), -(q.z - p.z)) - p.yaw; const foe = ps.filter(f => f.team !== p.team && !(f.flags & WF.OUT)).map(f => ({ d: Math.hypot(f.x - p.x, f.z - p.z), e: Math.atan2(-(f.x - p.x), -(f.z - p.z)) - p.yaw })).filter(f => Math.abs(Math.sin(f.e)) < 0.15 && Math.cos(f.e) > 0); if (d > 1.5 && Math.cos(e) > 0 && Math.abs(Math.sin(e)) < 0.02 && foe.length && foe.every(f => f.d > d + 1) && sees(a, p.x, p.y + 1.4, p.z, q.x, q.y + 1.2, q.z)) mates++; } }
      if (o.balloon && p.balloons) { p.balloons--; shoot(BALLOON.id); }
      for (const c of a.crates) if (!(taken.get(c.id) > t) && Math.hypot(c.x - p.x, c.z - p.z) < 1.4 && Math.abs(c.y - p.y) < 2) { if (c.kind === 'weapon') p.arms[c.weapon] = { clip: WEAPONS[c.weapon].clip, spare: WEAPONS[c.weapon].clip * 3, reload: 0 }; else if (c.kind === 'health') { if (p.hp >= 100) continue; p.hp = Math.min(100, p.hp + 50); } else if (p.balloons < 2) p.balloons = 2; else continue; got++; taken.set(c.id, t + CRATES[c.kind].everyMs / 1000); }
    }
    for (let k = shots.length - 1; k >= 0; k--) {
      const h = stepShot(shots[k], dt, a, ps); if (!h) continue; const s = shots.splice(k, 1)[0], S = shotSpec(s.w);
      for (const p of ps) { if (p.flags & WF.OUT || p.id !== s.from && teams && p.team === s.team) continue; const d = damageAt(S, h, p, a); if (!d.dmg) continue; if (p.id !== s.from) hits++; p.hp -= d.dmg; push(p, d.px, d.py, d.pz); if (p.hp <= 0) { p.flags |= WF.OUT; p.back = t + 3; outs++; } }
    }
  }
  return { outs, worst, mates, taken: got, text: `outs ${outs}, shots ${fired}, hits ${hits}, crates ${got}, longest stand ${worst.toFixed(1)} s, think avg ${(wall / (seconds / dt * n)).toFixed(3)} ms, worst ${slow.toFixed(1)} ms` };
}

test('walls, barriers, steps and roofs', () => {
  const wall = (z, h, o = {}) => ({ x: -175, z, hx: 6, hz: 0.05, rot: 0, y0: FY - 0.5, y1: FY + h, ...o }), run = (a, inp, dt, s, v) => { const w = newWalker({ x: -175, y: FY, z: 130 }); if (v) push(w, ...v); for (let t = 0; t < s; t += dt) stepWalker(w, { yaw: 0, mz: 1, ...inp }, dt, a); return w; };
  for (const dt of [1 / 60, 0.1, 0.3]) {
    assert.ok(run(flatArena([wall(125, 3)]), { sprint: true, jump: true }, dt, 3).z > 125.4, 'through a thin wall'); assert.ok(run(flatArena([wall(128, 3)]), {}, dt, 1, [0, 3, -45]).z > 128.4, 'knocked through a wall');
    assert.ok(run(flatArena([wall(125, 1.2, { hz: 0.25 })]), {}, dt, 3).z > 125.4, 'walked over a barrier'); assert.ok(run(flatArena([wall(125, 1.2, { hz: 0.25 })]), { sprint: true, jump: true }, dt, 3).z < 124, 'cannot jump a 1.2 m barrier');
    assert.ok(run(flatArena([wall(125, 0.4, { hz: 1 })]), {}, dt, 3).z < 122, 'stopped by a step'); assert.ok(run(flatArena([wall(125, 2.2, { hz: 0.25 })]), { sprint: true, jump: true }, dt, 3).z > 125.4, 'jumped a 2.2 m wall');
  }
  const top = run(flatArena([wall(125, 1.2, { hz: 3 })]), { sprint: true, jump: true }, 1 / 60, 0.9); assert.ok(top.y > FY + 1.1, 'stands on a box');
  const low = flatArena([{ ...wall(130, 3), hx: 3, hz: 3, y0: FY + 2.1 }]), w = newWalker({ x: -175, y: FY, z: 130 }); let hi = 0; for (let k = 0; k < 60; k++) { stepWalker(w, { yaw: 0, jump: true }, 1 / 60, low); hi = Math.max(hi, w.y); } assert.ok(hi < FY + 0.36, 'head through the roof');
  const s = newWalker({ x: -175, y: FY, z: 130 }); for (let k = 0; k < 60; k++) stepWalker(s, { yaw: 0, mz: 1, sprint: true }, 1 / 60, flatArena([])); assert.ok(Math.abs(Math.hypot(s.vx, s.vz) - BODY.sprint) < 0.05 && s.flags & WF.SPRINT);
});
test('shots meet people: never skipped, heads, teams, splash behind a wall', () => {
  const a = flatArena([]), p = { id: 2, x: -175, y: FY, z: 110, team: -1, flags: 0 }, fly = (dt, w, o = {}, list = [p], arena = a) => { const sp = WEAPONS[w]; const q = { w, x: -175, y: FY + 1.1, z: 130, vx: 0, vy: 0, vz: -sp.speed, age: 0, from: 1, team: -1, ...o }; let e; while (!(e = stepShot(q, dt, arena, list))); return e; };
  for (const dt of [1 / 144, 1 / 60, 0.1, 1]) { assert.equal(fly(dt, 1).target, 2); assert.equal(fly(dt, 1, { y: FY + 1.75 }).head, true); assert.equal(fly(dt, 1, { team: 1 }, [{ ...p, team: 1 }]).target, -1); assert.equal(fly(dt, 1, {}, [{ ...p, flags: WF.OUT }]).target, -1); assert.equal(fly(dt, 1, { from: 2 }).target, -1); assert.equal(fly(dt, 1, {}, [p, { ...p, id: 3, z: 118 }]).target, 3); }
  assert.equal(fly(1 / 60, 1, {}, [{ ...p, z: 129.7 }]).target, 2, 'point blank');
  const thin = flatArena([{ x: -175, z: 112, hx: 4, hz: 0.05, rot: 0, y0: FY - 1, y1: FY + 3 }]); assert.equal(fly(1, 1, {}, [p], thin).target, -1);
  const T = WEAPONS[2], hit = { x: -175, y: FY + 1, z: 112.05, nx: 0, ny: 0, nz: 1, target: -1 }, back = { ...p, z: 111 }, front = { ...p, z: 113.5 };
  assert.equal(damageAt(T, hit, back, thin).dmg, 0); assert.ok(damageAt(T, hit, front, thin).dmg > 10); assert.ok(damageAt(T, hit, front, thin).pz > 0); assert.ok(damageAt(T, hit, back).dmg > 10);
  assert.equal(damageAt(WEAPONS[1], { target: 2, head: true, x: -175, y: FY + 1.6, z: 110.4 }, p).dmg, 88); assert.deepEqual(aimDirs(3, 1, 0.2, 42), aimDirs(3, 1, 0.2, 42)); assert.equal(aimDirs(3, 1, 0.2, 42).length, 7);
  const d = aimDirs(1, 0.7, 0.3, 1)[0]; assert.ok(Math.abs(d.x + Math.sin(0.7) * Math.cos(0.3)) < 0.01 && Math.abs(d.y - Math.sin(0.3)) < 0.01);
});
