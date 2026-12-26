// The slide of the war mode: how far, how often, on every map, and the low body while it lasts. Run: node --test test/battle-slide.test.mjs
// SLIDES=3000 tries more of them on every map, SEED=5 others.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_IDS, getArena } from '../shared/battle/arenas.js';
import { BODY, SLIDE, WEAPONS, WF, shotSpec, tallOf } from '../shared/battle/config.js';
import { floorY, newWalker, stepWalker, push, muzzle, stepShot, standAt, isFree, canSlide, endSlide, rng } from '../shared/battle/sim.js';

const MANY = +process.env.SLIDES || 75, DTS = [1 / 60, 1 / 30, 0.05, 0.1], near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a.toFixed(3)} against ${b.toFixed(3)}`);
const land = (y = () => 0, walls = [], wet = () => false, r = 900) => ({ id: 't', x: 0, z: 0, r, walls, own: true, ground: (x, z) => ({ y: y(x, z), surface: wet(x, z) ? 'water' : 'grass' }) });
const box = (x, z, hx, hz, y1, y0 = -1) => ({ x, z, hx, hz, rot: 0, y0, y1 }), FLAT = land(), GO = { mz: 1, sprint: true, yaw: 0 };
// Somebody at full sprint along -z
const runner = (z = 0, y = 0, v = BODY.sprint) => Object.assign(newWalker({ x: 0, y, z }), { vz: -v });
// One press; seen(w, t) after every step; stops when the slide is over. -> metres, seconds
function slide(w, a, dt = 1 / 60, inp = GO, seen = null) {
  let d = 0, t = 0; do { const x = w.x, z = w.z; stepWalker(w, { ...inp, slide: true }, dt, a); d += Math.hypot(w.x - x, w.z - z); t += dt; seen?.(w, t); } while (w.slide > 0 && t < 5); return { d, t };
}
const inBox = (a, x, y, z) => a.walls.some(b => { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z; return Math.abs(c * dx - s * dz) < b.hx - 0.01 && Math.abs(s * dx + c * dz) < b.hz - 0.01 && y > b.y0 + 0.01 && y < b.y1 - 0.01; });
// What is wrong with somebody here? Written apart from sim.js on purpose.
function trouble(a, w) {
  if (![w.x, w.y, w.z, w.vx, w.vy, w.vz, w.slide, w.slideRest, w.slideOwe].every(Number.isFinite)) return 'not a number';
  if (Math.hypot(w.x - a.x, w.z - a.z) > a.r - BODY.radius + 0.01) return 'outside';
  const g = floorY(a, w.x, w.z); let under = g; if (w.y < g - 0.01) return 'below ground ' + (g - w.y).toFixed(2);
  for (const b of a.walls) {
    if (b.y0 >= w.y + BODY.height) continue; const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = w.x - b.x, dz = w.z - b.z, u = Math.max(0, Math.abs(c * dx - s * dz) - b.hx), q = Math.max(0, Math.abs(s * dx + c * dz) - b.hz), d = Math.hypot(u, q);
    if (b.y1 > w.y + BODY.step + 0.01 && d < BODY.radius - 0.02) return 'body in a solid'; if (b.y1 > w.y + 0.02 && b.y1 <= w.y + BODY.step && !d) return 'middle in a solid'; if (d < 0.31 && b.y1 <= w.y + 0.01) under = Math.max(under, b.y1);
  }
  if (w.slide > 0 && w.y - under > 0.02) return 'floats ' + (w.y - under).toFixed(2); return null;
}

test('on the flat: a burst at once, a steady loss, a clean end, never further than sprinting', () => {
  let first = 0, last = Infinity; const w = runner(), r = slide(w, FLAT, 1 / 60, GO, (w, t) => { const v = -w.vz; if (!first) first = v; assert.ok(v < last, 'gets faster'); if (last < Infinity) near((last - v) * 60, SLIDE.drag, 0.01, 'the loss is even'); last = v; });
  assert.ok(first > BODY.sprint + 2, 'no burst'); assert.ok(r.d > 8 && r.d < BODY.sprint * r.t, `${r.d} m in ${r.t} s`); assert.ok(r.t > 0.9 && r.t < 1.3); assert.equal(w.flags & WF.SLIDE, 0);
  for (let k = 0; k < 9; k++) stepWalker(w, GO, 1 / 60, FLAT); near(-w.vz, BODY.sprint, 0.01, 'back at full pace');
});
test('one press is one slide; from standing, in the air, too early or backwards there is none', () => {
  const w = runner(); let n = 0, was = false; for (let k = 0; k < 600; k++) { stepWalker(w, { ...GO, slide: true }, 1 / 60, FLAT); if (w.slide > 0 && !was) n++; was = w.slide > 0; } assert.equal(n, 1, 'a held button slides again');
  assert.equal(canSlide(newWalker()), false); const back = Object.assign(newWalker(), { vz: 6 }); stepWalker(back, { mz: -1, yaw: 0, slide: true }, 1 / 60, FLAT); assert.equal(back.slide, 0);
  const rest = runner(); slide(rest, FLAT); stepWalker(rest, GO, 1 / 60, FLAT); stepWalker(rest, { ...GO, slide: true }, 1 / 60, FLAT); assert.equal(rest.slide, 0, 'no rest');
  const air = runner(); let on = -1; for (let k = 0; k < 80; k++) { stepWalker(air, { ...GO, jump: k === 0, slide: k >= 30 && k < 33 }, 1 / 60, FLAT); if (!air.ground) assert.equal(air.slide, 0); else if (on < 0) on = air.slide; } assert.ok(on >= 0); assert.ok(air.slide > 0, 'a press shortly before landing is lost');
  const turned = runner(); let bad = 0; for (let k = 0; k < 30; k++) { stepWalker(turned, { ...GO, yaw: Math.PI, slide: k === 0 }, 1 / 60, FLAT); if (turned.slide > 0 && turned.vz < 0) bad++; } assert.equal(bad, 0, 'slides away from the stick'); assert.ok(turned.slide > 0, 'waits for the turn');
});
test('no trick makes anybody faster than sprinting', () => {
  const go = (dt, f) => { const w = runner(); for (let k = 0; k * dt < 40; k++) stepWalker(w, { ...GO, ...f(w, k * dt) }, dt, FLAT); return -w.z; }, press = w => canSlide(w) && !w.slideHeld, tricks = { chained: w => ({ slide: press(w) }), 'jump and slide held': w => ({ slide: !w.slideHeld, jump: true }), weaving: (w, t) => ({ slide: press(w), yaw: Math.sin(t * 5) * 0.4 }) };
  for (const s of [0, 0.05, 0.1, 0.2, 0.3, 0.45, 0.6, 0.8, 1]) { tricks[`jump after ${s}`] = w => ({ slide: press(w), jump: w.slide > s }); tricks[`jump after ${s}, then hops`] = w => ({ slide: press(w), jump: w.slide > s || (!w.slide && w.slideRest > 0) }); }
  for (const dt of [1 / 60, 0.05]) { const plain = go(dt, () => ({})); for (const k in tricks) assert.ok(go(dt, tricks[k]) < plain * 1.004, `${k}: ${(go(dt, tricks[k]) / plain).toFixed(3)} of a sprint`); }
  // a row of low platforms, off each edge in a slide
  const row = land(() => 0, Array.from({ length: 40 }, (_, k) => box(0, -10 - k * 9, 5, 2.2, 0.4))), far = f => { const w = runner(); for (let k = 0; k < 1800; k++) stepWalker(w, { ...GO, ...f(w) }, 1 / 60, row); return -w.z; };
  assert.ok(far(w => ({ slide: press(w) })) < far(() => ({})) * 1.004, 'kerbs'); assert.ok(far(w => ({ slide: press(w), jump: w.slide > 0.3 })) < far(() => ({})) * 1.01, 'kerbs with jumps');
});
test('the same slide at every frame rate', () => {
  const HILLS = { flat: FLAT, down: land((x, z) => z * 0.35), up: land((x, z) => -z * 0.35), waves: land((x, z) => Math.sin(z * 0.5) * 0.5), stairs: land(() => 0, Array.from({ length: 24 }, (_, k) => box(0, -2 - k * 0.4 + 0.2 - 50, 4, 50, 0)).map((b, k) => ({ ...b, z: -2 - k * 0.4 - 0.2, hz: 0.2, y1: 4.8 - k * 0.2 })).concat(box(0, 10, 4, 12, 5))) };
  for (const k in HILLS) for (const kind of ['full', 'jump', 'bend']) {
    const ends = DTS.map(dt => { const w = runner(0, k === 'stairs' ? 5 : 0); for (let i = 0, n = Math.round(1.8 / dt); i < n; i++) stepWalker(w, { ...GO, yaw: kind === 'bend' ? 0.8 : 0, slide: i === 0, jump: kind === 'jump' && Math.abs((i) * dt - 0.4) < 1e-6 }, dt, HILLS[k]); return w; });
    const off = kind === 'jump' && k !== 'flat' ? 0.4 : kind === 'jump' ? 0.12 : k === 'flat' ? 0.06 : 0.2; for (const e of ends) assert.ok(Math.hypot(e.x - ends[0].x, e.z - ends[0].z) < off || (kind === 'jump' && e === ends[1]), `${k} ${kind}: ${Math.hypot(e.x - ends[0].x, e.z - ends[0].z).toFixed(3)} m apart`);
  }
});
test('hills: longer down, shorter up; the cap holds', () => {
  const on = s => slide(runner(), land((x, z) => z * s)), flat = on(0); let d = flat.d; for (const s of [0.15, 0.3, 0.5]) { const r = on(s); assert.ok(r.d > d, 'downhill ' + s); d = r.d; } d = flat.d; for (const s of [-0.15, -0.3, -0.6, -1]) { const r = on(s); assert.ok(r.d < d && r.d > 1, `uphill ${s}: ${r.d}`); d = r.d; }
  for (const s of [0.6, 0.9, 1.1]) { const r = on(s); assert.ok(r.d < 21.5 && r.t <= SLIDE.max + 0.02, `${r.d} m`); }
  const steep = runner(); slide(steep, land((x, z) => z * 1.6)); assert.equal(steep.slide, 0);
  const crest = runner(); let v = 0; slide(crest, land((x, z) => (z > -4 ? -z * 0.3 : 1.2 + (z + 4) * 0.3)), 0.1, GO, w => { v = Math.max(v, Math.hypot(w.vx, w.vz)); assert.equal(w.ground, true); }); assert.ok(v <= SLIDE.speed);
});
test('stairs: down on every step without a hop, up at a price', () => {
  const steps = Array.from({ length: 20 }, (_, k) => box(0, -3 - k * 0.35, 4, 0.175, 4 - (k + 1) * 0.2)), down = land(() => 0, [box(0, 5, 4, 7.825, 4), ...steps]);
  for (const dt of DTS) { const w = runner(0, 4); const r = slide(w, down, dt, GO, w => { assert.equal(w.ground, true, 'hops'); assert.equal(trouble(down, w), null); }); assert.ok(r.d > 9.5, `${r.d} m`); assert.ok(w.y < 0.4, 'at the bottom'); }
  const up = land(() => 0, Array.from({ length: 20 }, (_, k) => box(0, -3 - k * 0.35, 4, 0.175, (k + 1) * 0.2)).concat(box(0, -16, 4, 6.175, 4))), flat = slide(runner(), FLAT); let last = Infinity;
  for (const dt of DTS) { const w = runner(), r = slide(w, up, dt, GO, w => { assert.ok(Math.hypot(w.vx, w.vz) <= last + 1e-9 || last === Infinity); assert.equal(trouble(up, w), null); }); assert.ok(r.d < flat.d * 0.75 && r.d > 3.5 && w.y > 0.3, `${r.d} m, ${w.y} up`); }
  const kerb = slide(runner(), land(() => 0, [box(0, -10, 5, 7, 0.2)])); assert.ok(kerb.d < flat.d - 0.8 && kerb.d > 5, `kerb ${kerb.d}`);
});
test('over an edge: keeps its way, falls like anybody, is no longer low; a wall ends it', () => {
  const roof = land(() => 0, [box(0, 5, 5, 8, 3)]), w = runner(0, 3); let off = null; for (let k = 0; k < 90; k++) { stepWalker(w, { ...GO, slide: k === 0 }, 1 / 60, roof); assert.equal(trouble(roof, w), null); if (!w.ground) { off ??= -w.vz; assert.equal(w.flags & WF.SLIDE, 0); } } assert.ok(off > 9 && off <= SLIDE.leap, `leaves at ${off}`); assert.equal(w.y, 0); assert.ok(w.ground);
  const wall = land(() => 0, [box(0, -5, 5, 0.3, 3)]); for (const dt of DTS) { const w = runner(), r = slide(w, wall, dt); assert.ok(w.z > -4.7 + BODY.radius - 0.01); assert.ok(r.t < 0.65, `slides ${r.t} s against a wall`); }
  const low = land(() => 0, [box(0, -5, 5, 1, 3, 1.3)]), t = runner(); slide(t, low); assert.ok(t.z > -4 + BODY.radius - 0.01, 'under something too low to stand up'); assert.ok(isFree(low, t.x, t.y, t.z));
  const rim = land(() => 0, [], () => false, 8), e = Object.assign(runner(), { x: 4 }); slide(e, rim, 0.1, GO, w => assert.equal(trouble(rim, w), null));
});
test('water brakes at once and starts none', () => {
  const sea = land(() => 0, [], (x, z) => z < -3), w = runner(), r = slide(w, sea); assert.ok(-w.z > 3 && -w.z < 6.2, `${-w.z} m`); assert.ok(r.t < 0.7);
  const s = runner(-10); s.wet = true; assert.equal(canSlide(s), false); for (let k = 0; k < 20; k++) { stepWalker(s, { ...GO, slide: k % 3 === 0 }, 1 / 60, sea); assert.equal(s.slide, 0); }
});
test('a hit in a slide: a small one goes on, a big one throws as far as on foot; no ride on a knock', () => {
  const s = runner(); stepWalker(s, { ...GO, slide: true }, 1 / 60, FLAT); push(s, 0.8, 0.16, 0); stepWalker(s, GO, 1 / 60, FLAT); assert.ok(s.slide > 0 && s.ground);
  const b = runner(); stepWalker(b, { ...GO, slide: true }, 1 / 60, FLAT); push(b, 14, 2.8, 0); assert.equal(b.slide, 0); near(b.vx, 14, 0.01, 'the knock'); stepWalker(b, GO, 1 / 60, FLAT); assert.equal(b.ground, false); assert.ok(b.vx > 13);
  const k = runner(0, 0, 25), r = slide(k, FLAT); assert.ok(r.d < 21.5, `rides a knock for ${r.d} m`); const e = runner(); stepWalker(e, { ...GO, slide: true }, 1 / 60, FLAT); endSlide(e); assert.equal(canSlide(e), false);
});
for (const id of ARENA_IDS) test(`${id}: slides from anywhere to anywhere`, () => {
  const a = getArena(id), r = rng(id.length * 131 + 7 + (+process.env.SEED || 0) * 977), at = []; let n = 0, slides = 0, best = 0, wet = 0, steps = 0, buried = 0;
  while (at.length < MANY) { const an = r() * 6.283, q = Math.sqrt(r()) * a.r, x = a.x + Math.cos(an) * q, z = a.z + Math.sin(an) * q, g = floorY(a, x, z), y = standAt(a, x, z, r() < 0.5 ? g : g + r() * 9); if (y !== null) at.push([x, y, z]); assert.ok(++n < MANY * 80); }
  at.forEach(([x, y, z], i) => {
    const w = newWalker({ x, y, z }), dt = DTS[i % 4], yaw = r() * 6.283, turn = (r() - 0.5) * (r() < 0.3 ? 3 : 0), v = r() < 0.8 ? BODY.sprint : 4, hit = r() < 0.12 ? r() : 9, hop = r() < 0.15 ? r() * 0.8 : 9; w.vx = -Math.sin(yaw) * v; w.vz = -Math.cos(yaw) * v; let d = 0, slid = false;
    for (let t = 0, hurt = false; t < 2.2; t += dt) {
      const ox = w.x, oy = w.y, oz = w.z, was = w.wet, low = w.slide > 0; stepWalker(w, { mz: 1, mx: turn / 3, sprint: true, yaw: yaw + turn * t, slide: t < 0.2, jump: t > hop && t < hop + 0.12 }, dt, a);
      const bad = trouble(a, w), where = `${id} from ${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)} yaw ${yaw.toFixed(3)} dt ${dt.toFixed(3)} at ${t.toFixed(2)} s`; assert.equal(bad, null, `${bad}: ${where}`); if (was && !low) assert.ok(!(w.slide > 0), 'starts in water ' + where);
      for (let u = 0.25; u < 1; u += 0.25) assert.ok(!inBox(a, ox + (w.x - ox) * u, Math.max(oy, w.y) + 1, oz + (w.z - oz) * u), 'through a wall ' + where);
      if (w.slide > 0) { slid = true; d += Math.hypot(w.x - ox, w.z - oz); assert.equal(w.flags & (WF.SLIDE | WF.AIR | WF.AIM), WF.SLIDE); const m = muzzle(w); steps++; if (m.y < floorY(a, m.x, m.z) + 0.03) buried++; assert.ok(!inBox(a, m.x, m.y, m.z), 'muzzle in a solid ' + where); if (w.wet) wet++; }
      if (t > hit && !hurt) { hurt = true; push(w, (r() - 0.5) * 28, r() * 6, (r() - 0.5) * 28); }
    }
    if (slid) slides++; best = Math.max(best, d); assert.ok(d < 21.5, `${d} m`);
    if (i % 13 === 0) { let far = 0; for (let k = 0; k < 12 && far < 0.8; k++) { const q = { ...w }; for (let j = 0; j < 30; j++) { stepWalker(q, { mz: 1, yaw: k * Math.PI / 6, jump: j > 4 }, 0.05, a); far = Math.max(far, Math.hypot(q.x - w.x, q.z - w.z)); } } assert.ok(far > 0.8, `trapped at ${w.x.toFixed(1)},${w.z.toFixed(1)}`); }
  });
  assert.ok(slides > MANY * 0.6, `only ${slides} slides`); assert.ok(buried <= steps * 0.01, `muzzle in the ground ${buried} times of ${steps}`); /* beside a cliff also a standing one is */ console.log(id, slides, 'slides, best', best.toFixed(1), 'm', buried ? `muzzle in a cliff ${buried} of ${steps}` : '', wet ? `${wet} steps in water` : '');
});
test('the low body: shots over it miss, low ones hit, the head is where it is drawn', () => {
  const guns = WEAPONS.filter(g => g.instant), t = { id: 2, team: -1, x: 0, y: 0, z: -8, flags: WF.SLIDE }, fire = (y, flags, w = guns[0].id) => { const sp = shotSpec(w), s = { w, x: 0, y, z: 0, vx: 0, vy: 0, vz: -sp.speed, age: 0, from: 1 }; return stepShot(s, 0.05, FLAT, [{ ...t, flags }]); };
  assert.equal(tallOf(WF.SLIDE), SLIDE.height); assert.equal(tallOf(0), BODY.height);
  for (const g of guns) { assert.ok(!(fire(SLIDE.height + 0.1, WF.SLIDE, g.id)?.target >= 0), g.key + ' hits above it'); assert.equal(fire(SLIDE.height + 0.1, 0, g.id).target, 2); const h = fire(SLIDE.head + 0.1, WF.SLIDE, g.id), b = fire(SLIDE.head - 0.1, WF.SLIDE, g.id); assert.ok(h.target === 2 && h.head, g.key + ' head'); assert.ok(b.target === 2 && !b.head, g.key + ' body'); assert.equal(fire(SLIDE.head + 0.1, 0, g.id).head, false); }
  const w = runner(); stepWalker(w, { ...GO, slide: true }, 1 / 60, FLAT); near(muzzle(w).y, SLIDE.muzzle, 1e-9, 'muzzle'); assert.ok(SLIDE.muzzle < SLIDE.height && SLIDE.eye < SLIDE.height);
});
