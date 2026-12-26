// محطة الثلج: a railway station on a snowy evening. A train one can walk through between two platforms, a footbridge over everything
// with a platform roof to walk on, goods wagons, a hall with doors on three sides and a yard. Turned half around the middle.
import { Plan, noise, smooth } from './plan.js';
export const PLAT = 0.85, FLOOR = 0.9, ROOF = 3.6, BRIDGE = 5.2;
export default function station({ r }) {
  const P = new Plan({ id: 'station', r });
  P.height = (x, z) => { const a = Math.abs(z), yard = smooth(14.5, 18, a) * (1 - smooth(39, 42, Math.hypot(x, z)) * 0.4), ends = smooth(29, 33, Math.abs(x)) * (a < 14 ? 0.35 : 0); const inHall = (s => { const X = x * s, Z = z * s; return X > 6.5 && X < 27.5 && Z > 18 && Z < 30.5; }); return inHall(1) || inHall(-1) ? 0.05 : noise(x * 0.17 + 3, z * 0.17 + 8) * 0.5 * Math.max(yard, ends) + smooth(35, 42, Math.hypot(x, z)) * 0.6 * yard; };
  const on = (x, z) => P.height(x * P.side, z * P.side), low = (x, z, w, d, h, o) => P.box(x, z, w, d, on(x, z) - 0.5, h + 0.5, o);
  // the handrails of the bridge steps, two steps to a piece
  const hand = (x, z, n, run, y0) => { const up = (BRIDGE - y0) / n; for (let k = 0; k < n; k += 2) for (const s of [-1, 1]) { const top = BRIDGE - k * up; P.box(x + (k + 1) * run, z + s * 1.06, run * 2, 0.08, top - up * 2, up * 2 + 0.85, { t: 'part' }); } };
  const bench = (x, z, w, d, y, h) => { P.box(x, z, w, d, y, h, { t: 'bench', solid: false }); const f = Math.max(y, 0.05); P.box(x, z, w, d, y, f - y + 0.48, { t: 'part' }); P.box(x, z, w > d ? w : 0.16, w > d ? 0.16 : d, f + 0.4, y + h - f - 0.4, { t: 'part' }); };
  P.box(0, 0, 2.6, 33, BRIDGE - 0.25, 0.25, { t: 'bridge' });
  P.pair(() => {
    // the platform, its steps
    P.box(0, 5, 52, 6, -0.4, PLAT + 0.4, { t: 'platform' }); for (const s of [-1, 1]) P.stairs(s * 27.14, 5, 5, [-s, 0], 0.02, PLAT, { base: -0.3 }); for (const x of [-20, 12.5]) P.stairs(x, 9.14, 3, [0, -1], 0, PLAT, { base: -0.3 });
    // a carriage: floor, walls with open windows, two doors on each side, benches, a roof
    const x0 = 1.8, x1 = 17.8, mid = (x0 + x1) / 2; P.box(mid, 0, 16, 3.2, -0.2, FLOOR + 0.2, { t: 'floor' }); P.box(mid, 0, 16.3, 3.4, ROOF - 0.3, 0.3, { t: 'carroof' });
    for (const s of [-1, 1]) { const Z = s * 1.52; for (const [a, b, k] of [[x0, 3.2, 1], [4.9, 6.1, 1], [6.1, 7.9, 0], [7.9, 8.3, 1], [8.3, 10.1, 0], [10.1, 10.5, 1], [10.5, 12.3, 0], [12.3, 13.7, 1], [15.4, x1, 1]]) { P.box((a + b) / 2, Z, b - a, 0.16, FLOOR, k ? ROOF - 0.3 - FLOOR : 0.95, { t: 'carwall', full: !!k }); if (!k) P.box((a + b) / 2, Z, b - a, 0.16, 2.75, ROOF - 0.3 - 2.75, { t: 'carwall', full: false }); } for (const x of [4.05, 14.55]) { P.box(x, Z, 1.7, 0.16, 2.95, ROOF - 0.3 - 2.95, { t: 'carwall' }); P.box(x, s * 1.86, 1.6, 0.56, 0.5, PLAT - 0.5 + 0.03, { t: 'sill' }); } }
    P.box(x1 - 0.08, 0, 0.16, 2.9, FLOOR, ROOF - 0.3 - FLOOR, { t: 'carwall', full: true }); for (const z of [-1.05, 1.05]) P.box(x0 + 0.08, z, 0.16, 0.9, FLOOR, ROOF - 0.3 - FLOOR, { t: 'carwall', full: true });
    P.box(7, 1.05, 1.8, 0.8, FLOOR, 1, { t: 'seat' }); P.box(9.2, -1.05, 1.8, 0.8, FLOOR, 1, { t: 'seat' }); P.box(11.4, 1.05, 1.8, 0.8, FLOOR, 1, { t: 'seat' }); P.box(16.6, -0.95, 1.3, 1, FLOOR, 1.1, { t: 'trunks' });
    // the engine in front of it, buffers, goods wagons on the outer line
    P.box(22.9, 0, 8.6, 2.5, -0.2, 1.2, { t: 'engine' }); for (const [w, a, h] of [[2.3, 1, 2.4], [1.9, 2.4, 2.68], [1.4, 2.68, 2.94], [0.76, 2.94, 3.12]]) P.box(23.9, 0, 6.5, w, a, h - a, { t: 'part' }); P.box(23.9, 0, 0.8, 0.8, 3.1, 0.5, { t: 'part' }); P.box(26, 0, 0.8, 0.8, 3.1, 1.2, { t: 'part' }); P.box(20.2, 0, 3, 3, 3.1, 0.75, { t: 'cab' }); P.box(18.2, 0, 0.84, 2.4, -0.2, 1.05, { t: 'couple' }); P.box(27.7, 0, 1, 2.7, -0.2, 1.3, { t: 'plough' });
    for (const z of [-1.62, 1.62]) P.box(21.9, z, 8.2, 0.76, -0.2, PLAT + 0.2, { t: 'sill' });
    P.box(-15.5, 11.4, 7.4, 2.7, 0.35, 3.05, { t: 'wagon', kind: 0 }); P.box(-15.5, 11.4, 6.4, 1.9, -0.2, 0.55, { t: 'under' }); P.box(8.6, 11.4, 7.4, 2.7, 0.35, 0.55, { t: 'flat' }); P.box(8.6, 11.4, 6.4, 1.9, -0.2, 0.55, { t: 'under' }); P.box(6.6, 11.2, 1.3, 1.3, 0.9, 1.25, { t: 'crate' }); P.box(10.2, 11.7, 2.2, 1.2, 0.9, 1.1, { t: 'trunks' });
    P.box(20.4, 11.4, 7.4, 2.5, 0.35, 2.9, { t: 'wagon', kind: 1, solid: false }); for (const [w, a, h] of [[2.5, 0.35, 2.4], [2.1, 2.4, 2.7], [1.6, 2.7, 2.98], [0.9, 2.98, 3.22]]) P.box(20.4, 11.4, 7.2, w, a, h - a, { t: 'part' }); P.box(20.4, 11.4, 6.4, 1.9, -0.2, 0.55, { t: 'under' }); P.box(-26.6, 11.4, 6, 2.7, 0.35, 1.65, { t: 'wagon', kind: 2 }); P.box(-26.6, 11.4, 5, 1.9, -0.2, 0.55, { t: 'under' }); P.box(29.6, 11.4, 0.9, 2.6, -0.3, 1.5, { t: 'buffer' });
    // the footbridge: rails, posts, the way down to the platform and to the yard
    for (const [x, a, b] of [[1.24, 0, 3.8], [1.24, 6.2, 14], [-1.24, 0, 2.9], [-1.24, 7.1, 16.5]]) P.box(x, (a + b) / 2, 0.12, b - a, BRIDGE, 0.95, { t: 'rail' }); P.box(0, 16.44, 2.6, 0.12, BRIDGE, 0.95, { t: 'rail' });
    for (const [x, z] of [[-1.1, 8.3], [1.1, 8.3], [-1.1, 14.2], [1.1, 16.2], [-1.1, 16.2]]) P.box(x, z, 0.3, 0.3, -0.3, BRIDGE - 0.25 + 0.3, { t: 'pole' }); P.stairs(1.3 + 14 * 0.38, 5, 2.2, [-1, 0], PLAT, BRIDGE, { base: PLAT - 0.1, open: 0.42 }); hand(1.3, 5, 14, 0.38, PLAT); P.stairs(1.3 + 17 * 0.4, 15.2, 2.2, [-1, 0], 0, BRIDGE, { base: -0.3, open: 0.42, run: 0.4 }); hand(1.3, 15.2, 17, 0.4, 0);
    // the roof over the platform: this side is a walk of its own, the other one only a roof
    P.box(-8.15, 5, 13.7, 4.2, BRIDGE - 0.25, 0.25, { t: 'canopy', walk: true }); P.box(-8, 5.8, 2.6, 1.2, BRIDGE, 0.95, { t: 'skylight' }); P.box(-13.2, 4.2, 1.3, 2.2, BRIDGE, 0.95, { t: 'skylight' }); P.box(15.5, 5, 11, 4.2, BRIDGE - 0.25, 0.25, { t: 'canopy' }); P.box(13, 5.7, 2.4, 1.2, BRIDGE, 0.95, { t: 'skylight' }); P.box(18, 4.3, 1.3, 2.2, BRIDGE, 0.95, { t: 'skylight' });
    for (const x of [-14.4, -10.2, -6, -2.2, 10.6, 15.5, 20.4]) P.box(x, 5, 0.34, 0.34, PLAT - 0.1, BRIDGE - 0.15 - PLAT, { t: 'column' });
    bench(-12.4, 6.6, 2.4, 0.8, PLAT, 0.95); P.box(-4.2, 3.6, 2, 0.9, PLAT, 1.1, { t: 'trunks' }); bench(10.6, 6.9, 2.4, 0.8, PLAT, 0.95); P.box(17.8, 3.4, 1.2, 1.2, PLAT, 1.2, { t: 'crate' }); P.box(-22.6, 4.6, 1.1, 2.2, PLAT, 1.1, { t: 'trunks' }); P.box(23.8, 5.4, 1.2, 1.2, PLAT, 2.3, { t: 'kiosk' });
    // the hall: x 8..26, z 19.5..29
    const W = (x, z, w, d, h = 4.2, y = -0.5) => P.box(x, z, w, d, y, h - y, { t: 'hall' }), H = 4.2;
    for (const [a, b, k] of [[8, 9.2, 0], [9.2, 11.2, 1], [11.2, 12.2, 0], [12.2, 14.8, 2], [14.8, 16, 0], [16, 18, 1], [18, 19.4, 0], [19.4, 22, 2], [22, 23.2, 0], [23.2, 25, 1], [25, 26, 0]]) { const m = (a + b) / 2, w = b - a; if (k === 0) W(m, 19.7, w, 0.5); else { if (k === 1) W(m, 19.7, w, 0.5, 1.15); W(m, 19.7, w, 0.5, H, k === 1 ? 2.7 : 2.5); } }
    W(17, 28.8, 18, 0.5); W(8.2, 21.4, 0.5, 3); W(8.2, 27.2, 0.5, 2.8); W(8.2, 24.35, 0.5, 2.9, H, 2.5); W(25.8, 21.2, 0.5, 2.6); W(25.8, 27, 0.5, 3.2); W(25.8, 23.95, 0.5, 2.9, H, 2.5); P.box(17, 24.25, 18.8, 10.3, H, 0.4, { t: 'hallroof' });
    P.box(17, 26.6, 6.4, 0.8, -0.1, 1.25, { t: 'counter' }); bench(11.6, 24.8, 0.9, 2.8, -0.1, 1.05); bench(22, 23.6, 0.9, 2.8, -0.1, 1.05); P.box(17, 23.2, 0.7, 0.7, -0.1, H + 0.1, { t: 'pillar' }); P.box(23.6, 27.9, 1.6, 1.2, -0.1, 1.3, { t: 'trunks' });
    // the yard: water tower, a container one can walk through, logs, snow walls
    for (const [x, z] of [[-15.7, 25.3], [-12.3, 25.3], [-15.7, 28.7], [-12.3, 28.7]]) P.box(x, z, 0.36, 0.36, -0.4, 5.6, { t: 'pole' }); P.drum(-14, 27, 2.5, 5, 3.2, { t: 'tank' }); P.box(-14, 27, 1.3, 1.3, -0.3, 1.5, { t: 'crate' });
    for (const z of [19.3, 21.7]) P.box(-25, z, 6.2, 0.12, -0.3, 2.95, { t: 'container', part: 0 }); P.box(-25, 20.5, 6.2, 2.52, 2.55, 0.15, { t: 'container', part: 1 }); P.box(-25, 20.5, 6.1, 2.4, -0.3, 0.42, { t: 'container', part: 2 }); P.box(-20.9, 20.7, 1.3, 1.3, -0.3, 1.2, { t: 'crate' }); P.box(-21.1, 22.4, 1.3, 1.3, -0.3, 2.1, { t: 'crate' }).tall = true;
    low(-24, 26.9, 4.4, 1.5, 1.45, { t: 'logs' }); low(-7.4, 22.4, 4.4, 1, 1.15, { t: 'snowwall' }); low(-17.6, 19.6, 1, 3.4, 1.15, { t: 'snowwall' }); low(-5.6, 30, 1.1, 4, 1.15, { t: 'snowwall' }); low(1.6, 24.4, 1.1, 3.8, 2.2, { t: 'woodpile' }); low(4.4, 33.2, 4, 1, 1.15, { t: 'snowwall' }); low(-0.8, 19.6, 1.3, 1.3, 1.2, { t: 'crate' });
    low(29.4, 18.6, 3.6, 1, 1.15, { t: 'snowwall' }); low(31.4, 24.6, 1.2, 1.2, 1.2, { t: 'crate' }); low(34.6, 1.4, 1, 4.2, 1.15, { t: 'snowwall' }); low(32.4, -6.2, 3.4, 1, 1.15, { t: 'snowwall' }); low(36.2, 13, 1.4, 1.4, 1.25, { t: 'crate' }); low(31.6, 6.6, 0.3, 0.3, 5.4, { t: 'signal' });
    for (const [x, z] of [[-18.4, 3.2], [24.6, 3.2], [-7, 17.4], [6, 18.2], [28.6, 27], [-29.4, 17.4], [35.4, 9.4]]) { const y = Math.abs(z) < 8 && Math.abs(x) < 26 ? PLAT : on(x, z); P.box(x, z, 0.28, 0.28, y - 0.2, 4.0, { t: 'lamp', vis: y }); }
    P.spawn(14, 34.5, 1.2).spawn(-9.6, 35).spawn(-29.6, 24.4, -1.42).spawn(37.2, 6.6).spawn(32, 20.9).spawn(-19, 33);
    P.crate('ammo', 9.6, 0.5, FLOOR).crate('ammo', 14.4, 24.6, 0).crate('health', -25, 20.4, 0).crate('balloon', -10.6, 4.4, BRIDGE);
  });
  P.crate('ammo', 0, 0, 0);
  const n = 40; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2, x = Math.sin(a) * 40.5, z = Math.cos(a) * 40.5, gate = Math.abs(z) < 3.4; P.box(x, z, 6.7, 1.9, -1.4, (gate ? 6.5 : 4.4) + 1.4, { t: gate ? 'tunnel' : 'bank', rot: a, k }); }
  return P.finish();
}
