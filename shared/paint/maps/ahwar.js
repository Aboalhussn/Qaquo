// "مضيف الأهوار": islands and walkways in the marshes on a misty morning. A guest hall of reeds stands in the middle, open at both ends and with a door on each long side.
import { S, build, start } from '../shape.js';
const walk = (x0, x1, z0, z1, y1, ramp, yl) => S('ramp', x0, x1, z0, z1, y1, { y0: -0.8, ramp, yl, tag: 'walk' });
export default build({ id: 'ahwar', water: -1.3, box: { x0: -29, x1: 29, z0: -46, z1: 46 },
mid: [S('floor', -12, 12, -7, 7, 0.8, { tag: 'hall' }), S('block', -2, 2, -1.25, 1.25, 1.8, { y0: 0.8, tag: 'hearth' })],
half: [
  ...start(0, 46, 1.6), S('floor', -16, 16, 28, 46, 1.6, { tag: 'home' }), S('floor', -11, 11, 14, 23, 0, { tag: 'isle' }), S('floor', 18, 29, -5, 20, 0, { tag: 'east' }), S('floor', 16, 29, 25, 40, 0.8, { tag: 'garden' }), S('floor', -29, -16, 22, 37, 1.6, { tag: 'pens' }),
  walk(-9, -5, 7, 14, 0.8, 'z-', 0), walk(5, 9, 7, 14, 0.8, 'z-', 0), walk(-4, 4, 22, 28, 1.6, 'z+', 0), walk(12, 18, -2, 2, 0.8, 'x-', 0), S('floor', 11, 18, 15, 18.5, 0, { y0: -0.8, tag: 'walk' }), walk(20, 25, 20, 25, 0.8, 'z+', 0), walk(-26, -21.5, 5, 22, 1.6, 'z+', 0), S('ramp', 16, 20, 30, 35, 1.6, { y0: 0.8, ramp: 'x-', yl: 0.8, tag: 'walk' }),
  walk(-16, -11, 18, 21.5, 0.8, 'x-', 0), S('floor', -21, -16, 18, 22, 0.8, { tag: 'pens' }),
  S('back', -16.5, 16.5, 46, 48, 8),
  S('wall', -11, -3.5, 6.2, 6.8, 3, { y0: 0.8, tag: 'reed' }), S('wall', 3.5, 11, 6.2, 6.8, 3, { y0: 0.8, tag: 'reed' }), S('crate', 6, 8.4, -1.2, 1.2, 2, { y0: 0.8 }),
  S('floor', 23, 29, 2, 10, 2.2, { y0: 0, tag: 'loft' }), S('ramp', 23, 29, 10, 16, 2.2, { y0: 0, ramp: 'z-', yl: 0, tag: 'walk' }), S('crate', 20, 22, -3.5, -1.5, 1.2, { y0: 0 }), S('wall', 19.5, 20.2, 8, 12, 2, { y0: 0, tag: 'reed' }),
  S('crate', -2, 1, 17, 19.4, 1.3, { y0: 0 }), S('wall', 6, 9.5, 19.5, 20.1, 2, { y0: 0, tag: 'reed' }), S('container', -24, -18.5, 28, 30.4, 3.8, { y0: 1.6 }), S('crate', -27, -24.5, 33, 35.4, 2.9, { y0: 1.6 }), S('crate', 23, 25.5, 32, 34.5, 2.1, { y0: 0.8 }), S('wall', -12, -7.5, 32, 32.6, 3.4, { y0: 1.6, tag: 'reed' }), S('crate', 9, 11.6, 32, 34.6, 3, { y0: 1.6 }),
] });
