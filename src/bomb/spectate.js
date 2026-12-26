// Two cameras that are not in my head: over the shoulder of whoever a late friend watches, and the last picture of a round, the winners dancing while the loser flies through the sky behind them.
import * as THREE from 'three';
import { RULES } from '../../shared/bomb/config.js';
import { rayHit } from '../../shared/bomb/sim.js';
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createSpectate({ camera, people, calm = false }) {
  const eye = new THREE.Vector3(), at = new THREE.Vector3(), d = new THREE.Vector3(); let yaw = 0, who = null, back = 3.4, orbit = null;
  const lens = f => { if (Math.abs(camera.fov - f) > 0.02) { camera.fov = f; camera.updateProjectionMatrix(); } };
  return {
    get on() { return !!orbit; }, reset() { who = null; orbit = null; },
    follow(p, dt, yard, sh) {
      const fresh = who !== p; if (fresh) { who = p; yaw = p.h; } yaw += wrap(p.h - yaw) * (1 - Math.exp(-5 * dt)); at.set(p.x + Math.cos(yaw) * 0.45, p.y + 1.75, p.z - Math.sin(yaw) * 0.45); d.set(Math.sin(yaw), 0.26, Math.cos(yaw)).normalize(); let want = 3.4;
      const h = rayHit(yard, at.x, at.y, at.z, d.x, d.y, d.z, want + 0.3, sh); if (h) want = Math.max(0.6, h.t - 0.3); back = want < back ? want : damp(back, want, 5, dt); eye.copy(at).addScaledVector(d, back); if (fresh) camera.position.copy(eye); else camera.position.lerp(eye, 1 - Math.exp(-14 * dt)); camera.up.set(0, 1, 0); camera.lookAt(at.x - d.x * 2, at.y - 0.25, at.z - d.z * 2); lens(66); camera.updateMatrixWorld();
    },
    // winners stand in a bow at the yard's own place for it; the losers cross the sky once more, now where everybody sees it
    begin(yard, winners, losers, floor) {
      const o = yard.podium, n = winners.length, f = { x: -Math.sin(o.yaw), z: -Math.cos(o.yaw) }, r = { x: -f.z, z: f.x }; orbit = { t: 0, o, f, r, n }; who = null;
      winners.forEach((p, i) => { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, wide = Math.min(2.3, 0.62 * (n - 1)), x = o.x + r.x * u * wide - f.x * (Math.abs(u) < 0.5 ? 0.55 : -0.1), z = o.z + r.z * u * wide - f.z * (Math.abs(u) < 0.5 ? 0.55 : -0.1); p.stand = { x, y: floor(x, o.y, z), z, h: o.yaw + u * 0.22 }; });
      losers.forEach((p, i) => { const s = i ? 1 : -1, X = (a, b) => o.x + f.x * a + r.x * b * s, Z = (a, b) => o.z + f.z * a + r.z * b * s; people.launch(p, X(-3, 7.5), 0, Z(-3, 7.5), X(-25, 17.5), 12.8, Z(-25, 17.5), 2.8 + i * 0.4, true); }); // to the right of the picture, the second one to the left
    },
    place(p) { const s = p.stand; if (!s) return; p.x = s.x; p.y = s.y; p.z = s.z; p.h = s.h; p.v = 0; p.vx = p.vy = p.vz = 0; p.flags = 0; p.seen = true; },
    scene(dt) { const q = orbit, u = 1 - Math.exp(-q.t * 1.3); q.t += dt; const a = calm ? 0 : -0.3 + q.t * 0.1, D = Math.min(5.7 + q.n * 0.3 - u, RULES.small - 0.8 - Math.hypot(q.o.x, q.o.z)) - u * 0.25 /* stays inside the closed line */, c = Math.cos(a), s = Math.sin(a), { o, f, r } = q; eye.set(o.x + (f.x * c + r.x * s) * D, o.y + 0.95 + u * 0.1, o.z + (f.z * c + r.z * s) * D); camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(o.x, o.y + 0.85 + D * 0.1, o.z); lens(54); camera.updateMatrixWorld(); },
  };
}
