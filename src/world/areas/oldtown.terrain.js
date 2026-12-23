// Old town ground: flat and paved round the road and market, a slope with a second tier of houses in the north.
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), l = (p, q, t) => p + (q - p) * t; return l(l(h2(X, Y), h2(X + 1, Y), a), l(h2(X, Y + 1), h2(X + 1, Y + 1), a), b); };
// Paved quarters as rounded boxes [x, z, half width, half depth].
const Q = [[-48, 107, 44, 47], [58, 120, 44, 58], [-38, 28, 58, 17], [40, 58, 32, 20], [30, 192, 44, 26], [90, 205, 38, 22], [6, 64, 24, 24], [88, 170, 28, 22], [-88, 58, 18, 30], [-6, 150, 26, 26]];
// > 0 inside the paved town, roughly metres; < 0 outside.
export const town = (x, z) => { let m = -99; for (const [a, b, w, d] of Q) { const dx = Math.abs(x - a) - w, dz = Math.abs(z - b) - d; m = Math.max(m, -Math.hypot(Math.max(0, dx), Math.max(0, dz)) - Math.min(0, Math.max(dx, dz))); } return m + (vn(x / 11, z / 11) - 0.5) * 9; };
export const height = (x, z) => 1.15 + 4.6 * sm(24, -14, z) + (vn(x / 34, z / 34) - 0.35) * 2.2 * sm(-4, -26, town(x, z));
const mix = (a, b, t) => { const c = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return c(16) | c(8) | c(0); };
export const DIRT = 0xdcb583;
export const tint = (x, z, y, slope) => { const t = town(x, z), n = vn(x / 17 + 5, z / 17), g = mix(mix(0xb9c455, 0x86c044, n), DIRT, sm(0.62, 0.9, vn(x / 9, z / 9 + 7)) * 0.7); return mix(g, DIRT, sm(-19, -5, t)); };
