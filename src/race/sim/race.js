// Countdown, laps, places, finish. Plain numbers only, so the server runs the same rules.
// Adds these plain fields: kart.launch (clock when gas was pressed in the countdown, or null),
// kart.lastS, kart.wrongTime, and state.endAt (clock when the race closes, or null).
import { COUNTDOWN, BOOST, FINISH_WAIT, FINISH_WAIT_ALONE } from './config.js';
import { emptyInput, setBoost } from './state.js';
import { roadHeading, angleDiff } from './env.js';
import { cpuInput } from './cpu.js';

const EPS = 1e-9;
const END_PAUSE = 2;                   // seconds between the last human finishing and the results
const WRONG_SPEED = 3;                 // m/s backwards along the road that counts as wrong way

const num = (v, lo, hi) => (v > lo ? (v < hi ? +v : hi) : v <= lo ? lo : 0); // NaN and undefined become 0
const clean = i => (i ? {
  steer: num(i.steer, -1, 1), throttle: num(i.throttle, 0, 1), brake: num(i.brake, 0, 1),
  drift: !!i.drift, item: !!i.item, reset: !!i.reset,
} : emptyInput());

export function initRace(state, env) {
  const { track } = env;
  state.phase = 'countdown';
  state.clock = -COUNTDOWN.length;
  state.firstFinish = null; state.results = null; state.endAt = null;
  state.karts.forEach((k, i) => {
    const slot = env.slots[(k.slot ?? i) % env.slots.length];
    const g = env.ground(slot.x, slot.z, -1);
    k.position = { x: slot.x, y: g.y, z: slot.z };
    k.heading = k.travel = slot.heading;
    k.quaternion = { x: 0, y: Math.sin(slot.heading / 2), z: 0, w: Math.cos(slot.heading / 2) };
    k.speed = 0; k.surface = g.surface;
    k.s = g.s; k.d = g.d; k.hint = g.i;
    k.lastS = g.s;
    k.progress = track.wrap(g.s);      // just behind the line is a small negative number
    k.lap = 0; k.lapStart = 0; k.bestLap = null; k.finished = false; k.finishTime = null;
    k.wrongWay = false; k.wrongTime = 0; k.launch = null; k.ai = null;
  });
  rank(state);
}

export function beforeStep(state, inputs, dt, env, events) {
  const was = state.clock, counting = state.phase === 'countdown';
  state.clock += dt;
  if (counting) {
    const from = Math.ceil(COUNTDOWN.length);
    for (let n = from; n >= 0; n--) {
      const first = n === from && Math.abs(was + n) <= EPS; // online the clock starts earlier and crosses 3 as well
      if (first || (was < -n - EPS && state.clock >= -n - EPS)) events.push({ type: 'countdown', n });
    }
  }
  const go = counting && state.clock >= -EPS;
  const all = {};
  for (const k of state.karts) {
    if (k.remote) continue;
    const auto = k.cpu || k.finished || state.phase === 'finished';
    const input = state.online && k.finished ? { ...emptyInput(), brake: k.speed > 1 ? 1 : 0 } // the rooms stop listening after the line, so just roll out
      : clean(auto ? cpuInput(k, state, env) : inputs?.[k.id]);
    if (counting) {
      if (input.throttle < 0.5) k.launch = null;
      else if (k.launch === null) k.launch = state.clock;
    }
    if (counting && !go) { all[k.id] = emptyInput(); continue; }
    if (go) {
      launch(k, events);
      // A button already held at "go" is not a new press.
      k.prev = { drift: input.drift, item: input.item, reset: input.reset, throttle: input.throttle };
    }
    all[k.id] = input;
  }
  if (go) state.phase = 'racing';
  return all;
}

function launch(k, events) {
  if (k.launch !== null) {
    const lead = -k.launch;
    if (lead > COUNTDOWN.stallFrom + EPS) {
      k.stall = COUNTDOWN.stallTime;
      events.push({ type: 'stall', kart: k.id });
    } else if (lead >= COUNTDOWN.rocketTo - EPS && lead <= COUNTDOWN.rocketFrom + EPS) {
      setBoost(k, BOOST.rocket, 'rocket');
      events.push({ type: 'rocket', kart: k.id }, { type: 'boost', kart: k.id, kind: 'rocket' });
    }
  }
  k.launch = null;
}

