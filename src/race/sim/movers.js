// Things that move over the road by the clock (shared/race/movers.js): animals, dust devils, snowballs, toys.
// Everyone judges only their own kart, as with the items. 'spin' spins it out (a shield saves it), 'bump' pushes it aside.
import { KART, SPIN_TIME } from './config.js';
import { hit } from './state.js';

export function stepMovers(state, env, events) {
  if (state.phase !== 'racing' || !env.movers.length) return;
  for (const m of env.movers) {
    const p = m.at(state.clock); if (!p.on) continue; const reach = m.r + KART.radius;
    for (const k of state.karts) {
      if (k.remote || k.respawn > 0) continue;
      const q = k.position, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
      if (l >= reach || q.y > p.y + m.tall || q.y < p.y - 2) continue;
      if (m.hit === 'spin') { hit(k, 'spin', SPIN_TIME, events); continue; }
      // solid but soft: out of it, and a shove away from it
      const nx = l > 1e-4 ? dx / l : Math.cos(p.h), nz = l > 1e-4 ? dz / l : -Math.sin(p.h), into = Math.sin(k.travel) * k.speed * nx + Math.cos(k.travel) * k.speed * nz;
      q.x += nx * (reach - l); q.z += nz * (reach - l);
      if (into <= 0) continue;
      const side = Math.abs(nx * -Math.cos(k.travel) + nz * Math.sin(k.travel)), power = Math.max(2, into);
      k.push.x += nx * Math.min(7, power * 0.5); k.push.z += nz * Math.min(7, power * 0.5); k.speed *= 0.55 + 0.35 * side;
      events.push({ type: 'bump', kart: k.id, other: null, power, x: q.x - nx, y: q.y + 0.5, z: q.z - nz });
    }
  }
}
