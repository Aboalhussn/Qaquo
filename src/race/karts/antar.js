// شوارب (Shwarib, "whiskers"): purple hot rod with a chrome V engine and a moustache for a bumper.
import * as THREE from 'three';
import { KartBuilder, COLORS, curve, patch } from './kit.js';
import { buildDriver } from './driver.js';
import { lookOf } from './skins/index.js';
import { antar } from '../drivers/antar.js';

const PURPLE = 0x8b4dff, GOLD = 0xffb81f, DARK = COLORS.dark, SILVER = COLORS.silver, CHROME = 0xe9eef9, GREY = COLORS.grey, WOOD = 0xb8692e, LEATHER = 0x6b3a20, IRON = 0x343a4a, CREAM = 0xfdf0d2;

export const meta = {
  id: 'antar', name: { ar: 'شوارب', en: 'Shwarib' }, driver: { ar: 'عنتر', en: 'Antar' }, color: PURPLE,
};

// Flat tapering ribbon for flame licks. pts [x, y], radii half widths.
function ribbon(pts, radii, segs = 14) {
  const cv = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))), p = [], ix = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, c = cv.getPoint(u), t = cv.getTangent(u), f = u * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f)), r = radii[k] + (radii[k + 1] - radii[k]) * (f - k);
    for (const q of [-1, 0, 1]) p.push(c.x - t.y * r * q, c.y + t.x * r * q, 0);
    if (i < segs) for (const j of [0, 1]) { const a = i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}

