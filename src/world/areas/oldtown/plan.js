// Where everything stands. Only numbers here, so scripts can check it without a browser.
const A = Math.PI;
// Houses in a row along the road: sign +1 right / -1 left, first centre near s0. spec: [design, width, depth, gap before (m), options]; options.arch bridges the gap before it.
function row(T, sign, s0, setback, specs) {
  const out = []; let s = s0, prev = null;
  const front = v => T.at(v, sign * setback);
  for (const [design, w, d, gap, o = {}] of specs) {
    if (prev) { const need = (prev.w + w) / 2 + gap, a = front(s); let v = s; while (Math.hypot(front(v).x - a.x, front(v).z - a.z) < need && v < s + 80) v += 0.25; s = v; }
    const back = setback + (o.set || 0), p = T.at(s, sign * (back + d / 2)), h = { design, w, d, x: p.x, z: p.z, ry: p.h + sign * A / 2, s, side: sign, ...o }; out.push(h);
    if (o.arch && prev) { const q = T.at((prev.s + s) / 2, sign * (setback + 2.6)); h.bridge = { x: q.x, z: q.z, ry: q.h + sign * A / 2, w: gap + 1.2 }; }
    prev = h;
  }
  return out;
}
const at = (design, x, z, ry, w, d, o = {}) => ({ design, x, z, ry, w, d, ...o });
export function plan(T) {
  const S = 0, N = A, E = A / 2, W = -A / 2;
  return [
    // north side of the first bend, facing the sun and the road
    ...row(T, -1, 347, 16, [
      ['bay', 11, 9, 0, { par: 0, top: ['tank', 'wash', 'rug'] }], ['tall', 8, 9, 3, { arch: 1, par: 3, top: ['room', 'tank'] }], ['jetty', 10.5, 9, 0.8, { par: 1, top: ['shade', 'tank', 'pots'] }], ['arcade', 14, 10.5, 3.2, { par: 2, bal: 1, awn: 0xff6b57, top: ['wind', 'wash', 'loft'] }],
      ['corner', 11, 10, 3.4, { arch: 1, par: 3, top: ['room', 'bed', 'wash', 'rug'] }], ['terrace', 10.5, 10.5, 1, { tile: 0x2d7ff9 }], ['bay', 10, 9, 3, { arch: 1, par: 1, flip: 1, top: ['wind', 'tank'] }], ['tall', 8.5, 9, 0.8, { par: 2, top: ['tank', 'room'] }], ['vault', 10, 9, 2.6, { flip: 1 }],
    ]),
    // second tier up the slope
    at('bay', -66, 9, S, 10, 9, { par: 2, top: ['wind', 'tank'], far: 1 }), at('tall', -40, 4, S, 8.5, 9, { par: 0, top: ['room', 'wash'], far: 1 }), at('arcade', -14, 7, S, 12, 10, { par: 1, bal: 1, top: ['tank', 'shade'], far: 1 }), at('corner', 14, 14, S, 10, 9, { par: 3, top: ['loft', 'room'], far: 1 }),
    // quarter inside the first bend: west, north and east fronts
    ...row(T, 1, 306, 16, [
      ['jetty', 10, 9, 0, { par: 3, top: ['shade', 'tank'] }], ['bay', 10.5, 9, 2.8, { arch: 1, par: 1, top: ['room', 'wash', 'tank'] }], 
    ]), ...row(T, 1, 350, 17.5, [['tall', 7.5, 8, 0, { par: 0, top: ['tank', 'room'] }]]),
    ...row(T, 1, 368, 16, [['arcade', 13, 9.5, 0, { par: 1, bal: 0, awn: 0x18b7a6, top: ['tank', 'wash', 'shade'] }]]), ...row(T, 1, 403, 16.5, [['corner', 10.5, 9, 0, { par: 2, top: ['room', 'loft', 'rug'], flip: 1 }]]),
    ...row(T, 1, 437, 16, [
      ['terrace', 11, 10.5, 0, { flip: 1, tile: 0xff6b57 }], ['bay', 11, 9, 4.6, { arch: 1, par: 3, top: ['wash', 'tank', 'rug'] }], ['arcade', 13.5, 10, 0.8, { par: 0, bal: 1, awn: 0xffc531, top: ['wind', 'tank', 'bed'] }], ['tall', 8.5, 9, 3.2, { arch: 1, par: 2, top: ['room', 'tank'] }], ['jetty', 10.5, 9, 1, { par: 1, flip: 1, top: ['loft', 'wash'] }],
    ]),
    // round the little square
    at('court', -58, 143, N, 15, 14, { floors: 2, par: 3 }), at('vault', -39, 146, N, 11, 9, { flip: 1 }), at('corner', -69, 116, E, 11, 9, { par: 0, top: ['tank', 'shade', 'wash'] }), at('terrace', -41, 101, W, 11, 10.5, {}), at('jetty', -35, 125, W, 10, 8.5, { par: 2, top: ['wash', 'tank'] }),
    // market: north side, east side and the arcades by the covered lane
    at('arcade', 38, 69, S, 14, 10, { par: 3, bal: 1, awn: 0x7a5cff, floors: 3, top: ['room', 'tank', 'wash', 'rug'] }), at('bay', 54.5, 67, S, 10.5, 9, { par: 2, top: ['wind', 'bed'] }),
    at('corner', 98, 96, W, 11, 10, { par: 1, top: ['room', 'wash', 'rug'], flip: 1 }), at('court', 102, 116, W, 15, 14, { floors: 2, par: 0 }), at('arcade', 97, 137, W, 13.5, 10, { par: 2, bal: 1, awn: 0xff6b57, top: ['tank', 'loft', 'shade'] }),
    at('arcade', 48, 147, S, 13.5, 8.5, { par: 0, bal: 1, awn: 0xffc531, top: ['shade', 'wash'] }), at('arcade', 65, 147, S, 13.5, 8.5, { par: 3, awn: 0x18b7a6, top: ['tank', 'loft', 'bed'] }),
    // inside of the second bend, sunny fronts
    ...row(T, -1, 566, 16, [
      ['corner', 10.5, 9, 0, { par: 2, top: ['wind', 'wash', 'rug'], flip: 1 }], ['bay', 11, 9, 3.4, { par: 3, top: ['room', 'tank', 'wash'], arch: 1 }], ['tall', 8, 9, 4, { arch: 1, par: 1, top: ['tank', 'bed'] }], ['jetty', 10, 9, 3, { par: 0, top: ['loft', 'shade'] }],
    ]),
    ...row(T, -1, 652, 17, [['vault', 10, 9, 0, { flip: 1 }]]),
    // outside of the second bend
    ...row(T, 1, 561, 16, [
      ['terrace', 11, 10.5, 0, { tile: 0x7a5cff }], ['bay', 11, 9, 3, { arch: 1, par: 1, top: ['room', 'wash', 'tank'] }], ['arcade', 14, 10, 1, { par: 2, bal: 1, awn: 0x18b7a6, top: ['wind', 'tank', 'loft'] }], ['tall', 8.5, 9, 3, { arch: 1, par: 3, top: ['tank', 'room'] }],
    ]),
    at('court', 34, 232, N, 15, 14, { floors: 2, par: 2, far: 1 }), at('bay', 66, 240, N, 10, 9, { par: 0, top: ['tank', 'wash'], far: 1 }),
  ];
}
// Bigger things, kept here so the checker knows them: [x, z, w, d, ry]
export const PLACES = { hall: { x: 62, z: 116, r: 13 }, tower: { s: 531, d: 25 }, tea: { s: 640, d: 24 }, gate: { x: 33.5, z: 156, ry: -1.95 } };
