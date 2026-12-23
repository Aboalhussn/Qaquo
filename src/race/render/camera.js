// Low, springy chase camera. Frame-rate independent.
// The orbit angle hangs between where the kart points and where it really moves, so a drift shows the kart's side.
import { KART } from '../sim/config.js';

const UP = 2.1, BACK = 4.75, LOOK_AHEAD = 3.2, LOOK_UP = 1.42;
const FOV = 62, FOV_BOOST = 14, HFOV_MIN = 54, HFOV_MAX = 104, FOV_CAP = 84;
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createChaseCamera(camera) {
  let yaw = 0, yawV = 0, roadY = 0, lift = 0, liftV = 0, slope = 0, wide = 0, back = BACK, roll = 0, trauma = 0, time = 0, hint = -1, camHint = -1, ready = false;

  // Vertical fov that keeps a sensible horizontal view on tall and on very wide screens.
  const baseFov = () => {
    const a = camera.aspect || 1.78, v = h => 2 * Math.atan(Math.tan(h * RAD / 2) / a) / RAD;
    return clamp(FOV, Math.min(v(HFOV_MIN), FOV_CAP), v(HFOV_MAX));
  };
  // Exact critically damped spring; k is stiffness in rad/s.
  const spring = (x, v, k, dt) => { const e = Math.exp(-k * dt), t = (v + k * x) * dt; return [(x + t) * e, (v - k * t) * e]; };

  const wantYaw = (k, heading) => {
    if (k.spin > 0) return k.travel;                                   // spinning out: the view stays calm
    const w = clamp((Math.abs(k.speed) - 3) / 8, 0, 1) * (k.drift.on ? 0.72 : 0.45);
    return k.speed < 0 ? heading : heading + wrap(k.travel - heading) * w;
  };
  // Shorten the arm if a wall box stands between the kart and the camera.
  const wallLimit = (env, x, y, z, dx, dz, len) => {
    let best = len;
    for (const w of env.walls) {
      const ox = x - w.x, oz = z - w.z, far = w.hx + w.hz + len;
      if (ox > far || ox < -far || oz > far || oz < -far || y > w.y1 || y + UP < w.y0) continue;
      const c = Math.cos(w.rot || 0), s = Math.sin(w.rot || 0);
      const lx = ox * c - oz * s, lz = ox * s + oz * c, vx = dx * c - dz * s, vz = dx * s + dz * c;
      let a = 0, b = best;
      for (let i = 0; i < 2; i++) {
        const p = i ? lz : lx, v = i ? vz : vx, h = (i ? w.hz : w.hx) + 0.25;
        if (Math.abs(v) < 1e-5) { if (Math.abs(p) > h) b = -1; continue; }
        const t1 = (-h - p) / v, t2 = (h - p) / v; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2));
      }
      if (a > 0.05 && a <= b) best = Math.min(best, a);
    }
    return Math.max(1.6, best);
  };

  const api = {
    update(dt, k, env, pose) {
      dt = clamp(dt, 0, 0.1); time += dt;
      const g = env.ground(pose.x, pose.z, k.hint ?? hint); hint = g.i;
      const ramp = g.up;
      const road = g.y - ramp, up = Math.max(0, pose.y - road);
      // Hops stay under the dead zone, so the view does not bob; big jumps lift it softly.
      const wantLift = Math.max(0, up - 0.55) * 0.8, target = wantYaw(k, pose.heading);
      if (!ready) { yaw = target; yawV = liftV = 0; roadY = road; lift = wantLift; wide = 0; back = BACK; roll = 0; }

      let e, v; [e, v] = spring(wrap(yaw - target), yawV, k.drift.on ? 9 : 12, dt); yaw = target + e; yawV = v;
      roadY += (road - roadY) * ease(22, dt);
      [e, v] = spring(lift - wantLift, liftV, 9, dt); lift = wantLift + e; liftV = v;

      const speed = clamp(Math.abs(k.speed) / KART.topSpeed, 0, 1.4), quiet = calm();
      const push = k.boost.time > 0 && k.spin <= 0 ? clamp((k.boost.mult - 1) / 0.36, 0.5, 1) : 0;
      wide += (push - wide) * ease(push > wide ? 9 : 2.1, dt);
      const kick = wide * (quiet ? 0.4 : 1);

      // A phone held upright sees little to the sides: stand further back and higher, so the road ahead stays in view.
      const tall = clamp((1.1 - (camera.aspect || 1.78)) / 0.6, 0, 1), UP_ = UP + 0.75 * tall;
      const sx = Math.sin(yaw), sz = Math.cos(yaw);                    // from the kart towards the camera
      const wantBack = BACK + 2.4 * tall + 0.25 * Math.min(speed, 1) + 0.4 * kick, free = wallLimit(env, pose.x, pose.y + 0.6, pose.z, sx, sz, wantBack);
      back += (free - back) * (ready ? ease(free < back - 0.5 ? 25 : 6, dt) : 1);
      const cx = pose.x + sx * back, cz = pose.z + sz * back, cg = env.ground(cx, cz, camHint < 0 || !ready ? k.hint ?? -1 : camHint); camHint = cg.i;
      const cgy = cg.y - cg.up;
      slope += (clamp((road - cgy) / back, -0.35, 0.35) - slope) * (ready ? ease(6, dt) : 1);

      // Look a little above and ahead of the kart, following the hill.
      const y = Math.max(roadY + lift + UP_ - 0.12 * kick - slope * back * 0.6, cg.y + 0.9);
      camera.position.set(cx, y, cz);
      const lookY = roadY + lift + LOOK_UP + slope * LOOK_AHEAD * 0.8;

      trauma = Math.max(0, trauma - dt * 1.9);
      const sh = trauma * trauma * (quiet ? 0.15 : 1), life = quiet ? 0 : 0.012 * speed * speed + 0.02 * kick;
      const n1 = Math.sin(time * 47) * 0.6 + Math.sin(time * 71 + 2) * 0.4, n2 = Math.sin(time * 53 + 1) * 0.6 + Math.sin(time * 83) * 0.4;
      const ox = n1 * (sh * 0.34 + life), oy = n2 * (sh * 0.26 + life);
      camera.position.x += sz * ox; camera.position.z -= sx * ox; camera.position.y += oy;
      camera.up.set(0, 1, 0);
      camera.lookAt(pose.x - sx * LOOK_AHEAD + sz * ox * 0.4, lookY + oy * 0.4, pose.z - sz * LOOK_AHEAD - sx * ox * 0.4);
      const lean = (k.drift.on ? k.drift.side * 0.028 : 0) + k.steer * 0.01 * speed;
      roll += (lean * (quiet ? 0 : 1) - roll) * ease(5, dt);
      camera.rotateZ(-roll + n1 * sh * 0.035);

      const fov = Math.min(baseFov() + 2.5 * Math.min(speed, 1) + FOV_BOOST * kick, 98);
      if (Math.abs(fov - camera.fov) > 0.005) { camera.fov = fov; camera.updateProjectionMatrix(); }
      ready = true;
    },
    // Forget the past: the next update starts right behind the kart (race start, respawn).
    snap(k) {
      ready = false; hint = camHint = k?.hint ?? -1; trauma = 0;
    },
    // 0.2 light bump, 0.5 wall, 1 blast
    shake(amount) { trauma = Math.min(1, Math.max(trauma, Math.sqrt(clamp(amount, 0, 1)))); },
    // Optional: turns one frame's events into shakes for the kart being followed.
    onEvents(events, k) {
      for (const ev of events) {
        if (ev.type === 'bombBlast') {
          const d = Math.hypot(ev.x - k.position.x, ev.z - k.position.z); if (d < 30) api.shake(1 - d / 32);
        } else if (ev.type === 'bump' && (ev.kart === k.id || ev.other === k.id)) api.shake(clamp((ev.power || 0) / 25, 0.08, 0.35));
        else if (ev.kart !== k.id) continue;
        else if (ev.type === 'wall') api.shake(clamp((ev.power || 0) / 25, 0.08, 0.5));
        else if (ev.type === 'spin') api.shake(0.6);
        else if (ev.type === 'respawn') api.snap(k);
      }
    },
  };
  return api;
}
