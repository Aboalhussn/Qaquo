// Kart-race features as numbers: boost strips, ramps, item rows and shortcuts. No three.js.
// s = metres along the lap, d = metres right (+) / left (-) of the centre. On a shortcut use { cut, t } with t = 0..1 along it.
export const BOOSTS = [
  { s: 205, d: 0, w: 4.5, len: 7 }, { s: 296, d: 0, w: 5, len: 7 }, { s: 505, d: -3.5, w: 4, len: 7 }, { s: 700, d: 3, w: 4, len: 7 }, { s: 985, d: 0, w: 4.5, len: 7 },
  { s: 1206, d: -3.6, w: 4, len: 7 }, { s: 1206, d: 3.6, w: 4, len: 7 }, { s: 1474, d: 0, w: 5, len: 7 }, { s: 1585, d: -3, w: 4, len: 7 }, { s: 1741, d: 0, w: 5, len: 7 }, { s: 2060, d: 0, w: 4.5, len: 7 },
];
export const RAMPS = [ // the car leaves the ground at the top edge
  { s: 316, d: 0, w: 9, len: 7, h: 1.3 }, { s: 1494, d: 0, w: 10, len: 8, h: 1.6 }, { s: 1760, d: 0, w: 9, len: 7, h: 1.2 },
  { cut: 0, t: 0.5, d: 0, w: 7, len: 6, h: 1.4 }, { cut: 1, t: 0.52, d: 0, w: 7, len: 6, h: 1.4 },
];
export const ITEM_ROWS = [110, 420, 640, 880, 1080, 1280, 1420, 1660, 1880];
export const ITEM_LANES = [-5, -1.7, 1.7, 5];
// Shortcuts: dirt, so they slow a car down unless it is boosting. The first and last points sit on the road.
export const CUT_DEFS = [
  { id: 'lake', pts: [[206, 105], [226, 112], [250, 115], [280, 109], [304, 96], [322, 74]], half: 4.5, wall: 5.6 },
  { id: 'trail', pts: [[-128, -87], [-146, -80], [-172, -68], [-202, -48], [-226, -24], [-238, 0]], half: 4.5, wall: 5.6 },
];
export function buildCuts(T, defs = CUT_DEFS) { // hump: metres the middle of the shortcut is lifted
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  return defs.map(def => {
    const P = def.pts, dense = [], n = P.length, q = i => P[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 24; k++) dense.push([0, 1].map(j => cr(q(i - 1)[j], q(i)[j], q(i + 1)[j], q(i + 2)[j], k / 24))); dense.push(P[n - 1]);
    let L = 0; const cum = [0]; for (let i = 1; i < dense.length; i++) cum.push(L += Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const N = Math.round(L / 2), x = [], z = []; for (let i = 0, j = 0; i <= N; i++) { const s = (i / N) * L; while (j < cum.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j]); x.push(dense[j][0] + (dense[j + 1][0] - dense[j][0]) * f); z.push(dense[j][1] + (dense[j + 1][1] - dense[j][1]) * f); }
    const a = T.nearest(x[0], z[0]), b = T.nearest(x[N], z[N]), s0 = a.s, s1 = b.s < a.s ? b.s + T.length : b.s, y0 = T.at(a.s).y, y1 = T.at(b.s).y;
    const C = { ...def, N, x, z, length: L, s0, s1, y: t => y0 + (y1 - y0) * (t * t * (3 - 2 * t)) + (def.hump ?? 0) * Math.sin(Math.PI * Math.max(0, Math.min(1, t))) ** 2 };
    C.at = (t, d = 0) => { const f = Math.max(0, Math.min(1, t)) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, X = x[i] + (x[i + 1] - x[i]) * k, Z = z[i] + (z[i + 1] - z[i]) * k, l = Math.hypot(x[i + 1] - x[i], z[i + 1] - z[i]), tx = (x[i + 1] - x[i]) / l, tz = (z[i + 1] - z[i]) / l; return { x: X - tz * d, z: Z + tx * d, y: C.y(t), h: Math.atan2(tx, tz) }; };
    C.box = [Math.min(...x) - 20, Math.max(...x) + 20, Math.min(...z) - 20, Math.max(...z) + 20];
    C.nearest = (px, pz) => { // null when far away
      if (px < C.box[0] || px > C.box[1] || pz < C.box[2] || pz > C.box[3]) return null;
      let bd = Infinity, r = null; for (let i = 0; i < N; i++) { const dx = x[i + 1] - x[i], dz = z[i + 1] - z[i], ll = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((px - x[i]) * dx + (pz - z[i]) * dz) / ll)), ex = px - x[i] - dx * t, ez = pz - z[i] - dz * t, d2 = ex * ex + ez * ez; if (d2 < bd) { bd = d2; const l = Math.sqrt(ll); r = { t: (i + t) / N, dist: Math.sqrt(d2), d: (ex * -dz + ez * dx) / l, rx: -dz / l, rz: dx / l }; } }
      return r;
    };
    return C;
  });
}
