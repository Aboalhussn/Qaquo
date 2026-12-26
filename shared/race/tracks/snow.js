// جبل الثلج: up a snowy mountain in hairpins, down through an ice cave, over a frozen lake, back to the village.
export default {
  id: 'snow', width: 15, shoulder: 3.4,
  points: [
    [60, 236, 6], [-20, 238, 6], [-96, 232, 7], [-168, 210, 9], [-220, 166, 13], [-226, 108, 17], [-180, 72, 21], [-120, 78, 24.5], [-66, 62, 28], [-60, 14, 32], [-104, -12, 35.5], [-162, -10, 39], [-218, -34, 43], [-242, -88, 47], [-222, -144, 50.5], [-168, -168, 53], [-110, -150, 54], [-58, -118, 53],
    [-4, -120, 49], [40, -156, 44], [92, -186, 38.4], [152, -178, 33], [190, -134, 28.4], [178, -82, 25], [146, -42, 20.4], [158, 8, 16], [208, 36, 12.9], [262, 26, 9.8], [314, 48, 7], [326, 106, 6], [286, 150, 6], [226, 142, 6], [176, 122, 6], [136, 142, 6], [124, 186, 6], [106, 232, 6],
  ],
  decks: [],
  surfaces: [{ p0: 20.2, p1: 21.6, kind: 'ice' }, { p0: 29, p1: 30.1, kind: 'ice' }, { p0: 30.8, p1: 31.9, kind: 'ice' }], // packed snow between the two on the lake: a place to catch the kart again
  boosts: [{ p: 1.4 }, { p: 3.4, d: 3 }, { p: 7.4 }, { p: 11.3, d: -3 }, { p: 15.4 }, { p: 17.3, w: 5 }, { p: 21.5, d: -3 }, { p: 24.4, d: 3 }, { p: 27.4, w: 5 }, { p: 32.4 }],
  ramps: [{ p: 17.6, w: 13, len: 8, h: 1.7 }, { p: 24.7, w: 13, len: 7, h: 1.3 }, { p: 27.75, w: 13, len: 8, h: 1.5 }, { cut: 0, t: 0.45, d: 0, w: 7, len: 6, h: 1.4 }],
  rows: [2.5, 5.5, 8.5, 12.5, 16.4, 19.5, 23.5, 26.4, 31, 34.4],
  cuts: [{ id: 'ledge', pts: [[197.5, -114.5], [209, -101], [215, -84], [214, -58], [206, -24], [202, 4], [206.4, 28.3]], half: 4.5, wall: 5.6 }], // starts and ends at the rim of the road, so that the path never lies over the road
  movers: [
    { kind: 'snowball', r: 1.9, hit: 'spin', tall: 4, p0: 21.8, p1: 27, sway: 5, period: 15, phase: 0 },
    { kind: 'snowball', r: 1.9, hit: 'spin', tall: 4, p: 12.4, reach: 17, period: 16, phase: 0.3, wait: 0.05 },
  ],
  world: { minX: -400, maxX: 450, minZ: -340, maxZ: 360 }, water: null, ground: 'rock', verge: 18,
  height: (x, z, { fbm, ridge, smooth }) => {
    const c = Math.hypot((x + 130) / 1.15, z + 70), peak = 66 * Math.exp(-((c / 190) ** 2)) + 30 * Math.exp(-((Math.hypot(x + 128, z + 86) / 40) ** 2)), lake = Math.hypot((x - 262) / 78, (z - 98) / 62);
    let h = 7 + peak + 10 * fbm(x / 60, z / 60, 3) + 60 * smooth(0.82, 1.15, Math.max(Math.abs(x - 25) / 400, Math.abs(z - 10) / 330)) * ridge(x / 90, z / 90, 3);
    if (lake < 1.5) h += (5.2 - h) * (1 - smooth(1, 1.5, lake)); return h;
  },
};
