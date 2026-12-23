// Karts against karts, walls and the edge of the track. Light and bouncy; nobody gets stuck.
import { KART } from './config.js';
import { endDrift } from './drive.js';
import { angleDiff } from './env.js';

const R = KART.radius, TAU = Math.PI * 2;
const C = {
  bounce: 0.35, shove: 2.2, maxPush: 9, maxKick: 4,  // kart against kart
  event: 1.5, wallEvent: 4, dropDrift: 6,            // m/s of closing speed
  wallBounce: 0.3, wallTurn: 3.2,                    // rad/s the nose is turned along a wall
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapPi = a => (a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a);

// Adds a velocity change: some goes into the kart's own speed, the rest is a fading shove.
function kick(k, x, z) {
  const fx = -Math.sin(k.travel), fz = -Math.cos(k.travel), along = x * fx + z * fz, own = clamp(along * 0.7, -C.maxKick, C.maxKick);
  k.speed += own;
  k.push.x += x - fx * along; k.push.z += z - fz * along;
  const l = Math.hypot(k.push.x, k.push.z);
  if (l > C.maxPush) { k.push.x *= C.maxPush / l; k.push.z *= C.maxPush / l; }
}

function kartPair(a, b, first, events) {
  if ((a.remote && b.remote) || a.respawn > 0 || b.respawn > 0 || Math.abs(a.position.y - b.position.y) > 1.5) return;
  let nx = b.position.x - a.position.x, nz = b.position.z - a.position.z, l = Math.hypot(nx, nz);
  if (l >= R * 2) return;
  if (l < 1e-4) { nx = Math.cos(a.heading); nz = -Math.sin(a.heading); l = 0; } else { nx /= l; nz /= l; }
  const share = 0.5, deep = R * 2 - l + 0.002;      // all karts weigh the same
  const sa = a.remote ? 0 : b.remote ? 1 : share, sb = b.remote ? 0 : a.remote ? 1 : share; // only our own kart can be moved
  a.position.x -= nx * deep * sa; a.position.z -= nz * deep * sa;
  b.position.x += nx * deep * sb; b.position.z += nz * deep * sb;
  if (!first) return;
  const closing = (-Math.sin(a.travel) * a.speed + a.push.x + Math.sin(b.travel) * b.speed - b.push.x) * nx
    + (-Math.cos(a.travel) * a.speed + a.push.z + Math.cos(b.travel) * b.speed - b.push.z) * nz;
  if (closing <= 0) return;
  const j = closing * (1 + C.bounce) + (closing > C.event ? C.shove : 0);
  if (!a.remote) kick(a, -nx * j * share, -nz * j * share); if (!b.remote) kick(b, nx * j * share, nz * j * share);
  if (closing > C.event) events.push({ type: 'bump', kart: a.id, other: b.id, power: closing, x: (a.position.x + b.position.x) / 2, y: a.position.y + 0.5, z: (a.position.z + b.position.z) / 2 });
}

// n points out of the wall, toward the kart. (rx, rz) is the way the road runs.
function slide(k, nx, nz, deep, rx, rz, dt, events) {
  const p = k.position;
  p.x += nx * deep; p.z += nz * deep;
  const pn = k.push.x * nx + k.push.z * nz;
  if (pn < 0) { k.push.x -= nx * pn; k.push.z -= nz * pn; }
  const vx = -Math.sin(k.travel) * k.speed, vz = -Math.cos(k.travel) * k.speed, into = -(vx * nx + vz * nz);
  if (into <= 0) return;
  // along the wall: the way the nose already points, or the way of the road when head-on
  const hx = -Math.sin(k.heading), hz = -Math.cos(k.heading);
  let tx = -nz, tz = nx;
  const road = tx * rx + tz * rz >= 0 ? 1 : -1, nose = (tx * hx + tz * hz) * road, dir = nose < -0.3 ? -road : road;
  tx *= dir; tz *= dir;
  const along = Math.atan2(-tx, -tz), vt = vx * tx + vz * tz, total = Math.abs(k.speed);
  const keep = 1 - 0.35 * (into / total) ** 2;
  if (into > C.wallEvent) {
    k.push.x += nx * into * C.wallBounce; k.push.z += nz * into * C.wallBounce;
    events.push({ type: 'wall', kart: k.id, power: into, x: p.x - nx * R, y: p.y + 0.5, z: p.z - nz * R });
    if (into > C.dropDrift) endDrift(k, events, false);
  }
  const turned = angleDiff(along, k.travel);
  if (k.speed < 0) { k.speed = -Math.abs(vt) * keep; return; }  // backing into it: just stop or scrape
  k.speed = Math.max(0, vt) * keep;
  k.travel = wrapPi(k.travel + turned);
  if (k.drift.on) k.heading = wrapPi(k.heading + turned);
  else k.heading = wrapPi(k.heading + clamp(angleDiff(along, k.heading), -C.wallTurn * dt, C.wallTurn * dt));
}

function trackEdge(k, dt, env, events) {
  const p = k.position, t = env.track, e = env.keepIn(p.x, p.z, k.hint, R), i = Math.max(0, k.hint);
  if (e) slide(k, -e.nx, -e.nz, Math.hypot(p.x - e.x, p.z - e.z), t.tx[i], t.tz[i], dt, events);
  const g = env.ground(p.x, p.z, k.hint); k.hint = g.i; k.s = g.s; k.d = g.d;
}

function wallBox(k, w, dt, env, events) {
  const p = k.position, dx = p.x - w.x, dz = p.z - w.z, far = w.hx + w.hz + R;
  if (Math.abs(dx) > far || Math.abs(dz) > far || p.y > w.y1 - 0.25 || p.y + 1.2 < w.y0) return;
  const c = Math.cos(w.rot || 0), s = Math.sin(w.rot || 0), lx = dx * c - dz * s, lz = dx * s + dz * c;
  let nx = lx - clamp(lx, -w.hx, w.hx), nz = lz - clamp(lz, -w.hz, w.hz), l = Math.hypot(nx, nz), deep;
  if (l >= R) return;
  if (l > 1e-6) { nx /= l; nz /= l; deep = R - l; }
  else {                                             // centre inside the box: leave by the nearest face
    const ox = w.hx - Math.abs(lx), oz = w.hz - Math.abs(lz);
    if (ox < oz) { nx = lx < 0 ? -1 : 1; nz = 0; deep = ox + R; } else { nx = 0; nz = lz < 0 ? -1 : 1; deep = oz + R; }
  }
  const i = Math.max(0, k.hint);
  slide(k, nx * c + nz * s, -nx * s + nz * c, deep, env.track.tx[i], env.track.tz[i], dt, events);
}

export function stepCollisions(state, dt, env, events) {
  if (state.phase === 'countdown') return;
  const ks = state.karts;
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) kartPair(ks[i], ks[j], pass === 0, events);
    for (const k of ks) {
      if (k.remote || k.respawn > 0) continue;
      for (const w of env.wallsNear(k.position.x, k.position.z)) wallBox(k, w, dt, env, events);
      if (pass === 0 || pass === 3) trackEdge(k, dt, env, events);
    }
  }
}
