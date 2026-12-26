// "سطوح المحلة": the roofs of a neighbourhood at sunset. Five roofs a side at different heights, planks and slopes between them, the street far below.
import { S, build, start } from '../shape.js';
const plank = (x0, x1, z0, z1, y1, ramp, yl) => S('ramp', x0, x1, z0, z1, y1, { y0: yl - 0.35, ramp, yl, tag: 'plank' });
export default build({ id: 'sutooh', water: -5, box: { x0: -30, x1: 30, z0: -46, z1: 46 },
mid: [S('floor', -12, 12, -9, 9, 0.6, { y0: -16, tag: 'roofA' }), S('block', -3, 3, -3, 3, 3.4, { y0: 0.6, tag: 'house' })],
half: [
  ...start(0, 46, 3), S('floor', -16, 16, 26, 46, 3, { y0: -16, tag: 'roofB' }), S('floor', -30, -11, 9, 24, 1.5, { y0: -16, tag: 'roofC' }), S('floor', 14, 30, 2, 23, 2.4, { y0: -16, tag: 'roofD' }), S('floor', -7, 7, 13, 23, 1.8, { y0: -16, tag: 'roofE' }), S('floor', -30, -19, 28, 42, 2.2, { y0: -16, tag: 'roofF' }),
  plank(-16, -12, 19, 26, 3, 'z+', 1.5), plank(13, 16, 20, 26, 3, 'z+', 2.4), plank(-3, 3, 20, 26, 3, 'z+', 1.8), plank(-3, 3, 7, 13, 1.8, 'z+', 0.6), plank(8, 14, 3, 7, 2.4, 'x+', 0.6),
  plank(-11, -7, 15, 18.5, 1.8, 'x+', 1.5), plank(7, 14, 15, 18.5, 2.4, 'x+', 1.8), plank(-27, -22.5, -2, 9, 2.4, 'z-', 1.5), plank(-19, -16, 31, 36, 3, 'x+', 2.2), plank(-28, -23, 24, 28, 2.2, 'z+', 1.5),
  S('back', -16.5, 16.5, 46, 48, 10, { y0: -16 }),
  S('crate', -9.5, -7, 3.5, 6, 1.9, { y0: 0.6 }), S('wall', 5, 9, -7.6, -7, 1.8, { y0: 0.6 }), S('block', -24, -20, 13.5, 17, 4, { y0: 1.5, tag: 'house' }), S('crate', -15, -12.5, 11, 13.5, 2.8, { y0: 1.5 }), S('container', 19.5, 22, 12, 17, 4.8, { y0: 2.4 }), S('crate', 24.5, 27, 5, 7.5, 3.8, { y0: 2.4 }),
  S('crate', 4, 6.4, 20, 22.4, 3.1, { y0: 1.8 }), S('wall', -13, -8.5, 30, 30.7, 4.6, { y0: 3 }), S('block', 9.5, 13, 30, 33.5, 5.4, { y0: 3, tag: 'house' }), S('crate', -26, -23.5, 34, 36.5, 3.6, { y0: 2.2 }),
  S('wall', -30, -29.6, 9, 24, 2.4, { y0: 1.5, tag: 'edge' }), S('wall', 29.6, 30, 2, 23, 3.3, { y0: 2.4, tag: 'edge' }), S('wall', -30, -29.6, 28, 42, 3.1, { y0: 2.2, tag: 'edge' }), S('wall', 15.6, 16, 29, 46, 3.9, { y0: 3, tag: 'edge' }), S('wall', -29.6, -19, 41.6, 42, 3.1, { y0: 2.2, tag: 'edge' }),
] });
