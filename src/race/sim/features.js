// Boost strips and ramps, placed along the lap. s = metres from the line, d = metres right of centre.
// Pickup rows are at s = 143 382 621 860 1098 1337 1576 1815 2054, so features keep clear of those.
export const FEATURES = {
  strips: [
    { s: 30, d: 3.2 }, { s: 268, d: -3.2 }, { s: 696, d: 2.4 }, { s: 942, d: -3 },
    { s: 1236, d: 0 }, { s: 1616, d: 3 }, { s: 2024, d: -3.2 },
  ].map(f => ({ length: 7, width: 3.2, ...f })),
  ramps: [
    { s: 516, d: -2.6 }, { s: 1482, d: 2.8 }, { s: 1750, d: -2.8 },
  ].map(f => ({ length: 7.5, width: 4.6, height: 0.95, ...f })),
};
