// The forest floor: rolling wooded hills that climb to the north coast and the mountain, with flat glades where people stop.
const cl = v => (v < 0 ? 0 : v > 1 ? 1 : v), sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hs = (x, y) => { let h = Math.imul(x | 0, 668265263) + Math.imul(y | 0, 374761393); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const ns = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hs(X, Y), q = hs(X + 1, Y), r = hs(X, Y + 1), s = hs(X + 1, Y + 1); return p + (q - p) * a + (r - p + (p - q - r + s) * a) * b; };
// Flat places: [x, z, radius, height]
export const GLADES = { giant: [-22, -182, 20, 7.4], camp: [-128, -116, 17, 6.2], cabin: [-196, -78, 19, 5], tower: [-206, -152, 11, 13] };
// Walking paths, as lines of [x, z]
export const PATHS = [
  [[-8, -204], [-12, -194], [-31, -190], [-40, -178], [-38, -166]],
  [[-38, -134], [-34, -118], [-46, -100], [-70, -84], [-88, -76]],
  [[-118, -101], [-122, -110], [-128, -122], [-124, -134]],
  [[-208, -96], [-203, -88], [-196, -84]],
  [[-172, -125], [-178, -134], [-192, -138], [-200, -146]],
];
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = cl(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const pathDist = (x, z) => { let d = 1e9; for (const p of PATHS) for (let i = 1; i < p.length; i++) d = Math.min(d, seg(x, z, p[i - 1], p[i])); return d; };
export const height = (x, z) => {
  let h = 5.4 + 9 * sm(-10, 120, x) + (ns(x / 46 + 3, z / 46) - 0.5) * 8 + (ns(x / 19, z / 19 + 7) - 0.5) * 2.6;
  h += 8 * sm(-236, -262, z) * (0.55 + 0.6 * ns(x / 34, 4)); // wooded ridge behind the road, toward the sea
  h += 5.5 * Math.exp(-((x + 20) ** 2 + (z + 84) ** 2) / 900) + 6 * Math.exp(-((x - 52) ** 2 + (z + 68) ** 2) / 1100); // hills on the south side
  h += 5 * Math.exp(-((x + 262) ** 2 + (z + 170) ** 2) / 1300);
  for (const k in GLADES) { const [a, b, r, y] = GLADES[k], w = 1 - sm(r * 0.8, r * 0.8 + 16, Math.hypot(x - a, z - b)); h += (y - h) * w; }
  return h;
};
// colours: moss, leaf litter under the trees, sunny clearings, trodden paths
const mix = (a, b, t) => { const f = s => Math.round((((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t)); return (f(16) << 16) | (f(8) << 8) | f(0); };
export const tint = (x, z, y, slope, rd) => {
  const n = ns(x / 15 + 40, z / 15), m = ns(x / 8, z / 8 + 90);
  let c = mix(0x4a9a3c, 0x74bf3f, sm(0.25, 0.75, n)); c = mix(c, mix(0x35783a, 0x4f9440, n), 0.8 * sm(17, 38, rd)); // light by the road, shade in the woods
  c = mix(c, 0x5a8f3a, 0.55 * sm(0.55, 0.85, m));
  c = mix(c, 0x9b7b45, 0.6 * sm(0.6, 0.84, ns(x / 21 + 11, z / 21)) * sm(16, 30, rd)); // litter
  let g = 0; for (const k in GLADES) { const [a, b, r] = GLADES[k]; g = Math.max(g, 1 - sm(r * 0.5, r + 4, Math.hypot(x - a, z - b))); }
  c = mix(c, 0x9ed04c, 0.75 * g); c = mix(c, 0x8fcb48, 0.45 * (1 - sm(12, 24, rd)));
  c = mix(c, 0xc79a62, 0.75 * (1 - sm(1.5, 5, pathDist(x, z))));
  return mix(c, 0x8d8796, sm(0.8, 1.2, slope));
};
