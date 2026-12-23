// المروج: rolling hills around the lake. Pure maths.
const g = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const HILLS = [ // centre x, z, radius x, z, height
  [172, 40, 27, 25, 12.5],   // windmill hill
  [198, 206, 40, 30, 8.5],   // wheat slope
  [262, 252, 60, 22, 12],    // ridge behind the farm
  [326, 214, 26, 34, 6],
  [376, 100, 24, 50, 8],     // orchard slope
  [358, 160, 26, 26, 4],
  [184, 146, 22, 20, 3],     // lavender swell
  [130, -8, 34, 26, 7],
  [198, -14, 26, 18, 6],
  [352, 30, 26, 24, 5],
];
const FLAT = [[284, 197, 20, 34, 6.2]]; // farmyard: centre, inner radius, outer radius, height
export const height = (x, z) => {
  let h = 4.4 + 0.7 * Math.sin(x / 17 + 1) * Math.sin(z / 15) + 0.6 * Math.sin((x + z) / 23);
  for (const [cx, cz, rx, rz, a] of HILLS) h += a * g(x, z, cx, cz, rx, rz);
  h += 5 * sm(30, -20, z) * sm(230, 300, x);
  for (const [cx, cz, r0, r1, y] of FLAT) h += (y - h) * (1 - sm(r0, r1, Math.hypot(x - cx, z - cz)));
  return h;
};
// Crop patches [id, centre x, z, width, length, rotation, soil colour]; index.js grows the rows on them.
export const FIELDS = [
  { id: 'lavender', x: 176, z: 143, w: 40, l: 40, rot: 1.02, soil: 0x9b7f8f },
  { id: 'sunflower', x: 150, z: 70, w: 42, l: 28, rot: 0, soil: 0x6f8f3a },
  { id: 'wheat', x: 198, z: 187, w: 50, l: 40, rot: 0.12, soil: 0xe0b04a },
  { id: 'cabbage', x: 240, z: 180, w: 24, l: 26, rot: 0.12, soil: 0x9a6f4a },
  { id: 'tulips', x: 344, z: 158, w: 34, l: 30, rot: 0.5, soil: 0x7f9a45 },
  { id: 'stripes', x: 214, z: 236, w: 56, l: 24, rot: 0.1, soil: 0xa9b84a },
];
const n2 = (x, z) => Math.sin(x / 13 + 2.1 * Math.sin(z / 31)) * Math.cos(z / 17 + 1.7 * Math.sin(x / 27));
export const tint = (x, z, y, slope, rd) => {
  for (const f of FIELDS) {
    const dx = x - f.x, dz = z - f.z, c = Math.cos(f.rot), s = Math.sin(f.rot);
    if (Math.abs(dx * c - dz * s) < f.w / 2 - 1 && Math.abs(dx * s + dz * c) < f.l / 2 - 1) return f.soil;
  }
  if (slope > 0.85) return null;
  const mown = (x > 300 && z > 185) || (x < 160 && z < 40); // soft mown bands
  if (mown) return Math.floor(((x + 1000) / 5) % 4) < 2 ? 0xa9d957 : 0x83c546;
  const v = n2(x, z);
  return v > 0.45 ? 0xaedb58 : v > 0 ? 0x98cf4c : v > -0.45 ? 0x82c443 : 0x72b83f;
};
