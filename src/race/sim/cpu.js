// The computer drivers. They only press the same buttons a player has: no extra speed, no secret grip.
// Memory lives in the plain object k.ai; times in it are race clock values. Luck comes from random(state).
import { KART, COUNTDOWN, DRIFT, SURFACE } from './config.js';
import { random } from './state.js';
import { angleDiff } from './env.js';

const C = {
  margin: 2.1,                         // m the racing line keeps from the edge of the road
  look: 7, lookTime: 0.36,             // look-ahead: metres + seconds of travel
  see: 62,                             // m ahead at which boxes, strips and ramps are chosen
  blend: 34,                           // m over which the kart moves across to one
  laneRate: 7,                         // m/s sideways change of the wanted lane
  pace: [0.78, 0.94],                // throttle on the straights, weakest to strongest driver
  wait: 0.26, band: 0.04, bandGap: 120,             // rubber banding: throttle change, reached at this many metres
  // What drive.js does with the stick, turned round to find the stick for a wanted turn (rad/s).
  turnFast: 0.71, driftWide: 0.45, driftTight: 2.1,
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- what is known about the track

const roads = new WeakMap();           // track -> racing line; env -> places worth driving to

// Racing line: metres right of centre for each track sample, moved until the bends are as even as possible.
export function racingLine(track) {
  let line = roads.get(track);
  if (line) return line;
  const { N, x, z, tx, tz, ds } = track, max = track.half - C.margin;
  const off = new Float64Array(N), px = Float64Array.from(x), pz = Float64Array.from(z);
  const put = (i, d) => { off[i] = clamp(d, -max, max); px[i] = x[i] - tz[i] * off[i]; pz[i] = z[i] + tx[i] * off[i]; };
  const bend = (a, b, c) => {          // 1/radius through three points, > 0 bends right
    const ax = px[b] - px[a], az = pz[b] - pz[a], bx = px[c] - px[b], bz = pz[c] - pz[b];
    return 2 * (ax * bz - az * bx) / (Math.hypot(ax, az) * Math.hypot(bx, bz) * Math.hypot(px[c] - px[a], pz[c] - pz[a]) || 1);
  };
  for (const h of [32, 16, 8, 4, 2]) {
    const n = Math.floor(N / h), at = j => (((j % n) + n) % n) * h;
    for (let round = 0; round < 60; round++) for (let j = 0; j < n; j++) {
      const i = at(j), a = at(j - 1), b = at(j + 1);
      const want = (bend(at(j - 2), a, i) + bend(i, b, at(j + 2))) / 2, old = off[i], now = bend(a, i, b);
      put(i, old + 0.1);
      const slope = (bend(a, i, b) - now) / 0.1;
      put(i, Math.abs(slope) > 1e-9 ? old + clamp((want - now) / slope, -0.6, 0.6) * 0.7 : old);
    }
    for (let j = 0; j < n; j++) {      // fill in between
      const i = at(j), b = at(j + 1), gap = b > i ? b - i : N - i;
      for (let q = 1; q < gap; q++) put(i + q, mix(off[i], off[b], q / gap));
    }
  }
  const curve = new Float64Array(N);
  for (let i = 0; i < N; i++) curve[i] = bend((i + N - 3) % N, i, (i + 3) % N);
  line = { off, curve, ds, N };
  roads.set(track, line);
  return line;
}
const sample = (list, line, s) => {
  const f = s / line.ds, i = Math.floor(f), t = f - i, a = ((i % line.N) + line.N) % line.N;
  return list[a] + (list[(a + 1) % line.N] - list[a]) * t;
};

function places(env) {
  let p = roads.get(env);
  if (p) return p;
  const list = [];
  env.spots.forEach((o, box) => {
    const q = env.track.nearest(o.x, o.z), row = list.find(r => r.kind === 'boxes' && Math.abs(env.track.wrap(r.s - q.s)) < 5);
    if (row) row.boxes.push({ box, d: q.d }); else list.push({ kind: 'boxes', s: q.s, length: 0, boxes: [{ box, d: q.d }] });
  });
  for (const f of env.features.strips) list.push({ kind: 'strip', s: f.s, length: f.length, d: f.d });
  for (const f of env.features.ramps) list.push({ kind: 'ramp', s: f.s, length: f.length, d: f.d });
  roads.set(env, p = list);
  return p;
}

// ---------------------------------------------------------------- who is driving

const hash = text => {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};
const trait = (k, name) => hash(`${k.kart}/${name}`) / 4294967296;
const strength = k => hash(`${k.kart}:${k.id}`);

function wake(k, state) {
  // Skill is spread evenly over the field, then every race the driver has a better or worse day.
  const mine = strength(k), n = state.karts.length;
  const below = state.karts.filter(o => o !== k && (strength(o) < mine || (strength(o) === mine && String(o.id) < String(k.id)))).length;
  const skill = clamp((n > 1 ? below / (n - 1) : 0.5) + (random(state) - 0.5) * 1.3, 0, 1);
  const r = random(state);
  const lead = r < 0.25 + 0.4 * skill ? mix(COUNTDOWN.rocketTo + 0.05, COUNTDOWN.rocketFrom - 0.05, random(state))
    : r > 0.97 ? COUNTDOWN.stallFrom + 0.2 : mix(-0.25, COUNTDOWN.rocketTo - 0.1, random(state));
  return {
    skill, gasAt: -lead,
    offset: (trait(k, 'lane') - 0.5) * 3.4,      // likes the left or the right
    bold: trait(k, 'bold'),                      // ramps, late braking, close passing
    slides: trait(k, 'slides'),                  // how much it likes to drift
    lane: k.d, dodge: 0, wobble: 0, wobbleAt: 0,
    goal: -1, goalD: 0, seen: -1, trickAt: null, // place it is driving to
    corner: false, slide: false,                 // is this corner a drifting corner
    itemAt: null, stuckAt: null, backUntil: -99, lastStuck: -99,
  };
}

// ---------------------------------------------------------------- driving

export function cpuInput(k, state, env) {
  const ai = (k.ai ??= wake(k, state)), t = state.clock, { track } = env, line = racingLine(track);
  const out = { steer: 0, throttle: 1, brake: 0, drift: false, item: false, reset: false };
  if (t < 0) { out.throttle = t >= ai.gasAt ? 1 : 0; return out; }
  if (k.respawn > 0) { ai.stuckAt = null; ai.goal = -1; return out; }
  const v = Math.max(k.speed, 0), cruise = k.finished || state.phase === 'finished';

  const dMax = track.half - 1.3, look = C.look + v * C.lookTime;
  pickGoal(k, ai, state, env, cruise, line);

  // Wanted lane at the look-ahead point.
  if (t >= ai.wobbleAt) { ai.wobble = (random(state) - 0.5) * 2.6 * (1.2 - ai.skill); ai.wobbleAt = t + 1.5 + 2.5 * random(state); }
  const own = sample(line.off, line, k.s + look);
  let lane = own * mix(0.7, 1, ai.skill) + ai.offset * 0.6 + ai.wobble;
  if (cruise) lane = ai.offset > 0 ? dMax - 0.7 : 0.7 - dMax;
  const goal = ai.goal >= 0 ? places(env)[ai.goal] : null;
  if (goal) {
    const left = track.wrap(goal.s - k.s) - look, w = clamp(1 - left / C.blend, 0, 1);
    lane = mix(lane, ai.goalD, w * w * (3 - 2 * w));
  }
  lane = clamp(lane + dodge(k, ai, state, env, v), -dMax, dMax);
  const dt = 1 / 60;
  ai.lane += clamp(lane - ai.lane, -C.laneRate * dt, C.laneRate * dt);

  // Turn needed to reach it.
  const to = track.at(k.s + look, ai.lane), dx = to.x - k.position.x, dz = to.z - k.position.z;
  const slip = angleDiff(k.heading, k.travel), dir = k.travel + (k.drift.on ? 0 : slip * 0.5);
  const off = -angleDiff(Math.atan2(-dx, -dz), dir);            // > 0: target is to the right
  const need = Math.abs(off) > 1.4 ? Math.sign(off) * 3 : 2 * Math.sin(off) / Math.max(4, Math.hypot(dx, dz)) * Math.max(v, 8);
  const fast = clamp((v - 18) / (KART.topSpeed - 18), 0, 1), most = KART.turn * (1 - (1 - C.turnFast) * fast);
  out.steer = clamp(need / most, -1, 1);

  // Speed: only lift or brake where the bend is tighter than this kart can turn.
  const pace = mix(C.pace[0], C.pace[1], ai.skill) + band(k, state);
  out.throttle = cruise ? 0.6 : clamp(pace, 0.6, 1);
  let limit = Infinity;
  for (let a = 4; a <= 4 + v * 0.9; a += 6) {
    const bend = Math.abs(sample(line.curve, line, k.s + a)), can = (k.drift.on ? C.driftTight : most) * 0.98 / Math.max(bend, 1e-4);
    limit = Math.min(limit, Math.sqrt(can * can + 2 * 14 * a));
  }
  if (v > limit + 1) { out.throttle = 0.2; if (v > limit + 5) out.brake = 0.6; }
  if (Math.abs(need) > most * 1.5 && !k.drift.on && v > 16) out.throttle = Math.min(out.throttle, 0.5);

  if (!cruise) {
    slide(k, ai, state, env, line, goal, need, v, out);
    if (k.held) useItem(k, ai, state, env, line, out); else ai.itemAt = null;
  }
  tricks(k, ai, goal, env, t, cruise, out);
  if (unstick(k, ai, t, off, out)) out.drift = false;
  return out;
}

// Hold the drift button through real corners, let go when the corner opens or the charge is worth it.
function slide(k, ai, state, env, line, goal, need, v, out) {
  const dr = k.drift;
  if (dr.on) {
    const side = dr.side, ahead = sample(line.curve, line, k.s + 6 + v * 0.3) * side * v;
    const scale = clamp(v / KART.topSpeed, 0.8, 1.15), turn = need * side / scale;
    const u = clamp((turn - C.driftWide) / (C.driftTight - C.driftWide), 0, 1);
    out.steer = side * (2 * u - 1);
    const next = dr.level < DRIFT.levels.length ? DRIFT.levels[dr.level].at - dr.charge : 9;
    const nearly = next < 0.5 && turn > 0;                    // a moment longer reaches the next colour
    const open = ahead < 0.5 && turn < 0.62, wrong = turn < -0.05;
    const enough = dr.level >= (ai.skill > 0.6 ? 3 : 2) && next > 0.7;
    out.drift = !(wrong || (open && !nearly) || enough);
    if (!out.drift) ai.corner = true;                            // no second hop in the same bend
    return;
  }
  if (ai.slide && k.prev.drift && (k.grounded ? k.drift.arm > 0 : k.air === 'hop')) { // hop and landing: keep holding, lean in
    out.drift = true; out.steer = ai.slide * Math.max(0.3, out.steer * ai.slide);
    return;
  }
  // Is a corner starting that is long enough to charge at least the first level?
  let sum = 0, low = 9;
  const now = sample(line.curve, line, k.s + v * 0.35), side = Math.sign(now);
  for (let q = 0; q < 6; q++) { const w = sample(line.curve, line, k.s + v * (0.35 + q * 0.2)) * side * v; sum += w / 6; low = Math.min(low, w); }
  const real = sum > 0.7 && low > 0.4;
  if (!real) { ai.corner = false; ai.slide = 0; return; }
  if (ai.corner) return;
  if (k.grounded && k.air !== 'onRamp' && k.spin <= 0 && k.slow <= 0 && v > DRIFT.minSpeed + 4 && !k.prev.drift
    && need * side > 0.25 && !(goal?.kind === 'ramp' && env.track.wrap(goal.s - k.s) < v * 1.6)) {
    ai.corner = true;                                            // one decision per corner
    if (random(state) < 0.35 + 0.4 * ai.skill + 0.25 * ai.slides) {
      ai.slide = side; out.drift = true; out.steer = side * Math.max(0.3, out.steer * side);
    }
  }
}

// ---------------------------------------------------------------- where to go

function pickGoal(k, ai, state, env, cruise, line) {
  const list = places(env), { track } = env;
  if (cruise) { ai.goal = -1; return; }
  if (ai.goal >= 0) {
    const g = list[ai.goal], left = track.wrap(g.s + g.length - k.s);
    if (left < 0 || left > C.see + 40) { ai.goal = -1; return; }
    if (g.kind === 'boxes' && (k.held || !g.boxes.some(b => b.d === ai.goalD && ready(state.boxes[b.box], left, k)))) chooseBox(k, ai, state, g, left, ai.goalD);
    return;
  }
  for (let i = 0; i < list.length; i++) {
    const g = list[i], left = track.wrap(g.s - k.s);
    if (left < 18 || left > C.see || ai.seen === i) continue;
    ai.seen = i;                                                 // each place is judged once per pass
    const away = g.kind === 'boxes' ? 0 : Math.abs(g.d - sample(line.off, line, g.s));
    if (g.kind === 'boxes') { if (!k.held) { ai.goal = i; chooseBox(k, ai, state, g, left, k.d); } }
    else {
      const like = g.kind === 'strip' ? 0.35 + 0.55 * ai.skill : 0.2 + 0.7 * ai.bold;
      if (random(state) < like - (away > 6 ? 0.35 : 0)) { ai.goal = i; ai.goalD = g.d + (random(state) - 0.5) * 1.4; }
    }
    return;
  }
}
const ready = (b, left, k) => !b || b.wait <= 0 || b.wait < left / Math.max(k.speed, 10);

function chooseBox(k, ai, state, g, left, from) {
  let best = null, cost = Infinity;
  if (!k.held) for (const b of g.boxes) {
    if (!ready(state.boxes[b.box], left, k)) continue;
    let c = Math.abs(b.d - from);
    for (const o of state.karts) if (o !== k && o.progress > k.progress && o.progress - k.progress < 14 && Math.abs(o.d - b.d) < 1.7) c += 3;
    if (c < cost) { cost = c; best = b; }
  }
  if (best) ai.goalD = best.d; else ai.goal = -1;
}

// Sideways shift to pass a kart in front, smoothed.
function dodge(k, ai, state, env, v) {
  let want = 0, near = 15;
  for (const o of state.karts) {
    if (o === k) continue;
    const gap = env.track.wrap(o.s - k.s);
    if (gap < -2.6 || gap > near) continue;
    const side = o.d - k.d;
    if (Math.abs(side) > (gap < 3 ? 3.1 : 2.6) || (gap > 2.5 && v < o.speed - 0.5)) continue;
    near = Math.max(gap, 0);
    const room = env.track.half - 1.2;
    let s = side > 0 ? -1 : 1;                                   // go round on the freer side
    if (o.d + s * 2.4 > room || o.d + s * 2.4 < -room) s = -s;
    want = s * (3.3 - Math.min(2.2, Math.abs(side))) * mix(1.15, 0.85, ai.bold);
  }
  for (const m of env.movers) {                                  // animals, dust devils and the like
    const p = m.at(state.clock); if (!p.on) continue;
    const gap = env.track.wrap(p.s - k.s); if (gap < -1.5 || gap > Math.max(24, v * 1.1)) continue;
    const lateral = (v > 6 ? m.at(state.clock + Math.min(gap / v, 1.2)) : p).d, side = lateral - k.d, need = m.r + 1.9; if (Math.abs(side) > need) continue;
    const room = env.track.half - 1.2; let s = side > 0 ? -1 : 1; if (lateral + s * need > room || lateral + s * need < -room) s = -s;
    want = s * (need + 0.5) * mix(0.8, 1.1, ai.skill);
  }
  ai.dodge += clamp(want - ai.dodge, -0.12, 0.12);
  return ai.dodge;
}

// Small throttle change that keeps the race together. Compared with the players if there are any.
function band(k, state) {
  let sum = 0, n = 0, all = 0, m = 0;
  for (const o of state.karts) {
    if (o === k || o.finished) continue;
    all += o.progress; m++;
    if (!o.cpu) { sum += o.progress; n++; }
  }
  if (!m) return 0;
  const x = clamp(((n ? sum / n : all / m) - k.progress) / C.bandGap, -1, 1);
  return x * (n && x < 0 ? C.wait : C.band); // far ahead of the players they take it easy, so a beginner stays in the race
}

// ---------------------------------------------------------------- buttons

// Press once on the ramp or just after leaving it, let go before landing.
function tricks(k, ai, goal, env, t, cruise, out) {
  const flying = !k.grounded && k.air === 'ramp', on = k.grounded && k.air === 'onRamp';
  if (!flying && !on) { ai.trickAt = null; return; }
  if (ai.trickAt === null) ai.trickAt = t + 0.12 + 0.35 * (1 - ai.skill);
  if (cruise) return;
  out.drift = t >= ai.trickAt && t < ai.trickAt + 0.09;
}

function useItem(k, ai, state, env, line, out) {
  const t = state.clock;
  if (ai.itemAt === null) ai.itemAt = t + mix(1.5, 0.5, ai.skill) + 1.4 * random(state);
  if (t < ai.itemAt || k.spin > 0 || k.prev.item) return;
  const waited = t - ai.itemAt;
  let use = false;
  if (k.held === 'boost') {
    let bend = 0;
    for (let a = 5; a <= 55; a += 10) bend = Math.max(bend, Math.abs(sample(line.curve, line, k.s + a)));
    const offRoad = k.surface !== 'road' && (SURFACE[k.surface]?.speed ?? 1) < 0.9;
    use = k.boost.time < 0.15 && !k.drift.on && (bend * KART.topSpeed * 1.35 < 1.05 || offRoad || waited > 6);
  } else if (k.held === 'bomb') {
    for (const o of state.karts) {
      if (o === k || o.finished || o.shield > 0 || o.spin > 0) continue;
      const gap = o.progress - k.progress + (o.speed - k.speed) * 0.85;
      if (gap > 19 && gap < 31 && Math.abs(o.d - k.d) < 7) use = true;
    }
    if (k.place === 1 && waited > 2.5) use ||= state.karts.some(o => o !== k && !o.finished && o.shield <= 0 && k.progress - o.progress > 9 && k.progress - o.progress < 38); // the leader's goes back
    use ||= waited > 14 && k.speed > 15;                         // make room for something better
  } else if (k.held === 'slow') {
    use = k.place > 1 && (waited > 3 || state.karts.some(o => !o.finished && o.progress > k.progress && o.progress - k.progress < 60));
  } else if (k.held === 'shield') {
    use = k.shield <= 0 && (waited > 5 || threatened(k, state));
  } else use = waited > 2;
  out.item = use;
}

function threatened(k, state) {
  for (const b of state.things) {
    if (b.type !== 'bomb' || !b.to || b.by === k.id) continue;
    if (Math.hypot(b.to.x - k.position.x, b.to.z - k.position.z) < 30) return true;
  }
  return state.karts.some(o => o !== k && o.held === 'bomb' && k.progress > o.progress && k.progress - o.progress < 36);
}

// Backs away from whatever is in front; asks to be put back on the road if that did not help.
function unstick(k, ai, t, off, out) {
  if (t < ai.backUntil) {
    out.throttle = 0; out.brake = 1; out.steer = off > 0 ? -1 : 1; out.item = false;
    return true;
  }
  if (Math.abs(k.speed) > 2 || k.spin > 0 || k.stall > 0 || t < 1.5) { ai.stuckAt = null; return false; }
  ai.stuckAt ??= t;
  if (t - ai.stuckAt < 0.8) return false;
  if (t - ai.lastStuck < 6 && !k.prev.reset) out.reset = true; else ai.backUntil = t + 0.8;
  ai.lastStuck = t; ai.stuckAt = null;
  return true;
}
