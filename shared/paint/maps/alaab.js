// "مدينة الألعاب": a funfair at night. A sunken yard with a chair swing in the middle, a ring of stalls 2 m above it, two catwalks across, a stage on each side.
import { S, build, start } from '../shape.js';
export default build({ id: 'alaab', water: -20, box: { x0: -26, x1: 26, z0: -46, z1: 46 },
mid: [S('floor', -14, 14, -14, 14, 0, { tag: 'pit' }), S('block', -5, 5, -3, 3, 1.1, { y0: 0, tag: 'swing' }), S('tower', -1.25, 1.25, -1.25, 1.25, 3.6, { y0: 1.1, tag: 'mast' }), S('back', -0.6, 0.6, -0.6, 0.6, 7.4, { y0: 3.6 })],
half: [
  ...start(0, 46, 3.4), S('floor', -12, 12, 28, 46, 3.4, { tag: 'plaza' }), S('ramp', -4, 4, 20, 28, 3.4, { y0: 2, ramp: 'z+', yl: 2 }),
  S('floor', -26, 26, 14, 28, 2, { tag: 'ring' }), S('floor', -26, -12, 28, 46, 2, { tag: 'flank' }), S('floor', 12, 26, 28, 46, 2, { tag: 'flank' }), S('floor', 14, 26, -14, 14, 2, { tag: 'side' }),
  S('ramp', 12, 18, 38, 43, 3.4, { y0: 2, ramp: 'x-', yl: 2 }), S('ramp', -18, -12, 31, 36, 3.4, { y0: 2, ramp: 'x+', yl: 2 }),
  S('ramp', -14, -8, 7, 14, 2, { y0: 0, ramp: 'z+', yl: 0 }), S('ramp', 8, 14, 1, 7, 2, { y0: 0, ramp: 'x+', yl: 0 }),
  S('block', -3, 3, 3, 5, 1.1, { y0: 0, tag: 'swing' }), S('grate', 5, 7, -14, 14, 2, { y0: 1.88 }),
  S('floor', 18, 26, 22, 31, 3.4, { y0: 2, tag: 'stage' }), S('ramp', 18, 26, 31, 37, 3.4, { y0: 2, ramp: 'z-', yl: 2 }),
  S('back', -27, 27, 46, 48, 10), S('back', 26, 27, -46, 46, 10),
  S('crate', -4.5, -1.5, 8.5, 11, 1.3, { y0: 0 }), S('crate', 9.5, 12, -9, -6.5, 1.4, { y0: 0 }), S('wall', 1, 4, 7.6, 8.4, 1.9, { y0: 0 }),
  S('container', 18, 20.4, -7, -2, 4.4, { y0: 2 }), S('crate', 22, 24.4, 3, 5.4, 3.3, { y0: 2 }), S('wall', 15.4, 16.2, 6.5, 11, 3.7, { y0: 2 }),
  S('wall', 5, 11, 16.6, 17.4, 3.7, { y0: 2 }), S('crate', -22, -19, 16, 18.6, 3.3, { y0: 2 }), S('container', -24, -18.5, 24, 26.4, 4.4, { y0: 2 }), S('block', -11, -8, 21, 24, 4.2, { y0: 2 }),
  S('crate', 7, 9.6, 30, 32.6, 4.7, { y0: 3.4 }), S('wall', -8, -4, 32, 32.8, 5, { y0: 3.4 }), S('crate', -23.5, -21, 37, 39.6, 3.4, { y0: 2 }), S('crate', 21, 23.6, 24, 26.4, 4.6, { y0: 3.4 }),
] });
