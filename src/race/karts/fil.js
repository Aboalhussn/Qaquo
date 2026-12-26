// طنطل (Tantal, the friendly giant of Iraqi bedtime stories): sky-blue monster truck driven by دحّام the elephant.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { KartBuilder, COLORS, curve, patch } from './kit.js';
import { buildDriver } from './driver.js';
import { lookOf } from './skins/index.js';
import { dahham, rope } from '../drivers/fil.js';

const BLUE = 0x28b4ff, WHITE = COLORS.white, ORANGE = 0xff7a1a, DARK = COLORS.dark, SILVER = COLORS.silver, GREY = COLORS.grey, GOLD = 0xffb81f, IVORY = 0xfff0d2, SACK = 0xe0b476, NUT = 0xf0bd68, NAVY = 0x173a6b;
const R = 0.53, TRACK = 0.71, FRONT = -0.72, BACK = 0.74, WIDE = 0.42;

export const meta = { id: 'fil', name: { ar: 'طنطل', en: 'Tantal' }, driver: { ar: 'دحّام', en: 'Dahham' }, color: BLUE };

// Giant tyre: dark carcass, chunky staggered blocks, side lugs, deep rim with bolts. Outer face to +X.
function knobbly(low) {
  const parts = [], h = WIDE / 2, base = R - 0.06, rr = 0.285, col = new THREE.Color();
  const put = (g, hex) => { g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(hex); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
  const lathe = (pts, hex, segs = low ? 12 : 16) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), segs); g.rotateZ(-Math.PI / 2); put(g, hex); };
  lathe([[0.001, -h + 0.06], [rr, -h], [base - 0.06, -h - 0.005], [base, -h + 0.05], [base, h - 0.05], [base - 0.06, h + 0.005], [rr * 1.1, h + 0.012], [rr, h - 0.02]], 0x14161c);
  lathe([[rr * 1.1, h + 0.012], [rr * 1.04, h + 0.024], [rr * 0.95, h + 0.012], [rr * 0.9, h - 0.09]], ORANGE);
  lathe([[rr * 0.92, h - 0.09], [rr * 0.6, h - 0.1], [rr * 0.42, h - 0.03], [0.001, h - 0.03]], WHITE);
  const n = 12, block = (w, t, l, top) => { const g = new THREE.BoxGeometry(w, t, l), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) { P.setX(i, P.getX(i) * top); P.setZ(i, P.getZ(i) * top); } g.setIndex([...g.index.array].filter((_, i) => i < 18 || i >= 24)); g.computeVertexNormals(); return g; }; // no hidden underside
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = (i + (s > 0 ? 0.5 : 0)) / n * Math.PI * 2;
    let g = block(0.175, 0.085, 0.15, 0.82); g.rotateY(s * 0.3); g.translate(s * 0.098, base + 0.0125, 0); g.rotateX(a); put(g, 0x2b2e37); // tread
    if (s < 0) continue; g = block(0.05, 0.1, 0.11, 0.85); g.translate(s * (h - 0.012), base - 0.035, 0); g.rotateX(a); put(g, 0x23252c); // shoulder lug
  }
  for (let i = 0; i < 6; i++) { // spokes and bolts
    const a = i / 6 * Math.PI * 2; let g = new THREE.BoxGeometry(0.05, 0.13, 0.07); g.translate(h - 0.05, 0.18, 0); g.rotateX(a); put(g, WHITE);
    g = new THREE.ConeGeometry(0.022, 0.03, 4, 1, true); g.rotateZ(-Math.PI / 2); g.translate(h - 0.022, 0.09, 0); g.rotateX(a + 0.5); put(g, GREY);
  }
  let g = new THREE.CylinderGeometry(0.045, 0.062, 0.05, low ? 8 : 14); g.rotateZ(-Math.PI / 2); g.translate(h - 0.012, 0, 0); put(g, ORANGE);
  return mergeGeometries(parts);
}

