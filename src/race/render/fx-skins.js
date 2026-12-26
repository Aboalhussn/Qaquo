// What a kart in a skin does when it drives: its own flame, trail, ribbons, drift bits and, for the legends, its own show for a trick, a rocket start and the finish.
// The recipes are data (src/skins/boost.js); effects.js calls this and keeps everything that has a meaning (the light at the pipes and on the road in the colour of the boost, the drift colours).
// Costs one more draw call (ribbons) for all karts together, and only while one of them boosts.
import { SHAPE } from './fx-particles.js';
import { PIC, MOVE } from './fx-pictures.js';
import { FLAME } from './fx-flames.js';
import { createRibbons, RIBBON } from './fx-ribbons.js';

const rnd = (a, b) => a + (b - a) * Math.random(), pick = l => l[Math.random() * l.length | 0], shapeOf = p => PIC[p] ?? SHAPE[p];

export function createSkinFx(scene, { parts, flames, at, due, count, low }) {
  const ribbons = createRibbons(scene, low ? { max: 220, step: 1.1 } : { max: 400, step: 0.65 });
  // One bit of a skin, from v (world) with the speed of the kart m times `keep`
  const bit = (m, v, b, vx, vy, vz, keep, grow = 1, color = 0) => {
    const s = rnd(b.size[0], b.size[1]) * grow, k = b.move ? MOVE[b.move] : 0;
    parts.emit(v.x, v.y, v.z, m.vx * keep + vx, vy, m.vz * keep + vz, rnd(b.life[0], b.life[1]), s, s * (b.grow ?? 0.8), color || pick(b.color), b.alpha ?? 1, shapeOf(b.pic), b.light ?? 0, b.drag ?? 0.6, b.fall ?? 2, b.floor === false ? -1e6 : m.floor + s * 0.6, b.long ?? 0, k);
  };
  const recall = m => m.ribbons ??= (m.look.ribbons ?? []).flatMap(r => (r.x ? [1, -1] : [1]).map(side => ({ r, side, on: false, kind: RIBBON[r.kind], life: r.life, a: r.a, b: r.b, wide: r.wide * 2, power: 1 })));

  // The three shows. Things fly up and out beside and behind the kart, never into the driver's view ahead.
  const show = (m, how, n, up = 1, from = 0, to = n) => {
    const L = m.look.show, R = m.right, B = m.back; if (!L) return; const v = at(m, 0, 0.75, 0.55), o = { x: v.x, y: v.y, z: v.z };
    for (let i = from; i < to; i++) {
      const b = L[(i >> 1) % L.length], s = i % 2 ? 1 : -1, q = i / n; let x, y, z;
      if (how === 'wing') { const a = 0.12 + q * 1.15, f = rnd(4.2, 5.4); x = s * Math.cos(a) * f; y = Math.sin(a) * f * 0.75 + 0.8; z = 1.2 - q; }        // two fans, like wings opened once
      else if (how === 'ring') { const a = q * 6.283, f = 4.2; x = Math.cos(a) * f; y = Math.sin(a) * f * 0.62 + 1; z = 0.6; }                             // a wheel round the kart
      else if (how === 'spring') { const a = q * 12.57, f = 1.2 + q * 1.8; x = Math.cos(a) * f; y = 2.4 + q * 2.6; z = Math.sin(a) * f * 0.7 + 0.8; }       // a spiral that climbs
      else { const a = rnd(0, 6.283), f = rnd(1.4, 3.6); x = Math.cos(a) * f; y = rnd(2.2, 4.6); z = Math.abs(Math.sin(a)) * f; }                           // a fountain
      bit(m, o, b, R.x * x + B.x * z, y * up, R.z * x + B.z * z, 0.97, 1.25);
    }
  };

  return {
    ribbons,
    begin(t) { ribbons.begin(t); },
    // p: strength 0.55..1.1, on: the boost is running (after it the flame only goes out)
    boost(m, dt, p, on, hiss) {
      const L = m.look, F = L.flame, from = L.from ?? [[m.ex, m.ey, m.ez, 1]];
      for (const [x, y, z, size = 1, long = size] of from) for (let s = x ? -1 : 1; s <= 1; s += 2) {
        const v = at(m, s * x, y, z); flames.add(v.x, v.y, v.z, m.q, 0.25 * (0.55 + 0.45 * p) * (F.wide ?? 1) * size, 1.55 * p * hiss * (F.long ?? 1) * long, Math.min(1, m.flame * 1.3), F.a, m.seed + s, FLAME[F.form], F.solid ?? 0.9, F.b, s);
      }
      if (m.near) for (const w of recall(m)) {
        const r = w.r, h = r.wide * (0.6 + 0.4 * p), c = Math.cos(r.tilt ?? 0) * h, u = Math.sin(r.tilt ?? 0) * h, y = r.ground ? 0.05 : r.y; w.power = (r.power ?? 1) * Math.min(1, m.flame * 1.2); w.life = r.life * (0.55 + 0.45 * p);
        const lay = on && !(low && r.rich) && (!r.ground || m.k.grounded), a = at(m, w.side * (r.x || 0) - c, y - u * w.side, r.z), ax = a.x, ay = a.y, az = a.z, b = at(m, w.side * (r.x || 0) + c, y + u * w.side, r.z); ribbons.lay(w, lay, ax, ay, az, b.x, b.y, b.z);
      } else if (m.ribbons) for (const w of m.ribbons) w.on = false;
      if (!on || !m.near) return;
      const owed = m.owed ??= {};
      (L.trail ?? []).forEach((b, i) => {
        if (low && b.rich) return; let n = due(owed, i, b.rate * (0.3 + 1.2 * p), dt);
        while (n--) {
          const wheel = b.at === 'wheel', [x, y, z] = wheel ? [m.wx, 0, m.wz + 0.3] : pick(from), s = Math.random() < 0.5 ? -1 : 1, v = at(m, s * (b.at === 'wide' ? m.hw * rnd(0.5, 1) : x) + rnd(-0.08, 0.08), wheel ? 0.15 : b.at === 'wide' ? 0.55 : y + rnd(-0.06, 0.08), wheel ? z : z + 0.35), out = (b.out ?? 1) * rnd(0.2, 1) * (Math.random() < 0.75 ? s : -s);
          bit(m, v, b, m.right.x * out + rnd(-0.3, 0.3), rnd(...(b.up ?? [-0.2, 1.4])), m.right.z * out + rnd(-0.3, 0.3), b.keep ?? 0.85);
        }
      });
      // heavy karts: the ground answers, one side after the other
      if (L.thump && m.k.grounded && due(owed, 'thump', low ? 14 : 7, dt)) {
        const s = owed.side = -(owed.side ?? 1), v = at(m, s * m.wx, 0, m.wz), x = v.x, z = v.z, n = count(9);
        for (let i = 0; i < n; i++) { const a = i / n * 6.283; parts.emit(x, m.floor + 0.14, z, m.vx * 0.5 + Math.cos(a) * 2.4, rnd(0.4, 1.1), m.vz * 0.5 + Math.sin(a) * 2.4, rnd(0.35, 0.55), 0.18, rnd(0.5, 0.75), L.thump, 0.62, SHAPE.puff, 0, 2.2, -0.4, m.floor - 0.05, 0, 1); }
      }
    },
    // The moment a boost begins: a few of its own bits, more for a bigger one
    pop(m, kind) {
      const L = m.look, v = at(m, 0, m.ey, m.ez + 0.25), o = { x: v.x, y: v.y, z: v.z }, l = (L.trail ?? []).filter(b => b.at !== 'wheel'); if (!l.length) return;
      for (let i = count(10); i--;) { const a = rnd(0, 6.283), f = rnd(1.6, 3.6); bit(m, o, l[i % l.length], m.right.x * Math.cos(a) * f, Math.abs(Math.sin(a)) * f * 0.8 + 0.4, m.right.z * Math.cos(a) * f, 0.85, 1.15); }
      if (kind === 'rocket' && L.show) { m.fan = { how: L.start ?? 'fountain', n: count(26), up: 0.7, i: 0 }; for (let i = count(12); i--;) parts.emit(o.x + rnd(-0.7, 0.7), m.floor + rnd(0.15, 0.4), o.z + rnd(-0.7, 0.7), m.back.x * rnd(1, 5) + rnd(-2.4, 2.4), rnd(0.2, 0.9), m.back.z * rnd(1, 5) + rnd(-2.4, 2.4), rnd(0.6, 1), 0.35, rnd(0.9, 1.4), L.smoke, 0.7, SHAPE.puff, 0, 2.2, -0.6, m.floor - 0.05, 0, 1); }
    },
    trick(m) { m.fan = { how: m.look.trick ?? 'ring', n: count(26), up: 1, i: 0 }; },
    // Every picture. A show comes out within a fifth of a second and not all at once, so it stays round a kart that turns.
    frame(m, dt) {
      const f = m.fan; if (f) { const to = Math.min(f.n, f.i + Math.max(1, Math.round(f.n * dt / 0.2))); if (dt > 0) { show(m, f.how, f.n, f.up, f.i, to); f.i = to; } if (f.i >= f.n) m.fan = null; }
      if (m.party <= 0) return; m.party -= dt; const n = due(m.owed ??= {}, 'party', 34, dt); if (n) show(m, 'fountain', n);
    },
    // A drift bit in the colour of the level it has reached
    drift(m, v, level, color, vx, vy, vz) { const b = m.look.bit; parts.emit(v.x, m.floor + 0.18, v.z, vx, vy, vz, rnd(0.35, 0.55), 0.07 + level * 0.03, 0.05, color, 1, shapeOf(b.pic), 0, 1.3, 7, m.floor + 0.08, 0, MOVE[b.move ?? 'spin']); },
    dispose() { ribbons.dispose(); },
  };
}
