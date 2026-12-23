// Plain, serialisable state. JSON.stringify(state) is all the online mode needs to send.
// remote: driven by someone else's device; online.js copies their state in, our rules never move it.
// slot: starting place (index into startSlots).
export function createKart({ id, kart, name = '', cpu = false, remote = false, slot = null }) {
  return {
    id, kart, name, cpu, remote, slot,
    position: { x: 0, y: 0, z: 0 },
    quaternion: { x: 0, y: 0, z: 0, w: 1 }, // written by drive.js: heading + slope of the road
    heading: 0,            // where the nose points; radians about Y, 0 = -Z, + = left
    travel: 0,             // where the kart is really moving; differs from heading while drifting
    speed: 0,              // m/s along travel, negative in reverse
    steer: 0,              // smoothed -1..1, + = right
    vy: 0, grounded: true, air: null, airTime: 0, surface: 'road', onPad: false,
    push: { x: 0, z: 0 },  // short sideways shove from bumps, fades out
    drift: { on: false, side: 0, charge: 0, level: 0 }, // side: +1 right, -1 left
    boost: { time: 0, mult: 1, kind: null },
    trick: { ready: false, done: false, spin: 0 },
    slow: 0, spin: 0, spinSafe: 0, shield: 0, stall: 0, respawn: 0, stuck: 0, // timers, seconds
    held: null,            // item id
    roulette: 0,           // seconds left, 0 = not rolling
    rolling: null,         // item the roulette will land on
    prev: { drift: false, item: false, reset: false, throttle: 0 },
    hint: -1, s: 0, d: 0,  // place on the track: metres along the lap, metres right of centre
    progress: 0,           // total metres raced; < 0 before the line, lap = floor(progress / length)
    lap: 0, place: 1, bestLap: null, lapStart: 0, finished: false, finishTime: null, wrongWay: false,
  };
}

// steer: -1 left .. 1 right. drift: hold (press = hop, or trick in the air). item, reset: press.
export const emptyInput = () => ({ steer: 0, throttle: 0, brake: 0, drift: false, item: false, reset: false });

export function createRaceState({ laps = 3, seed = 1 } = {}) {
  return {
    phase: 'countdown',    // countdown | racing | finished
    clock: -3,             // seconds; 0 = go
    laps, seed: seed >>> 0 || 1,
    karts: [],
    boxes: [],             // [{ x, y, z, wait }] wait = seconds until it is back
    things: [],            // live projectiles etc: [{ id, type, x, y, z, ... }]
    nextId: 1, firstFinish: null, results: null,
  };
}

// Seeded random kept in the state, so every machine gets the same numbers.
export function random(state) {
  let t = (state.seed = (state.seed + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const setBoost = (k, b, kind) => { // a weaker boost never cancels a stronger one
  if (k.boost.time <= 0 || b.mult >= k.boost.mult) k.boost = { time: Math.max(b.time, k.boost.time), mult: b.mult, kind };
  else k.boost.time = Math.max(k.boost.time, Math.min(b.time, 0.6));
};

// Everything harmful goes through here, so the shield works for every item, old or new.
// Returns true if it landed. kind: 'spin' | 'slow'
export function hit(k, kind, amount, events, by = null) {
  if (k.remote || k.finished || k.respawn > 0) return false; // online, everyone judges only their own kart
  if (k.shield > 0) { k.shield = 0; events.push({ type: 'shieldBreak', kart: k.id, by }); return false; }
  if (kind === 'spin') {
    if (k.spin > 0 || k.spinSafe > 0) return false;
    k.spin = amount; k.boost.time = 0; Object.assign(k.drift, { on: false, charge: 0, level: 0 });
  } else k.slow = Math.max(k.slow, amount);
  events.push({ type: kind, kart: k.id, by });
  return true;
}
