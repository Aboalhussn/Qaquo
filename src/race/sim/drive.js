// How one kart drives: engine, steering, hop, drift, ramps, tricks, strips, respawn. No three.js, no DOM.
import { KART, SURFACE, DRIFT, BOOST, ITEMS, SPIN_SAFE, RESPAWN } from './config.js';
import { setBoost } from './state.js';
import { roadHeading, angleDiff } from './env.js';

// Fine tuning that only matters inside this file.
const T = {
  punch: 1.38, taper: 0.58,            // strong off the line, softer near top speed
  boostPush: 48,                       // m/s^2 while boosting
  fade: 1.3, drag: 3.2,                // 1/s: how extra speed fades after a boost / on slow ground
  steerIn: 8, steerOut: 11,            // 1/s: smoothing of the stick
  turnFast: 0.64,                      // share of KART.turn left at top speed
  scrub: 0.22,                         // top speed lost by full plain steering (less while boosting)
  grip: 13,                            // 1/s: how fast travel follows the nose
  driftWide: 0.35, driftTight: 2.1,    // rad/s of a drift, steering out / in
  slipMin: 0.35, slipMax: 0.48,        // rad: nose angle into the corner
  charge: 1.15, chargeSteer: 0.35,      // drift charge per second, and extra for steering in
  arm: 0.4,                            // s after landing in which steering still starts a drift
  rampGravity: 20, rampUp: 1.6, rampGain: 1.2, airTurn: 0.8,
  ledge: 0.3,                          // m the road must fall away in one step to become airborne
  trickWindow: 0.6,                    // s after take-off
  tilt: 12,                            // 1/s: smoothing of pitch and roll
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapPi = a => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

const tick = (k, name, dt) => { if (k[name] > 0) k[name] = Math.max(0, k[name] - dt); };

export function endDrift(k, events, reward) {
  const { on, level } = k.drift;
  k.drift.on = false; k.drift.charge = 0; k.drift.level = 0; k.drift.side = 0; k.drift.arm = 0;
  if (!on) return;
  if (reward && level > 0) {
    const l = DRIFT.levels[level - 1];
    setBoost(k, { time: l.boost, mult: l.mult }, 'drift');
    events.push({ type: 'boost', kart: k.id, kind: 'drift' });
  }
  events.push({ type: 'driftEnd', kart: k.id, level: reward ? level : 0 });
}

function respawn(k, env, events) {
  const p = env.track.at(k.s);
  Object.assign(k.position, { x: p.x, z: p.z });
  const g = env.ground(p.x, p.z, p.i);
  k.position.y = g.y; k.s = g.s; k.d = g.d; k.hint = g.i; k.surface = g.surface;
  k.heading = k.travel = roadHeading(env.track, k.s);
  k.speed = k.steer = k.vy = k.airTime = k.push.x = k.push.z = 0;
  k.grounded = true; k.air = null;
  k.boost.time = 0; k.boost.mult = 1; k.boost.kind = null;
  k.trick.ready = k.trick.done = false; k.trick.spin = 0;
  k.spin = k.stall = k.slow = k.stuck = 0;
  k.respawn = RESPAWN.time; k.spinSafe = RESPAWN.time + RESPAWN.safe;
  endDrift(k, events, false);
  events.push({ type: 'respawn', kart: k.id });
}

// trick.spin is the way it turns: 1 left, -1 right
const startTrick = (k, events) => { k.trick.ready = false; k.trick.done = true; k.trick.spin = k.steer > 0.1 ? -1 : 1; events.push({ type: 'trick', kart: k.id }); };

// Slope of the ground at the kart, along the nose and to its right. Never reads across the edge of a ramp.
const slope = { fwd: 0, right: 0 };
function readSlope(k, g, env) {
  const R = 0.8, sin = Math.sin(k.heading), cos = Math.cos(k.heading), { x, z } = k.position;
  const pair = (ux, uz) => {
    const a = env.ground(x + ux * R, z + uz * R, g.i), b = env.ground(x - ux * R, z - uz * R, g.i);
    const A = a.ramp === g.ramp, B = b.ramp === g.ramp;
    return A || B ? clamp(((A ? a.y : g.y) - (B ? b.y : g.y)) / (R * (A + B)), -0.6, 0.6) : 0;
  };
  slope.fwd = pair(-sin, -cos); slope.right = pair(cos, -sin);
}

// Nose direction + ground tilt, smoothed. The old tilt is read back from the quaternion itself.
function pose(k, fwd, right, dt) {
  const q = k.quaternion, sin = Math.sin(k.heading), cos = Math.cos(k.heading), e = ease(T.tilt, dt);
  let nx = fwd * sin - right * cos, nz = fwd * cos + right * sin;   // -gradient
  const l = 1 / Math.hypot(nx, 1, nz); nx *= l; nz *= l;
  let ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x), uy = 1 - 2 * (q.x * q.x + q.z * q.z);
  ux += (nx - ux) * e; uz += (nz - uz) * e; uy += (l - uy) * e;
  const m = 1 / Math.hypot(ux, uy, uz); ux *= m; uy *= m; uz *= m;
  const h = 1 / Math.sqrt(2 * (1 + uy)), tx = uz * h, tz = -ux * h, tw = (1 + uy) * h;   // shortest turn from up to u
  const ys = Math.sin(k.heading / 2), yc = Math.cos(k.heading / 2);
  q.x = tx * yc - tz * ys; q.y = tw * ys; q.z = tz * yc + tx * ys; q.w = tw * yc;
}

