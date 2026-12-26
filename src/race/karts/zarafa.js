// نومية (Noomiya, "little lemon"): the smallest car, a yellow bubble with an open roof ring for a very tall driver.
import * as THREE from 'three';
import { KartBuilder, COLORS, curve, patch } from './kit.js';
import { buildDriver } from './driver.js';
import { lookOf } from './skins/index.js';
import { zarafa, tidy } from '../drivers/zarafa.js';

const YELLOW = 0xffc21a, CREAM = 0xfff3dc, TEAL = 0x12b3ac, DARK = COLORS.dark, SILVER = COLORS.silver, GOLD = 0xffb81f, WICKER = 0xd99a4e, WICKER2 = 0xb06f30, LEATHER = 0x8a4526, LEMON = 0xffd93b, LEAF = 0x3fae49, CORAL = 0xff4d6d;
const TAU = Math.PI * 2, loop = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU));

export const meta = {
  id: 'zarafa', name: { ar: 'نومية', en: 'Noomiya' }, driver: { ar: 'زرّوفة', en: 'Zarroufa' }, color: YELLOW,
};

let clear = null; // see-through plastic for the windscreen, shared by all copies
const glass = () => clear ??= new THREE.MeshStandardMaterial({ color: 0xd8f6ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.3, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false });

export function build({ quality = 'high', color = YELLOW, skin = 0 } = {}) {
  const look = lookOf('zarafa', skin);
  const low = quality === 'low', c = tidy(new KartBuilder({ color, quality, look }), low ? 0.58 : 0.66);

  // Egg body, cream below the waist.
  const tub = c.shell({
    z0: -0.74, z1: 0.74, n: 2.1, tuck: 0.24, step: 0.12, sideSegs: 5, crownSegs: low ? 6 : 8,
    w: curve([-0.74, 0.29], [-0.58, 0.375], [-0.3, 0.45], [0, 0.49], [0.3, 0.455], [0.58, 0.385], [0.74, 0.3]),
    top: curve([-0.74, 0.53], [-0.6, 0.66], [-0.42, 0.775], [-0.26, 0.815], [-0.1, 0.785], [0.3, 0.755], [0.52, 0.69], [0.74, 0.53]),
    belt: curve([-0.74, 0.4], [-0.4, 0.47], [0.3, 0.48], [0.74, 0.42]), bottom: curve([-0.74, 0.17], [-0.46, 0.15], [0.46, 0.15], [0.74, 0.17]),
    round: { front: 0.2, back: 0.18 }, bow: { front: 0.1, back: 0.08 },
    part: i => i.zone === 'side' && i.t < 0.6 ? CREAM : 'paint', capFront: CREAM, capBack: CREAM,
  });
  const out = (x, y, z, d) => { const r = new THREE.Raycaster(new THREE.Vector3(x + d[0] * 3, y + d[1] * 3, z + d[2] * 3), new THREE.Vector3(-d[0], -d[1], -d[2])), h = r.intersectObject(tub.mesh)[0]; return h ? h.point.toArray() : [x, y, z]; };

  // Roof ring: dark well, fat padded rim, seat.
  c.mark('ring'); const HZ = 0.1, ring = (rx, rz, up) => loop(20, a => { const x = Math.sin(a) * rx, z = HZ - Math.cos(a) * rz; return [x, out(x, 0, z, [0, 1, 0])[1] + up, z]; });
  c.stick(DARK, patch({ a: 0.325, b: 0.33, n: 2.2, rings: 5, segs: 26 }), 'top', 0, HZ, { on: tub, lift: 0.008 });
  c.tube(CREAM, ring(0.325, 0.33, 0.022), 0.042, { segs: 40, sides: 9, closed: true });
  c.tube(TEAL, ring(0.372, 0.378, 0.004), 0.016, { segs: 40, sides: 6, closed: true });
  c.mark('seat'); c.box(TEAL, 0.36, 0.3, 0.1, 0, 0.84, 0.345, { r: 0.048, segs: 2, rx: 0.14 });
  c.box(CREAM, 0.27, 0.2, 0.03, 0, 0.85, 0.394, { r: 0.012, segs: 1, rx: 0.14 });

  // Steering.
  c.mark('wheel'); c.limb(DARK, [0, 0.76, -0.39], [0, 0.955, -0.24], 0.026, 0.026, { sides: 8 });
  c.tube(CREAM, loop(14, a => [Math.cos(a) * 0.155, 0.965 + Math.sin(a) * 0.115, -0.235 + Math.sin(a) * 0.1]), 0.021, { segs: 24, sides: 7, closed: true });
  c.limb(SILVER, [-0.15, 0.965, -0.235], [0.15, 0.965, -0.235], 0.011, 0.011, { sides: 6 });
  c.ball(TEAL, 0.036, 0.034, 0.026, 0, 0.967, -0.248, { segs: 12, rot: [-0.7, 0, 0] });

  // Round windscreen: clear pane in a cream frame.
  c.mark('screen'); const screen = (u, v) => { const a = (u * 2 - 1) * 1.12, x = Math.sin(a) * 0.34, z = -0.17 - Math.cos(a) * 0.27, y0 = out(x, 0, z, [0, 1, 0])[1] - 0.01, h = 0.205 * Math.cos(a * 1.22) ** 0.55; return [x * (1 - 0.1 * v), y0 + h * v, z + 0.07 * v]; };
  c.sheet('clear', screen, { nu: low ? 8 : 12, nv: 2, thick: 0.004 });
  c.sweep(CREAM, Array.from({ length: 15 }, (_, i) => screen(lerp(0.0, 1, i / 14), 1)), [0.014, 0.017, 0.014], { segs: low ? 18 : 30, sides: 7 });
  c.sweep(TEAL, Array.from({ length: 11 }, (_, i) => screen(i / 10, 0.03)), [0.017, 0.017], { segs: 20, sides: 6 });

  // Face: big round lamps in teal cups, chrome smile, lemon badge, little grille.
  c.mark('face'); const L = { x: 0.236, y: 0.575, z: -0.655 };
  c.sweep(TEAL, [[L.x - 0.02, L.y, L.z + 0.14], [L.x, L.y, L.z + 0.04], [L.x + 0.003, L.y, L.z - 0.035]], [0.05, 0.106, 0.114], { segs: 6, sides: 22, both: true });
  c.tube(CREAM, loop(14, a => [L.x + 0.003 + Math.cos(a) * 0.11, L.y + Math.sin(a) * 0.11, L.z - 0.037]), 0.0155, { segs: 26, sides: 7, closed: true, both: true });
  c.ball(COLORS.headlight, 0.094, 0.094, 0.02, L.x + 0.003, L.y, L.z - 0.038, { segs: 15, both: true });
  c.ball(0xffd98a, 0.035, 0.035, 0.022, L.x + 0.003, L.y, L.z - 0.045, { segs: 12, both: true });
  for (const g of c.bins.trim.slice(-4)) { const a = g.attributes.color; for (let i = 0; i < a.array.length; i++) a.array[i] *= 1.6; } // lamps look lit
  c.ball(0xffffff, 0.02, 0.013, 0.008, L.x + 0.045, L.y + 0.045, L.z - 0.05, { segs: 8, rot: [0, 0, -0.7] }); c.ball(0xffffff, 0.02, 0.013, 0.008, -L.x + 0.045, L.y + 0.045, L.z - 0.05, { segs: 8, rot: [0, 0, -0.7] });
  c.mark('slice'); lemonSlice(c, tub, 'front', 0, 0.55, 0.068);
  c.mark('grille'); for (const [y, w] of [[0.44, 0.13], [0.402, 0.115], [0.364, 0.1]]) c.stick(DARK, patch({ a: w, b: 0.009, n: 4, rings: 2 }), 'front', 0, y, { on: tub, lift: 0.004 });
  c.mark('bumper'); const bumper = (s, y, w, z) => [[-w, y + 0.05, z + s * 0.2], [-w * 0.72, y + 0.012, z + s * 0.05], [0, y, z], [w * 0.72, y + 0.012, z + s * 0.05], [w, y + 0.05, z + s * 0.2]];
  c.sweep(SILVER, bumper(1, 0.25, 0.37, -0.81), [0.02, 0.031, 0.031, 0.031, 0.02], { segs: 15, sides: 8 });
  c.sweep(SILVER, bumper(-1, 0.26, 0.36, 0.81), [0.02, 0.031, 0.031, 0.031, 0.02], { segs: 15, sides: 8 });
  for (const e of [-1, 1]) c.box(DARK, 0.04, 0.035, 0.16, 0.15, 0.275, e * 0.715, { r: 0.01, rx: e * 0.17, both: true });

  // Sides: waist strip, number seven on the door, handle.
  c.mark('strip'); c.sweep(TEAL, Array.from({ length: 13 }, (_, i) => { const z = lerp(-0.6, 0.6, i / 12); const q = out(0, 0.385, z, [1, 0, 0]); q[0] += 0.004; return q; }), [0.009, 0.015, 0.015, 0.015, 0.009], { segs: 18, sides: 5, both: true });
  c.mark('seven'); c.stick(CREAM, patch({ a: 0.098, b: 0.098, n: 2, rings: 2, segs: 24 }), 'right', 0, 0.52, { on: tub, lift: 0.006, both: true });
  c.stick(TEAL, ringPatch(0.098, 0.112), 'right', 0, 0.52, { on: tub, lift: 0.007, both: true });
  for (const s of ['left', 'right']) c.stick(DARK, seven(0.062), s, 0, 0.52, { on: tub, lift: 0.011 });

  // Fenders: round caps with a cream edge.
  c.mark('fenders'); c.fender('paint', 0.61, 0.28, -0.46, 0.315, 0.27, { from: 25, to: 146, thick: 0.036, segs: low ? 6 : 8 });
  c.fender('paint', 0.61, 0.3, 0.46, 0.335, 0.29, { from: 34, to: 162, thick: 0.038, segs: low ? 6 : 8 });
  c.mark('axles'); c.box(DARK, 0.92, 0.06, 0.08, 0, 0.28, -0.46, { r: 0.025 }); c.box(DARK, 0.92, 0.06, 0.08, 0, 0.3, 0.46, { r: 0.025 });

  // Back: brake lamps, plate, twin pipes.
  c.mark('lamps'); c.sweep(TEAL, [[0.225, 0.5, 0.55], [0.24, 0.5, 0.65], [0.243, 0.5, 0.735]], [0.05, 0.076, 0.082], { segs: 7, sides: 16, both: true });
  c.tube(CREAM, loop(14, a => [0.243 + Math.cos(a) * 0.079, 0.5 + Math.sin(a) * 0.079, 0.737]), 0.013, { segs: 22, sides: 6, closed: true, both: true });
  c.ball(`brake:${COLORS.tail}`, 0.068, 0.068, 0.034, 0.243, 0.5, 0.735, { both: true, segs: 13 });
  c.mark('plate'); c.box(CREAM, 0.2, 0.1, 0.022, 0, 0.4, 0.752, { r: 0.01 }); c.box(TEAL, 0.216, 0.116, 0.016, 0, 0.4, 0.747, { r: 0.007 });
  { const g = seven(0.036); g.translate(0, 0.4, 0.766); c.add(DARK, g); }
  c.mark('pipes'); c.tube(SILVER, [[0.15, 0.2, 0.56], [0.155, 0.17, 0.7], [0.16, 0.185, 0.82]], 0.032, { both: true, segs: 9, sides: 7 });
  c.cyl(GOLD, 0.047, 0.07, 0.16, 0.192, 0.855, { both: true, segs: 14, rx: -0.12, r2: 0.04 }); c.cyl(DARK, 0.035, 0.074, 0.16, 0.1925, 0.857, { both: true, segs: 9, rx: -0.12 });

  basket(c, low);
  c.wheels({ x: 0.615, front: -0.46, back: 0.46, r: 0.28, rBack: 0.3, width: 0.225, widthBack: 0.245, spokes: 8, spokeWidth: 0.02, rim: CREAM, hub: TEAL, well: LEMON, rimSize: 0.68 });
  c.anchors({ exhaust: [0.16, 0.2, 0.9], length: 1.72, height: 2.42 });

  // The clear parts leave the normal bins and become one see-through mesh.
  const panes = c.bins.clear; delete c.bins.clear; for (const g of panes) g.userData = {};
  const kart = c.build(buildDriver(zarafa, quality, look));
  const extra = new KartBuilder({ color, quality }); for (const g of panes) extra.add(0xffffff, g);
  if (look?.parts?.screen === null) return kart; const m = extra.mesh(); m.geometry.deleteAttribute('color'); m.material = glass(); m.castShadow = m.receiveShadow = false; m.renderOrder = 2; m.name = 'clear'; kart.body.add(m);
  return kart;
}

