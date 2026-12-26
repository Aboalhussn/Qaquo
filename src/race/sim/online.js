// Online rules: how our kart is described to the others, how theirs is copied in, and what room events do.
// No three.js, no DOM, no sockets. src/race/online.js connects this to src/net/net.js.
import { ITEM_DEFS, takeBox, useItem } from './items/index.js';
import { DRIFT, ITEMS, SPIN_TIME } from './config.js';

const ITEM_IDS = Object.keys(ITEM_DEFS); // sent as 1.. ; 0 = empty, 255 = roulette
const F = { level: 3, drift: 4, boost: 8, shield: 16, spin: 32, slow: 64, air: 128 };

// The 8 flag bits and the item byte that travel with every position.
export const packFlags = k => (k.drift.level & 3) | (k.drift.on ? F.drift : 0) | (k.boost.time > 0 ? F.boost : 0) | (k.shield > 0 ? F.shield : 0)
  | (k.spin > 0 ? F.spin : 0) | (k.slow > 0 ? F.slow : 0) | (k.grounded ? 0 : F.air);
export const packKart = k => ({
  x: k.position.x, y: k.position.y, z: k.position.z, h: k.heading, v: k.speed, steer: k.drift.on ? k.drift.side * Math.max(0.25, Math.abs(k.steer)) : k.steer,
  item: k.held ? 1 + ITEM_IDS.indexOf(k.held) : k.roulette > 0 ? 255 : 0, flags: packFlags(k),
});

// Copy another player's kart in. c comes from net.cars(). Makes the events our effects need.
export function applyRemote(k, c, dt, env, events) {
  const f = c.flags, p = k.position, id = k.id, was = { drift: k.drift.on, level: k.drift.level, boost: k.boost.time > 0, spin: k.spinning, air: !k.grounded };
  p.x = c.x; p.y = c.y; p.z = c.z; k.heading = k.travel = c.h; k.speed = c.v; k.steer = c.steer;
  let g = env.ground(p.x, p.z, k.hint); if (Math.abs(g.d) > env.track.wall + 8) g = env.ground(p.x, p.z, -1); /* we just came back and it is far from where we saw it last */ k.hint = g.i; k.s = g.s; k.d = g.d; k.surface = g.surface;
  if (!(f & F.air) && Math.abs(p.y - g.y) < 1.2) p.y = g.y; // places come 20 times a second; between two of them the wheels stay on the ground
  // tilt with the road
  const sin = Math.sin(c.h), cos = Math.cos(c.h), y = (a, b) => env.ground(p.x + a, p.z + b, g.i).y;
  const cl = v => Math.max(-0.5, Math.min(0.5, v)), fwd = f & F.air ? 0 : cl((y(-sin * 0.8, -cos * 0.8) - y(sin * 0.8, cos * 0.8)) / 1.6), side = f & F.air ? 0 : cl((y(cos * 0.8, -sin * 0.8) - y(-cos * 0.8, sin * 0.8)) / 1.6);
  const e = 1 - Math.exp(-10 * dt); k.tiltF = (k.tiltF ?? 0) + (fwd - (k.tiltF ?? 0)) * e; k.tiltR = (k.tiltR ?? 0) + (side - (k.tiltR ?? 0)) * e;
  const a = Math.atan(k.tiltF) / 2, b = Math.atan(k.tiltR) / 2, hy = c.h / 2, cy = Math.cos(hy), sy = Math.sin(hy), cx = Math.cos(a), sx = Math.sin(a), cz = Math.cos(b), sz = Math.sin(b);
  k.quaternion = { x: cy * sx * cz + sy * cx * sz, y: sy * cx * cz - cy * sx * sz, z: cy * cx * sz - sy * sx * cz, w: cy * cx * cz + sy * sx * sz };

  k.drift.on = !!(f & F.drift); k.drift.level = k.drift.on ? f & F.level : 0;
  if (k.drift.on && !was.drift) { k.drift.side = c.steer < 0 ? -1 : 1; events.push({ type: 'driftStart', kart: id, side: k.drift.side }); }
  if (k.drift.level > was.level) events.push({ type: 'driftLevel', kart: id, level: k.drift.level });
  if (!k.drift.on && was.drift) events.push({ type: 'driftEnd', kart: id, level: was.level });
  k.drift.charge = k.drift.level ? DRIFT.levels[k.drift.level - 1].at : 0;
  const boosting = !!(f & F.boost); k.boost = { time: boosting ? 0.3 : 0, mult: 1.3, kind: boosting ? k.boost.kind ?? 'drift' : null };
  if (boosting && !was.boost) events.push({ type: 'boost', kart: id, kind: was.drift ? 'drift' : 'strip' });
  k.grounded = !(f & F.air); k.airTime = k.grounded ? 0 : k.airTime + dt; k.air = k.grounded ? null : 'ramp';
  if (k.grounded && was.air) events.push({ type: 'land', kart: id, power: 5, air: 0.5 });
  k.spinning = !!(f & F.spin); k.spin = k.spinning ? (was.spin ? Math.max(0.05, k.spin - dt) : SPIN_TIME) : 0;
  k.slow = f & F.slow ? 0.5 : 0;
  k.shield = f & F.shield ? Math.max(0.1, (k.shield > 0 ? k.shield : ITEMS.shield.time) - dt) : k.shieldWait > 0 ? k.shield : 0; k.shieldWait = Math.max(0, (k.shieldWait ?? 0) - dt);
  k.held = c.item > 0 && c.item <= ITEM_IDS.length ? ITEM_IDS[c.item - 1] : null;
  k.progress = c.prog; k.lap = Math.max(0, Math.floor(c.prog / env.track.length)); k.place = c.pos; k.finished = c.finished; k.offline = c.offline;
}

// Things our own kart just did that the room must hear about. Clears the list.
export function takeOutgoing(state, events, me) {
  const out = state.online.out.splice(0);
  for (const e of events) if (e.kart === me && e.by !== undefined && e.by !== null && ['spin', 'slow', 'shieldBreak'].includes(e.type)) out.push({ k: 'hit', w: e.type, by: e.by });
  return out;
}

// A room event, the same on every device and in the same order. m = { from, k, ... }. Bad data is ignored.
export function applyEvent(state, m, me, env, events) {
  const k = state.karts.find(q => q.id === m.from); if (!k) return;
  if (m.k === 'box' && Number.isInteger(m.i)) takeBox(k, m.i, state, events);
  else if (m.k === 'use' && Object.hasOwn(ITEM_DEFS, m.it)) {
    const needs = !!ITEM_DEFS[m.it].aim, ok = Array.isArray(m.a) && m.a.length === 3 && m.a.every(Number.isFinite); if (needs && !ok) return;
    useItem(k, m.it, needs ? m.a : null, state, env, events);
    if (k.remote && k.shield > 0) k.shieldWait = 0.6; // their flag bit is a moment behind this event
  } else if (m.k === 'hit' && m.from !== me && ['spin', 'slow', 'shieldBreak'].includes(m.w)) {
    if (m.w === 'shieldBreak') { k.shield = 0; k.shieldWait = 0; }
    events.push({ type: m.w, kart: k.id, by: m.by });
  }
}
