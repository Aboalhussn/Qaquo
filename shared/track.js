// Pure track geometry. No rendering, so the server can count laps with the same code.
const cr = (a, b, c, d, t) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);

export function buildTrack(def) {
  const P = def.points, n = P.length, step = def.step || 2;
  // centripetal-ish dense sampling, then equal arc-length resampling
  const dense = [];
  for (let i = 0; i < n; i++) {
    const p = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    for (let k = 0; k < 60; k++) {
      const t = k / 60;
      dense.push([0, 1, 2].map(j => cr(p[0][j] || 0, p[1][j] || 0, p[2][j] || 0, p[3][j] || 0, t)));
    }
  }
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[dense.length], N = Math.round(length / step), ds = length / N;
  const x = new Float32Array(N), z = new Float32Array(N), y = new Float32Array(N);
  for (let i = 0, j = 0; i < N; i++) {
    const s = i * ds;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j]), a = dense[j], b = dense[(j + 1) % dense.length];
    x[i] = a[0] + (b[0] - a[0]) * f; z[i] = a[1] + (b[1] - a[1]) * f; y[i] = a[2] + (b[2] - a[2]) * f;
  }
  const tx = new Float32Array(N), tz = new Float32Array(N), curv = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = (i + N - 1) % N, b = (i + 1) % N, l = Math.hypot(x[b] - x[a], z[b] - z[a]);
    tx[i] = (x[b] - x[a]) / l; tz[i] = (z[b] - z[a]) / l;
  }
  for (let i = 0; i < N; i++) {
    const a = (i + N - 2) % N, b = (i + 2) % N;
    curv[i] = (tx[a] * tz[b] - tz[a] * tx[b]) / (4 * ds); // >0 bends right
  }
  const half = def.width / 2, wall = half + (def.shoulder ?? 3);
  const knots = P.map((_, i) => cum[i * 60]); // metres along the lap at each point of def.points
  const T = { def, width: def.width, N, ds, length, x, z, y, tx, tz, curv, half, wall, knots };

  // Nearest centreline point. With a hint, only a window around it is searched,
  // so a car can never "jump" onto a neighbouring stretch of road.
  T.nearest = (px, pz, hint = -1, win = 30) => {
    let bi = 0, bd = Infinity;
    const from = hint < 0 ? 0 : hint - win, to = hint < 0 ? N - 1 : hint + win;
    for (let k = from; k <= to; k++) {
      const i = ((k % N) + N) % N, dx = px - x[i], dz = pz - z[i], d = dx * dx + dz * dz;
      if (d < bd) { bd = d; bi = i; }
    }
    const dx = px - x[bi], dz = pz - z[bi];
    const along = dx * tx[bi] + dz * tz[bi];
    let s = bi * ds + along; if (s < 0) s += length; if (s >= length) s -= length;
    return { i: bi, s, d: dx * -tz[bi] + dz * tx[bi], along }; // d > 0: right of centre
  };
  T.at = (s, d = 0) => {
    s = ((s % length) + length) % length;
    const f = s / ds, i = Math.floor(f) % N, j = (i + 1) % N, k = f - Math.floor(f);
    const X = x[i] + (x[j] - x[i]) * k, Z = z[i] + (z[j] - z[i]) * k;
    const ax = tx[i] + (tx[j] - tx[i]) * k, az = tz[i] + (tz[j] - tz[i]) * k, l = Math.hypot(ax, az);
    return { x: X - az / l * d, z: Z + ax / l * d, y: y[i] + (y[j] - y[i]) * k, h: Math.atan2(ax, az), i };
  };
  T.wrap = v => { v %= length; return v > length / 2 ? v - length : v < -length / 2 ? v + length : v; };
  // Grid slot k starts behind the line, two cars per row.
  T.grid = k => {
    const s = -(8 + Math.floor(k / 2) * 8 + (k % 2) * 3), d = (k % 2 ? 1 : -1) * half * 0.42;
    return { ...T.at(s, d), prog: s };
  };
  return T;
}