export function build({ quality = 'high', color = PURPLE, skin = 0 } = {}) {
  const look = lookOf('antar', skin);
  const c = new KartBuilder({ color, quality, look }), hi = quality !== 'low', S = n => hi ? n : Math.max(6, Math.round(n * 0.62));

  // Cartoon chrome: sky above, a dark horizon line, warm ground below, by the way each point faces.
  const add = c.add.bind(c), sky = [[-1, 0x8d97ad], [-0.45, 0xc9d2e2], [-0.12, 0x4a5470], [0.02, 0x7e8cab], [0.2, 0xffffff], [0.6, 0xc4d6f2], [1, 0xf4f9ff]].map(([y, h]) => [y, new THREE.Color(h)]), mixed = new THREE.Color();
  c.add = (name, g) => {
    if (name !== CHROME) return add(name, g);
    g = g.clone(); const n = g.attributes.normal, a = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) { const y = n.getY(i); let k = 0; while (k < sky.length - 2 && y > sky[k + 1][0]) k++; mixed.copy(sky[k][1]).lerp(sky[k + 1][1], Math.min(1, Math.max(0, (y - sky[k][0]) / (sky[k + 1][0] - sky[k][0])))); a.set([mixed.r, mixed.g, mixed.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData.keepColor = true; return add(0, g);
  };
  // Smooth rounded plate: the same outline at several [scale, depth] steps.
  const loft = (name, outline, steps, y, z, rx, segs = S(22)) => {
    const cv = new THREE.CatmullRomCurve3(outline.map(p => new THREE.Vector3(p[0], p[1], 0)), true), p = [], ix = [];
    for (const [k, d] of steps) for (let i = 0; i < segs; i++) { const q = cv.getPoint(i / segs); p.push(q.x * k, q.y * k, d); }
    const m = steps.length; p.push(0, 0, steps[m - 1][1]);
    for (let r = 0; r < m - 1; r++) for (let i = 0; i < segs; i++) { const a = r * segs + i, b = r * segs + (i + 1) % segs; ix.push(a, a + segs, b, b, a + segs, b + segs); }
    for (let i = 0; i < segs; i++) ix.push((m - 1) * segs + i, m * segs, (m - 1) * segs + (i + 1) % segs);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const q = g.attributes.normal; if (q.getZ(m * segs) > 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(rx).setPosition(0, y, z)); c.add(name, g);
  };

  // Thin straight rod, open at the ends (they always run into something).
  const rod = (name, a, b, q, sides = 6, both = false) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(q, q, A.distanceTo(B), sides, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(A.clone().lerp(B, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()), new THREE.Vector3(1, 1, 1)));
    return both ? c.both(name, g) : c.add(name, g);
  };

  // Short chunky body with a rounded tail.
  const tub = c.shell({
    z0: -0.4, z1: 1.14, n: 2.9, tuck: 0.1, step: 0.16, sideSegs: 4, crownSegs: 6,
    w: curve([-0.4, 0.33], [0, 0.42], [0.35, 0.445], [0.8, 0.43], [1.14, 0.39]),
    top: curve([-0.4, 0.71], [-0.2, 0.7], [0.0, 0.58], [0.5, 0.57], [0.75, 0.6], [1.14, 0.52]),
    belt: curve([-0.4, 0.55], [0, 0.49], [0.7, 0.48], [1.14, 0.42]), bottom: 0.2,
    round: { front: 0.07, back: 0.16 },
  });
  c.mark('flames'); for (const [pts, r] of [
    [[[0.33, 0.0], [0.26, 0.0], [0.1, -0.015], [-0.12, 0.05], [-0.42, 0.02]], [0.045, 0.075, 0.055, 0.03, 0.002]],
    [[[0.33, 0.065], [0.27, 0.068], [0.12, 0.085], [0.0, 0.11], [-0.2, 0.09]], [0.026, 0.042, 0.034, 0.02, 0.002]],
    [[[0.33, -0.08], [0.27, -0.085], [0.14, -0.1], [0.0, -0.08], [-0.22, -0.11]], [0.026, 0.042, 0.034, 0.018, 0.002]],
  ]) c.stick(GOLD, ribbon(pts, r), 'right', 0.02, 0.41, { both: true, on: tub, lift: 0.009 });

  // Cockpit: dark well, padded leather rim, low rolled seat.
  c.mark('cockpit'); c.stick(DARK, patch({ a: 0.34, b: 0.33, n: 3.4, rings: 3, segs: 16 }), 'top', 0, 0.28, { on: tub, lift: 0.006 });
  c.tube(LEATHER, Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * 0.345, z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * 0.33; return [x, 0.575 + (z < -0.2 ? 0.07 : 0), 0.28 + z]; }), 0.036, { segs: 24, sides: 5, closed: true });

  // Steering wheel, small in his hands.
  c.mark('wheel'); const wc = [0, 0.912, -0.185];
  rod(SILVER, [0, 0.66, -0.36], [0, 0.91, -0.19], 0.027, 8);
  c.tube(DARK, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * 0.185, wc[1] + Math.sin(a) * 0.14, wc[2] + Math.sin(a) * 0.075]; }), 0.022, { segs: 20, sides: 5, closed: true });
  for (const a of [Math.PI / 2, Math.PI * 1.17, Math.PI * 1.83]) rod(SILVER, [0, wc[1], wc[2]], [Math.cos(a) * 0.18, wc[1] + Math.sin(a) * 0.13, wc[2] + Math.sin(a) * 0.07], 0.014, 5);
  c.ball(GOLD, 0.045, 0.04, 0.03, ...wc, { segs: 9 });

  // Frame, front axle, radius rods.
  c.mark('frame'); c.box(DARK, 0.09, 0.09, 0.95, 0.19, 0.29, -0.76, { both: true, r: hi ? 0.03 : 0.01 });
  c.tube(SILVER, [[-0.62, 0.3, -0.9], [-0.35, 0.24, -0.92], [0, 0.22, -0.93], [0.35, 0.24, -0.92], [0.62, 0.3, -0.9]], 0.036, { segs: 10, sides: 6 });
  rod(SILVER, [0.46, 0.27, -0.88], [0.31, 0.32, -0.36], 0.02, 6, true);
  for (let i = 0; i < 3; i++) c.cyl(GOLD, 0.048, 0.018, 0.4, 0.33 + i * 0.038, -0.92, { axis: 'y', both: true, segs: S(10) }); // springs
  c.cyl(SILVER, 0.026, 0.18, 0.4, 0.385, -0.92, { axis: 'y', both: true, segs: 7 });
  rod(SILVER, [0.42, 0.455, -0.92], [0.18, 0.455, -0.98], 0.022, 6, true);

  // Radiator shell: purple shield with a chrome lip and gold bars.
  c.mark('grille'); const shield = [[0, 0.33], [0.13, 0.3], [0.19, 0.18], [0.18, 0.0], [0.12, -0.15], [0, -0.2], [-0.12, -0.15], [-0.18, 0.0], [-0.19, 0.18], [-0.13, 0.3]];
  loft('paint', shield, [[0.9, 0.09], [1.02, 0.07], [1.08, 0.0], [1.05, -0.06], [0.95, -0.085]], 0.44, -1.1, 0.08);
  loft(CHROME, shield, [[0.98, -0.07], [0.97, -0.095], [0.9, -0.11], [0.83, -0.1], [0.81, -0.08]], 0.44, -1.1, 0.08);
  loft(DARK, shield, [[0.84, -0.088], [0.8, -0.09]], 0.44, -1.1, 0.08);
  for (const x of [-0.105, -0.07, -0.035, 0, 0.035, 0.07, 0.105]) { const h = 1 - (x / 0.17) ** 2; rod(GOLD, [x, 0.44 - 0.13 * h, -1.196 + 0.01], [x, 0.45 + 0.225 * h, -1.196 - 0.018], 0.009, 5); }
  c.ball(GOLD, 0.035, 0.05, 0.035, 0, 0.8, -1.08, { segs: 8 }); c.cyl(CHROME, 0.045, 0.03, 0, 0.765, -1.08, { axis: 'y', segs: S(14) });
  // Moustache bumper.
  c.mark('whiskers'); c.sweep(CHROME, [[0.0, 0.265, -1.27], [0.1, 0.225, -1.28], [0.25, 0.2, -1.26], [0.4, 0.235, -1.24], [0.48, 0.32, -1.24], [0.44, 0.385, -1.25], [0.385, 0.35, -1.26]], [0.045, 0.06, 0.052, 0.036, 0.024, 0.012], { segs: 12, sides: 7, both: true, up: [0, 0, 1] });
  c.ball(GOLD, 0.05, 0.05, 0.04, 0, 0.262, -1.3, { segs: 10 });
  // Round headlamps on stalks.
  c.mark('lamps'); rod(SILVER, [0.16, 0.5, -1.08], [0.31, 0.56, -1.08], 0.021, 6, true);
  c.ball('paint', 0.095, 0.095, 0.12, 0.32, 0.58, -1.08, { both: true, segs: 10 });
  c.cyl(GOLD, 0.1, 0.035, 0.32, 0.58, -1.145, { both: true, segs: S(18) });
  c.ball(`lamp:${COLORS.headlight}`, 0.083, 0.083, 0.045, 0.32, 0.58, -1.158, { both: true, segs: 9 });

  // V engine.
  c.mark('engine'); c.box(GREY, 0.3, 0.22, 0.56, 0, 0.41, -0.7, { r: hi ? 0.05 : 0.01 });
  for (const s of [1]) {
    const tilt = -0.72;
    c.box(SILVER, 0.17, 0.2, 0.54, 0.17 * s, 0.53, -0.7, { r: hi ? 0.035 : 0.01, rz: tilt, both: true });
    c.box(DARK, 0.18, 0.02, 0.55, 0.214 * s, 0.58, -0.7, { r: 0.008, rz: tilt, both: true });
    c.box(GOLD, 0.15, 0.075, 0.52, 0.243 * s, 0.615, -0.7, { r: 0.034, rz: tilt, both: true });
    for (const q of [-0.03, 0, 0.03]) c.box(CREAM, 0.012, 0.016, 0.42, 0.27 + q * 0.75, 0.645 - q * 0.66, -0.7, { r: 0.006, rz: tilt, both: true });
  }
  c.mark('headers'); for (let i = 0; i < 4; i++) { const z = -0.9 + i * 0.133; c.tube(CHROME, [[0.27, 0.5, z], [0.36, 0.5, z + 0.01], [0.42, 0.42, z + 0.05], [0.445, 0.3, z + 0.13], [0.46, 0.255, z + 0.24]], 0.034, { segs: 6, sides: 5, both: true }); }
  // Side pipes, flared outward ahead of the rear tyres.
  c.mark('pipes'); c.sweep(CHROME, [[0.45, 0.25, -0.66], [0.47, 0.245, -0.4], [0.5, 0.245, -0.15], [0.54, 0.255, 0.02], [0.66, 0.28, 0.1]], [0.045, 0.062, 0.062, 0.064, 0.092], { segs: 7, sides: 10, both: true });
  c.sweep(GOLD, [[0.632, 0.274, 0.085], [0.656, 0.28, 0.1], [0.675, 0.284, 0.112]], [0.09, 0.1, 0.1], { segs: 2, sides: 12, both: true });
  c.sweep(DARK, [[0.655, 0.28, 0.1], [0.679, 0.285, 0.1145]], [0.078, 0.08], { segs: 2, sides: 12, both: true });
  // Blower and six trumpets.
  c.mark('blower'); c.box(SILVER, 0.2, 0.1, 0.46, 0, 0.65, -0.7, { r: hi ? 0.03 : 0.01 });
  c.box(CHROME, 0.25, 0.1, 0.42, 0, 0.74, -0.7, { r: 0.045, segs: hi ? 2 : 1 });
  for (let i = 0; i < 5; i++) c.box(GREY, 0.262, 0.06, 0.016, 0, 0.74, -0.84 + i * 0.07, { r: 0.007 });
  c.cyl(DARK, 0.1, 0.05, 0, 0.7, -0.965, { segs: S(20) }); c.cyl(GOLD, 0.06, 0.02, 0, 0.7, -0.995, { segs: S(14) }); c.cyl(DARK, 0.08, 0.05, 0, 0.45, -0.99, { segs: S(16) }); c.cyl(GOLD, 0.04, 0.02, 0, 0.45, -1.02, { segs: 10 });
  c.box(DARK, 0.012, 0.25, 0.045, 0.086, 0.575, -0.965, { both: true, r: 0.004, rz: 0.06 });
  const lathe = (name, pts, x, y, z, segs = 14, rx = 0, rz = 0, both = false) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), S(segs)); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z)); return both ? c.both(name, g) : c.add(name, g); };
  for (const z of [-0.83, -0.7, -0.57]) {
    lathe(CHROME, [[0.036, 0], [0.034, 0.075], [0.046, 0.12], [0.068, 0.146], [0.05, 0.13]], 0.07, 0.785, z, 11, 0, -0.16, true);
    lathe(DARK, [[0.05, 0.13], [0.001, 0.125]], 0.07, 0.785, z, 8, 0, -0.16, true);
  }

  // Tail: gold-ringed round lamps, twin fat exhausts, chrome nerf bar.
  c.mark('tail'); for (const [r, z, n] of [[0.092, 1.12, GOLD], [0.076, 1.137, DARK]]) c.cyl(n, r, 0.05, 0.275, 0.43, z, { both: true, segs: S(18) });
  c.ball(`brake:${COLORS.tail}`, 0.066, 0.066, 0.03, 0.275, 0.43, 1.158, { both: true, segs: 10 });
  c.ball(`brake:${0xff8a6a}`, 0.024, 0.024, 0.012, 0.275, 0.43, 1.183, { both: true, segs: 6 });
  c.mark('exhaust'); c.sweep(CHROME, [[0.12, 0.27, 0.9], [0.12, 0.285, 1.08], [0.12, 0.33, 1.23]], [0.07, 0.072, 0.082], { segs: 3, sides: 14, both: true });
  c.sweep(GOLD, [[0.12, 0.318, 1.2], [0.12, 0.332, 1.236], [0.12, 0.341, 1.26]], [0.085, 0.092, 0.09], { segs: 2, sides: 16, both: true });
  c.sweep(DARK, [[0.12, 0.33, 1.23], [0.12, 0.3425, 1.2635]], [0.07, 0.072], { segs: 2, sides: 14, both: true });
  c.mark('bar'); c.tube(CHROME, [[0.4, 0.27, 1.0], [0.42, 0.24, 1.14], [0.3, 0.22, 1.2], [0, 0.215, 1.2], [-0.3, 0.22, 1.2], [-0.42, 0.24, 1.14], [-0.4, 0.27, 1.0]], 0.028, { segs: 16, sides: 5 });

  // His training gear: iron kettlebell buckled on the tail, a wooden club on each side.
  c.mark('gear'); c.cyl(DARK, 0.125, 0.04, 0, 0.6, 0.87, { axis: 'y', segs: S(16) });
  lathe(IRON, [[0.001, 0], [0.075, 0], [0.105, 0.025], [0.125, 0.085], [0.118, 0.14], [0.08, 0.193], [0.001, 0.213]], 0, 0.61, 0.87, 16);
  c.tube(IRON, [[-0.066, 0.78, 0.87], [-0.085, 0.86, 0.87], [-0.055, 0.905, 0.87], [0.055, 0.905, 0.87], [0.085, 0.86, 0.87], [0.066, 0.78, 0.87]], 0.024, { segs: 12, sides: 6 });
  c.cyl(GOLD, 0.066, 0.02, 0, 0.7, 0.988, { segs: S(20), rx: 0 }); c.cyl(IRON, 0.05, 0.02, 0, 0.7, 0.993, { segs: S(18) }); c.box(GOLD, 0.045, 0.045, 0.02, 0, 0.7, 0.995, { r: 0.004 }); c.box(GOLD, 0.045, 0.045, 0.02, 0, 0.7, 0.9955, { r: 0.004, rz: Math.PI / 4 });
  for (const s of [1]) lathe(WOOD, [[0.02, 0.05], [0.022, 0.11], [0.036, 0.17], [0.066, 0.25], [0.08, 0.34], [0.078, 0.42], [0.058, 0.472], [0.001, 0.493]], 0.2 * s, 0.6, 0.9, 10, 0.18, -0.62, true);
  lathe(GOLD, [[0.044, 0.196], [0.064, 0.22], [0.062, 0.24]], 0.2, 0.6, 0.9, 10, 0.18, -0.62, true); lathe(GOLD, [[0.078, 0.35], [0.086, 0.365], [0.086, 0.39], [0.078, 0.4]], 0.2, 0.6, 0.9, 10, 0.18, -0.62, true);
  lathe(LEATHER, [[0.045, -0.03], [0.042, 0.02], [0.034, 0.07], [0.02, 0.072]], 0.2, 0.6, 0.9, 10, 0.18, -0.62, true);

  // Leather straps with gold buckles hold the iron down.
  for (const s of [-1, 1]) c.sweep(LEATHER, [[s * 0.27, 0.545, 0.87], [s * 0.2, 0.62, 0.87], [s * 0.125, 0.745, 0.87], [s * 0.05, 0.832, 0.87], [0, 0.838, 0.87]], [0.03, 0.03, 0.028], { segs: 7, sides: 6, flat: 0.35, up: [s * -0.5, 0.8, 0] });
  c.box(GOLD, 0.05, 0.02, 0.075, 0.2, 0.63, 0.87, { r: 0.006, rz: -1.0, both: true });

  c.anchors({ exhaust: [0.12, 0.345, 1.27], length: 2.6, height: 1.8 });
  c.wheels({ x: 0.71, xFront: 0.66, front: -0.9, back: 0.68, r: 0.3, rBack: 0.46, width: 0.25, widthBack: 0.44, spokes: 5, rim: GOLD, hub: PURPLE, rimSize: 0.64 });
  return c.build(buildDriver(antar, quality, look));
}
