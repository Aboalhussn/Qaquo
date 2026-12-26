// "محطة الثلج": a ski station in the mountains. The starts lie high and off to one side; a long slope, terraces and a cliff path lead down to a frozen valley with a ridge of ice across it.
import { S, build, start } from '../shape.js';
export default build({ id: 'thalj', water: -20, box: { x0: -27, x1: 27, z0: -45, z1: 45 },
mid: [S('floor', -27, 27, -10, 10, 0, { tag: 'lake' }), S('block', -9, 9, -1.75, 1.75, 2.2, { y0: 0, tag: 'ridge' })],
half: [
  ...start(9, 45, 4), S('floor', -6, 27, 30, 45, 4, { tag: 'top' }), S('ramp', 6, 18, 13, 30, 4, { ramp: 'z+', yl: 0, tag: 'slope' }), S('floor', 18, 27, 15, 30, 4, { tag: 'cliff' }), S('ramp', 18, 27, 4, 15, 4, { y0: 0, ramp: 'z+', yl: 0, tag: 'slope' }),
  S('floor', -12, 6, 20, 30, 2.4, { tag: 'terrace' }), S('floor', -12, -6, 30, 45, 2.4, { tag: 'terrace' }), S('floor', -27, -12, 24, 45, 2.4, { tag: 'shelf' }), S('ramp', -12, -6, 33, 41, 4, { y0: 2.4, ramp: 'x+', yl: 2.4, tag: 'slope' }), S('ramp', 0, 6, 25, 30, 4, { y0: 2.4, ramp: 'z+', yl: 2.4, tag: 'slope' }),
  S('floor', -27, 18, 10, 20, 0, { tag: 'field' }), S('floor', -27, -12, 20, 24, 0, { tag: 'field' }), S('ramp', -11, -5, 12.5, 20, 2.4, { y0: 0, ramp: 'z+', yl: 0, tag: 'slope' }), S('ramp', -27, -19, 14, 24, 2.4, { y0: 0, ramp: 'z+', yl: 0, tag: 'slope' }),
  S('ramp', 9, 14, -1.75, 1.75, 2.2, { y0: 0, ramp: 'x-', yl: 0, tag: 'slope' }),
  S('block', 1, 6, 14, 18.5, 4, { y0: 0, tag: 'rock' }), S('grate', 6, 18, 16, 18.5, 4, { y0: 3.88 }),
  S('back', -28, 28, 45, 47, 11), S('back', 27, 28, -45, 45, 11),
  S('crate', -4.5, -1.5, 5.5, 8, 1.4, { y0: 0 }), S('block', 10, 13.5, 6, 9, 1.4, { y0: 0, tag: 'ice' }), S('container', -20, -14.5, 6.5, 8.8, 2.2, { y0: 0 }), S('crate', 20.5, 23, -3, -0.5, 1.4, { y0: 0 }), S('wall', -17, -13, 15, 15.9, 2.1, { y0: 0 }),
  S('crate', -8.5, -6, 24, 26.5, 3.7, { y0: 2.4 }), S('container', -24, -18.5, 29, 31.3, 4.6, { y0: 2.4 }), S('crate', -16.5, -14, 38, 40.5, 3.8, { y0: 2.4 }), S('wall', 21, 25, 22, 22.9, 6, { y0: 4 }), S('crate', 20, 22.6, 32.5, 35, 5.4, { y0: 4 }), S('wall', 8, 12, 32.5, 33.4, 5.8, { y0: 4 }), S('crate', -3.5, -1, 34, 36.6, 5.4, { y0: 4 }),
] });
