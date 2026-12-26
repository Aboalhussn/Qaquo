// Draws one kart from its plain state, smoothed between physics steps.
import * as THREE from 'three';
import { SPIN_TIME } from '../sim/config.js';
import { lighter } from '../../world/core/lod.js';

const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export function createKartView(def, { quality = 'high', shadow = quality !== 'low', skin = 0 } = {}) {
  const model = def.build({ quality, skin }), group = new THREE.Group(), tilt = new THREE.Group();
  group.add(tilt); tilt.add(model.group);
  if (!shadow) model.group.traverse(o => { o.castShadow = false; }); // the soft blob in effects.js is enough
  const prev = { p: new THREE.Vector3(), q: new THREE.Quaternion(), h: 0 }, next = { p: new THREE.Vector3(), q: new THREE.Quaternion(), h: 0 };
  let roll = 0, pitch = 0, squash = 0, squashV = 0, lean = 0, look = 0, lastSpeed = 0, cheer = 0, trick = -1, scale = 1, fresh = true;

  let thin = null, isThin = false; // the lighter copy of each part
  let bits = null; // lamps, glass and the like: too small to see from afar
  const view = {
    group, model, position: group.position, heading: 0,
    // Call once after every physics step.
    capture(k) {
      prev.p.copy(next.p); prev.q.copy(next.q); prev.h = next.h;
      next.p.set(k.position.x, k.position.y, k.position.z); next.q.set(k.quaternion.x, k.quaternion.y, k.quaternion.z, k.quaternion.w); next.h = k.heading;
      if (fresh || prev.p.distanceToSquared(next.p) > 36) { prev.p.copy(next.p); prev.q.copy(next.q); prev.h = next.h; fresh = false; }
    },
    // For karts moved by other devices: they arrive smooth, so show them exactly where they are.
    place(k) { view.capture(k); prev.p.copy(next.p); prev.q.copy(next.q); prev.h = next.h; },
    event(e) {
      if (e.type === 'trick') trick = 0;
      if (e.type === 'land') squashV = -2.6; else if (e.type === 'hop') squashV = 1.5;
      else if (e.type === 'bump') squashV = -1; else if (e.type === 'trick' || (e.type === 'finish' && e.place <= 3)) cheer = e.type === 'trick' ? 0.7 : 4;
    },
    // Call once per drawn frame; alpha = how far between the last two steps.
    update(dt, k, alpha) {
      group.position.lerpVectors(prev.p, next.p, alpha); group.quaternion.slerpQuaternions(prev.q, next.q, alpha); view.heading = lerpAngle(prev.h, next.h, alpha);
      const gas = THREE.MathUtils.clamp((k.speed - lastSpeed) / Math.max(dt, 0.001), -40, 40); lastSpeed = k.speed;
      const drifting = k.drift.on ? k.drift.side : 0, fast = Math.min(1, Math.abs(k.speed) / 25);
      roll += ((k.steer * 0.07 + drifting * 0.1) * fast - roll) * ease(9, dt);         // leans out of the turn
      pitch += (THREE.MathUtils.clamp(gas * 0.0025 + (k.boost.time > 0 ? 0.05 : 0), -0.08, 0.1) - pitch) * ease(8, dt);
      for (let left = dt; left > 1e-6; left -= 0.02) { const h = Math.min(left, 0.02); squashV += (-squash * 260 - squashV * 16) * h; squash += squashV * h; } // springy body; in small steps, or it blows up below 12 pictures a second
      model.body.rotation.set(pitch, 0, roll); model.body.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5); model.body.position.y = Math.max(-0.05, squash * 0.2);
      const spinning = k.spin > 0 ? k.spin / SPIN_TIME : 0;
      tilt.rotation.y = spinning * spinning * Math.PI * 4;
      tilt.rotation.x = 0; tilt.rotation.z = 0; tilt.position.y = 0;
if (trick >= 0) { trick += dt / 0.62; const t = Math.min(1, trick); tilt.position.y = 0.25 * Math.sin(t * Math.PI); tilt.rotation.y = Math.PI * 2 * (t * t * (3 - 2 * t)) * (k.trick.spin < 0 ? -1 : 1); if (t >= 1) trick = -1; }
      scale += ((k.slow > 0 ? 0.9 : 1) - scale) * ease(8, dt); tilt.scale.setScalar(scale);
      model.setSteer(-k.steer * 0.42 + drifting * 0.3); model.roll(k.speed * dt); model.setBrake(k.speed > 1 && gas < -6);
      const d = model.driver; if (!d) return;
      cheer = Math.max(0, cheer - dt);
      lean += ((k.steer * 0.13 + drifting * 0.12) - lean) * ease(8, dt); look += ((-k.steer * 0.35 - drifting * 0.25) - look) * ease(7, dt);
      d.lean.rotation.set(k.boost.time > 0 ? 0.1 : 0, 0, -lean); d.head.rotation.set(cheer > 0 ? 0.25 + Math.sin(cheer * 18) * 0.08 : 0, look, lean * 0.6);
    },
    // For one of several views: d metres away, without lamps and glass beyond `near`, without wheels and faces well beyond that, nothing at all beyond `far`.
    detail(d, near, far) { if (!bits) { bits = [[], []]; model.group.traverse(o => { if (o.isMesh && !['paint', 'trim'].includes(o.name)) bits[['glass', 'lamp', 'brake', 'clear'].includes(o.name) ? 0 : 1].push(o); }); } group.visible = d < far; for (const o of bits[0]) o.visible = d < near; for (const o of bits[1]) o.visible = d < near * 2.6; },
    // One picture on a weak phone: from `at` metres on, two or three pixels at most are lost.
    light(d, at) {
      const on = d > (isThin ? at - 2 : at); if (on === isThin) return; isThin = on;
      if (!thin) { thin = []; model.group.traverse(o => { if (!o.isMesh) return; const q = lighter(o.geometry, 0.09); if (q) thin.push([o, o.geometry, q]); }); }
      for (const [o, full, less] of thin) o.geometry = on ? less : full;
    },
    dispose() { for (const [o, full, less] of thin ?? []) { o.geometry = full; less.dispose(); } model.dispose(); group.removeFromParent(); },
  };
  return view;
}
