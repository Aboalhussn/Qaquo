// The two ways to see a race: behind the kart (camera.js) or from the driver's seat.
//   const eye = createRaceCamera(camera);  eye.set('first' | 'third');  eye.update(dt, k, env, kartView)  once per drawn frame
// In the seat the world stays calm: hops are damped, a hit shakes the view a little, and the kart's spins and flips are not shown
// to the person inside (kartView.cockpit), because a spinning horizon makes people sick.
import * as THREE from 'three';
import { KART } from '../sim/config.js';
import { createChaseCamera } from './camera.js';

// Eyes in the kart's own space (metres), and how far down they look (radians). Set by looking at each kart: the hands on the wheel and the
// nose show at the bottom, and the road has the rest.
export const EYES = {
  sagr: { at: [0, 1.2, 0.36], down: -0.2 }, antar: { at: [0, 1.55, 0.4], down: -0.27 }, fil: { at: [0, 1.96, 0.3], down: -0.22 },
  zarafa: { at: [0, 1.36, 0.36], down: -0.19 }, jamal: { at: [0, 1.52, 0.02], down: -0.24 }, tuktuk: { at: [0, 1.26, 0.36], down: -0.18 },
};
const FOV = 66, HFOV_MIN = 62, HFOV_MAX = 98, FOV_CAP = 88, BOOST = 8, NEAR = 0.12, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (rate, dt) => 1 - Math.exp(-rate * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createRaceCamera(camera) {
  const chase = createChaseCamera(camera), near = camera.near, eye = new THREE.Vector3(), f = new THREE.Vector3(), r = new THREE.Vector3();
  let first = false, ready = false, yaw = 0, pitch = 0, bank = 0, bob = 0, lastY = 0, look = 0, way = 0, wide = 0, trauma = 0, time = 0;
  const lens = n => { camera.near = n; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); };

  function sit(dt, k, kart) {
    dt = clamp(dt, 0, 0.1); time += dt; const quiet = calm(), e = EYES[k.kart] ?? EYES.sagr, q = kart.group.quaternion, fast = clamp(Math.abs(k.speed) / KART.topSpeed, 0, 1.3);
    // Eyes turn a little towards where the kart really goes, so the road stays in sight in a drift. A spin or a wall changes that way at once: the eyes follow it slowly.
    const wantLook = k.spin > 0 || k.speed < 3 ? 0 : k.drift.on ? 0.55 : 0.3; look = ready ? look + (wantLook - look) * ease(2.5, dt) : wantLook;
    way = ready ? way + clamp(wrap(k.travel - way), -2.45 * dt, 2.45 * dt) : k.travel;
    const slide = clamp(wrap(way - kart.heading), -0.5, 0.5) * look;
    const wantYaw = kart.heading + slide - k.steer * 0.05 * fast;
    f.set(0, 0, -1).applyQuaternion(q); r.set(1, 0, 0).applyQuaternion(q);
    const wantPitch = Math.asin(clamp(f.y, -1, 1)) * 0.8, wantBank = clamp(Math.asin(clamp(r.y, -1, 1)) * 0.3 - (quiet ? 0 : (k.drift.on ? k.drift.side * 0.03 : 0) + k.steer * 0.012 * fast), -0.09, 0.09);
    if (!ready) { yaw = wantYaw; pitch = wantPitch; bank = wantBank; bob = 0; lastY = kart.position.y; wide = 0; }
    yaw += wrap(wantYaw - yaw) * ease(16, dt); pitch += (wantPitch - pitch) * ease(9, dt); bank += (wantBank - bank) * ease(7, dt);
    bob = clamp((bob + lastY - kart.position.y) * Math.exp(-11 * dt), -0.1, 0.1); lastY = kart.position.y; // the neck takes the small bumps

    const push = k.boost.time > 0 && k.spin <= 0 ? clamp((k.boost.mult - 1) / 0.36, 0.5, 1) * (quiet ? 0.3 : 1) : 0; wide += (push - wide) * ease(push > wide ? 8 : 2.2, dt);
    trauma = Math.max(0, trauma - dt * 2.2); const sh = trauma * trauma * (quiet ? 0.15 : 1), life = quiet ? 0 : 0.0025 * fast * fast;
    const n1 = Math.sin(time * 41) * 0.6 + Math.sin(time * 67 + 2) * 0.4, n2 = Math.sin(time * 47 + 1) * 0.6 + Math.sin(time * 73) * 0.4;
    eye.set(...e.at).multiplyScalar(kart.size).applyQuaternion(q);
    camera.position.copy(kart.position).add(eye); camera.position.y += bob + n2 * (sh * 0.05 + life);
    camera.rotation.set(pitch + e.down + n2 * sh * 0.03, yaw + n1 * sh * 0.022, bank + n1 * sh * 0.02, 'YXZ');
    const a = camera.aspect || 1.78, v = h => 2 * Math.atan(Math.tan(h * RAD / 2) / a) / RAD, fov = clamp(FOV, Math.min(v(HFOV_MIN), FOV_CAP), v(HFOV_MAX)) + BOOST * wide;
    if (Math.abs(fov - camera.fov) > 0.005) { camera.fov = fov; camera.updateProjectionMatrix(); }
    ready = true;
  }

  const api = {
    get first() { return first; },
    set(v) { if ((v === 'first') === first) return; first = !first; ready = false; trauma = 0; if (!first) { lens(near); camera.rotation.order = 'XYZ'; chase.snap(last); } else lens(NEAR); },
    update(dt, k, env, kart) { last = k; if (first) sit(dt, k, kart); else chase.update(dt, k, env, { x: kart.position.x, y: kart.position.y, z: kart.position.z, heading: kart.heading }); },
    snap(k) { last = k; ready = false; trauma = 0; chase.snap(k); },
    shake(a) { trauma = Math.min(1, Math.max(trauma, Math.sqrt(clamp(a, 0, 1)))); chase.shake(a); },
    onEvents(events, k) {
      chase.onEvents(events, k); if (!first) return;
      for (const ev of events) {
        if (ev.type === 'bombBlast') { const d = Math.hypot(ev.x - k.position.x, ev.z - k.position.z); if (d < 30) api.shake(1 - d / 32); }
        else if (ev.type === 'bump' && (ev.kart === k.id || ev.other === k.id)) api.shake(clamp((ev.power || 0) / 25, 0.08, 0.35));
        else if (ev.kart !== k.id) continue;
        else if (ev.type === 'wall') api.shake(clamp((ev.power || 0) / 25, 0.08, 0.5)); else if (ev.type === 'spin') api.shake(0.7); else if (ev.type === 'land') api.shake(0.12); else if (ev.type === 'respawn') api.snap(k);
      }
    },
  };
  let last = null; return api;
}
