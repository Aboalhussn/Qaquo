// رعد (Raad, "thunder"): a home-tuned lime tuk-tuk. One fat front wheel, a fringed canopy and a huge fan on the back.
import * as THREE from 'three';
import { KartBuilder, COLORS, curve, patch } from './kit.js';
import { buildDriver } from './driver.js';
import { lookOf } from './skins/index.js';
import { noor, tidy } from '../drivers/noor.js';

const LIME = 0x7fd12b, LIME2 = 0x8fdd2f, INK = 0x262f4a, WHITE = COLORS.white, GOLD = 0xffc53a, PINK = 0xff3f78, AQUA = 0x1fc8c4, SUN = 0xffd23c, DARK = COLORS.dark, SILVER = COLORS.silver, GREY = COLORS.grey;

export const meta = {
  id: 'tuktuk', name: { ar: 'رعد', en: 'Raad' }, driver: { ar: 'نور', en: 'Noor' }, color: LIME,
};

// Five-pointed sticker with rounded feel, facing +Z like patch().
function star(r, rot = 0, inner = 0.52) {
  const p = [0, 0, 0], ix = [];
  for (const q of [0.5, 1]) for (let i = 0; i < 10; i++) { const a = rot + i / 10 * Math.PI * 2 + Math.PI / 2, k = r * q * (i % 2 ? inner : 1); p.push(Math.cos(a) * k, Math.sin(a) * k, 0); }
  for (let i = 0; i < 10; i++) { const n = (i + 1) % 10; ix.push(0, 1 + i, 1 + n, 1 + i, 11 + i, 1 + n, 1 + n, 11 + i, 11 + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

export function build({ quality = 'high', color = LIME, skin = 0 } = {}) {
  const look = lookOf('tuktuk', skin);
  const c = tidy(new KartBuilder({ color, quality, look })), low = quality === 'low';
  const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2));

  // One flowing body: nose over the front wheel, low doorway, bench at the back.
  const tub = c.shell({
    z0: -0.82, z1: 0.74, n: 2.7, tuck: 0.12, step: low ? 0.12 : 0.09, sideSegs: low ? 2 : 3, crownSegs: low ? 4 : 6,
    w: curve([-0.82, 0.17], [-0.62, 0.27], [-0.4, 0.37], [-0.1, 0.4], [0.3, 0.41], [0.74, 0.36]),
    top: curve([-0.82, 0.77], [-0.6, 0.79], [-0.4, 0.75], [-0.3, 0.64], [-0.2, 0.38], [0.0, 0.36], [0.12, 0.53], [0.3, 0.6], [0.74, 0.6]),
    belt: curve([-0.82, 0.74], [-0.45, 0.62], [-0.22, 0.33], [0.0, 0.32], [0.2, 0.46], [0.74, 0.48]),
    bottom: curve([-0.82, 0.69], [-0.56, 0.62], [-0.42, 0.24], [-0.2, 0.17], [0.74, 0.18]),
    round: { front: 0.1, back: 0.06 }, bow: { front: 0.1 },
    cuts: [-0.3, 0.1], part: f => f.zone === 'crown' && f.z > -0.3 && f.z < 0.1 ? INK : 'paint',
  });

  // Front wheel: fork, springs and mudguard.
  c.mark('front'); c.fender('paint', 0, 0.3, -0.86, 0.335, 0.33, { from: 12, to: 140, thick: 0.032, both: false, tip: WHITE, tipAt: 0.82, segs: low ? 8 : 12 });
  c.limb(SILVER, [0.215, 0.3, -0.87], [0.19, 0.76, -0.68], 0.03, 0.028, { both: true, sides: 8 });
  c.cyl(DARK, 0.05, 0.05, 0.215, 0.3, -0.87, { axis: 'x', segs: 12, both: true });
  if (!low) for (let i = 0; i < 3; i++) c.cyl(PINK, 0.044, 0.018, 0.206 - i * 0.003, 0.48 + i * 0.045, -0.796 + i * 0.019, { axis: 'y', segs: 10, both: true, rx: 0.4 });

  // Big round lamp with a lid, small lamps on the cheeks.
  c.mark('lamp'); c.cyl(SILVER, 0.115, 0.12, 0, 0.765, -0.86, { segs: 16, r2: 0.09 });
  c.ball(`lamp:${COLORS.headlight}`, 0.095, 0.095, 0.045, 0, 0.765, -0.915, { segs: 13 });
  c.sheet(LIME2, (u, v) => { const a = (0.04 + 0.92 * u) * Math.PI, r = 0.13; return [Math.cos(a) * r, 0.765 + Math.sin(a) * r, -0.8 - 0.17 * v * (0.45 + 0.55 * Math.sin(a))]; }, { nu: 10, nv: 2, thick: 0.01 });
  c.mark('cheeks'); c.ball(SILVER, 0.055, 0.055, 0.05, 0.27, 0.71, -0.62, { both: true, segs: 8 });
  c.ball(`lamp:${COLORS.amber}`, 0.042, 0.042, 0.03, 0.283, 0.71, -0.66, { both: true, segs: 9 });

  // Little windscreen, mirrors, stickers on the nose.
  c.mark('screen'); const scr = (u, v, g = 0) => { const a = (u * 2 - 1) * 1.05; return [Math.sin(a) * (0.31 + g), 0.745 + 0.11 * v - 0.05 * Math.abs(u * 2 - 1) ** 3 * v - 0.03 * (1 - Math.cos(a)), -0.27 - Math.cos(a) * 0.27 + 0.06 * v]; };
  c.sheet(0x9fe4f5, (u, v) => scr(u, v), { nu: 10, nv: 1, thick: 0.008, color: i => i === 2 || i === 4 ? 0xe8fbff : 0x8fdcf0 });
  c.tube(SILVER, [scr(0, 0), ...Array.from({ length: 9 }, (_, i) => scr(i / 8, 1)), scr(1, 0)], 0.013, { segs: 20, sides: 5 });
  c.mark('mirrors'); c.tube(DARK, [[0.33, 0.68, -0.42], [0.42, 0.8, -0.42], [0.46, 0.88, -0.4]], 0.012, { both: true, segs: 6, sides: 5 });
  c.ball(PINK, 0.062, 0.05, 0.03, 0.475, 0.92, -0.4, { both: true, segs: 9, rot: [0, 0.25, 0] });
  c.ball(0xd6f4ff, 0.05, 0.039, 0.012, 0.471, 0.92, -0.373, { both: true, segs: 8, rot: [0, 0.25, 0] });
  c.mark('marks'); c.stick(WHITE, star(0.085, 0.2), 'right', -0.42, 0.52, { both: true, on: tub });

  // Handlebars with upright grips, stem and dials.
  c.mark('bars'); c.limb(DARK, [0, 0.6, -0.36], [0, 0.74, -0.2], 0.032, 0.03, { sides: 8 });
  c.tube(DARK, [[-0.19, 0.85, -0.165], [-0.19, 0.75, -0.165], [-0.15, 0.705, -0.18], [0, 0.73, -0.2], [0.15, 0.705, -0.18], [0.19, 0.75, -0.165], [0.19, 0.85, -0.165]], 0.021, { segs: 16, sides: 6 });
  c.ball(PINK, 0.028, 0.02, 0.028, 0.19, 0.858, -0.165, { both: true, segs: 8 });

  // Bench, side stripes and stars.
  c.mark('seat'); c.box(INK, 0.5, 0.2, 0.1, 0, 0.7, 0.42, { r: 0.045, rx: 0.16 });
  c.box(PINK, 0.42, 0.1, 0.03, 0, 0.71, 0.478, { r: 0.014, rx: 0.16 });
  c.box(INK, 0.47, 0.08, 0.3, 0, 0.585, 0.23, { r: 0.036 });
  c.mark('skirt'); c.tube(WHITE, [[0.4, 0.27, -0.36], [0.425, 0.24, -0.2], [0.43, 0.235, 0.0], [0.41, 0.24, 0.2]], 0.03, { both: true, segs: 6, sides: 6 });

  // Rear mudguards with stripes, mudflaps with stars.
  c.mark('guards'); c.fender('paint', 0.6, 0.38, 0.56, 0.425, 0.36, { from: 28, to: 168, thick: 0.045, tip: WHITE, tipAt: 0.84, segs: low ? 7 : 10 });
  c.mark('stripes'); for (const [x, w] of [[0.6, 0.075]]) c.sheet(WHITE, (u, v) => { const a = (34 + 104 * u) * Math.PI / 180, q = (v - 0.5) * 2, r = 0.425 + 0.088; return [x + q * w, 0.38 + Math.sin(a) * r, 0.56 - Math.cos(a) * r]; }, { nu: 8, nv: 3, thick: 0.006, both: true, color: (i, j) => j === 1 ? PINK : WHITE });

  { const g = star(0.078); g.rotateX(-0.42); g.translate(0.6, 0.38 + 0.508 * Math.sin(0.42), 0.56 + 0.508 * Math.cos(0.42)); c.both(PINK, g); }

  // Canopy on a thin hoop, tilted, striped, with a colourful fringe.
  c.mark('canopy'); const roof = (u, v) => { const q = u * 2 - 1; return [q * 0.42, 1.74 - 0.09 * q * q - 0.08 * v, 0.36 + 0.34 * v]; };
  c.sheet(WHITE, roof, { nu: 14, nv: 2, thick: 0.014, color: i => Math.floor(i / 2) % 2 ? WHITE : LIME2 });
  c.mark('hoop'); c.tube(INK, [[-0.41, 0.5, 0.42], [-0.465, 0.9, 0.45], [-0.46, 1.4, 0.49], [-0.4, 1.595, 0.5], [0, 1.66, 0.5], [0.4, 1.595, 0.5], [0.46, 1.4, 0.49], [0.465, 0.9, 0.45], [0.41, 0.5, 0.42]], 0.019, { segs: 19, sides: 6 });
  c.mark('fringe'); const HUES = [PINK, SUN, AQUA, WHITE], drop = (edge, n) => c.sheet(PINK, (u, v) => { const [x, y, z] = edge(u), k = (u * n) % 1; return [x, y - v * (0.022 + 0.045 * Math.sin(Math.min(1, k) * Math.PI)), z]; }, { nu: n * (low ? 2 : 3), nv: 1, thick: 0.005, color: i => HUES[Math.floor(i / (low ? 2 : 3)) % 4] });
  drop(u => roof(u, 1), 10); drop(u => roof(1, 1 - u), 4); drop(u => roof(0, u), 4);

  // Home-tuned engine: finned block, snail turbo, big fan.
  c.mark('engine'); c.box(GREY, 0.52, 0.27, 0.26, 0, 0.36, 0.84, { r: 0.05 });
  for (const y of [0.29, 0.35, 0.41]) c.box(SILVER, 0.57, 0.024, 0.27, 0, y, 0.85, { r: 0.01 });
  c.mark('fan'); const F = [0, 0.56, 1.0];
  c.tube(GOLD, ring(16, a => [F[0] + Math.cos(a) * 0.19, F[1] + Math.sin(a) * 0.19, F[2] + 0.02]), 0.032, { segs: 18, sides: 6, closed: true });
  c.cyl(INK, 0.185, 0.16, F[0], F[1], F[2] - 0.075, { segs: 22, r2: 0.14 });
  for (let i = 0; i < (low ? 5 : 7); i++) { // swept blades
    const a = i / (low ? 5 : 7) * Math.PI * 2;
    c.sheet(AQUA, (u, v) => { const r = 0.035 + 0.118 * u, t = a + 0.5 * u + (v - 0.5) * (0.74 - 0.2 * u); return [F[0] + Math.cos(t) * r, F[1] + Math.sin(t) * r, F[2] + 0.012 + (v - 0.5) * 0.035]; }, { nu: 3, nv: 1, thick: 0.004, color: ii => ii === 2 ? WHITE : AQUA });
  }
  c.ball(PINK, 0.05, 0.05, 0.05, F[0], F[1], F[2] + 0.03, { segs: 10 });
  // Pipes that rise and flare.
  c.mark('pipes'); c.tube(SILVER, [[0.22, 0.32, 0.92], [0.31, 0.32, 1.0], [0.335, 0.42, 1.03], [0.325, 0.6, 1.02], [0.325, 0.78, 1.03]], 0.042, { both: true, segs: 10, sides: 7 });
  c.cyl(GOLD, 0.066, 0.12, 0.325, 0.82, 1.04, { axis: 'y', both: true, segs: 14, r2: 0.048, rx: 0.2 });
  c.cyl(DARK, 0.052, 0.124, 0.325, 0.8205, 1.0405, { axis: 'y', both: true, segs: 12, r2: 0.04, rx: 0.2 });
  // Toolbox on the deck, spanner sticking out.
  c.mark('toolbox'); c.box(PINK, 0.34, 0.13, 0.17, 0, 0.67, 0.64, { r: 0.022 }); c.box(WHITE, 0.35, 0.022, 0.18, 0, 0.7, 0.64, { r: 0.008 });
  if (!low) c.tube(SILVER, [[-0.09, 0.73, 0.64], [-0.08, 0.785, 0.64], [0.08, 0.785, 0.64], [0.09, 0.73, 0.64]], 0.012, { segs: 9, sides: 5 });
  // Rear lamps and bumper.
  c.mark('rear'); c.tube(SILVER, [[-0.36, 0.24, 0.98], [-0.26, 0.21, 1.1], [0, 0.2, 1.13], [0.26, 0.21, 1.1], [0.36, 0.24, 0.98]], 0.032, { segs: 16, sides: 7 });
  c.cyl(DARK, 0.086, 0.08, 0.17, 0.3, 1.0, { both: true, segs: 16 });
  c.ball(`brake:${COLORS.tail}`, 0.07, 0.07, 0.03, 0.17, 0.3, 1.042, { both: true, segs: 13 });

  c.anchors({ exhaust: [0.325, 0.88, 1.05], length: 1.15, height: 1.7 });
  c.wheels({ x: 0.6, xFront: 0.02, front: -0.86, back: 0.56, r: 0.3, rBack: 0.38, width: 0.25, widthBack: 0.34, spokes: 6, rim: WHITE, hub: PINK, rimSize: 0.6 });
  return c.build(buildDriver(noor, quality, look));
}