export function afterStep(state, dt, env, events) {
  const { track } = env, L = track.length, racing = state.phase === 'racing';
  let done = null;
  for (const k of state.karts) {
    if (k.remote) continue;
    const before = k.progress, moved = track.wrap(k.s - k.lastS);
    k.lastS = k.s;
    k.progress = before + moved;
    if (state.phase !== 'countdown') watchDirection(k, moved / dt, dt, track);
    if (!racing || k.finished || state.online) continue;      // online the server counts laps and places
    // k.lap only goes up, and only when the full distance has really been covered.
    while (!k.finished && k.progress >= (k.lap + 1) * L) {
      const line = (k.lap + 1) * L;
      const f = moved > 0 ? Math.min(1, Math.max(0, (line - before) / moved)) : 1;
      const at = state.clock - dt + f * dt, time = at - k.lapStart;
      k.lap++;
      k.lapStart = at;
      if (k.bestLap === null || time < k.bestLap) k.bestLap = time;
      events.push({ type: 'lap', kart: k.id, lap: k.lap, time });
      if (k.lap >= state.laps) {
        k.finished = true; k.finishTime = at; k.wrongWay = false;
        (done ??= []).push(k);
      } else if (k.lap === state.laps - 1) events.push({ type: 'finalLap', kart: k.id });
    }
  }
  if (state.phase === 'finished' || state.online) return; // the result stands
  rank(state);
  if (done) {
    done.sort((a, b) => a.place - b.place);
    state.firstFinish ??= done[0].finishTime;
    for (const k of done) events.push({ type: 'finish', kart: k.id, place: k.place, time: k.finishTime });
  }
  if (racing) maybeEnd(state, L, events);
}

function watchDirection(k, along, dt, track) {
  if (k.finished) { k.wrongWay = false; k.wrongTime = 0; return; }
  if (along < -WRONG_SPEED && k.respawn <= 0 && k.spin <= 0) {
    // Backing away from a wall is normal, so reversing with the nose forward counts more slowly.
    const nose = Math.cos(angleDiff(k.heading, roadHeading(track, k.s)));
    k.wrongTime = Math.min(1.3, k.wrongTime + dt * (nose < 0 ? 1 : 0.4));
  } else if (along > 0.5 || k.respawn > 0) k.wrongTime = Math.max(0, k.wrongTime - 4 * dt);
  if (k.wrongTime > 1) k.wrongWay = true;
  else if (k.wrongTime <= 0) k.wrongWay = false;
}

// Finished karts first, by time; then everyone else by distance raced.
function rank(state) {
  const order = state.karts.slice().sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    return a.finished ? a.finishTime - b.finishTime : b.progress - a.progress;
  });
  for (let i = 0; i < order.length; i++) order[i].place = i + 1;
  return order;
}

// The race closes soon after the last player, so computer drivers still on the road get the time they were heading for.
function estimate(state, L) {
  let last = 0;
  for (const k of rank(state)) {
    if (k.finished) { last = k.finishTime; continue; }
    if (!k.cpu) return;                  // nobody behind a player without a time gets one
    const pace = Math.max(12, k.progress / Math.max(1, state.clock)), left = state.laps * L - k.progress;
    k.finishTime = last = Math.max(last + 0.05, state.clock + left / pace);
  }
}

function maybeEnd(state, L, events) {
  if (state.firstFinish === null) return;
  let humans = 0, waiting = 0, running = 0;
  for (const k of state.karts) {
    if (!k.cpu) { humans++; if (!k.finished) waiting++; }
    if (!k.finished) running++;
  }
  const limit = state.firstFinish + (humans === 1 ? FINISH_WAIT_ALONE : FINISH_WAIT);
  const closed = humans ? waiting === 0 : running === 0;
  if (!closed) state.endAt = limit;
  else if (state.endAt === null || state.endAt === limit) state.endAt = Math.min(limit, state.clock + END_PAUSE);
  if (state.clock < state.endAt) return;
  state.phase = 'finished';
  estimate(state, L);
  state.results = rank(state).map(k => ({
    id: k.id, kart: k.kart, name: k.name, cpu: k.cpu, place: k.place, time: k.finishTime, bestLap: k.bestLap,
  }));
  events.push({ type: 'raceEnd' });
}
