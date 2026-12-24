// War mode physics, arenas and bots. Run: node --test test/battle-sim.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_IDS, getArena } from '../shared/battle/arenas.js';
import { RULES, BODY, WEAPONS, BALLOON, CRATES, WF, SLOWED, shotSpec } from '../shared/battle/config.js';
import { newWalker, stepWalker, push, knock, rayHit, aimDirs, muzzle, stepShot, damageAt, standAt, isFree, sees, rng } from '../shared/battle/sim.js';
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
    const r = rng(9), KINDS = [...WEAPONS.map(w => w.id), BALLOON.id];
    for (let n = 0; n < 500; n++) {
      const s = a.spawns[n % a.spawns.length], w = newWalker(s); w.yaw = r() * 6.28; w.pitch = r() * 0.5 - 0.2; const m = muzzle(w), weapon = KINDS[n % KINDS.length], sp = shotSpec(weapon), d = aimDirs(weapon, w.yaw, w.pitch, n)[0], ends = [];
      for (const dt of [1 / 60, 0.1, 5]) { const q = { w: weapon, ...m, vx: d.x * sp.speed, vy: d.y * sp.speed, vz: d.z * sp.speed, age: 0, from: 1 }; let e = null, px = q.x, py = q.y, pz = q.z, bn = 0; for (let k = 0; k < 2000 && !e; k++) { e = stepShot(q, dt, a, []); const x = e ? e.x : q.x, y = e ? e.y : q.y, z = e ? e.z : q.z; if (q.bounced > bn) bn = q.bounced; else if (dt < 0.02) for (let u = 0.1; u < 1; u += 0.1) assert.ok(!inBox(a, px + (x - px) * u, py + (y - py) * u, pz + (z - pz) * u), 'flew through a solid'); px = x; py = y; pz = z; } assert.ok(e, 'never ends'); ends.push(e); }
      assert.ok(Math.hypot(ends[0].x - ends[2].x, ends[0].y - ends[2].y, ends[0].z - ends[2].z) < 0.25 && Math.hypot(ends[0].x - ends[1].x, ends[0].z - ends[1].z) < 0.25, 'the time step changes where a shot ends');
    }
  });
  test(`${id}: the new weapons fly the same way at every frame rate`, () => {
    const r = rng(id.length + 31); let jumps = 0;
    for (const weapon of [5, 6, 7, 8, 9]) for (let n = 0; n < 210; n++) {
      const w = newWalker(a.spawns[n % a.spawns.length]); w.yaw = r() * 6.28; w.pitch = r() * 0.9 - 0.4; const m = muzzle(w), sp = shotSpec(weapon), d = aimDirs(weapon, w.yaw, w.pitch, n)[0], list = Array.from({ length: 5 }, (_, k) => ({ id: k + 2, team: -1, flags: 0, ...a.spawns[Math.floor(r() * a.spawns.length)] })); let one = null;
      for (const dt of [1 / 144, 1 / 60, 0.1, 'mixed']) for (const who of [n % 2 ? list : []]) {
        const q = { w: weapon, ...m, vx: d.x * sp.speed, vy: d.y * sp.speed, vz: d.z * sp.speed, age: 0, from: 1 }; let e = null; for (let k = 0; k < 2000 && !e; k++) e = stepShot(q, dt === 'mixed' ? 1 / 144 + r() * 0.093 : dt, a, who); assert.ok(e, 'never ends'); assert.ok(q.age <= sp.life + 1e-6);
        const f = { ...e, age: q.age, bounced: q.bounced }; one ||= {}; const o = one[who.length] ||= f; if (o !== f) { const off = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); assert.ok(off < 0.001 && o.target === f.target && o.bounced === f.bounced && Math.abs(o.age - f.age) < 1e-4, `${sp.key} dt ${dt}: ${off.toFixed(3)} m apart, targets ${o.target} ${f.target}, bounces ${o.bounced} ${f.bounced}`); }
        jumps += q.bounced; if (!sp.bounce) assert.equal(q.bounced, 0); else assert.ok(q.bounced <= sp.bounce);
      }
    }
    assert.ok(jumps > 200, 'nothing bounced ' + jumps);
  });
  test(`${id}: a match of bots has outs and nobody stuck`, () => {
    const r = match(a, 6, 150, 0.6, id === 'oldtown' || id === 'forest'); console.log(id, r.text);
    assert.ok(r.outs >= 5, `only ${r.outs} outs`); assert.ok(r.worst < 12, `a bot stood within 1 m for ${r.worst} s while wanting to move`); assert.equal(r.mates, 0, 'shot at team mates'); assert.ok(r.taken > 4);
  });
}
// A small match with the rules that matter here
function match(a, n, seconds, skill, teams) {
  const taken = new Map(), r = rng(3), crateArms = {}, fill = c => { const l = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(w => !Object.values(crateArms).includes(w)); crateArms[c.id] = l[Math.floor(r() * l.length)]; }; for (const c of a.crates) if (c.weapon) fill(c); const ps = Array.from({ length: n }, (_, i) => ({ ...newWalker(a.spawns[i * 2 % a.spawns.length]), id: i + 1, team: teams ? i % 2 : -1, hp: 100, item: 0, balloons: 0, back: 0, next: 0, arms: { 0: { clip: WEAPONS[0].clip, spare: Infinity, reload: 0 } }, bot: createBot(i + 1, a, skill, 5), ax: 0, az: 0, at: 0, asked: 0 })), shots = [];
  let outs = 0, worst = 0, fired = 0, hits = 0, mates = 0, got = 0, slow = 0, wall = 0; const dt = 0.05;
  for (let t = 0; t < seconds; t += dt) {
    const crates = a.crates.filter(c => !(taken.get(c.id) > t)).map(c => c.id);
    for (const p of ps) {
      if (p.flags & WF.OUT) { if (t < p.back) continue; const s = a.spawns[Math.floor(r() * a.spawns.length)]; Object.assign(p, newWalker(s), { hp: 100, item: 0, balloons: 0, arms: { 0: { clip: WEAPONS[0].clip, spare: Infinity, reload: 0 } }, at: t, ax: s.x, az: s.z, asked: 0 }); }
      p.crates = crates; p.crateArms = crateArms; const t0 = performance.now(), o = p.bot.think(p, ps, dt, t * 1000); slow = Math.max(slow, performance.now() - t0); wall += performance.now() - t0;
      if (Math.hypot(p.x - p.ax, p.z - p.az) > 1) { p.ax = p.x; p.az = p.z; p.asked = 0; } else if (Math.hypot(o.input.mx, o.input.mz) > 0.2) { p.asked += dt; if (p.asked > worst) worst = p.asked; }
      stepWalker(p, o.input, dt, a); const bad = trouble(a, p); assert.equal(bad, null);
      for (const w in p.arms) { const m = p.arms[w]; if (m.reload && t >= m.reload) { const k = Math.min(WEAPONS[w].clip - m.clip, m.spare); m.clip += k; m.spare -= k; m.reload = 0; } }
      if (p.arms[o.wantWeapon]) p.item = o.wantWeapon; const m = p.arms[p.item], W = WEAPONS[p.item]; if ((o.reload || !m.clip) && !m.reload && m.spare > 0) m.reload = t + W.reload / 1000;
      const shoot = w => { const S = shotSpec(w), z = muzzle(p); for (const d of aimDirs(w, p.yaw, p.pitch, fired++)) shots.push({ w, ...z, vx: d.x * S.speed, vy: d.y * S.speed, vz: d.z * S.speed, age: 0, from: p.id, team: p.team }); };
      if (o.fire && m.clip && !m.reload && t >= p.next) { m.clip--; p.next = t + 1 / W.rate; shoot(p.item); if (teams) for (const q of ps) if (q !== p && q.team === p.team && !(q.flags & WF.OUT)) { const d = Math.hypot(q.x - p.x, q.z - p.z), e = Math.atan2(-(q.x - p.x), -(q.z - p.z)) - p.yaw; const foe = ps.filter(f => f.team !== p.team && !(f.flags & WF.OUT)).map(f => ({ d: Math.hypot(f.x - p.x, f.z - p.z), e: Math.atan2(-(f.x - p.x), -(f.z - p.z)) - p.yaw })).filter(f => Math.abs(Math.sin(f.e)) < 0.15 && Math.cos(f.e) > 0); if (d > 1.5 && Math.cos(e) > 0 && Math.abs(Math.sin(e)) < 0.02 && foe.length && foe.every(f => f.d > d + 1) && sees(a, p.x, p.y + 1.4, p.z, q.x, q.y + 1.2, q.z)) mates++; } }
      if (o.balloon && p.balloons) { p.balloons--; shoot(BALLOON.id); }
      for (const c of a.crates) if (!(taken.get(c.id) > t) && Math.hypot(c.x - p.x, c.z - p.z) < 1.4 && Math.abs(c.y - p.y) < 2) { if (c.kind === 'weapon') { const g = crateArms[c.id]; p.arms[g] = { clip: WEAPONS[g].clip, spare: WEAPONS[g].clip * 3, reload: 0 }; fill(c); } else if (c.kind === 'health') { if (p.hp >= 100) continue; p.hp = Math.min(100, p.hp + 50); } else if (p.balloons < 2) p.balloons = 2; else continue; got++; taken.set(c.id, t + CRATES[c.kind].everyMs / 1000); }
    }
    for (let k = shots.length - 1; k >= 0; k--) {
      const h = stepShot(shots[k], dt, a, ps); if (!h) continue; const s = shots.splice(k, 1)[0], S = shotSpec(s.w);
      for (const p of ps) { if (p.flags & WF.OUT || p.id !== s.from && teams && p.team === s.team) continue; const d = damageAt(S, h, p, a); if (!d.dmg) continue; if (p.id !== s.from) hits++; p.hp -= d.dmg; knock(p, d, S); if (p.hp <= 0) { p.flags |= WF.OUT; p.back = t + 3; outs++; } }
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
  assert.equal(damageAt(WEAPONS[1], { target: 2, head: true, x: -175, y: FY + 1.6, z: 110.4 }, p).dmg, Math.round(WEAPONS[1].dmg * WEAPONS[1].head)); assert.deepEqual(aimDirs(3, 1, 0.2, 42), aimDirs(3, 1, 0.2, 42)); assert.equal(aimDirs(3, 1, 0.2, 42).length, 7);
  const d = aimDirs(1, 0.7, 0.3, 1)[0]; assert.ok(Math.abs(d.x + Math.sin(0.7) * Math.cos(0.3)) < 0.01 && Math.abs(d.y - Math.sin(0.3)) < 0.01);
});
test('bounce: like light off a wall, slower each time, its place is told, then it ends', () => {
  const wall = z => ({ x: -175, z, hx: 20, hz: 0.2, rot: 0, y0: FY - 1, y1: FY + 60 }), B = WEAPONS[7], a = flatArena([wall(120)]), k = Math.SQRT1_2 * B.speed, q = { w: 7, x: -175, y: FY + 3, z: 124, vx: k, vy: 0, vz: -k, age: 0, from: 1 };
  while (!q.bounced) assert.equal(stepShot(q, 1 / 60, a, []), null); assert.ok(Math.abs(q.bz - 120.2) < 1e-6 && q.bnz > 0.99 && Math.abs(q.bx - (-175 + 3.8)) < 0.01, 'where it touched'); assert.ok(q.vz > 0 && q.vx > 0 && Math.abs(q.vz - k * B.keep) < 0.2); assert.ok(q.z > 120.2);
  const box = flatArena([wall(120), wall(123)]), p = { w: 7, x: -175, y: FY + 30, z: 121.5, vx: 0, vy: 0, vz: -B.speed, age: 0, from: 1 }; let e; while (!(e = stepShot(p, 0.1, box, []))); assert.equal(p.bounced, B.bounce); assert.equal(e.target, -1); assert.ok(!e.faded && !inBox(box, e.x, e.y, e.z)); assert.ok(Math.abs(Math.hypot(p.vx, p.vz) - B.speed * B.keep ** B.bounce) < 0.5);
  const man = { id: 2, x: -175, y: FY, z: 128, team: -1, flags: 0 }, back = { w: 7, x: -175, y: FY + 1.4, z: 126, vx: 0, vy: 0, vz: -B.speed, age: 0, from: 1 }; while (!(e = stepShot(back, 1 / 30, a, [man]))); assert.equal(e.target, 2, 'off the wall and into somebody'); assert.equal(back.bounced, 1); assert.ok(damageAt(B, e, man, a).pz > 0, 'knocked the way it flew');
});
test('turn: the slipper flies out, comes back and hits on both ways', () => {
  const W = WEAPONS[8], a = flatArena([]), Y = FY + 25, mk = () => ({ w: 8, x: -175, y: Y, z: 140, vx: 0, vy: 0, vz: -W.speed, age: 0, from: 1 }), q = mk(); let far = 0, e; while (!(e = stepShot(q, 1 / 60, a, []))) far = Math.max(far, 140 - q.z);
  assert.ok(Math.abs(far - W.speed ** 2 / 2 / W.turn) < 0.1, 'as far as ' + far); assert.ok(Math.abs(q.z - 140) < 2, 'home again ' + (140 - q.z)); assert.ok(e.dz > 0.99); assert.ok(Math.abs(q.x + 175) < 1e-6 && Math.abs(q.y - Y) < 1e-6);
  const man = { id: 2, x: -175, y: Y - 1, z: 130, team: -1, flags: 0 }, r = mk(); while (!(e = stepShot(r, 1 / 60, a, [man]))); assert.equal(e.target, 2); assert.ok(e.dz < 0); const s = mk(); for (let k = 0; k < 60; k++) assert.equal(stepShot(s, 1 / 60, a, [{ ...man, z: 100 }]), null); while (!(e = stepShot(s, 1 / 60, a, [man]))); assert.equal(e.target, 2); assert.ok(e.dz > 0, 'on the way back'); assert.ok(damageAt(W, e, man, a).pz > 0);
});
test('fat shots reach a little further, but not through a wall', () => {
  const p = { id: 2, x: -175, y: FY, z: 128, team: -1, flags: 0 }, go = (w, x, walls = []) => { const S = WEAPONS[w], q = { w, x: -175 + x, y: FY + 1.2, z: 132, vx: 0, vy: 0, vz: -S.speed, age: 0, from: 1 }; let e; while (!(e = stepShot(q, 1 / 60, flatArena(walls), [p]))); return e.target; };
  assert.equal(go(9, 0.7), 2); assert.equal(go(9, 0.8), -1); assert.equal(go(5, 0.7), -1); const thin = [{ x: -175, z: 128.5, hx: 3, hz: 0.04, rot: 0, y0: FY - 1, y1: FY + 3 }]; assert.equal(go(9, 0, thin), -1); assert.equal(go(7, 0, thin), -1);
});
test('lift: bubbles raise somebody, hold them, and never send them up to the sky', () => {
  const a = flatArena([]), S = WEAPONS[9], w = newWalker({ x: -175, y: FY, z: 130 }); let top = 0, fast = 0;
  for (let k = 0; k < 600; k++) { if (k % 5 === 0) knock(w, damageAt(S, { x: w.x, y: w.y + 1, z: w.z, target: 2, dx: 0, dy: 0, dz: -1 }, { id: 2, ...w }, a), S); fast = Math.max(fast, w.vy); stepWalker(w, { yaw: 0 }, 1 / 60, a); top = Math.max(top, w.y - FY); }
  assert.ok(fast <= S.lift && top > 0.5 && top < 2.5, `top ${top.toFixed(2)} m, ${fast.toFixed(1)} m/s`); const v = newWalker({ x: -175, y: FY, z: 130 }); for (let k = 0; k < 9; k++) knock(v, { px: 0, py: 99, pz: 0 }, S); assert.equal(v.vy, S.lift); knock(v, { px: 0, py: 3, pz: 1 }, WEAPONS[2]); assert.equal(v.vy, S.lift + 3);
});
test('slow: half the way in the same time; bots know every weapon', () => {
  const a = { ...flatArena([]), crates: [], covers: [], spawns: [] }, go = k => { const w = newWalker({ x: -175, y: FY, z: 130 }); for (let i = 0; i < 60; i++) stepWalker(w, { yaw: 0, mz: k }, 1 / 60, a); return 130 - w.z; }; assert.ok(Math.abs(go(SLOWED) / go(1) - SLOWED) < 0.03);
  for (const W of WEAPONS) { // on open ground each weapon is chosen, fired and hits
    const bot = createBot(1, a, 1, 3), d = { 1: 24, 3: 6, 9: 6 }[W.id] || 11, me = { ...newWalker({ x: -175, y: FY, z: 130 }), id: 1, team: -1, hp: 100, item: W.id, balloons: 0, crates: [], arms: { [W.id]: { clip: 9, spare: 9, reload: 0 } } }, foe = { id: 2, team: -1, x: -175, y: groundAt(-175, 130 - d).y, z: 130 - d, flags: 0, hp: 100 }; let fired = 0, hits = 0, next = 0; const shots = [];
    for (let t = 0; t < 12; t += 1 / 30) { const o = bot.think(me, [foe], 1 / 30, t * 1000); assert.equal(o.wantWeapon, W.id); me.yaw = o.input.yaw; me.pitch = o.input.pitch; if (o.fire && t >= next) { next = t + 1 / W.rate; fired++; for (const v of aimDirs(W.id, me.yaw, me.pitch, fired)) shots.push({ w: W.id, ...muzzle(me), vx: v.x * W.speed, vy: v.y * W.speed, vz: v.z * W.speed, age: 0, from: 1 }); } for (let k = shots.length - 1; k >= 0; k--) { const e = stepShot(shots[k], 1 / 30, a, [foe]); if (e) { shots.splice(k, 1); if (e.target === 2 || damageAt(W, e, foe, a).dmg) hits++; } } }
    assert.ok(fired > 5 && hits > fired * (W.pellets || 1) * 0.4, `${W.key}: ${hits} of ${fired}`);
  }
});