export function stepKart(k, input, dt, state, env, events) {
  const p = k.position, dr = k.drift, tr = k.trick, bo = k.boost, id = k.id;

  if (state.phase === 'countdown') {                 // held on the grid
    k.speed = k.vy = k.push.x = k.push.z = 0; k.travel = k.heading; k.grounded = true;
    const g = env.ground(p.x, p.z, k.hint);
    p.y = g.y; k.s = g.s; k.d = g.d; k.hint = g.i; k.surface = g.surface;
    k.steer += (clamp(input.steer || 0, -1, 1) - k.steer) * ease(T.steerIn, dt);
    readSlope(k, g, env); pose(k, slope.fwd, slope.right, dt);
    return;
  }

  // timers (shield belongs to the items)
  if (k.spin > 0) { k.spin = Math.max(0, k.spin - dt); if (k.spin === 0) k.spinSafe = SPIN_SAFE; }
  else tick(k, 'spinSafe', dt);
  tick(k, 'slow', dt); tick(k, 'stall', dt);
  if (bo.time > 0) { bo.time = Math.max(0, bo.time - dt); if (bo.time === 0) { bo.mult = 1; bo.kind = null; } }

  if (k.respawn > 0) {                               // floats down onto the road
    k.respawn = Math.max(0, k.respawn - dt);
    const g = env.ground(p.x, p.z, k.hint);
    p.y = g.y + 1.6 * (k.respawn / RESPAWN.time) ** 2;
    k.speed = 0; readSlope(k, g, env); pose(k, slope.fwd, slope.right, dt);
    return;
  }
  if (input.reset && !k.prev.reset) return respawn(k, env, events);

  const spun = k.spin > 0;
  const hold = !!input.drift && !spun, press = hold && !k.prev.drift;
  const throttle = spun || k.stall > 0 ? 0 : clamp(input.throttle || 0, 0, 1), brake = spun ? 0 : clamp(input.brake || 0, 0, 1);
  const want = spun ? 0 : clamp(input.steer || 0, -1, 1);
  const back = Math.abs(want) < Math.abs(k.steer) || want * k.steer < 0;
  k.steer += clamp(want - k.steer, -(back ? T.steerOut : T.steerIn) * dt, (back ? T.steerOut : T.steerIn) * dt);

  // hop, or a trick in the air
  const ramped = k.grounded && k.air === 'onRamp';
  if (press) {
    if (ramped) tr.ready = true;                     // a bit early: the trick comes at take-off
    else if (k.grounded) {
      k.vy += KART.hop; k.grounded = false; k.air = 'hop'; k.airTime = 0; dr.arm = T.arm;
      events.push({ type: 'hop', kart: id });
    } else if (tr.ready) startTrick(k, events);
  }

  if (dr.side !== 0 && !dr.on) { dr.side = 0; events.push({ type: 'driftEnd', kart: id, level: 0 }); }   // cut short by a hit
  // drift: starts on landing, stays on its side until let go
  const top0 = KART.topSpeed;                        // every vehicle drives the same
  if (!hold) { if (dr.on) endDrift(k, events, !spun); dr.arm = 0; }
  else if (!dr.on && k.grounded && dr.arm > 0) {
    dr.arm -= dt;
    if (Math.abs(want) > 0.2 && k.speed >= DRIFT.minSpeed) {
      dr.on = true; dr.side = Math.sign(want); dr.charge = 0; dr.level = 0; dr.arm = 0;
      events.push({ type: 'driftStart', kart: id, side: dr.side });
    }
  }
  if (dr.on && k.speed < DRIFT.minSpeed * 0.8) endDrift(k, events, false);

  // engine
  const surf = k.grounded ? SURFACE[k.surface] ?? SURFACE.road : SURFACE.road, boosting = bo.time > 0 && !spun;
  const ground = boosting ? 1 : surf.speed, slowed = k.slow > 0 ? ITEMS.slow.mult : 1;
  let top = top0 * ground * slowed;
  if (!dr.on) top *= 1 - (boosting ? 0.4 : 1) * T.scrub * k.steer * k.steer * clamp(k.speed / top0, 0, 1);
  let v = k.speed;
  if (spun) v *= Math.exp(-2.6 * dt);
  else if (brake > 0 && v > 0.3) v = Math.max(0, v - KART.brake * brake * dt);
  else if (brake > 0 && !boosting && throttle <= brake) v = Math.max(-KART.reverseSpeed * ground, v - KART.accel * brake * dt);
  else if (boosting) {
    const goal = top * bo.mult;
    v = v < goal ? Math.min(goal, v + T.boostPush * dt) : v - (v - goal) * ease(T.fade, dt);
  } else {
    const goal = throttle > 0 ? top * (0.35 + 0.65 * throttle) : 0;
    if (v > goal) {
      const over = ground < 1 || slowed < 1 ? T.drag : T.fade;
      v = Math.max(goal, throttle > 0 || v > top ? v - ((v - Math.min(goal || top, top)) * over + 1.5) * dt : v - KART.coast * dt);
    } else if (throttle > 0) {
      const a = v < 0 ? KART.brake : KART.accel * T.punch * (1 - T.taper * v / top);
      v = Math.min(goal, v + a * throttle * dt);
    } else v = Math.min(0, v + KART.coast * dt);     // rolling backwards to a stop
  }
  k.speed = v;

  // steering: heading is the nose, travel is the way the kart really goes
  const av = Math.abs(v), fast = clamp((av - 18) / (KART.topSpeed - 18), 0, 1);
  const flying = !k.grounded && k.air !== 'hop' ? T.airTurn : 1;
  if (dr.on) {
    const u = (k.steer * dr.side + 1) / 2;
    const w = (T.driftWide + (T.driftTight - T.driftWide) * u) * flying * clamp(av / KART.topSpeed, 0.8, 1.15);
    const slip = -dr.side * angleDiff(k.heading, k.travel);
    k.travel = wrapPi(k.travel - dr.side * w * dt);
    k.heading = wrapPi(k.travel - dr.side * (slip + (T.slipMin + (T.slipMax - T.slipMin) * u - slip) * ease(7, dt)));
    if (k.grounded && dr.level < DRIFT.levels.length) {
      dr.charge += dt * (T.charge + T.chargeSteer * (2 * u - 1)) * (boosting ? 1 : surf.grip);
      while (dr.level < DRIFT.levels.length && dr.charge >= DRIFT.levels[dr.level].at) events.push({ type: 'driftLevel', kart: id, level: ++dr.level });
    }
  } else {
    const w = KART.turn * flying * clamp(av / 5, 0, 1) * (1 - (1 - T.turnFast) * fast);
    k.heading = wrapPi(k.heading - k.steer * w * Math.sign(v) * dt);
    if (av < 0.5) k.travel = k.heading;
    else if (!spun) {
      const off = angleDiff(k.heading, k.travel), shoved = Math.abs(k.push.x) + Math.abs(k.push.z) > 1.5;
      const e = off * ease(T.grip * (boosting ? 1 : surf.grip) * (k.grounded ? 1 : 0.6), dt);
      const swing = Math.abs(off) < 0.22 ? 0 : shoved ? 0.8 : 0.7;   // after a drift or a wall the nose swings back too
      k.travel = wrapPi(k.travel + e * (1 - swing)); k.heading = wrapPi(k.heading - e * swing);
    }
  }

  // move
  const wasOn = k.grounded;
  p.x += (-Math.sin(k.travel) * v + k.push.x) * dt;
  p.z += (-Math.cos(k.travel) * v + k.push.z) * dt;
  const fadePush = Math.exp(-5 * dt); k.push.x *= fadePush; k.push.z *= fadePush;
  if (Math.abs(k.push.x) + Math.abs(k.push.z) < 0.01) k.push.x = k.push.z = 0;
  let g = env.ground(p.x, p.z, k.hint);
  // The high end and the flanks of a ramp are solid: nobody dives into the wedge from behind or from the side.
  if (k.grounded && g.ramp && g.cut < 0 && g.y - p.y > 0.5) {
    const r = g.ramp, off = g.d - r.d;
    if (Math.abs(k.d - r.d) > r.width / 2 - 0.05) { const a = env.track.at(g.s), out = Math.sign(off) * (r.width / 2 - Math.abs(off) + 0.06); p.x -= Math.cos(a.h) * out; p.z += Math.sin(a.h) * out; k.speed = v *= 0.985; }
    else { p.x += Math.sin(k.travel) * v * dt * 1.5; p.z += Math.cos(k.travel) * v * dt * 1.5; k.push.x = k.push.z = 0; k.speed = v *= -0.25; }
    g = env.ground(p.x, p.z, k.hint);
  }
  k.s = g.s; k.d = g.d; k.hint = g.i; k.surface = g.surface;

  if (k.grounded) {
    const y = p.y;                                   // glued to the road, height changes are speed limited
    p.y += clamp(g.y - y, -(8 + av * 0.3) * dt, Math.max(14, av * 0.5) * dt);
    if (p.y - g.y > T.ledge) {                       // the ground is gone
      const jump = k.air === 'onRamp' && k.vy > 1 - av * 0.12 && v > 8;
      if (jump) k.vy = k.vy * T.rampGain + T.rampUp;
      p.y = y + k.vy * dt; k.grounded = false; k.airTime = 0; k.air = jump ? 'ramp' : 'fall';
      if (jump && tr.ready) startTrick(k, events); else { tr.ready = jump; tr.done = false; tr.spin = 0; }
    }
  } else {
    k.airTime += dt;
    k.vy -= (k.air === 'ramp' ? T.rampGravity : KART.gravity) * dt;
    p.y += k.vy * dt;
    if (tr.ready && k.airTime > T.trickWindow) tr.ready = false;
    if (p.y <= g.y) {
      p.y = g.y; k.grounded = true;
      events.push({ type: 'land', kart: id, power: Math.max(0, -k.vy), air: k.airTime });
      if (tr.done && !spun) { setBoost(k, BOOST.trick, 'trick'); events.push({ type: 'boost', kart: id, kind: 'trick' }); }
      tr.ready = tr.done = false; tr.spin = 0; k.airTime = 0;
      if (hold) dr.arm = T.arm;
    }
  }
  readSlope(k, g, env);
  if (k.grounded) {
    k.vy = slope.fwd * v;                            // speed of the ground under the kart, used at take-off
    if (g.ramp) k.air = 'onRamp'; else { if (k.air === 'onRamp') tr.ready = false; k.air = null; }
    pose(k, slope.fwd, slope.right, dt);
  } else if (k.air === 'hop') pose(k, slope.fwd, slope.right, dt);
  else pose(k, clamp(k.vy / Math.max(av, 12), -0.4, 0.4) * 0.7, 0, dt * 0.5);

  const pad = k.grounded && g.boost;
  if (pad && !k.onPad) { setBoost(k, BOOST.strip, 'strip'); events.push({ type: 'boost', kart: id, kind: 'strip' }); }
  k.onPad = pad;

  // put back on the road
  k.stuck = throttle > 0.3 && Math.abs(k.speed) < 1 ? k.stuck + dt : 0;
  if (k.stuck > RESPAWN.stuck || (k.grounded && SURFACE[k.surface]?.respawn) || p.y < env.track.at(k.s).y - 12) respawn(k, env, events);
}
