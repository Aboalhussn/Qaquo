// صقر (Sagr, "falcon"): red kart with a hooked nose and a tail of feathers.
// This is the style reference for every other kart.
import { KartBuilder, COLORS, curve, patch } from './kit.js';
import { buildDriver } from './driver.js';
import { lookOf } from './skins/index.js';
import { layth } from '../drivers/layth.js';

const RED = 0xe3121f, WHITE = COLORS.white, GOLD = 0xffb81f, DARK = COLORS.dark, SILVER = COLORS.silver;

export const meta = {
  id: 'sagr', name: { ar: 'صقر', en: 'Sagr' }, driver: { ar: 'ليث', en: 'Layth' }, color: RED,
};

export function build({ quality = 'high', color = RED, skin = 0 } = {}) {
  const look = lookOf('sagr', skin);
  const c = new KartBuilder({ color, quality, look });

  // Central body: beak, bonnet, cockpit floor.
  const tub = c.shell({
    z0: -1.16, z1: 0.72, n: 2.5, tuck: 0.16, step: 0.15, sideSegs: 4, crownSegs: 7,
    w: curve([-1.16, 0.19], [-0.85, 0.27], [-0.4, 0.33], [0.1, 0.39], [0.72, 0.36]),
    top: curve([-1.16, 0.4], [-0.95, 0.5], [-0.6, 0.6], [-0.3, 0.64], [-0.12, 0.56], [0.72, 0.52]),
    belt: curve([-1.16, 0.3], [-0.6, 0.42], [0.1, 0.46], [0.72, 0.44]),
    bottom: curve([-1.16, 0.2], [-0.8, 0.15], [0.72, 0.17]),
    round: { front: 0.13, back: 0.06 }, bow: { front: 0.12 },
  });
  // Side pods, swept like folded wings.
  const pod = c.shell({
    x: 0.5, both: true, z0: -0.36, z1: 0.38, n: 2.8, tuck: 0.12, step: 0.12, sideSegs: 3, crownSegs: 6,
    w: curve([-0.36, 0.13], [0, 0.19], [0.38, 0.17]), top: curve([-0.36, 0.34], [0, 0.44], [0.38, 0.5]),
    belt: curve([-0.36, 0.26], [0.38, 0.38]), bottom: 0.17, round: { front: 0.1, back: 0.06 },
  });
  c.mark('marks'); c.stick(WHITE, patch({ a: 0.2, b: 0.035, n: 2.4, rot: 0.2, taper: 0.9, rings: 4 }), 'right', 0.0, 0.345, { both: true, on: pod, lift: 0.014 });
  c.stick(WHITE, patch({ a: 0.15, b: 0.028, n: 2.4, rot: 0.2, taper: 0.9, rings: 4 }), 'right', 0.03, 0.265, { both: true, on: pod, lift: 0.012 });

  // Face of the kart: gold hooked tip, sharp lamps under white brows, crest stripe.
  c.mark('face'); c.ball(GOLD, 0.125, 0.1, 0.13, 0, 0.36, -1.13, { segs: 14 });
  c.ball(GOLD, 0.06, 0.09, 0.055, 0, 0.29, -1.2, { segs: 10, rot: [-0.35, 0, 0] });
  c.ball(DARK, 0.105, 0.085, 0.11, 0.225, 0.43, -0.86, { both: true, segs: 12, rot: [0, -0.5, 0.2] });
  c.ball(`lamp:${COLORS.headlight}`, 0.08, 0.064, 0.055, 0.252, 0.43, -0.93, { both: true, segs: 12, rot: [0, -0.5, 0.2] });
  c.ball(WHITE, 0.04, 0.03, 0.23, 0.262, 0.545, -0.74, { both: true, segs: 12, rot: [0.22, -0.2, -0.3] }); // brows
  c.mark('marks'); for (const [z, a, b] of [[-0.83, 0.06, 0.13], [-0.5, 0.075, 0.14]]) c.stick(WHITE, patch({ a, b, n: 3 }), 'top', 0, z, { on: tub, lift: 0.005 });
  // Bumpers and running boards.
  c.mark('bars'); c.tube(SILVER, [[-0.5, 0.2, -0.86], [-0.3, 0.2, -1.12], [0, 0.2, -1.24], [0.3, 0.2, -1.12], [0.5, 0.2, -0.86]], 0.035, { segs: 18, sides: 7 });
  c.box(DARK, 0.9, 0.06, 0.12, 0, 0.27, -0.68, { r: 0.03 });
  c.box(DARK, 0.8, 0.07, 0.12, 0, 0.32, 0.62, { r: 0.03 });

  // Cockpit: dark well, seat, steering wheel.
  c.mark('seat'); c.stick(DARK, patch({ a: 0.27, b: 0.36, n: 3, rings: 3 }), "top", 0, 0.2, { on: tub, lift: 0.006 });
  c.box(DARK, 0.48, 0.34, 0.11, 0, 0.67, 0.46, { r: 0.05, rx: 0.16, segs: 2 });
  c.box('paint', 0.39, 0.22, 0.05, 0, 0.7, 0.52, { r: 0.024, rx: 0.16 });
  c.stick(WHITE, patch({ a: 0.055, b: 0.1, n: 2.2, taper: 0 }), 'back', 0, 0.44, { on: tub, lift: 0.005 });
  c.limb(DARK, [0, 0.6, -0.34], [0, 0.76, -0.16], 0.03, 0.03, { sides: 7 });
  c.tube(DARK, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [Math.cos(a) * 0.155, 0.775 + Math.sin(a) * 0.115, -0.155 + Math.sin(a) * 0.1]; }), 0.023, { segs: 16, sides: 5, closed: true });

  // Rear wheels get short wing guards.
  c.mark('guards'); c.fender('paint', 0.64, 0.36, 0.6, 0.4, 0.35, { from: 50, to: 172, thick: 0.045, point: 0.55, tip: WHITE, tipAt: 0.7, segs: 14 });

  // Engine and pipes.
  c.mark('engine'); c.box(COLORS.grey, 0.5, 0.26, 0.3, 0, 0.42, 0.86, { r: 0.06, segs: 2 });
  for (const y of [0.35, 0.42, 0.49]) c.box(SILVER, 0.55, 0.028, 0.3, 0, y, 0.88, { r: 0.01 });
  c.mark('pipes'); c.tube(SILVER, [[0.2, 0.34, 0.8], [0.32, 0.33, 0.9], [0.34, 0.4, 1.0], [0.34, 0.47, 1.1]], 0.05, { both: true, segs: 10, sides: 9 });
  c.cyl(GOLD, 0.074, 0.08, 0.34, 0.47, 1.11, { both: true, segs: 14, rx: 0.6, r2: 0.06 });
  c.cyl(DARK, 0.055, 0.084, 0.34, 0.4725, 1.112, { both: true, segs: 12, rx: 0.6, r2: 0.05 });

  // Tail: five feathers in a fan, white tips, with a brake lamp under them.
  c.mark('tail'); const feather = [[0, 0], [0.07, 0.1], [0.085, 0.27], [0.0, 0.4], [-0.085, 0.27], [-0.07, 0.1]], tip = [[-0.082, 0.26], [0, 0.28], [0.082, 0.26], [0.06, 0.35], [0, 0.408], [-0.06, 0.35]];
  [-1.12, -0.56, 0, 0.56, 1.12].forEach((a, i) => {
    const z = 0.96 - Math.abs(a) * 0.05, o = { rx: 0.5, rz: 0, bevel: 0.01 }, turn = pts => pts.map(([x, y]) => [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)]);
    c.board('paint', turn(feather), 0.03, 0, 0.6, z, o); c.board(WHITE, turn(tip), 0.036, 0, 0.6, z, { ...o, bevel: 0.011 });
  });
  c.mark('lamp'); c.box(DARK, 0.4, 0.09, 0.05, 0, 0.6, 1.02, { r: 0.024 });
  c.box(`brake:${COLORS.tail}`, 0.34, 0.05, 0.03, 0, 0.6, 1.045, { r: 0.014 });

  c.wheels({ x: 0.6, front: -0.68, back: 0.6, r: 0.3, rBack: 0.36, width: 0.27, widthBack: 0.35, spokes: 5, rim: WHITE, hub: GOLD, rimSize: 0.62 });
  return c.build(buildDriver(layth, quality, look));
}

