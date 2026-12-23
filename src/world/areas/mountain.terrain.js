// Mountains. Pure maths: natural ground, plus one colour function shared by the ground and the rock meshes.
const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + 1013; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), l = (p, q, t) => p + (q - p) * t; return l(l(hash(X, Y), hash(X + 1, Y), a), l(hash(X, Y + 1), hash(X + 1, Y + 1), a), b) * 2 - 1; };
const ridged = (x, y) => { let s = 0, a = 0.55, f = 1; for (let i = 0; i < 3; i++) { const r = 1 - Math.abs(noise(x * f, y * f)); s += a * r * r; a *= 0.48; f *= 2.13; } return s; };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
// Peaks placed by hand: x, z, height, reach, number of ridges, turn of the ridges, how much the ridges stick out.
export const PEAKS = [
  [212, -152, 114, 100, 5, 0.12, 0.3], [340, -86, 138, 108, 6, 0.3, 0.3], [124, -236, 94, 84, 5, 0.55, 0.3],
  [262, -286, 74, 66, 4, 0.2, 0.25], [290, -42, 60, 62, 4, 0.7, 0.25],
];
const peak = (x, z, [cx, cz, H, R, n, ph, k]) => {
  const dx = x - cx, dz = z - cz, r = Math.hypot(dx, dz) / R; if (r > 1.3) return 0;
  const f = ((Math.atan2(dz, dx) / 6.28318) * n + ph + 0.5 * Math.sin(r * 5 + ph * 9) * r + 10) % 1, tri = 1 - Math.abs(f * 2 - 1);
  const t = r * (1 + k * 0.5 - k * tri); return t >= 1 ? 0 : H * Math.pow(1 - t, 1.22);
};
const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const flat = (h, x, z, cx, cz, rx, rz, y, soft) => { const d = Math.hypot((x - cx) / rx, (z - cz) / rz); return h + (y - h) * (1 - sm(1, soft, d)); };
// The neighbours' low ground mixes in near the border, so aim higher there: the result stays level at 18.6 as far as the deck, then drops.
const meadowY = (x, z) => { const d = (a, b) => Math.hypot(x - a, z - b), m = Math.min(d(240, -60), d(200, -140)), w = 1 / (1 + Math.exp((m - d(150, 30)) / 9) + Math.exp((m - d(80, -90)) / 9)); return Math.min(32, (18.6 - 6.8 * (1 - w)) / w); };
export function height(x, z) {
  const wx = x + noise(x / 23, z / 23) * 7, wz = z + noise(x / 23 + 40, z / 23) * 7;
  let h = 12 + 13 * sm(165, 265, x) + noise(x / 34, z / 34) * 3.5;
  for (const p of PEAKS) h = smax(h, peak(wx, wz, p), 7);
  h = smax(h, 58 * (1 - sm(14, 62, seg(wx, wz, 212, -150, 338, -88))), 9);   // ridge the tunnel goes through
  h = smax(h, 47 * (1 - sm(12, 48, seg(wx, wz, 205, -160, 122, -232))), 8);   // shoulder cut by the gorge and the arch
  h = smax(h, 39 * (1 - sm(18, 40, seg(wx, wz, 164, -92, 200, -130))), 5);   // shelf that feeds the waterfall
  h += (ridged(x / 41, z / 41) - 0.5) * 17 * sm(24, 50, h) * (1 - 0.4 * sm(85, 110, h));
  h = flat(h, x, z, 191, -48, 26, 23, meadowY(x, z), 1.6);                    // viewpoint meadow, west
  h = flat(h, x, z, 330, -184, 24, 23, 30.2, 1.8);                            // hut meadow, north-east
  h = flat(h, x, z, 317, -91, 11, 9, 90, 1.9);                                 // upper cable car station
  return h;
}
// ---- colours. up = 1 on flat ground, 0 on a vertical face.
const ROCK = [0xba8c70, 0x9085a4, 0xcaa88f, 0x9f839c, 0xb08070, 0x7f769a, 0xc4b2b4];
const mix = (a, b, t) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s; return o; };
export { mix };
export function colour(x, y, z, up, jit = 0) {
  const n = noise(x / 19, z / 19), m = noise(x / 6.5 + 9, z / 6.5);
  const line = 57 + n * 7, need = 0.8 - 0.62 * sm(line - 3, line + 34, y);
  if (y > line - 6 && up > need + m * 0.09 + jit * 0.1) return y > line + 4 ? (jit > 0.35 ? 0xe3f0fd : 0xf6fbff) : 0xeaf3fc;
  const b = (y + n * 3 + x * 0.06 - z * 0.03) / 6.2, i = ((Math.floor(b) % 7) + 7) % 7;
  let c = mix(ROCK[i], ROCK[(i + 1) % 7], sm(0.82, 1, b - Math.floor(b))); c = mix(c, jit > 0 ? 0xe2cdbf : 0x5b5170, Math.abs(jit) * 0.3);
  if (y > 78) c = mix(c, 0x9db4dc, 0.35);                                     // icy blue high up
  const g = sm(0.6, 0.78, up + m * 0.1) * (1 - sm(44, 56, y + n * 5));
  return g > 0.02 ? mix(c, mix(0x6fae3e, 0xa9c94f, cl(0.5 + m * 0.6 + n * 0.3)), g) : c;
}
export const tint = (x, z, y, slope) => colour(x, y, z, 1 / Math.sqrt(1 + slope * slope * 0.8), noise(x / 3.1, z / 3.1) * 0.5);
