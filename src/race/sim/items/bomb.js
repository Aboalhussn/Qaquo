// A pomegranate thrown in an arc that follows the road, then bursts. It hits everyone in reach, thrower included.
import { ITEMS, SPIN_TIME } from '../config.js';
import { hit } from '../state.js';

const B = ITEMS.bomb, PEAK = 4.2, HAND = 1.3, REACH_UP = 4;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The leader has nobody ahead, so the bomb is lobbed back: at the closest kart within 45 m, otherwise
// 14 m behind. Never so close that the leader is caught in it. Returns metres from the leader's place now.
function back(k, state, mine) {
  let best = null;
  for (const o of state.karts) if (o !== k && !o.finished && k.progress - o.progress < 45 && (!best || o.progress > best.progress)) best = o;
  return best ? Math.min(mine - B.radius - 3, best.progress - k.progress + Math.max(0, best.speed) * B.flight) : mine - 14;
}

export default {
  id: 'bomb', name: { ar: 'رمّانة', en: 'Pomegranate' },
  weight: (place, total) => 38 - 28 * (total > 1 ? (place - 1) / (total - 1) : 0),
  // Where it lands: [x, y, z]
  aim(k, state, env) {
    // The throw keeps the kart's own speed, so it lands B.ahead metres in front of where the thrower
    // will be at that moment. Without this a kart at top speed (26 m per flight) always hits itself.
    const mine = Math.max(0, k.speed) * B.flight, first = !state.karts.some(o => o !== k && !o.finished && o.progress > k.progress);
    const ahead = first ? back(k, state, mine) : B.ahead + mine, side = env.track.half - 1;
    const p = env.track.at(k.s + ahead, clamp(k.d, -side, side)), g = env.ground(p.x, p.z, p.i);
    const r = v => Math.round(v * 100) / 100;
    return [r(p.x), r(g.y), r(p.z)];
  },
  use(k, state, env, events, aim) {
    const to = { x: aim[0], y: aim[1], z: aim[2] };
    const from = { x: k.position.x, y: k.position.y + HAND, z: k.position.z };
    const id = state.nextId++;
    state.things.push({ id, type: 'bomb', by: k.id, ...from, from, to, t: 0 });
    events.push({ type: 'bombThrow', kart: k.id, id });
  },
  // Returns false when the thing is gone.
  step(b, state, dt, env, events) {
    b.t += dt;
    const f = Math.min(1, b.t / B.flight), { from, to } = b;
    b.x = from.x + (to.x - from.x) * f; b.z = from.z + (to.z - from.z) * f;
    b.y = from.y + (to.y - from.y) * f + PEAK * 4 * f * (1 - f);
    if (b.t < B.flight - 1e-9) return true;
    events.push({ type: 'bombBlast', kart: b.by, id: b.id, x: to.x, y: to.y, z: to.z, radius: B.radius });
    for (const k of state.karts) {
      const p = k.position;
      if (Math.hypot(p.x - to.x, p.z - to.z) <= B.radius && Math.abs(p.y - to.y) <= REACH_UP) hit(k, 'spin', SPIN_TIME, events, b.by);
    }
    return false;
  },
};
