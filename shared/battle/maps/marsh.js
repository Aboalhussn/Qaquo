// قرية الهور: islands in shallow water at dawn. A great reed hall in the middle, eight islands in a ring, low walks between
// them and a high walk with a lookout on both sides of the hall. Water is only knee-deep but slow. Turned half around the middle.
import { Plan, noise, smooth } from './plan.js';
export const BED = -0.42, LAND = 0.32, WALK = 0.45, HIGH = 3.2;
// x, z, half sizes of the islands (each one twice, but the middle)
export const ISLES = [[0, 0, 17, 10.5], [28.5, 6.5, 7.6, 8.6], [30, -16, 5, 4.6], [12, -28.5, 10, 6], [-21.5, -22, 6.4, 5.4]];
// Height of a reed vault above its floor: u across, half width w, straight wall up to k, h in the middle
export const vault = (u, w, k, h) => k + (h - k) * Math.sqrt(Math.max(0, 1 - (u / w) ** 2));
export default function marsh({ r }) {
  const P = new Plan({ id: 'marsh', r }), isle = (x, z) => { let m = 9; ISLES.forEach(([a, b, c, d], i) => { for (const s of i ? [1, -1] : [1]) { const u = (x - a * s) / c, v = (z - b * s) / d; m = Math.min(m, (Math.pow(Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6, 1 / 2.6) - 1) * Math.min(c, d)); } }); return m + (noise(x * 0.33 + 7, z * 0.33 + 2) - 0.5) * 0.9; };
  P.isle = isle; P.height = (x, z) => BED + (LAND - BED) * (1 - smooth(-1.5, 0.9, isle(x, z))); P.surface = (x, z, y) => (y < -0.1 ? 'water' : 'ground');
  const long = (x0, z0, x1, z1, w, y, h, o) => P.box((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), w, y - h, h, { rot: Math.atan2(-(z1 - z0), x1 - x0), ...o });
  // A reed house: length along x (or z with turn), the drawing gets one `hall`, the rules get walls, a stepped vault and two ends with a door
  const hall = (x, z, L, W, k, h, { turn = false, doors = [], end = 2.6, big = false } = {}) => {
    const put = (u, v, l, w, y0, y1) => P.box(turn ? x + v : x + u, turn ? z + u : z + v, turn ? w : l, turn ? l : w, y0, y1 - y0, { t: 'hallpart' }), w = W / 2, e = [0, 0.5, 0.8, 0.95, 1], T = 0.3;
    P.box(x, z, L, W, 0, h, { t: 'hall', solid: false, turn, L, W, k, h, doors, end, big, noShade: true });
    for (const s of [-1, 1]) { // the two long walls, open at the side doors: [middle, width]
      let from = -L / 2; for (const [m, dw] of [...doors.filter(d => d[2] === s).sort((a, b) => a[0] - b[0]), [L / 2 + 1, 2]]) { const to = Math.min(L / 2, m - dw / 2); if (to > from) put((from + to) / 2, s * (w - 0.15), to - from, 0.5, -0.6, vault(w * 0.95, w, k, h)); from = m + dw / 2; }
      for (let q = 0; q < 3; q++) { const a = e[q] * w, b = e[q + 1] * w; put(0, s * (a + b) / 2, L, b - a + 0.1, vault(b, w, k, h) - (q ? 0.1 : 0), vault(a, w, k, h) + 0.14); }
      const X = s * (L / 2 - 0.15), half = end / 2; for (const d of [-1, 1]) { put(X, d * (half + w - 0.2) / 2, T, w - 0.2 - half, -0.6, vault((half + w) / 2, w, k, h)); } put(X, 0, T, end, 2.35, vault(half * 0.6, w, k, h));
    } };
  hall(0, 0, 19, 9.4, 2.2, 5.2, { doors: [[4.4, 2.6, 1], [-4.4, 2.6, -1]], end: 3, big: true });
  P.pair(() => {
    // inside the hall: a hearth and bundles to hide behind
    P.drum(5.4, -0.2, 0.75, 0, 0.62, { t: 'hearth' }); P.box(1.7, -2.3, 2.6, 0.9, 0, 1.4, { t: 'bundles' }); P.box(-7, 3.4, 1.1, 1.8, 0, 1.4, { t: 'chests' });
    // the high walk north of the hall, two flights of steps, a lookout at its end
    P.box(5.5, -8.3, 20, 2.2, HIGH - 0.24, 0.24, { t: 'deck' }); P.box(17.6, -9.2, 4.4, 4.4, HIGH - 0.24, 0.24, { t: 'deck', tower: true }); P.stairs(-8.9, -8.3, 2, [1, 0], LAND, HIGH, { base: 0, open: 0.34, run: 0.49 }); P.stairs(17.6, -2.3, 2, [0, -1], LAND - 0.1, HIGH, { base: -0.4, open: 0.34, run: 0.47 });
    for (const [x, z] of [[-4, -9.25], [-4, -7.35], [2, -9.25], [2, -7.35], [8, -9.25], [8, -7.35], [15.6, -11.2], [19.6, -11.2], [19.6, -7.2]]) P.box(x, z, 0.3, 0.3, -0.8, HIGH - 0.24 + 0.8, { t: 'post' });
    for (const [x, z, w, d] of [[17.6, -11.3, 4.4, 0.2], [19.7, -9.2, 0.2, 4.4], [5, -9.32, 6, 0.16], [12.5, -9.32, 5, 0.16]]) P.box(x, z, w, d, HIGH, 0.95, { t: 'screen' });
    for (const [x, z] of [[15.6, -11.2], [19.6, -11.2], [19.6, -7.2], [15.6, -7.25]]) P.box(x, z, 0.2, 0.2, HIGH, 2.6, { t: 'post' }); P.box(17.6, -9.2, 5, 5, HIGH + 2.6, 0.3, { t: 'thatch' }); P.box(17.4, -10.75, 1.4, 0.9, HIGH, 0.9, { t: 'bundles' });
    // the other bank of the hall
    P.box(11.4, 6.3, 1.6, 1.2, -0.2, 1.4, { t: 'chests' }); P.box(-3.6, 7.6, 3.6, 1, -0.2, 1.4, { t: 'bundles' }); P.box(13.5, -4.2, 1, 3, -0.4, 1.6, { t: 'bundles' });
    // low walks: middle to the ring, and around the ring
    long(15.6, 0.6, 22.6, 3.6, 2.4, WALK, 0.2, { t: 'walk' }); long(6.6, -9.4, 10.4, -23.4, 2.4, WALK, 0.2, { t: 'walk' }); long(-12, -7.4, -17.6, -17.8, 2.4, WALK, 0.2, { t: 'walk' });
    long(29.4, -1, 30, -12.2, 2.4, WALK, 0.2, { t: 'walk' }); long(26.4, -18.4, 20.4, -24, 2.4, WALK, 0.2, { t: 'walk' }); long(3.4, -27.8, -16.4, -23.6, 2.4, WALK, 0.2, { t: 'walk' }); long(-24.6, -17.8, -27.4, -13.6, 2.4, WALK, 0.2, { t: 'walk' });
    // the house in the east: doors to the middle and to the water
    hall(29.6, 7.6, 8, 5.6, 2, 3.7, { turn: true, end: 2.2, doors: [[0.4, 2, -1]] }); P.box(24.2, 11.2, 1.8, 1, -0.3, 1.45, { t: 'bundles' }); P.box(24.4, 1.4, 1, 1.9, -0.3, 1.35, { t: 'chests' }); P.box(34.6, 4.2, 1, 2.6, -0.3, 1.4, { t: 'bundles' });
    // fish racks and a house in the north, buffaloes in the north-west, a net mender in the corner
    hall(15.6, -29.4, 7.6, 5.2, 2, 3.5, { end: 2.2, doors: [[0.6, 2, 1]] }); for (const x of [5.2, 8.6]) { P.box(x, -30.8, 0.18, 0.18, -0.3, 2.6, { t: 'post' }); } P.box(6.9, -30.8, 3.6, 0.5, 1.05, 1.15, { t: 'fish' }); P.box(8.4, -26.6, 2.6, 0.9, -0.3, 1.4, { t: 'bundles' }); P.box(21.4, -25.6, 1.2, 1.2, -0.3, 1.35, { t: 'chests' });
    for (const [x, z, a] of [[-19.6, -25, 0.5], [-24.2, -25.2, -0.4], [-13.4, -20.8, 0.3]]) { P.box(x, z, 2.5, 1.05, BED, 1.55 + (P.height(x, z) - BED), { t: 'buffalo', rot: a }); const top = BED + 1.55 + P.height(x, z) - BED; P.box(x + Math.cos(a) * 1.55, z - Math.sin(a) * 1.55, 0.7, 0.6, top - 0.95, 0.85, { t: 'head', rot: a }); } P.box(-20.6, -19, 3, 0.9, -0.3, 1.35, { t: 'bundles' });
    P.box(32.9, -16.2, 1.2, 1.8, -0.3, 1.35, { t: 'chests' }); P.box(27.6, -14.6, 0.9, 2.4, -0.3, 1.4, { t: 'bundles' });
    // boats with a load of reeds, and thick stands of reed in the water
    for (const [x, z, a] of [[22.6, -5, 0.35], [2.8, -17.2, -0.5], [-8.6, -31.6, 0.2], [20.8, 14.8, 1.25], [33.5, -6.6, 1.4], [-11.6, -16.0, -0.2]]) { P.box(x, z, 3.6, 1.3, BED - 0.1, 1.5, { t: 'boat', rot: a }); const c = Math.cos(a), s = Math.sin(a); for (const e of [-1, 1]) P.box(x + c * 2.2 * e, z - s * 2.2 * e, 0.9, 0.7, BED - 0.1, 0.85, { t: 'boatend', rot: a }); }
    for (const [x, z, q] of [[24.2, -9.6, 1.5], [15.4, -17.6, 1.6], [-4.6, -19.6, 1.7], [-7.4, -13.2, 1.1], [21.6, 9.4, 1.2], [36.4, -10.6, 1.3], [-29.6, -28, 1.4], [2, -35.4, 1.5], [23.2, -33, 1.6], [-14.8, -31.2, 1.3]]) P.drum(x, z, q, BED - 0.2, 3.4, { t: 'reeds', noShade: true });
    // woven screens, taller than a person: whoever comes back stands behind one and leaves on either side
    for (const [x, z, w] of [[30.55, -18.5, 3.2], [-24.9, -20.9, 2.8]]) { const y = P.height(x, z); P.box(x, z, w, 0.2, y - 0.4, 2.5, { t: 'screen', rot: Math.atan2(x, z) }); }
    P.spawn(33.2, 6, 0.2).spawn(29.4, 13.4).spawn(31.7, -19.1, 2.75).spawn(15.6, -33.2, 1.4).spawn(6.4, -32.6, 2.25).spawn(-26.2, -22, -1.47);
    P.crate('ammo', 17.6, -8.6, HIGH).crate('ammo', 29.6, 6.6, 0).crate('health', 29, -17.2).crate('balloon', -22.4, -21.6);
  });
  P.crate('ammo', 0, 0, 0);
  const n = 44; for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; P.box(Math.sin(a) * 40.5, Math.cos(a) * 40.5, 6.2, 1.7, -1, 4.2, { t: 'hedge', rot: a, k }); }
  return P.finish();
}
