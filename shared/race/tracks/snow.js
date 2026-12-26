// جبل الثلج: up a snowy mountain in hairpins, down through an ice cave, over a frozen lake, back to the village.
export default {
  id: 'snow', width: 15, shoulder: 3.4,
  points: [
    [60, 236, 6], [-20, 238, 6], [-96, 232, 7], [-168, 210, 9], [-220, 166, 13], [-226, 108, 17], [-180, 72, 21], [-120, 78, 24.5], [-66, 62, 28], [-60, 14, 32], [-104, -12, 35.5], [-162, -10, 39], [-218, -34, 43], [-242, -88, 47], [-222, -144, 50.5], [-168, -168, 53], [-110, -150, 54], [-58, -118, 53],
    [-4, -120, 49], [40, -156, 44], [92, -186, 39], [152, -178, 34], [190, -134, 29.5], [178, -82, 25], [146, -42, 21], [158, 8, 17], [208, 36, 13.5], [262, 26, 10], [314, 48, 7], [326, 106, 6], [286, 150, 6], [226, 142, 6], [172, 122, 6], [128, 146, 6], [134, 196, 6], [106, 232, 6],
  ],
  decks: [],
  surfaces: [{ p0: 20.2, p1: 21.6, kind: 'ice' }, { p0: 29, p1: 32.6, kind: 'ice' }],
  boosts: [{ p: 1.4 }, { p: 3.4, d: 3 }, { p: 7.4 }, { p: 11.3, d: -3 }, { p: 15.4 }, { p: 17.3, w: 5 }, { p: 21.5, d: -3 }, { p: 24.4, d: 3 }, { p: 27.4, w: 5 }, { p: 32.4 }],
  ramps: [{ p: 17.6, w: 13, len: 8, h: 1.7 }, { p: 24.7, w: 13, len: 7, h: 1.3 }, { p: 27.75, w: 13, len: 8, h: 1.5 }, { cut: 0, t: 0.45, d: 0, w: 7, len: 6, h: 1.4 }],
  rows: [2.5, 5.5, 8.5, 12.5, 16.4, 19.5, 23.5, 26.4, 31, 34.4],
  cuts: [{ id: 'ledge', pts: [[190, -134], [212, -100], [214, -62], [206, -24], [198, 6], [206, 35]], half: 4.5, wall: 5.6, hump: 0.4 }],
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
