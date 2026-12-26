// Where a shot has to be sent so that it meets what the crosshair is on. Plain maths, no three.js.
import { BODY, SLIDE, tallOf } from './config.js';
import { SHOT_GRAVITY, sees } from './sim.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;

// Angles that bring a shot from m through the point p, with its fall taken into account. Also right for a shot that flies straight.
export function solve(spec, m, p, out = { yaw: 0, pitch: 0 }) {
  const x = p.x - m.x, y = p.y - m.y, z = p.z - m.z, d = Math.max(0.05, hyp(x, z)), g = SHOT_GRAVITY * (spec.drop || 0), v2 = spec.speed * spec.speed, q = v2 * v2 - g * (g * d * d + 2 * y * v2);
  out.yaw = Math.atan2(-x, -z); out.pitch = Math.atan(q > 0 ? (g * d * d + 2 * y * v2) / (d * (v2 + Math.sqrt(q))) : v2 / (g * d)); return out;
}
// How long this weapon's shot needs for d metres
export const flight = (spec, d) => (spec.instant ? 0 : spec.turn ? (spec.speed - Math.sqrt(Math.max(0, spec.speed * spec.speed - 2 * spec.turn * d))) / spec.turn : d / spec.speed);
// Where a point on somebody walking at vx, vz will be when the shot arrives. An instant shot goes to where they are.
export function meet(spec, m, p, vx, vz) {
  if (spec.instant) return p; const v = hyp(vx, vz), k = v > SLIDE.top ? SLIDE.top / v : 1; let T = 0, x = p.x, z = p.z;
  for (let i = 0; i < 4; i++) { T = Math.min(0.9, flight(spec, hyp(x - m.x, p.y - m.y, z - m.z))); x = p.x + vx * k * T; z = p.z + vz * k * T; }
  return { x, y: p.y, z };
}
// Help for thumbs: the person the crosshair (ray o, unit d) passes close by (o level with the shooter, so nobody behind them counts), and the point on them the shot should go to. The gap beside the
// body may be up to spec.help degrees and never more than HELP_MAX metres, so a far target is no gift; height is kept, but it never makes a head hit.
export const HELP_MAX = 0.4;
export function helped(spec, o, d, list, max = Infinity) {
  let best = null, least = 1; const flat = d.x * d.x + d.z * d.z; if (flat < 1e-6 || !spec.help) return null;
  for (const t of list) {
    const k = ((t.x - o.x) * d.x + (t.z - o.z) * d.z) / flat; if (k < 0.5 || k > max) continue; const side = hyp(o.x + d.x * k - t.x, o.z + d.z * k - t.z), y = o.y + d.y * k;
    const gap = hyp(Math.max(0, side - BODY.radius), Math.max(0, t.y - y, y - t.y - tallOf(t.flags))), room = Math.min(HELP_MAX, Math.tan(spec.help * Math.PI / 180) * k); if (gap >= room * least) continue;
    least = gap / room; best = { who: t, x: t.x, y: clamp(y, t.y + 0.55, t.y + Math.min(1.15, tallOf(t.flags) * 0.75)), z: t.z };
  }
  return best;
}
// Nothing between the barrel and this point?
export const open = (arena, m, p) => sees(arena, m.x, m.y, m.z, p.x, p.y, p.z);
