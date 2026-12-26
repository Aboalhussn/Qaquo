// وادي الزقورة: hot afternoon. A red canyon, then a road that winds up a ziggurat and leaps off the top of it.
export default {
  id: 'desert', width: 16, shoulder: 3.5,
  points: [
    [-150, 236, 3], [-70, 240, 3], [20, 236, 3], [104, 238, 3.5], [172, 214, 4.5], [208, 160, 5.5], [190, 102, 7], [204, 48, 8], [262, 20, 9], [308, -24, 10], [300, -86, 10], [254, -122, 9], [242, -176, 8], [200, -222, 7],
    [132, -226, 7], [66, -200, 8], [2, -180, 9.5], [-44, -132, 11.5], [-56, -70, 14], [-30, -12, 16.5], [24, 16, 19], [82, 0, 21.5], [116, -48, 24], [104, -106, 26.5], [58, -132, 28.5], [6, -124, 29.5], [-48, -112, 27.5], [-112, -100, 21],
    [-170, -72, 14], [-214, -26, 9], [-272, -2, 7], [-304, 46, 6], [-274, 100, 5], [-222, 124, 4.5], [-206, 172, 3.6], [-202, 214, 3.2],
  ],
  decks: [[17.6, 26.9]], // from 17.6 to 25.35 the road lies on the ziggurat itself, whose body is drawn in src/world/tracks/desert/zig.js
  boosts: [{ p: 1.3 }, { p: 4.6, d: -3.5, w: 4 }, { p: 8.3 }, { p: 13.4, d: 3 }, { p: 16.4 }, { p: 20.4, d: 3.5, w: 4 }, { p: 24.6, w: 6 }, { p: 27.6 }, { p: 30.4, d: -3 }, { p: 33.5, d: 3 }],
  ramps: [{ p: 8.6, w: 13.5, len: 7, h: 1.3 }, { p: 25.05, w: 14, len: 9, h: 2.1 }, { p: 28.6, w: 13.5, len: 8, h: 1.5 }, { cut: 0, t: 0.5, d: 0, w: 7, len: 6, h: 1.4 }],
  rows: [2.4, 5.5, 9.5, 14.4, 17.5, 21.5, 27.2, 29.5, 32.5],
  cuts: [{ id: 'crack', pts: [[205, 150], [226, 118], [240, 84], [250, 52], [264, 19]], half: 4.5, wall: 5.6 }],
  movers: [
    { kind: 'devil', r: 1.9, hit: 'spin', tall: 9, p0: 29.2, p1: 32.6, sway: 6, period: 17, phase: 0 },
    { kind: 'devil', r: 1.9, hit: 'spin', tall: 9, p: 2.9, reach: 16, period: 19, phase: 0.35, wait: 0.05 },
  ],
  world: { minX: -430, maxX: 440, minZ: -350, maxZ: 360 }, water: null, ground: 'sand', verge: 16,
  height: (x, z, { fbm, ridge, smooth }) => {
    const dunes = 4 + 9 * ridge(x / 150 + 2, z / 110, 2) + 3 * fbm(x / 40, z / 40, 2);
    const mesa = smooth(150, 200, x) * (1 - smooth(110, 190, z)), rock = 18 + 26 * smooth(-0.15, 0.2, fbm(x / 70 + 4, z / 70, 3)); // the canyon
    const court = 1 - smooth(24, 46, Math.hypot(x - 184, z - 30)), zig = 1 - smooth(98, 135, Math.hypot(x - 38, z + 62)), pool = 1 - smooth(20, 40, Math.hypot(x + 96, (z - 176) * 1.35)); // in front of the carved temple; around the foot of the ziggurat; the pond of the oasis
    let h = dunes + (rock - dunes) * mesa; h += (7.6 - h) * court; h += (7 + 0.6 * fbm(x / 30, z / 30, 2) - h) * zig; h += (0.4 - h) * pool; return h;
  },
};
