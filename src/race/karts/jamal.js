// هونها (Hawwinha, "take it easy"): a short, tall painted lorry with sleepy headlamps,
// a slatted bed full of rugs and dates, tassels, lamps and two upright pipes.
import * as THREE from 'three';
import { KartBuilder, COLORS, curve, patch } from './kit.js';
import { buildDriver } from './driver.js';
import { lookOf } from './skins/index.js';
import { jamal, soundSweeps, trimmed, disc } from '../drivers/jamal.js';

const ORANGE = 0xff7a1a, WHITE = COLORS.white, DARK = COLORS.dark, SILVER = COLORS.silver, GOLD = 0xffb81f;
const TEAL = 0x14aaa4, PINK = 0xf0407e, SUN = 0xffcb3d, NAVY = 0x243a86, GREEN = 0x3fae55, WOOD = 0xc07c42, WOOD2 = 0x9b5c2c, BURNT = 0xd4520c;

export const meta = {
  id: 'jamal', name: { ar: 'هونها', en: 'Hawwinha' }, driver: { ar: 'نعسان', en: 'Naasan' }, color: ORANGE,
};

export function build({ quality = 'high', color = ORANGE, skin = 0 } = {}) {
  const look = lookOf('jamal', skin);
  const c = soundSweeps(new KartBuilder({ color, quality, look })), low = quality === 'low';

  // ---- sign painter: flat coloured shapes on a board. view 'back' faces +Z, 'side' faces +X and is mirrored.
  const painter = (view, x0, y0, z0) => {
    let layer = 0; const one = (col, pts, lift) => {
      const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))); if (view === 'side') g.rotateY(Math.PI / 2);
      if (view === 'side') g.translate(x0 + lift, y0, z0); else g.translate(x0, y0, z0 + lift); view === 'side' ? c.both(col, g) : c.add(col, g);
    };
    return {
      poly: (col, pts, l = 1) => one(col, pts, l * 0.005),
      star(col, x, y, n, r, r2, l = 1, a0 = Math.PI / 2) { one(col, Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i / n * Math.PI, q = i % 2 ? r2 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), l * 0.005); },
      gem(col, x, y, a, b, l = 1) { one(col, [[x + a, y], [x, y + b], [x - a, y], [x, y - b]], l * 0.005); },
      saw(col, x1, x2, y, h, n, l = 1) { const w = (x2 - x1) / n; for (let i = 0; i < n; i++) { const a = x1 + i * w, p = [[a, y], [a + w, y], [a + w / 2, y + h]]; one(Array.isArray(col) ? col[i % col.length] : col, h < 0 ? p.reverse() : p, l * 0.005); } },
      rect(col, x, y, w, h, l = 1) { one(col, [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], l * 0.005); },
    };
  };
  const bead = (name, r, x, y, z, both = false) => { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(x, y, z); both ? c.both(name, g) : c.add(name, g); };
  const tassel = (x, y, z, col, s = 1, both = false) => { const k = new THREE.OctahedronGeometry(0.021 * s, 0).translate(x, y, z); both ? c.both(GOLD, k) : c.add(GOLD, k); const g = new THREE.ConeGeometry(0.028 * s, 0.125 * s, 5, 1, true); g.translate(x, y - 0.066 * s, z); both ? c.both(col, g) : c.add(col, g); };

  // ---- cab
  let cab; trimmed(c, () => { cab = c.shell({
    z0: -1.3, z1: 0.27, n: 4.2, tuck: 0.05, step: 0.18, sideSegs: 4, crownSegs: low ? 4 : 5,
    w: curve([-1.3, 0.62], [-1.0, 0.71], [-0.6, 0.735], [0.27, 0.73]),
    top: curve([-1.3, 0.9], [-1.1, 0.99], [-0.8, 1.045], [-0.56, 1.05], [-0.42, 0.94], [0.27, 0.93]),
    belt: curve([-1.3, 0.76], [-0.8, 0.84], [0.27, 0.84]), bottom: 0.27,
    arches: [{ z: -0.76, y: 0.32, r: 0.395, flare: 0.075 }], round: { front: 0.13, back: 0.05 }, bow: { front: 0.1 },
  }); }, (x, y, z, X, Y, Z) => Y > 0.88 && Math.abs(X) < 0.5 && Z > -0.33 && Z < 0.18);
  // cockpit: dark well with a padded wooden rim
  c.mark('cockpit'); c.stick(DARK, patch({ a: 0.55, b: 0.31, n: 4, rings: 3, segs: 26 }), 'top', 0, -0.07, { on: cab, lift: 0.004 });
  c.tube(WOOD2, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); return [Math.sign(x) * Math.abs(x) ** 0.5 * 0.57, 0.945 + Math.max(0, -z) ** 3 * 0.05, -0.07 + Math.sign(z) * Math.abs(z) ** 0.5 * 0.32]; }), 0.034, { segs: 30, sides: 5, closed: true });
  c.tube(DARK, [[0, 0.95, -0.55], [0, 1.15, -0.42]], 0.034, { segs: 2, sides: 6 });
  const SW = [0, 1.158, -0.415], rim = (r, a) => [Math.cos(a) * r, SW[1] + Math.sin(a) * r * 0.62, SW[2] - Math.sin(a) * r * 0.72];
  c.tube(WOOD, Array.from({ length: 14 }, (_, i) => rim(0.19, i / 14 * Math.PI * 2)), 0.023, { segs: 20, sides: 5, closed: true });
  for (const a of [0, 2.09, 4.19]) c.tube(SILVER, [SW, rim(0.18, a - 0.52)], 0.013, { segs: 2, sides: 4 });
  c.ball(GOLD, 0.045, 0.045, 0.035, ...SW, { segs: 9 });

  // face: chrome grille, round lamps with heavy orange lids
  c.mark('face'); c.stick(SILVER, patch({ a: 0.3, b: 0.135, n: 3.4, taper: 0, segs: 24, rings: 2, dome: 0.012 }), 'front', 0, 0.6, { on: cab, lift: 0.016 });
  c.stick(DARK, patch({ a: 0.268, b: 0.105, n: 3.4, segs: 22, rings: 2 }), 'front', 0, 0.6, { on: cab, lift: 0.032 });
  for (let i = -4; i <= 4; i++) c.box(SILVER, 0.022, 0.19 - Math.abs(i) * 0.008, 0.025, i * 0.055, 0.6, -1.33 + (i * 0.055) ** 2 * 0.25, { r: 0.008 });
  c.box(GOLD, 0.5, 0.024, 0.03, 0, 0.6, -1.342, { r: 0.01 });
  for (const s of [-1, 1]) {
    const L = [s * 0.45, 0.635, -1.225];
    trimmed(c, () => { c.ball(SILVER, 0.132, 0.132, 0.1, ...L, { segs: 11, rot: [0, s * -0.22, 0] });
    c.ball(`lamp:${COLORS.headlight}`, 0.108, 0.108, 0.075, L[0] + s * 0.007, L[1], L[2] - 0.04, { segs: 12, rot: [0, s * -0.22, 0] }); }, (x, y, z, X, Y) => z > 0.1 || Y > 0.7);
    const lid = new THREE.SphereGeometry(1, low ? 10 : 14, low ? 4 : 5, 0, Math.PI * 2, 0, Math.PI / 2); lid.scale(0.14, 0.14, 0.13); lid.rotateX(0.16); lid.rotateZ(s * -0.12); lid.translate(L[0] + s * 0.004, L[1] + 0.012, L[2] - 0.004); c.add('paint', lid);
  }
  c.mark('bumper'); trimmed(c, () => c.tube(SILVER, [[-0.72, 0.36, -1.12], [-0.6, 0.36, -1.27], [-0.3, 0.36, -1.335], [0.3, 0.36, -1.335], [0.6, 0.36, -1.27], [0.72, 0.36, -1.12]], 0.062, { segs: 16, sides: 7 }), (x, y, z, X) => z > 0.4 && Math.abs(X) < 0.6);
  c.ball(`lamp:${COLORS.amber}`, 0.05, 0.035, 0.03, 0.36, 0.365, -1.385, { both: true, segs: 9 });
  c.mark('fringe'); [-0.22, -0.11, 0, 0.11, 0.22].forEach((x, i) => tassel(x, 0.315, -1.35, [PINK, TEAL, SUN, TEAL, PINK][i], 0.95));

  // mascot: two little golden humps
  c.mark('mascot'); trimmed(c, () => { c.ball(GOLD, 0.042, 0.062, 0.045, 0, 0.985, -1.13, { segs: 8 }); c.ball(GOLD, 0.042, 0.05, 0.045, 0, 1.0, -1.055, { segs: 8 }); }, (x, y) => y < -0.3);

  // painted bonnet and doors
  c.mark('paintings'); const star4 = (col, side, u, v, r, lift, both) => c.stick(col, r > 0.1 ? patch({ a: r, b: r, n: 1, segs: 8, rings: 2 }) : disc(r, r > 0.05 ? 8 : 4, a => 1 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)))), side, u, v, { on: cab, lift, both });
  c.stick(WHITE, patch({ a: 0.4, b: 0.19, n: 1.25, segs: 18, rings: 3 }), 'top', 0, -0.86, { on: cab, lift: 0.006 }); c.stick(TEAL, patch({ a: 0.34, b: 0.155, n: 1.25, segs: 18, rings: 3 }), 'top', 0, -0.86, { on: cab, lift: 0.01 });
  for (let i = 0; i < 4; i++) c.stick(i % 2 ? SUN : PINK, patch({ a: 0.125, b: 0.036, n: 1.7, rot: i * Math.PI / 4, segs: 10, rings: 2 }), 'top', 0, -0.86, { on: cab, lift: 0.015 + (i % 2) * 0.003 });
  c.stick(WHITE, patch({ a: 0.035, b: 0.035, n: 2, segs: 12, rings: 1 }), 'top', 0, -0.86, { on: cab, lift: 0.022 });
  c.stick(SUN, patch({ a: 0.05, b: 0.04, n: 1, segs: 8, rings: 2 }), 'top', 0.235, -0.86, { on: cab, lift: 0.014, both: true });
  c.stick(WHITE, patch({ a: 0.262, b: 0.2, n: 5, segs: 18, rings: 2 }), 'right', -0.01, 0.6, { on: cab, lift: 0.006, both: true });
  c.stick(TEAL, patch({ a: 0.236, b: 0.176, n: 5, segs: 18, rings: 2 }), 'right', -0.01, 0.6, { on: cab, lift: 0.01, both: true });
  star4(SUN, 'right', -0.01, 0.6, 0.165, 0.015, true); star4(PINK, 'right', -0.01, 0.6, 0.115, 0.02, true); star4(WHITE, 'right', -0.01, 0.6, 0.062, 0.025, true); star4(NAVY, 'right', -0.01, 0.6, 0.03, 0.029, true);
  for (const [u, v] of [[-0.17, 0.705], [0.15, 0.705], [-0.17, 0.495], [0.15, 0.495]]) star4(WHITE, 'right', u, v, 0.036, 0.016, true);
  for (let i = 0; i < 6; i++) star4([SUN, WHITE, TEAL][i % 3], 'right', -1.06 + i * 0.12, 0.815 + Math.sin(i / 5 * Math.PI) * 0.03, i % 2 ? 0.04 : 0.05, 0.006, true);
  c.mark('step'); c.box(SILVER, 0.03, 0.03, 0.12, 0.752, 0.845, 0.1, { r: 0.012, both: true });
  c.box(SILVER, 0.12, 0.05, 0.54, 0.72, 0.27, -0.05, { r: 0.024, both: true }); // step

  // mirrors with a hanging blue bead
  c.mark('mirrors'); c.tube(SILVER, [[0.66, 0.96, -0.5], [0.8, 1.05, -0.52], [0.845, 1.17, -0.52], [0.845, 1.28, -0.52]], 0.015, { segs: 10, sides: 5, both: true });
  c.box('paint', 0.13, 0.2, 0.05, 0.86, 1.25, -0.52, { r: 0.024, both: true }); c.box(0xd9f1ff, 0.1, 0.165, 0.012, 0.86, 1.25, -0.492, { r: 0.012, both: true });
  c.tube(GOLD, [[0.86, 1.155, -0.5], [0.862, 1.1, -0.5]], 0.006, { segs: 3, sides: 4, both: true });
  for (const [r, col, z] of [[0.048, 0x1546c9, 0.02], [0.033, 0xffffff, 0.027], [0.022, 0x4fc3f7, 0.033], [0.011, 0x10142a, 0.039]]) c.cyl(col, r, z * 1.6, 0.862, 1.06, -0.5, { segs: r > 0.04 ? 14 : r > 0.03 ? 10 : 7, both: true });

  // ---- chassis
  c.mark('chassis'); c.box(DARK, 0.52, 0.14, 2.3, 0, 0.4, -0.05, { r: 0 }); c.box(DARK, 0.5, 0.16, 0.7, 0, 0.7, 0.8, { r: 0 }); c.box(DARK, 0.9, 0.3, 0.12, 0, 0.62, 0.36, { r: 0 });
  c.cyl(COLORS.grey, 0.06, 1.3, 0, 0.35, 0.72, { axis: 'x', segs: 10 }); c.cyl(COLORS.grey, 0.05, 1.2, 0, 0.32, -0.76, { axis: 'x', segs: 8 });
  c.ball(COLORS.grey, 0.14, 0.13, 0.13, 0, 0.35, 0.72, { segs: 10 });
  { // inner tyre of each double rear wheel (plain rubber, so it needs no spin)
    const p = [[0.2, -0.105], [0.31, -0.1], [0.35, -0.05], [0.35, 0.05], [0.31, 0.1]].map(q => new THREE.Vector2(...q)), g = new THREE.LatheGeometry(p, low ? 12 : 16); g.rotateZ(-Math.PI / 2); g.translate(0.505, 0.35, 0.72); c.both(COLORS.rubber, g);
  }

  // ---- cargo bed
  c.mark('bed'); const X = 0.8, Z0 = 0.42, Z1 = 1.25, F = 0.835, TOP = 1.19, ZM = (Z0 + Z1) / 2, L = Z1 - Z0;
  c.box(WOOD2, X * 2, 0.05, L, 0, F, ZM, { r: 0 });
  c.box(SILVER, 0.05, 0.05, L + 0.04, X, F - 0.005, ZM, { r: 0.01, both: true }); c.box(SILVER, X * 2 + 0.04, 0.055, 0.05, 0, F - 0.005, Z1, { r: 0.018 });
  trimmed(c, () => c.fender('paint', 0.775, 0.35, 0.72, 0.375, 0.29, { from: 18, to: 162, thick: 0.026, taper: 0.1, segs: 8 }), (x, y, z, X, Y, Z) => y * (Y - 0.35) + z * (Z - 0.72) < -0.2);
  c.box('paint', 0.04, 0.16, L - 0.06, X - 0.005, 0.935, ZM, { r: 0.012, both: true });
  c.mark('panels'); const side = painter('side', X + 0.016, 0.935, ZM);
  side.rect(NAVY, 0, 0, L - 0.16, 0.115); side.saw([WHITE, SUN], -0.33, 0.33, -0.056, 0.042, 12, 2); side.saw([WHITE, SUN], -0.33, 0.33, 0.056, -0.042, 12, 2);
  for (let i = -2; i <= 2; i++) { const k = i % 2 ? PINK : TEAL; side.gem(WHITE, i * 0.14, 0, 0.056, 0.044, 3); side.gem(k, i * 0.14, 0, 0.042, 0.033, 4); side.gem(SUN, i * 0.14, 0, 0.016, 0.013, 5); }
  c.mark('slats'); for (const [y, col] of [[1.06, WOOD], [1.13, WOOD2]]) c.box(col, 0.03, 0.045, L - 0.05, X - 0.005, y, ZM, { r: 0.012, both: true });
  c.box('paint', 0.05, 0.04, L + 0.02, X - 0.005, TOP, ZM, { r: 0.01, both: true });
  for (const z of [Z0 + 0.03, ZM, Z1 - 0.03]) c.box(BURNT, 0.055, TOP - F, 0.05, X - 0.005, (TOP + F) / 2, z, { r: 0.012, both: true });
  c.ball(GOLD, 0.038, 0.042, 0.038, X - 0.005, TOP + 0.045, Z1 - 0.03, { both: true, segs: 9 });
  c.box('paint', X * 2 - 0.06, 0.2, 0.04, 0, 0.94, Z0 + 0.01, { r: 0.012 });
  c.mark('lights'); const LAMPS = [0xffe28a, 0xff6fa5, 0x6fe8e0];
  for (let i = 0; i < 5; i++) bead(`lamp:${LAMPS[i % 3]}`, 0.025, X + 0.004, TOP + 0.026, Z0 + 0.08 + i * 0.155, true);
  c.mark('tassels'); for (let i = 0; i < 6; i++) tassel(X + 0.03, F - 0.025, Z0 + 0.03 + i * 0.156, [PINK, SUN, TEAL][i % 3], 0.62, true);

  // tailgate: the painted face of the lorry
  c.mark('gate'); const ZT = Z1 + 0.005, gate = painter('back', 0, 0.99, ZT + 0.021);
  c.box('paint', X * 2 - 0.08, 0.28, 0.04, 0, 0.99, ZT, { r: 0.01 }); c.box('paint', X * 2 - 0.04, 0.045, 0.06, 0, 1.145, ZT, { r: 0.018 });
  gate.rect(WHITE, 0, 0, 1.44, 0.236, 1); gate.rect(NAVY, 0, 0, 1.4, 0.2, 2);
  for (const s of [-1, 1]) {
    gate.saw([SUN, WHITE], s < 0 ? -0.7 : 0.16, s < 0 ? -0.16 : 0.7, -0.1, 0.045, 8, 3); gate.saw([SUN, WHITE], s < 0 ? -0.7 : 0.16, s < 0 ? -0.16 : 0.7, 0.1, -0.045, 8, 3);
    for (const [x, k] of [[0.265, PINK], [0.43, TEAL], [0.595, PINK]]) { gate.gem(WHITE, s * x, 0, 0.078, 0.078, 4); gate.gem(k, s * x, 0, 0.063, 0.063, 5); gate.star(SUN, s * x, 0, 4, 0.038, 0.016, 6); }
  }
  gate.star(WHITE, 0, 0, 12, 0.128, 0.108, 4); gate.star(BURNT, 0, 0, 12, 0.112, 0.096, 5); gate.star(SUN, 0, 0, 8, 0.1, 0.05, 6); gate.star(PINK, 0, 0, 8, 0.066, 0.034, 7, Math.PI / 2 + Math.PI / 8); gate.star(WHITE, 0, 0, 8, 0.036, 0.02, 8); gate.star(TEAL, 0, 0, 6, 0.014, 0.012, 9);
  c.mark('lights'); for (let i = 0; i < 9; i++) bead(`lamp:${LAMPS[i % 3]}`, 0.024, -0.64 + i * 0.16, 1.178, ZT + 0.008);
  c.mark('tassels'); for (let i = 0; i < 11; i++) tassel(-0.4 + i * 0.08, F - 0.03, Z1 + 0.012, [PINK, SUN, TEAL, WHITE][i % 4], 0.8);

  // brake lamps, bumper, painted plate, mud flaps
  c.mark('rear'); c.box(DARK, 0.84, 0.17, 0.05, 0, 0.605, 1.2, { r: 0.03 });
  trimmed(c, () => { for (const s of [-1, 1]) { c.cyl(SILVER, 0.08, 0.05, s * 0.32, 0.605, 1.222, { segs: 12 }); c.ball(`brake:${COLORS.tail}`, 0.066, 0.066, 0.03, s * 0.32, 0.605, 1.245, { segs: 11 }); c.cyl(SILVER, 0.042, 0.04, s * 0.185, 0.605, 1.222, { segs: 9 }); c.ball(`lamp:${COLORS.amber}`, 0.032, 0.032, 0.018, s * 0.185, 0.605, 1.243, { segs: 7 }); } }, (x, y, z) => z < -0.15);
  c.mark('plate'); c.box('paint', 0.2, 0.12, 0.03, 0, 0.605, 1.228, { r: 0.012 }); const plate = painter('back', 0, 0.605, 1.2435); plate.rect(WHITE, 0, 0, 0.17, 0.09); plate.star(PINK, 0, 0, 8, 0.04, 0.02, 2); plate.gem(TEAL, -0.06, 0, 0.016, 0.03, 2); plate.gem(TEAL, 0.06, 0, 0.016, 0.03, 2);
  c.mark('bar'); trimmed(c, () => c.tube(SILVER, [[-0.42, 0.49, 1.16], [-0.38, 0.47, 1.235], [0.38, 0.47, 1.235], [0.42, 0.49, 1.16]], 0.036, { segs: 10, sides: 8 }), (x, y, z) => z < -0.4);
  c.mark('flaps'); c.sheet(DARK, (u, v) => [0.665 + (v - 0.5) * (0.4 + 0.03 * u), 0.8 - u * 0.44, 1.125 + 0.04 * u * u], { nu: 5, nv: 2, thick: 0.012, both: true });
  if (!low) c.box(SILVER, 0.42, 0.03, 0.02, 0.665, 0.375, 1.17, { r: 0.008, both: true });
  { const flap = painter('back', 0, 0, 1.16); for (const s of [-1, 1]) { flap.star(WHITE, s * 0.665, 0.535, 5, 0.105, 0.05, 1); flap.star(PINK, s * 0.665, 0.535, 5, 0.075, 0.035, 2); for (const [x, y] of [[-0.13, 0.65], [0.13, 0.65], [-0.13, 0.42], [0.13, 0.42]]) flap.star(SUN, s * 0.665 + x, y, 5, 0.036, 0.016, 2); } }

  // ---- upright pipes behind the cab
  c.mark('pipes'); const PX = 0.67, PZ = 0.345;
  c.tube(SILVER, [[PX - 0.2, 0.5, PZ], [PX - 0.04, 0.52, PZ], [PX, 0.64, PZ], [PX, 1.0, PZ], [PX, 1.38, PZ], [PX, 1.47, PZ + 0.025], [PX + 0.004, 1.53, PZ + 0.09]], 0.042, { segs: 11, sides: 7, both: true });
  c.cyl(SILVER, 0.058, 0.36, PX, 1.12, PZ, { axis: 'y', segs: 12, open: true, both: true });
  if (!low) for (let i = 0; i < 5; i++) c.box(DARK, 0.05, 0.016, 0.012, PX, 0.99 + i * 0.052, PZ + 0.056, { r: 0.004, both: true });
  for (const y of [0.94, 1.3]) c.cyl(GOLD, 0.064, 0.026, PX, y, PZ, { axis: 'y', segs: 11, both: true });
  c.cyl(GOLD, 0.05, 0.07, PX + 0.004, 1.535, PZ + 0.098, { segs: 11, r2: 0.062, both: true, rx: -0.75 }); c.cyl(DARK, 0.05, 0.074, PX + 0.004, 1.538, PZ + 0.101, { segs: 9, r2: 0.05, both: true, rx: -0.75 });

  // ---- cargo: rolled rugs and a basket of dates, kept low
  c.mark('rugs'); const rug = (x, y, r, cols, z0 = 0.5, z1 = 1.2) => {
    c.cyl(cols[0], r, z1 - z0, x, y, (z0 + z1) / 2, { segs: 11 });
    for (const [z, w, k] of low ? [[0.12, 0.09, 1], [0.5, 0.09, 1]] : [[0.12, 0.07, 1], [0.32, 0.1, 2], [0.52, 0.07, 1]]) c.cyl(cols[k], r + 0.004, w, x, y, z0 + z, { segs: 11, open: true });
    if (!low) c.tube(cols[1], Array.from({ length: 16 }, (_, i) => { const a = i * 0.85, q = r * 0.88 * (1 - i / 17); return [x + Math.cos(a) * q, y + Math.sin(a) * q, z1 + 0.002]; }), 0.012, { segs: 14, sides: 4 });
  };
  trimmed(c, () => { rug(-0.62, 0.965, 0.1, [0xc8243e, SUN, NAVY]); rug(-0.405, 0.965, 0.1, [TEAL, WHITE, PINK]); rug(-0.51, 1.14, 0.095, [NAVY, SUN, PINK], 0.52, 1.17); }, (x, y) => y < -0.4);
  c.mark('basket'); const BX = 0.34, BZ = 0.86; // basket
  { const g = new THREE.LatheGeometry([[0.2, 0], [0.245, 0.1], [0.262, 0.23]].map(p => new THREE.Vector2(...p)), low ? 14 : 20); g.translate(BX, 0.86, BZ); c.tint(WOOD, g, (f, q) => (q % 2 + Math.floor(q / 2)) % 2 ? 0xd9a15c : 0xb97a3b); }
  c.tube(0xd9a15c, Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return [BX + Math.cos(a) * 0.258, 1.1 + (i % 2) * 0.006, BZ + Math.sin(a) * 0.258]; }), 0.022, { segs: 17, sides: 4, closed: true });
  trimmed(c, () => { c.ball(0x4a1f12, 0.235, 0.045, 0.235, BX, 1.085, BZ, { segs: 10 });
  const n = low ? 10 : 17; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n) * 0.2; c.ball([0xa8501f, 0x86381a, 0xc4712c, 0x96431c][i % 4], 0.034, 0.03, 0.056, BX + Math.cos(a) * q, 1.152 - q * q * 0.9, BZ + Math.sin(a) * q, { segs: 6, rot: [0.2 * Math.sin(i), a * 1.7, 0.25 * Math.cos(i * 2)] }); } }, (x, y) => y < 0.05);
  for (const [a, l] of [[0.5, 0.3], [-0.35, 0.27], [2.6, 0.24]]) c.sweep(GREEN, [[BX, 1.15, BZ - 0.02], [BX + Math.sin(a) * l * 0.5, 1.21, BZ + Math.cos(a) * l * 0.5], [BX + Math.sin(a) * l, 1.17, BZ + Math.cos(a) * l]], [0.008, 0.04, 0.002], { segs: 6, sides: 4, flat: 0.16 });

  c.wheels({ x: 0.775, xFront: 0.735, front: -0.76, back: 0.72, r: 0.32, rBack: 0.35, width: 0.28, widthBack: 0.24, spokes: 6, rim: WHITE, hub: GOLD, rimSize: 0.6 });
  c.anchors({ exhaust: [PX, 1.56, PZ + 0.13] });
  return c.build(buildDriver(jamal, quality, look));
}