export function build({ quality = 'high', color = BLUE, skin = 0 } = {}) {
  const look = lookOf('fil', skin);
  const c = new KartBuilder({ color, quality, look }), low = quality === 'low';
  const lampRing = (x, y, z, r, col = SILVER, dir = -1) => { c.cyl(DARK, r * 1.08, 0.09, x, y, z - dir * 0.03, { both: true, segs: 11 }); c.tube(col, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + dir * 0.02]; }), r * 0.17, { segs: 11, sides: 4, closed: true, both: true }); };

  // Body: short tall pickup with real wheel openings.
  const hull = c.shell({
    z0: -1.13, z1: 1.09, n: 3.2, tuck: 0.05, step: 0.16, sideSegs: 2, crownSegs: 4,
    w: curve([-1.13, 0.43], [-0.7, 0.49], [0, 0.53], [1.09, 0.5]),
    top: curve([-1.13, 1.2], [-0.85, 1.275], [-0.6, 1.295], [-0.42, 1.24], [-0.3, 1.18], [0.4, 1.17], [1.09, 1.17]),
    belt: curve([-1.13, 1.12], [-0.6, 1.155], [0.4, 1.145], [1.09, 1.14]), bottom: 0.74,
    arches: [{ z: FRONT, y: R, r: 0.585 }, { z: BACK, y: R, r: 0.585 }], round: { front: 0.1, back: 0.04 }, bow: { front: 0.09 },
  });
  c.mark('fenders'); for (const z of [FRONT, BACK]) c.fender('paint', TRACK, R, z, 0.625, 0.43, { from: z < 0 ? 38 : 32, to: z < 0 ? 146 : 150, thick: 0.042, segs: 9, taper: 0.3, tip: WHITE, tipAt: 0.85 });

  // Face: grille with a smiling bars, round lamps, bull bar, ivory bumper tusks.
  c.mark('grille'); c.box('paint', 0.56, 0.36, 0.2, 0, 0.95, -1.05, { r: 0.07, segs: 1 });
  c.box(DARK, 0.46, 0.21, 0.05, 0, 0.965, -1.145, { r: 0.024, segs: 1 });
  for (const [y, w, sag, k, col] of [[1.03, 0.2, 0.07, 0.02, WHITE], [0.955, 0.12, 0.035, 0.015, ORANGE]]) rope(c, col, [-1, -0.5, 0, 0.5, 1].map(q => [q * w, y - sag * (1 - q * q), -1.174]), [k * 0.6, k, k * 1.2, k, k * 0.6], { segs: 9, sides: 5 }); // smile
  c.mark('lamps'); lampRing(0.335, 1.075, -1.135, 0.088); c.ball('lamp:0xffd984', 0.08, 0.08, 0.03, 0.335, 1.075, -1.142, { both: true, segs: 10 }); c.ball('lamp:0xfffbea', 0.052, 0.052, 0.03, 0.335, 1.075, -1.156, { both: true, segs: 7 });
  c.mark('brows'); c.box('paint', 0.23, 0.035, 0.12, 0.335, 1.175, -1.12, { r: 0.016, both: true, rz: -0.12, segs: 1 });
  c.mark('bars'); c.tube(ORANGE, [[-0.2, 0.68, -0.95], [-0.33, 0.66, -1.19], [-0.37, 0.7, -1.26], [-0.36, 0.82, -1.28], [0, 0.835, -1.3], [0.36, 0.82, -1.28], [0.37, 0.7, -1.26], [0.33, 0.66, -1.19], [0.2, 0.68, -0.95]], 0.032, { segs: 26, sides: 6 });
  c.tube(ORANGE, [[-0.36, 0.66, -1.24], [0, 0.66, -1.28], [0.36, 0.66, -1.24]], 0.028, { segs: 8, sides: 6 });
  c.mark('fogs'); lampRing(0.14, 0.745, -1.29, 0.054, SILVER); c.ball(`lamp:${COLORS.amber}`, 0.046, 0.046, 0.022, 0.14, 0.745, -1.298, { both: true, segs: 9 });
  c.mark('tusks'); rope(c, IVORY, [[0.27, 0.79, -1.12], [0.33, 0.745, -1.24], [0.4, 0.78, -1.315], [0.425, 0.9, -1.32]], [0.036, 0.036, 0.028, 0.004], { segs: 6, sides: 6, both: true });

  // Bonnet: double stripe, scoop, clips. Doors: marsh waves.
  c.mark('stripes'); for (const x of [-0.1, 0.1]) c.stick(WHITE, new THREE.PlaneGeometry(0.1, 0.52, 2, low ? 9 : 14), 'top', x, -0.79, { on: hull, lift: 0.009 });
  c.mark('scoop'); c.box('paint', 0.3, 0.09, 0.26, 0, 1.31, -0.66, { r: 0.04, segs: 1, rx: 0.05 }); c.box(DARK, 0.22, 0.045, 0.03, 0, 1.318, -0.79, { r: 0.018 });
  c.mark('waves'); for (const [y, w, col] of [[0.99, 0.15, WHITE], [0.915, 0.13, ORANGE], [0.84, 0.15, WHITE]]) c.stick(col, patch({ a: w, b: 0.022, n: 2.5, rot: 0.12, rings: 2, segs: 14 }), 'right', 0.01, y, { both: true, on: hull, lift: 0.006 });
  c.box(SILVER, 0.03, 0.025, 0.1, 0.545, 1.085, 0.06, { r: 0.012, both: true });
  // mirrors shaped like little ears
  c.mark('mirrors'); c.tube(DARK, [[0.48, 1.16, -0.36], [0.57, 1.27, -0.38], [0.62, 1.31, -0.37]], 0.014, { segs: 6, sides: 5, both: true });
  c.ball('paint', 0.085, 0.07, 0.035, 0.66, 1.345, -0.37, { both: true, segs: 8, rot: [0, -0.2, 0.35] }); c.ball(0xe6f6ff, 0.068, 0.054, 0.012, 0.655, 1.345, -0.338, { both: true, segs: 8, rot: [0, -0.2, 0.35] });

  // Cockpit: well, padded rim, low seat, dash, flat bus-style wheel.
  c.mark('cockpit'); c.stick(DARK, patch({ a: 0.4, b: 0.36, n: 3.4, rings: 3 }), 'top', 0, 0.09, { on: hull, lift: 0.008 });
  c.tube(ORANGE, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, k = v => Math.sign(v) * Math.abs(v) ** 0.6; return [k(Math.cos(a)) * 0.41, 1.185, 0.09 + k(Math.sin(a)) * 0.36]; }), 0.034, { segs: 24, sides: 5, closed: true });
  c.limb(DARK, [0, 1.2, -0.52], [0, 1.33, -0.36], 0.032, 0.032, { sides: 8 });
  const ring = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [Math.cos(a) * 0.205, 1.345 + Math.sin(a) * 0.075, -0.35 - Math.sin(a) * 0.17]; });
  c.tube(DARK, ring, 0.024, { segs: 20, sides: 6, closed: true }); c.ball(GOLD, 0.05, 0.03, 0.05, 0, 1.352, -0.352, { segs: 8, rot: [0.4, 0, 0] });
  for (const a of [Math.PI / 2 * 3, 0.45, Math.PI - 0.45]) rope(c, SILVER, [[0, 1.34, -0.35], [Math.cos(a) * 0.2, 1.345 + Math.sin(a) * 0.073, -0.35 - Math.sin(a) * 0.166]], [0.017, 0.015], { segs: 4, sides: 5 });

  // Load bed: rails, tailgate with a footprint, brake lamps.
  c.mark('bed'); c.stick(DARK, patch({ a: 0.42, b: 0.25, n: 7, rings: 2 }), 'top', 0, 0.8, { on: hull, lift: 0.006 });
  c.box('paint', 0.085, 0.13, 0.56, 0.455, 1.2, 0.81, { r: 0.035, both: true, segs: 1 });
  c.box('paint', 0.98, 0.36, 0.085, 0, 1.075, 1.085, { r: 0.04, segs: 1 });
  c.mark('badge'); c.box(WHITE, 0.5, 0.235, 0.02, 0, 1.08, 1.128, { r: 0.009 });
  const mark = (col, x, y, lift, o) => { const g = patch({ rings: 1, segs: 14, ...o }); g.translate(x, y, 1.1395 + lift); c.add(col, g); }; // elephant badge
  for (const s of [-1, 1]) { mark(ORANGE, s * 0.092, 1.105, 0.002, { a: 0.078, b: 0.082 }); mark(GOLD, s * 0.094, 1.105, 0.004, { a: 0.05, b: 0.056 }); }
  mark(ORANGE, 0, 1.1, 0.006, { a: 0.066, b: 0.072 }); rope(c, ORANGE, [[0, 1.09, 1.143], [0.002, 1.03, 1.145], [0.026, 0.985, 1.145], [0.078, 0.988, 1.145], [0.095, 1.022, 1.145]], [0.034, 0.025, 0.02, 0.016, 0.013], { segs: 8, sides: 5, flatZ: 0.35 });
  for (const s of [-1, 1]) mark(NAVY, s * 0.026, 1.108, 0.009, { a: 0.009, b: 0.013, segs: 8 });
  c.mark('brakes'); lampRing(0.37, 1.08, 1.12, 0.074, SILVER, 1); c.ball(`brake:${COLORS.tail}`, 0.068, 0.068, 0.03, 0.37, 1.08, 1.135, { both: true, segs: 11 });

  // Roll bar with braces.
  c.mark('roll'); c.tube(ORANGE, [[-0.44, 1.12, 0.56], [-0.44, 1.3, 0.57], [-0.37, 1.385, 0.575], [0, 1.395, 0.58], [0.37, 1.385, 0.575], [0.44, 1.3, 0.57], [0.44, 1.12, 0.56]], 0.033, { segs: 20, sides: 6 });
  c.tube(ORANGE, [[0.4, 1.36, 0.575], [0.43, 1.3, 0.75], [0.45, 1.24, 0.92]], 0.024, { segs: 5, sides: 5, both: true });

  // Cargo: a plump open sack of peanuts with a carpet patch, a few nuts spilled.
  c.mark('sack'); const nut = (x, y, z, ry, rz = 0) => { const d = [Math.cos(ry) * Math.cos(rz), Math.sin(rz), Math.sin(ry) * Math.cos(rz)], q = k => [x + d[0] * k, y + d[1] * k, z + d[2] * k]; rope(c, NUT, [q(-0.08), q(-0.035), q(0.01), q(0.05), q(0.08)], [0.012, 0.042, 0.027, 0.04, 0.012], { segs: 6, sides: 6 }); };
  rope(c, SACK, [[0.18, 1.14, 0.82], [0.18, 1.21, 0.82], [0.18, 1.3, 0.82], [0.175, 1.345, 0.82]], [0.165, 0.205, 0.17, 0.135], { segs: 7, sides: 12 });
  for (const [q, col] of [[0.07, 0xd4202f], [0.045, IVORY], [0.022, NAVY]]) { const g = new THREE.CircleGeometry(q, 4); g.rotateX(-0.25); g.translate(0.18, 1.262, 1.02 + (0.07 - q) * 0.08); c.add(col, g); }
  c.tube(0xf2d3a0, Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return [0.175 + Math.cos(a) * 0.15, 1.355 + 0.013 * Math.sin(a * 3), 0.82 + Math.sin(a) * 0.15]; }), 0.028, { segs: 16, sides: 5, closed: true });
  c.ball(0x9c6430, 0.14, 0.06, 0.14, 0.175, 1.355, 0.82, { segs: 9 });
  for (const n of [[0.1, 1.41, 0.77, 0.7, 0.25], [0.23, 1.415, 0.75, 2.2, 0.1], [0.15, 1.43, 0.86, 0.3, -0.15], [0.25, 1.41, 0.87, 1.3, -0.3], [-0.13, 1.215, 0.95, 0.5, 0]]) nut(...n);

  // Frame, axles, springs you can see working, small fuel tank.
  c.mark('frame'); c.box(DARK, 0.075, 0.1, 2.0, 0.17, 0.72, 0, { r: 0.01, both: true });
  for (const z of [FRONT, BACK]) {
    c.cyl(GREY, 0.05, 1.16, 0, R, z, { axis: 'x', segs: 12 }); c.ball(ORANGE, 0.125, 0.12, 0.13, 0, R, z, { segs: 9 }); c.cyl(SILVER, 0.135, 0.03, 0, R, z, { segs: 14 });
    c.box(DARK, 0.7, 0.05, 0.16, 0, 1.075, z, { r: 0.01 });
    c.cyl(SILVER, 0.026, 0.5, 0.33, 0.8, z, { axis: 'y', segs: 7, both: true }); for (const y of [0.6, 1.04]) c.cyl(DARK, 0.085, 0.03, 0.33, y, z, { axis: 'y', segs: 8, both: true });
    const turns = 4, N = 36; c.tube(ORANGE, Array.from({ length: N + 1 }, (_, i) => { const a = i / N * turns * Math.PI * 2; return [0.33 + Math.cos(a) * 0.066, 0.625 + 0.4 * i / N, z + Math.sin(a) * 0.066]; }), 0.0165, { segs: 24, sides: 4, both: true });
    if (z > 0) c.tube(SILVER, [[0.16, 0.7, z * 0.35], [0.26, 0.6, z * 0.64], [0.36, R - 0.03, z * 0.93]], 0.026, { segs: 6, sides: 5, both: true });
  }
  c.mark('tank'); c.cyl(DARK, 0.032, 1.4, 0, 0.6, 0, { segs: 8 });
  c.cyl(SILVER, 0.085, 0.27, 0.4, 0.68, 0.05, { segs: 11, both: true }); for (const z of [-0.03, 0.13]) c.cyl(ORANGE, 0.09, 0.03, 0.4, 0.68, z, { segs: 11, both: true });

  // Twin pipes under the tailgate, mud flaps behind the wheels.
  c.mark('pipes'); c.tube(SILVER, [[0.2, 0.76, 0.75], [0.2, 0.79, 1.0], [0.19, 0.81, 1.16], [0.19, 0.83, 1.24]], 0.052, { both: true, segs: 7, sides: 9 });
  c.cyl(GOLD, 0.076, 0.09, 0.19, 0.836, 1.26, { both: true, segs: 12, rx: 0.2, r2: 0.062 }); c.cyl(DARK, 0.058, 0.094, 0.19, 0.837, 1.262, { both: true, segs: 12, rx: 0.2, r2: 0.05 });
  c.mark('flaps'); c.box(NAVY, 0.36, 0.26, 0.022, TRACK, 0.735, 1.32, { r: 0.011, both: true, rx: -0.06 }); c.box(IVORY, 0.36, 0.03, 0.028, TRACK, 0.605, 1.328, { r: 0.012, both: true, rx: -0.06 });
  for (const s of [-1, 1]) for (const [x, y, q, col] of [[0, 0.73, 0.085, ORANGE], [0, 0.73, 0.05, IVORY], [0, 0.73, 0.022, 0xd4202f], [-0.125, 0.73, 0.036, GOLD], [0.125, 0.73, 0.036, GOLD]]) { const g = new THREE.CircleGeometry(q, 4); g.rotateX(-0.06); g.translate(s * TRACK + x, y, 1.333 + (0.085 - q) * 0.05); c.add(col, g); } // carpet diamonds

  c.anchors({ exhaust: [0.19, 0.84, 1.31], length: 2.66, height: 2.25 });
  c.wheels({ x: TRACK, front: FRONT, back: BACK, r: R, width: WIDE, spokes: 6, rim: WHITE, hub: ORANGE });
  const kart = c.build(buildDriver(dahham, quality, look)), tyre = knobbly(low); look?.tyre?.(tyre);
  for (const w of kart.wheels) { w.spin.geometry.dispose(); w.spin.geometry = tyre; }
  return kart;
}
