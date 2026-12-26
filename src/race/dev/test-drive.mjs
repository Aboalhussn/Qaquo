// node src/race/dev/test-drive.mjs   Driving and collision checks without a browser, plus the numbers for tuning.
import { TRACK } from '../../../shared/layout.js';
import { STEP, KART, DRIFT, RESPAWN } from '../sim/config.js';
import { createKart, createRaceState, emptyInput, hit } from '../sim/state.js';
import { createEnv, roadHeading, angleDiff } from '../sim/env.js';
import { stepKart } from '../sim/drive.js';
import { stepCollisions } from '../sim/collide.js';

const env = createEnv({ track: TRACK }), bare = createEnv({ track: TRACK, features: { strips: [], ramps: [] } });
const withWalls = walls => createEnv({ track: TRACK, features: { strips: [], ramps: [] }, walls });
const flat = createEnv({ track: TRACK, features: { strips: [], ramps: [] }, groundAt: (x, z, h) => ({ y: 0, surface: 'road', s: 0, d: 0, i: 0 }) });
let failed = 0;
const check = (name, ok, info = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info !== '' ? '  ' + info : ''}`); };
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);

function place(k, s, d = 0, turn = 0, speed = 0) {
  const p = TRACK.at(s, d);
  Object.assign(k.position, { x: p.x, y: p.y, z: p.z });
  k.hint = p.i; k.s = TRACK.wrap(s); k.d = d; k.heading = k.travel = roadHeading(TRACK, s) + turn; k.speed = speed;
  return k;
}
function make(n = 1, stats) { const st = createRaceState({ seed: 7 }); st.phase = 'racing'; st.clock = 0; st.karts = Array.from({ length: n }, (_, i) => createKart({ id: 'k' + i, kart: 'x', stats })); return st; }
function step(st, e, inputs, collide = true) {
  const ev = [];
  for (const k of st.karts) stepKart(k, inputs[k.id] ?? emptyInput(), STEP, st, e, ev);
  if (collide) stepCollisions(st, STEP, e, ev);
  for (const k of st.karts) { const i = inputs[k.id] ?? emptyInput(); k.prev = { drift: !!i.drift, item: false, reset: !!i.reset, throttle: i.throttle }; }
  st.clock += STEP;
  return ev;
}
const finite = o => Object.values(o).every(v => (typeof v === 'number' ? Number.isFinite(v) : v && typeof v === 'object' ? finite(v) : true));

// Simple driver: aims at a point ahead, eases off when the road is too tight, optionally drifts.
const curveMax = (s, a, b) => { let m = 0; for (let x = a; x <= b; x += 4) { const c = TRACK.curv[TRACK.at(s + x).i]; if (Math.abs(c) > Math.abs(m)) m = c; } return m; };
function driver(k, { drifts = false } = {}) {
  const i = { ...emptyInput(), throttle: 1 }, v = Math.max(8, k.speed), c = curveMax(k.s, v * 0.25, v * 0.9);
  const aim = TRACK.at(k.s + 6 + v * 0.42, Math.max(-5, Math.min(5, c * (drifts ? 90 : 150))));
  const want = Math.atan2(-(aim.x - k.position.x), -(aim.z - k.position.z)), err = angleDiff(k.travel, want);   // + = go right
  i.steer = Math.max(-1, Math.min(1, err * 3.2));
  const now = curveMax(k.s, 0, v * 0.45);
  if (drifts) {
    if (k.drift.on) {
      const need = err * k.drift.side * 3.2;           // rad/s wanted into the corner
      i.steer = k.drift.side * Math.max(-1, Math.min(1, (need - 1.22) / 0.88));
      const next = curveMax(k.s, v * 0.3, v * 1.1) * k.drift.side, charged = k.drift.level > 0;
      i.drift = need > -0.9 && next > -0.02 && (now * k.drift.side > 0.012 || !charged) && k.d * k.drift.side < 6.5;
    } else if (k.air === 'ramp') i.drift = k.airTime > 0.1 && k.airTime < 0.2;       // trick
    else if (k.prev.drift) i.drift = !k.grounded || k.drift.arm > 0;                   // hop, waiting for the drift
    else i.drift = k.grounded && Math.abs(now) > 0.022 && v > 15 && k.d * Math.sign(now) < 4.5;
    if (i.drift && !k.drift.on && k.air !== 'ramp') i.steer = Math.sign(now) * Math.max(0.5, Math.abs(i.steer));
  } else if (Math.abs(err) > 0.55 && v > 24) i.brake = 0.5;
  return i;
}

function lap(e, opt, stats) {
  const st = make(1, stats), k = place(st.karts[0], -8, 0), log = { events: {}, levels: [0, 0, 0, 0], maxV: 0, air: [], hillAir: 0, off: 0, n: 0, nan: false };
  let dist = -8, last = k.s, t = 0;
  while (dist < TRACK.length && t < 200) {
    const ev = step(st, e, { k0: driver(k, opt) }); t += STEP; log.n++;
    dist += TRACK.wrap(k.s - last); last = k.s;
    for (const x of ev) { log.events[x.type] = (log.events[x.type] || 0) + 1; if (x.type === 'driftEnd') log.levels[x.level]++; if (x.type === 'land' && x.air > 0.45) log.air.push(`${x.air.toFixed(2)}s@${k.s.toFixed(0)}`); }
    log.maxV = Math.max(log.maxV, k.speed); if (Math.abs(k.d) > TRACK.half) log.off++;
    if (!k.grounded && k.air === 'fall') log.hillAir++;
    if (!finite(k)) { log.nan = true; break; }
  }
  return { t, ...log };
}
const show = l => `${f1(l.t)} s, max ${f1(l.maxV)} m/s, off road ${(100 * l.off / l.n).toFixed(0)}%, drift ends by level ${l.levels}, air ${l.air.join(' ') || '-'}, ${JSON.stringify(l.events)}`;

console.log('--- laps');
for (const [name, e, o] of [['plain, no features', bare, {}], ['plain', env, {}], ['drifting, no features', bare, { drifts: true }], ['drifting', env, { drifts: true }]]) {
  const l = lap(e, o); check(name, !l.nan && l.t > 60 && l.t < 85, show(l));
  if (e === bare) check('  never airborne on hills', l.hillAir === 0 && (l.events.land || 0) === (l.events.hop || 0));
}
{ // all vehicles drive the same, whatever stats an older kart file still carries
  const [a, b, c] = [undefined, { speed: 1, accel: 1, handling: 1, weight: 1 }, { speed: 5, accel: 5, handling: 5, weight: 5 }].map(x => lap(env, { drifts: true }, x).t);
  check('stats change nothing', a === b && a === c, `${f2(a)} / ${f2(b)} / ${f2(c)} s`);
}

for (const top of [28, 29, 30]) { const old = KART.topSpeed; KART.topSpeed = top; console.log(`     topSpeed ${top}: plain ${f1(lap(env, {}).t)} s, drifting ${f1(lap(env, { drifts: true }).t)} s`); KART.topSpeed = old; }

console.log('--- engine');
{
  const st = make(), k = st.karts[0]; let t = 0, at = {};
  const go = (o) => { step(st, flat, { k0: { ...emptyInput(), ...o } }, false); t += STEP; };
  while (t < 5) { go({ throttle: 1 }); for (const p of [0.5, 0.9, 0.97]) if (!at[p] && k.speed >= KART.topSpeed * p) at[p] = t; }
  check('time to 97% of top speed 1.6-2.2 s', at[0.97] > 1.6 && at[0.97] < 2.2, `50% ${f2(at[0.5])}, 90% ${f2(at[0.9])}, 97% ${f2(at[0.97])}, top ${f1(k.speed)}`);
  const turn = (v, o, n = 90, boost) => {
    const s2 = make(), q = s2.karts[0]; q.speed = v; if (boost) q.boost = { time: 9, mult: boost, kind: 'item' };
    if (o.drift) { q.drift = { on: true, side: 1, charge: 0, level: 0 }; q.prev.drift = true; }
    for (let i = 0; i < n; i++) step(s2, flat, { k0: { ...emptyInput(), throttle: 1, ...o } }, false);
    const a = q.travel, v1 = q.speed; for (let i = 0; i < 6; i++) step(s2, flat, { k0: { ...emptyInput(), throttle: 1, ...o } }, false);
    return `R ${f1(v1 / Math.abs(angleDiff(q.travel, a) / (6 * STEP)))} m at ${f1(v1)} m/s${o.drift ? `, slip ${(Math.abs(angleDiff(q.heading, q.travel)) * 57.3).toFixed(0)} deg` : ''}`;
  };
  console.log('     plain full steer      ', turn(31, { steer: 1 }));
  console.log('     plain, lifting to 24  ', turn(24, { steer: 1, throttle: 0.62 }));
  console.log('     plain, boosting 1.4   ', turn(43, { steer: 1 }, 90, 1.4));
  for (const s of [1, 0, -1]) console.log(`     drift, steer ${s}`.padEnd(27), turn(31, { steer: s, drift: true }));
  const s3 = make(); const q = s3.karts[0]; q.speed = 31; const seen = []; let peak = 0;
  for (let i = 0; i < 400; i++) { const ev = step(s3, flat, { k0: { ...emptyInput(), throttle: 1, steer: 1, drift: i < 260 } }, false); peak = Math.max(peak, q.speed); for (const x of ev) seen.push(`${x.type}${x.level ?? x.kind ?? ''}@${f2(i * STEP)}`); }
  check('hop, drift, 3 levels, boost', ['hop', 'driftStart', 'driftLevel3', 'boostdrift', 'driftEnd3'].every(n => seen.some(x => x.startsWith(n))), `${seen.join(' ')} peak ${f1(peak)}`);
  for (const l of [0, 1, 2]) { const s4 = make(), b = s4.karts[0]; b.speed = 31; b.drift = { on: true, side: 1, charge: DRIFT.levels[l].at, level: l + 1 }; b.prev.drift = true; let m = 0, x = 0, n = 0; while (n++ < 300) { step(s4, flat, { k0: { ...emptyInput(), throttle: 1 } }, false); m = Math.max(m, b.speed); x += b.speed * STEP; } console.log(`     level ${l + 1} boost: peak ${f1(m)} m/s, gains ${f1(x - 31 * 5)} m`); }
}

console.log('--- parts of the lap, plain against drift');
{
  let P = 0, D = 0, worse = 0;
  for (const [a, b] of [[1860, 1990], [1880, 2010], [1130, 1190], [690, 780], [810, 890], [440, 640], [1230, 1310]]) {
    const run = drifts => { const st = make(), k = place(st.karts[0], a - 40, 0, 0, 31); let t = 0; while (TRACK.wrap(k.s - b) < 0 && t < 20) { step(st, bare, { k0: driver(k, { drifts }) }); t += STEP; } return t; };
    const p = run(false), d = run(true); P += p; D += d; worse = Math.max(worse, d - p);
    console.log(`     ${a}-${b}: plain ${f2(p)} s, drift ${f2(d)} s`);
  }
  check('drifting is faster overall, never clearly slower', D < P * 0.97 && worse < 0.05, `${f2(P)} s against ${f2(D)} s`);
}

console.log('--- ramps and tricks');
for (const r of env.features.ramps) for (const [v, mult] of [[31, 1], [43, 1.4]]) for (const early of [false, true]) {
  const st = make(), k = place(st.karts[0], r.s - 12, r.d, 0, v); if (mult > 1) k.boost = { time: 1.2, mult, kind: 'item' };
  let air = 0, high = 0, trick = false, boost = false;
  for (let i = 0; i < 150; i++) {
    const i0 = driver(k); if (k.s < r.s + r.length) i0.steer = 0;
    i0.drift = early ? k.air === 'onRamp' : k.air === 'ramp' && k.airTime > 0.2 && k.airTime < 0.3;
    for (const x of step(st, env, { k0: i0 })) { if (x.type === 'land') air ||= x.air; if (x.type === 'trick') trick = true; if (x.kind === 'trick') boost = true; }
    high = Math.max(high, k.position.y - TRACK.at(k.s).y);
  }
  check(`ramp ${r.s} at ${v}${early ? ', early press' : ''}`, air > 0.85 && air < 1.5 && trick && boost, `air ${f2(air)} s, height ${f1(high)} m`);
}
{
  const st = make(), k = place(st.karts[0], 1000, 9, 0, 31); k.s = 1000; let v0, fast = 0;
  for (let i = 0; i < 40; i++) step(st, { ...env, ground: (x, z, h) => ({ ...env.ground(x, z, h), surface: 'grass' }) }, { k0: driver(k) });
  v0 = k.speed; k.boost = { time: 1, mult: 1.4, kind: 'item' };
  for (let i = 0; i < 40; i++) step(st, { ...env, ground: (x, z, h) => ({ ...env.ground(x, z, h), surface: 'grass' }) }, { k0: driver(k) }), fast = Math.max(fast, k.speed);
  check('grass slows, boost cancels it', v0 < 22 && fast > 40, `${f1(v0)} then ${f1(fast)}`);
}

{ // pose on hills: nose follows the slope, quaternion stays unit, no shaking
  const st = make(), k = place(st.karts[0], 1040, 0, 0, 31); let off = 0, gap = 0, shake = 0, lastF = null, lastD = 0, norm = 0;
  for (let i = 0; i < 1200; i++) {
    step(st, bare, { k0: driver(k) });
    const q = k.quaternion, fy = -2 * (q.y * q.z - q.w * q.x), grade = (TRACK.at(k.s + 2).y - TRACK.at(k.s - 2).y) / 4;
    if (i > 30) { off = Math.max(off, Math.abs(fy - grade)); shake = Math.max(shake, Math.abs(fy - lastF)); }
    lastF = fy; norm = Math.max(norm, Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1)); gap = Math.max(gap, Math.abs(k.position.y - TRACK.at(k.s).y));
  }
  check('pose follows hills smoothly', off < 0.03 && gap < 0.02 && shake < 0.006 && norm < 1e-6, `slope error ${off.toFixed(3)}, height error ${gap.toFixed(4)} m, biggest change per step ${shake.toFixed(4)}`);
  for (const [name, d, turn, v] of [['side of a ramp', 3.4, 0.35, 25], ['ramp the wrong way', 0, Math.PI, 25], ['slowly off a ramp', 0, 0, 3]]) {
    const r = env.features.ramps[0], s2 = make(), c = place(s2.karts[0], name.includes('wrong') ? r.s + 20 : r.s - 4, r.d + (turn === 0.35 ? d : 0), turn, v); let rise = 0;
    for (let i = 0; i < 240; i++) { const y = c.position.y; step(s2, env, { k0: { ...emptyInput(), throttle: v < 10 ? 0.02 : 1 } }); if (c.respawn <= 0) rise = Math.max(rise, c.position.y - y); } // from behind a ramp is a wall; standing there puts the kart back on the road
    check(name, finite(c) && rise < 0.35, `biggest rise per step ${f2(rise)} m`);
  }
}
{ // random stick mashing, 6 karts, with boxes standing on the road
  const walls = Array.from({ length: 24 }, (_, i) => { const p = TRACK.at(i * 88 + 60, (i % 5 - 2) * 3); return { x: p.x, z: p.z, hx: 1.2 + i % 3, hz: 0.5, rot: i * 0.7, y0: p.y - 1, y1: p.y + 2 }; });
  const e = createEnv({ track: TRACK, walls }), st = make(6); st.karts.forEach((k, i) => place(k, 100 + i * 5)); let r = 5, out = 0, res = 0, ok = true; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, inp = {};
  for (let i = 0; i < 60 * 180 && ok; i++) {
    for (const k of st.karts) if (i % 20 === 0) inp[k.id] = { steer: rnd() * 2 - 1, throttle: rnd() < 0.85 ? 1 : 0, brake: rnd() < 0.1 ? 1 : 0, drift: rnd() < 0.5, item: false, reset: false };
    if (i % 400 === 0) hit(st.karts[Math.floor(rnd() * 6)], rnd() < 0.5 ? 'spin' : 'slow', 1.25, []);
    res += step(st, e, inp).filter(x => x.type === 'respawn').length;
    for (const k of st.karts) { out = Math.max(out, Math.abs(k.d)); ok &&= finite(k); }
  }
  check('3 minutes of random input among boxes', ok && out <= TRACK.wall, `furthest out ${f1(out)} m, ${res} stuck resets`);
}

console.log('--- edge and walls');
for (const deg of [10, 30, 45, 60, 80, 90, 120, 170]) for (const side of [1, -1]) {
  const st = make(), k = place(st.karts[0], 2090, side * 6, -side * deg / 57.3, 28); let min = 99, out = 0, events = 0;
  for (let i = 0; i < 180; i++) { events += step(st, env, { k0: { ...emptyInput(), throttle: 1 } }).filter(x => x.type === 'wall').length; if (i > 5) min = Math.min(min, k.speed); out = Math.max(out, Math.abs(k.d)); }
  if (side > 0 || k.speed < 20) check(`edge at ${deg} deg`, k.speed > 20 && out <= TRACK.wall, `slowest ${f1(min)}, after 3 s ${f1(k.speed)}, wall events ${events}`);
}
{ // steering into the edge all the time
  const st = make(), k = place(st.karts[0], 2060, 8, 0, 31); let min = 99;
  for (let i = 0; i < 240; i++) { step(st, env, { k0: { ...emptyInput(), throttle: 1, steer: 1 } }); min = Math.min(min, k.speed); }
  check('holding the stick into the edge', min > 12, `slowest ${f1(min)}`);
}
{
  const p = TRACK.at(2100, 0); let worst = 0, slowest = 99, stuck = 0;
  for (const rot of [0, 0.4, 0.9, 1.57, 2.3, -0.7]) for (let a = 0; a < 12; a++) {
    const w = { x: p.x, z: p.z, hx: 3, hz: 0.6, rot, y0: p.y - 1, y1: p.y + 2 }, e = withWalls([w]), st = make(), k = st.karts[0], dir = a * Math.PI / 6;
    // aimed at the middle of the box, from 9 m away, at every angle
    place(k, 2100); k.position.x = p.x + Math.sin(dir) * 9; k.position.z = p.z + Math.cos(dir) * 9; k.heading = k.travel = dir;
    let moved = 0;
    for (let i = 0; i < 240; i++) {
      step(st, e, { k0: { ...emptyInput(), throttle: 1 } });
      // independent check in world space, with the box axes three.js would give (x axis = (cos, -sin), z axis = (sin, cos))
      const dx = k.position.x - w.x, dz = k.position.z - w.z, u = dx * Math.cos(rot) - dz * Math.sin(rot), v = dx * Math.sin(rot) + dz * Math.cos(rot);
      worst = Math.max(worst, KART.radius - Math.hypot(Math.max(0, Math.abs(u) - w.hx), Math.max(0, Math.abs(v) - w.hz)));
      if (i > 150) moved = Math.max(moved, k.speed);
    }
    slowest = Math.min(slowest, moved); if (moved < 20) stuck++;
  }
  check('rotated wall boxes: solid from all sides, never stuck', worst < 0.01 && stuck === 0, `72 runs, deepest overlap ${worst.toFixed(4)} m, slowest got back to ${f1(slowest)} m/s`);
}

console.log('--- kart against kart');
{
  const st = make(6); st.karts.forEach((k, i) => { place(k, 100 + (i % 2) * 0.2, i * 0.15); });
  let gap = 9, n = 0; const inputs = {};
  const least = () => { let m = 9; for (const a of st.karts) for (const b of st.karts) if (a !== b) m = Math.min(m, Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z)); return m; };
  while (least() < 1.89 && n < 120) { step(st, bare, {}); n++; }
  check('pile of 6 comes apart', n < 30, `${n} steps`);
  let bumps = 0, spins = 0;
  for (let i = 0; i < 60 * 30; i++) { for (const k of st.karts) inputs[k.id] = driver(k); const ev = step(st, env, inputs); bumps += ev.filter(e => e.type === 'bump').length; spins += ev.filter(e => e.type === 'spin').length; gap = Math.min(gap, least()); }
  check('6 on one line for 30 s', gap > 1.7 && !spins && st.karts.every(finite), `closest ${f2(gap)} m, ${bumps} bumps, speeds ${st.karts.map(k => f1(k.speed))}`);
  const duel = head => { const s2 = make(2), [a, b] = s2.karts; place(a, 2080, 0, 0, 36); place(b, 2084, 0.4, head ? Math.PI : 0, head ? 20 : 26); for (let i = 0; i < 30; i++) step(s2, bare, { k0: { ...emptyInput(), throttle: 1 }, k1: { ...emptyInput(), throttle: 1 } }); return `${f1(a.speed)} / ${f1(b.speed)}`; };
  console.log(`     36 hits 26 from behind, 0.5 s later: ${duel(false)}; head-on ${duel(true)}`);
}

console.log('--- states');
{
  const go = (st, n, from) => { for (let i = 0; i < n; i++) { const inp = {}; for (const k of st.karts) inp[k.id] = driver(k, { drifts: k.id !== 'k1' }); if (i + from === 300) { const ev = []; hit(st.karts[2], 'spin', 1.25, ev); hit(st.karts[3], 'slow', 3, ev); } step(st, env, inp); } return st; };
  const start = () => { const st = make(6); st.karts.forEach((k, i) => { const s = env.slots[i]; Object.assign(k.position, { x: s.x, y: s.y, z: s.z }); k.heading = k.travel = s.heading; }); return st; };
  let same = true; const a = start(); let b = start();
  for (let c = 0; c < 40; c++) { go(a, 60, c * 60); b = JSON.parse(JSON.stringify(go(b, 60, c * 60))); if (JSON.stringify(a) !== JSON.stringify(b)) same = false; }
  check('same result after JSON round trips', same, '40 s, 40 trips, 6 karts');
  let t = performance.now(); go(a, 1200, 0); console.log(`     6 karts: ${((performance.now() - t) / 1200).toFixed(3)} ms per step (with the test drivers)`);

  const st = start(); st.phase = 'countdown'; const before = JSON.stringify(st.karts.map(k => [k.position.x, k.position.z, k.heading]));
  for (let i = 0; i < 180; i++) step(st, env, { k0: { ...emptyInput(), throttle: 1, steer: 1, drift: true } });
  check('still during the countdown', before === JSON.stringify(st.karts.map(k => [k.position.x, k.position.z, k.heading])));

  const s2 = make(), k = place(s2.karts[0], 500, 6, 0.8, 20), ev = step(s2, env, { k0: { ...emptyInput(), reset: true, throttle: 1 } });
  let wait = 0; while (k.speed < 1 && wait++ < 200) step(s2, env, { k0: { ...emptyInput(), reset: true, throttle: 1 } });
  check('reset puts it back once', ev.some(e => e.type === 'respawn') && Math.abs(k.d) < 0.3 && Math.abs(angleDiff(k.heading, roadHeading(TRACK, k.s))) < 0.1 && k.spinSafe > 1, `control after ${f2(wait * STEP)} s (config ${RESPAWN.time})`);
  const wet = { ...env, ground: (x, z, h) => ({ ...env.ground(x, z, h), surface: Math.abs(env.ground(x, z, h).d) > 5 ? 'water' : 'road' }) }, s3 = make(), w = place(s3.karts[0], 2050, 0, -0.6, 25); let res = 0;
  for (let i = 0; i < 60; i++) res += step(s3, wet, { k0: { ...emptyInput(), throttle: 1 } }).filter(e => e.type === 'respawn').length;
  check('water puts it back', res === 1 && Math.abs(w.d) < 0.3);
  const cage = { ...bare, walls: [] }; cage.wallsNear = () => cage.walls; const s4 = make(), c = place(s4.karts[0], 2100), at = { ...c.position }; for (const [x, z] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) cage.walls.push({ x: at.x + x, z: at.z + z, hx: x ? 0.6 : 3, hz: z ? 0.6 : 3, rot: 0, y0: 0, y1: 4 });
  res = 0; for (let i = 0; i < 240; i++) res += step(s4, cage, { k0: { ...emptyInput(), throttle: 1 } }).filter(e => e.type === 'respawn').length;
  check('stuck puts it back', res >= 1);
  const s5 = make(), z = place(s5.karts[0], 2050, 0, 0, 31); z.drift = { on: true, side: 1, charge: 1, level: 1 }; z.prev.drift = true; hit(z, 'spin', 1.25, []); const v = []; let lost = 0; for (let i = 0; i < 76; i++) { for (const e of step(s5, env, { k0: { ...emptyInput(), throttle: 1, steer: 1, drift: true } })) if (e.type === 'driftEnd' && e.level === 0) lost++; if (i % 25 === 0) v.push(f1(z.speed)); }
  check('spin: slows, no control, drift lost, then safe', z.spin === 0 && z.spinSafe > 1 && lost === 1 && z.boost.time === 0 && Math.abs(z.d) < 2, `speeds ${v}`);
  const s6 = make(), r = place(s6.karts[0], 2060); for (let i = 0; i < 90; i++) step(s6, env, { k0: { ...emptyInput(), brake: 1 } });
  check('reverse', r.speed === -KART.reverseSpeed, f1(r.speed));
}
console.log(failed ? `${failed} FAILED` : 'all passed'); process.exitCode = failed ? 1 : 0;
