// زقورة الغروب: a stepped temple at sunset. Three terraces, a tunnel with a chamber through its foot, two old houses with roofs
// that reach the first terrace over a plank, and two dug pits. Everything twice, turned half around the middle.
import { Plan, noise, smooth } from './plan.js';
export const T1 = 3, T2 = 5.4, T3 = 7.2, PIT = -2.3;
export default function ziggurat({ r }) {
  const P = new Plan({ id: 'ziggurat', r }), pit = (x, z) => { const u = Math.abs(x + 25), v = Math.abs(z - 18); return Math.min(1 - Math.max(0, Math.min(1, v - 4)), Math.max(0, Math.min(1, (10 - u) / 5))); };
  P.height = (x, z) => { const d = Math.hypot(x, z), p = Math.max(pit(x, z), pit(-x, -z)); if (p > 0) return PIT * p; const flat = Math.max(Math.abs(x) < 33 && Math.abs(z) < 25 ? 1 - smooth(18, 25, Math.abs(z)) * 0.8 : 0, 0); return (noise(x * 0.16 + 5, z * 0.16 + 9) * 0.3) * (1 - flat) + smooth(34, 42, d) * 0.7; };
  const on = (x, z) => P.height(x * P.side, z * P.side), low = (x, z, w, d, h, o) => P.box(x, z, w, d, on(x, z) - 0.6, h + 0.6, o);
  // the temple
  P.box(0, 0, 8, 8, T1 - 0.45, 0.45, { t: 'ceiling' });
  P.pair(() => {
    P.box(0, 7.5, 28, 7, -1, T1 + 1, { t: 'tier', n: 1 }); for (const x of [-9, 9]) P.box(x, 2.85, 10, 2.3, -1, T1 + 1, { t: 'tier', n: 1, in: true }); P.box(9, 0, 10, 3.4, T1 - 0.45, 0.45, { t: 'ceiling' });
    P.stairs(0, 14.8, 6, [0, -1], 0, T1, { base: -0.5 }); for (const x of [-3.5, 3.5]) { P.box(x, 12.9, 1, 3.8, -0.5, 2.1, { t: 'cheek' }); P.drum(x, 14.25, 0.42, 1.6, 1.3, { t: 'urn' }); }
    P.stairs(15.2, -10.5, 2.4, [0, 1], 0, T1, { base: -0.5 }); P.box(15.2, -5.6, 2.4, 2.2, -0.5, T1 + 0.5, { t: 'landing' });
    P.stairs(11.04, 2.5, 3, [-1, 0], T1, T2, { base: T1 - 0.1 }); P.stairs(-1.8, 4.88, 2.6, [0, -1], T2, T3, { base: T2 - 0.1 });
    for (const [x, w] of [[6.2, 4], [11.9, 3.4], [-6, 3.6], [-11.6, 4]]) P.box(x, 10.7, w, 0.6, T1, 0.95, { t: 'parapet' }); for (const [z, w] of [[4.4, 3.4], [-1.6, 3]]) P.box(13.7, z, 0.6, w, T1, 0.95, { t: 'parapet' });
    P.box(4.6, 6.1, 4, 0.55, T2, 0.95, { t: 'parapet' }); P.box(-6, 6.1, 3, 0.55, T2, 0.95, { t: 'parapet' }); P.box(7.7, -3.4, 0.55, 3.4, T2, 0.95, { t: 'parapet' });
    P.drum(3.2, 1.95, 0.34, T3, 2.6, { t: 'pillar' }); P.drum(-3.2, 1.95, 0.34, T3, 2.6, { t: 'pillar' });
    P.box(-10.5, 8, 1.6, 1.6, T1, 1.1, { t: 'planter' }); P.box(5.6, 8.6, 1.3, 1.3, T1, 1.15, { t: 'crate' });
  });
  P.box(0, 0, 16, 12.8, T1, T2 - T1, { t: 'tier', n: 2 }); P.box(0, 0, 8, 5.2, T2, T3 - T2, { t: 'tier', n: 3 }); P.box(0, 0, 7.8, 5.2, T3 + 2.6, 0.45, { t: 'roof' }); P.box(0, 0, 1.7, 1.1, T3, 1.05, { t: 'altar' });
  P.pair(() => {
    // the old house: x 19..30, z 8..18, a roof over its northern half, a yard with the steps in the other
    const W = (x, z, w, d, h, o) => P.box(x, z, w, d, -0.6, h + 0.6, { t: 'mud', ...o }), H = 3;
    W(19.3, 11, 0.6, 6, 2.75); W(19.3, 17.4, 0.6, 1.2, 2.4); P.box(19.3, 15.4, 0.6, 2.8, 2.35, 0.75, { t: 'lintel' }); W(20.4, 17.7, 2.8, 0.6, 3.1); W(27.4, 17.7, 5.2, 0.6, 2.2); W(29.7, 15.1, 0.6, 5.8, 3.3); W(29.7, 8.75, 0.6, 1.5, 2.75); P.box(29.7, 10.85, 0.6, 2.7, 2.2, 0.55, { t: 'lintel' });
    W(21.2, 8.3, 4.4, 0.6, 2.75); W(28.2, 8.3, 3.6, 0.6, 2.75); W(24.9, 8.3, 3, 0.6, 1.1); P.box(24.9, 8.3, 3, 0.6, 2.3, 0.45, { t: 'lintel' }); W(23.4, 12.9, 0.7, 0.7, 2.75, { t: 'post' });
    P.box(24.5, 10.6, 11, 5.2, H - 0.25, 0.25, { t: 'flat' }); P.stairs(28.4, 17, 2, [0, -1], 0, H, { base: -0.5 });
    P.box(16.6, 10, 5.3, 2, H - 0.2, 0.2, { t: 'plank' }); P.box(29.7, 10.6, 0.6, 5.2, H, 0.8, { t: 'parapet', mud: true }); P.box(25.2, 8.3, 4.4, 0.6, H, 0.8, { t: 'parapet', mud: true }); P.box(22.4, 11.6, 1.4, 1, H, 1.1, { t: 'crates' });
    P.box(22, 15.2, 1.3, 1.3, -0.2, 1.35, { t: 'crate' }); P.drum(26, 9.4, 0.45, -0.2, 1.3, { t: 'jar' }); P.drum(27, 9.5, 0.4, -0.2, 1.1, { t: 'jar' });
    // the pit, a plank across it and what was dug out
    P.box(-25, 18, 2.2, 10.6, -0.16, 0.22, { t: 'plank' }); P.box(-20.8, 16.4, 0.7, 3.4, PIT - 0.4, 1.5, { t: 'dug' }); P.box(-28.9, 19.6, 0.7, 3.4, PIT - 0.4, 1.5, { t: 'dug' }); P.box(-25.1, 20.9, 3, 0.7, PIT - 0.4, 1.3, { t: 'dug' });
    low(-20.5, 24.6, 4.6, 1, 1.15, { t: 'pile' }); low(-30.8, 11.2, 1, 3.6, 1.15, { t: 'pile' }); low(-17.5, 11.2, 1.2, 1.2, 1.2, { t: 'crate' });
    low(-24.5, 10.2, 5, 0.8, 2.3, { t: 'mud' }); low(-14.6, 27.2, 1.7, 1.7, 2.2, { t: 'idol' });
    // columns of the old street in the east, low walls and jars in the south
    for (const [x, z, h] of [[33.2, 1.6, 2.2], [33.2, -4.2, 4.2], [33.2, -9.8, 4.2], [27.4, -1.2, 1.1], [27.4, -7, 4.2]]) P.drum(x, z, 0.72, on(x, z) - 0.5, h + 0.5, { t: 'column', h }); P.box(33.2, -7, 1.3, 7.4, 4.2 + on(33, -7), 0.7, { t: 'beam' });
    low(29.7, 3.2, 4, 0.8, 1.15, { t: 'mud' }); low(22, 1.6, 0.9, 4.2, 1.15, { t: 'pile' }); low(21.5, -6.4, 1.3, 2.6, 1.3, { t: 'crates' });
    low(8.4, 21.2, 5.6, 0.8, 1.15, { t: 'mud' }); low(-7.2, 19.8, 0.8, 4.4, 2.2, { t: 'mud' }); low(-9.9, 27.6, 5, 0.8, 1.15, { t: 'mud' }); low(4.4, 27.6, 1.3, 1.3, 1.2, { t: 'crate' }); low(1.2, 21.8, 1.5, 1.5, 1.1, { t: 'planter' });
    // the diggers' camp: a cloth on four poles over tables
    const cy = on(17, 27); for (const [x, z] of [[14.5, 24.8], [19.5, 24.8], [14.5, 29.2], [19.5, 29.2]]) P.box(x, z, 0.16, 0.16, cy - 0.4, 2.9, { t: 'pole' }); P.box(17, 27, 5.6, 5, cy + 2.5, 0.12, { t: 'canopy' }); low(16, 27.2, 2.6, 1.1, 0.95, { t: 'table' }); low(18.9, 28, 1.1, 1.1, 1.1, { t: 'crate' }); low(25.4, 27.4, 1, 3.6, 1.2, { t: 'pile' }); low(28.4, 23, 1.2, 1.2, 1.2, { t: 'crate' });
    for (const [x, z, h] of [[-13.6, 21.8, 6.5], [27.8, 25.6, 7], [35.2, -13.2, 6]]) P.drum(x, z, 0.26, on(x, z) - 0.4, 5, { t: 'palm', h });
    for (const x of [-5.4, 5.4]) P.box(x, 39.8, 3.6, 2.4, -0.5, 9.2, { t: 'tower' }); P.box(0, 39.7, 7.2, 1.9, -0.5, 5.7, { t: 'door' }); P.box(14.32, 2.05, 0.62, 0.7, -0.5, 3.05, { t: 'jamb' }); P.box(14.32, -2.05, 0.62, 0.7, -0.5, 3.05, { t: 'jamb' });
    // back and return
    P.spawn(0.5, 34).spawn(13, 34.5).spawn(-15.5, 33).spawn(36.5, 5.4).spawn(-37, 9).spawn(30.6, 21.5).crate('ammo', 23, 10.4, 0).crate('health', 30.6, -4).crate('balloon', 6.6, 4.8, T2);
  });
  P.crate('ammo', 0, 0, 0); P.pair(() => P.crate('ammo', -23.5, 18.4, PIT));
  // the town wall all around
  const n = 40; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, x = Math.sin(a) * 40.4, z = Math.cos(a) * 40.4, gate = Math.abs(Math.sin(a)) < 0.2, h = gate ? 6.4 : 3.8 + Math.floor(noise(k * 1.7, 3) * 5) * 0.45; P.box(x, z, 6.7, 1.8, -1.8, h + 1.8, { t: gate ? 'gate' : 'rim', rot: a, k }); if (!gate && k % 2) P.box(Math.sin(a) * 39.4, Math.cos(a) * 39.4, 1.7, 0.5, -1.8, h + 2.4, { t: 'rib', rot: a }); }
  return P.finish();
}