const lerp = (a, b, k) => a + (b - a) * k;
function ringPatch(r0, r1, n = 26) {
  const p = [], ix = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; p.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0); const A = i * 2, B = (i + 1) % n * 2; ix.push(A, A + 1, B, B, A + 1, B + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// The Arabic digit ٧ as a flat piece facing +Z.
function seven(s) {
  const L = [[-0.72, 0.8], [-0.36, 0.42], [-0.1, -0.1], [0, -0.8], [0.1, -0.1], [0.36, 0.42], [0.72, 0.8]], p = [], ix = [], w = 0.2;
  L.forEach(([x, y], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(6, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), n = i === 3 ? [0, 0.62] : [-dy / l * w, dx / l * w]; p.push((x + n[0]) * s, (y + n[1]) * s, 0, (x - n[0] * (i === 3 ? 0.3 : 1)) * s, (y - n[1] * (i === 3 ? 0.3 : 1)) * s, 0); });
  for (let i = 0; i < 6; i++) { const A = i * 2; ix.push(A, A + 1, A + 2, A + 2, A + 1, A + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function lemonSlice(c, on, side, u, v, r) {
  c.stick(CREAM, patch({ a: r, b: r, n: 2, rings: 2 }), side, u, v, { on, lift: 0.006 }); c.stick(0xffa800, ringPatch(r, r * 1.17), side, u, v, { on, lift: 0.008 });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, q = [[0.16, 0], [0.8, -0.27], [0.88, 0], [0.8, 0.27]].map(([x, y]) => [(x * Math.cos(a) - y * Math.sin(a)) * r, (x * Math.sin(a) + y * Math.cos(a)) * r, 0]).flat(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); c.stick(LEMON, g, side, u, v, { on, lift: 0.011 }); }
}
// Woven basket on a rack: lemons with leaves, a rolled blanket, leather straps.
function basket(kart, low) {
  const c = tidy(new KartBuilder({ color: 0xffffff, quality: low ? 'low' : 'high', look: kart.look }), low ? 0.58 : 0.66);
  const Z = 0.655, up = [0, 0, 1], S = low ? 20 : 16;
  c.mark('rack'); c.tube(SILVER, loop(12, a => { const k = v => Math.sign(v) * Math.abs(v) ** 0.6; return [k(Math.sin(a)) * 0.25, 0.625, Z + k(Math.cos(a)) * 0.165]; }), 0.012, { segs: 28, sides: 6, closed: true });
  c.limb(SILVER, [0.17, 0.5, Z + 0.06], [0.2, 0.625, Z + 0.12], 0.011, 0.011, { both: true, sides: 6 });
  c.mark('basket'); c.sweep(WICKER, [[0, 0.625, Z], [0, 0.7, Z], [0, 0.785, Z]], [0.185, 0.205, 0.225], { segs: low ? 8 : 6, sides: S, flat: 0.62, up, color: (i, j) => (i + j) % 2 ? WICKER : WICKER2 });
  const oval = (r, y, n = 16) => loop(n, a => [Math.sin(a) * r, y, Z - Math.cos(a) * r * 0.62]);
  for (const o of [0, Math.PI]) c.tube(o ? WICKER : WICKER2, loop(28, a => [Math.sin(a) * (0.226 + 0.009 * Math.cos(a * 11 + o)), 0.79 + 0.009 * Math.sin(a * 11 + o), Z - Math.cos(a) * (0.226 * 0.62 + 0.009 * Math.cos(a * 11 + o))]), 0.0115, { segs: low ? 60 : 46, sides: 4, closed: true });
  c.tube(WICKER2, oval(0.19, 0.632), 0.013, { segs: 20, sides: 6, closed: true });
  // straps and buckles
  c.sweep(LEATHER, [[0.1, 0.63, Z + 0.118], [0.105, 0.71, Z + 0.128], [0.112, 0.8, Z + 0.142], [0.112, 0.812, Z + 0.11]], [0.017, 0.017], { segs: 7, sides: 6, flat: 0.4, up, both: true });
  c.box(GOLD, 0.046, 0.034, 0.012, 0.106, 0.715, Z + 0.138, { r: 0.004, both: true, rx: -0.12 });
  // blanket roll
  c.mark('roll'); c.sweep(TEAL, [[-0.17, 0.805, Z - 0.075], [0, 0.815, Z - 0.08], [0.17, 0.805, Z - 0.075]], [0.052, 0.054, 0.052], { segs: 12, sides: 12, color: i => i % 4 === 1 ? CREAM : i % 4 === 3 ? CORAL : TEAL });
  c.mark('cloth'); c.ball(CREAM, 0.212, 0.022, 0.13, 0, 0.782, Z, { segs: 13 }); // cloth lining
  // lemons
  c.mark('lemons'); for (const [x, y, z, a, b] of [[-0.105, 0.815, 0.03, 0.4, 0.3], [0.02, 0.825, 0.045, -0.5, 0.1], [0.12, 0.81, 0.015, 1.1, -0.3]]) {
    const d = new THREE.Vector3(Math.cos(a), Math.sin(b) * 0.5, Math.sin(a)).normalize(), P = k => [x + d.x * k, y + d.y * k, Z + z + d.z * k];
    c.sweep(LEMON, [P(-0.07), P(-0.055), P(0), P(0.055), P(0.074)], [0.006, 0.026, 0.05, 0.026, 0.008], { segs: 8, sides: 11 });
  }
  for (const [x, z, a, L] of [[-0.05, 0.05, 2.4, 0.1], [0.06, 0.05, 0.6, 0.105], [0.0, 0.09, 1.5, 0.085]]) c.sheet(LEAF, (u, v) => { const w = (v - 0.5) * 2, B = 0.026 * Math.sin(Math.PI * Math.min(0.99, u * 0.95 + 0.04)) ** 0.8; return [x + Math.cos(a) * L * u - Math.sin(a) * w * B, 0.868 + 0.03 * Math.sin(u * 2.6) + Math.abs(w) * 0.008, Z + z + Math.sin(a) * L * u + Math.cos(a) * w * B]; }, { nu: 5, nv: 2, thick: 0.003 });
  for (const g of c.bins.trim) { g.translate(0, 0.05, 0); (kart.bins.trim ??= []).push(g); }
}
