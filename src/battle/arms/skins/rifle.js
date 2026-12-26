// «ذيب»: رمادي (frosty fur with claw marks), نيون بغداد (the city's skyline in neon), ذيب القمر (silver wolf's head, phases of the moon).
import * as THREE from 'three';
import { fill, poly, line, disc, down, rnd, dots, wrap } from './paint.js';
import { S, both, plate, slab, box, cone, leaf, part, HP } from './forms.js';
// Fur that lies back and a little down, light hairs over dark ones
export const fur = (g, base, cs, n, len, seed = 1, w = 3) => { fill(g, base); fur2(g, cs, n, len, seed, w); };
export const fur2 = (g, cs, n, len, seed = 1, w = 3) => { const q = rnd(seed); for (let i = 0; i < n; i++) { const c = cs[Math.min(cs.length - 1, (i / n * cs.length + q()) | 0)], l = len * (0.6 + q() * 0.7), d = (q() - 0.3) * 0.7; wrap(g, q() * 256, q() * 256, len * 1.4, g => poly(g, [[0, -w * 0.6], [-l * 0.5, l * d * 0.5 - w * 0.3], [-l, l * d], [-l * 0.45, l * d * 0.5 + w * 0.8], [0, w * 0.6]], c)); } };
// ---- 1
const grey = { tex: [g => { fur(g, '#868e99', ['#747c87', '#8d95a0', '#9aa2ad', '#a9b1bb'], 260, 70, 3, 5); fur2(g, ['#59616c', '#c9d0d8'], 26, 80, 4, 7); }, g => fur(g, '#2c3037', ['#25292f', '#33383f', '#3d434b'], 150, 70, 5, 5),
  g => { fur(g, '#dfe5ec', ['#cdd5de', '#f7fafd', '#ffffff'], 90, 50, 8, 4); for (let i = 0; i < 4; i++) { const x = 96 + i * 34; poly(g, [[x - 34, 236], [x - 12, 120], [x + 30, 14], [x + 14, 130], [x - 22, 240]], '#23272e'); poly(g, [[x - 28, 214], [x - 9, 122], [x + 20, 42], [x + 6, 128]], '#8fdcff'); } }],
  by: { INK: { t: 1, k: 6, rough: 0.8 }, GRAPH: { t: 1, k: 6, rough: 0.8 }, HULL: { t: 0, k: 6, rough: 0.8 }, SLATE: { t: 0, k: 6, rough: 0.8 }, PALE: { t: 2, map: 'fit', rough: 0.55 }, STEEL: { c: 0xf2f6fa, rough: 0.25, metal: 0.5 }, GLOW: { c: 0x62cfff } },
  at: { body: { '11-16': { t: 0, k: 6, rough: 0.8 }, 27: { t: 0, k: 6, rough: 0.8 }, '4 5': null }, 1: { 0: { t: 0, k: 6, turn: 1.2, rough: 0.8 } } } };
// ---- 2: 256 wide = the whole river front; everything is a line of light
const PNK = '#ff3fb4', CYN = '#2fe6ff', YEL = '#ffd23f', VIO = '#9a5cff';
const palm = (g, x, y, h, c, w) => { line(g, [[x, y], [x + 3, y - h * 0.5], [x + 1, y - h]], c, w); for (const [a, b] of [[-20, 8], [-22, -5], [-12, -15], [2, -19], [15, -13], [22, -3], [19, 9]]) { g.beginPath(); g.moveTo(x + 1, y - h); g.quadraticCurveTo(x + a * 0.6, y - h + b - 9, x + a, y - h + b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
const skyline = (g, w) => { const L = (p, c) => line(g, p, c, w), y = 176;
  L([[0, y], [256, y]], CYN);
  L([[8, y], [8, 96], [34, 96], [34, y]], VIO); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) L([[15 + i * 11, 108 + j * 17], [15 + i * 11, 115 + j * 17]], YEL); // flats
  L([[44, y], [50, 134], [56, 134], [60, 108], [65, 108], [68, 84], [73, 84], [76, 108], [81, 108], [85, 134], [91, 134], [98, y]], PNK); L([[48, 156], [94, 146]], PNK); L([[56, 130], [84, 121]], PNK); // spiral tower
  palm(g, 114, y, 62, CYN, w * 0.8);
  L([[136, y], [136, 70], [141, 60], [141, 30], [146, 60], [151, 70], [151, y]], YEL); g.beginPath(); g.ellipse(143, 70, 17, 9, 0, 0, 7); g.strokeStyle = PNK; g.lineWidth = w; g.stroke(); // tower with its round restaurant
  for (const x of [172, 202, 232]) { g.beginPath(); g.moveTo(x - 15, y); g.quadraticCurveTo(x, 128, x + 15, y); g.strokeStyle = CYN; g.stroke(); } L([[156, 146], [250, 146]], CYN); L([[172, 146], [187, 112], [217, 112], [232, 146]], VIO); // bridge
  palm(g, 246, 146, 44, PNK, w * 0.8); for (let i = 0; i < 9; i++) L([[14 + i * 28, 194 + (i % 3) * 13], [30 + i * 28, 194 + (i % 3) * 13]], [CYN, PNK, YEL][i % 3]); };
const neon = { tex: [
  [g => { g.fillStyle = down(g, ['#1a0b3a', '#0c0720', '#07040f']); g.fillRect(0, 0, 256, 256); dots(g, 40, 2, '#5a4a8a', 3); g.globalAlpha = 0.35; skyline(g, 11); g.globalAlpha = 1; skyline(g, 5); }, g => { g.filter = 'none'; g.globalAlpha = 0.25; skylineW(g, 12); g.globalAlpha = 1; skylineW(g, 5); }],
  [g => { fill(g, '#110b20'); wires(g, '#6a35ff', '#23134a'); }, g => wires(g, '#aaa', '#000')],
], by: { INK: { t: 1, k: 7, rough: 0.35, metal: 0.4, lit: 0.9, wave: [3, 0.5, 0.8, 3] }, GRAPH: { t: 1, k: 7, rough: 0.35, metal: 0.4, lit: 0.9, wave: [3, 0.5, 0.8, 3] }, HULL: { c: 0x1b1430, rough: 0.3, metal: 0.4 }, PALE: { t: 0, k: 8.6, at: [0.42, 0.2 - 0.065 * 8.6], rough: 0.35, lit: 1.5 }, STEEL: { c: 0x3a2f5e, rough: 0.2, metal: 0.7 }, SLATE: { c: 0x1b1430 }, GLOW: { c: 0xff2fae, wave: [4, 0.8, 0.55, 2] } },
  at: { body: { '4 5': null, 10: { t: 0, k: 9, at: [0.1, 0.42 - 0.106 * 9], rough: 0.35, lit: 1.3 }, 27: { c: 0x2a1c50, rough: 0.3 } } },
  add: high => { const c = { c: 0x22dcff, rough: 0.4, metal: 2, wave: [4, 0.8, 0.5, 2] }, p = { c: 0xff38b8, rough: 0.4, metal: 2, wave: [4, 0.8, 0.5, 2] }, y = { c: 0xffc92e, rough: 0.4, metal: 2 }, n = high ? 5 : 3;
    const path = (pts, r, st, k = 10) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.1), k, r, n), st);
    const body = both(s => [path([[s * 0.031, 0.062, -0.25], [s * 0.031, 0.056, -0.5], [s * 0.022, 0.07, -0.585]], 0.0038, c, 6), path([[s * 0.03, 0.148, -0.27], [s * 0.029, 0.142, -0.5], [s * 0.02, 0.122, -0.6]], 0.0038, p, 6)]);
    for (const f of [0.545, 0.575]) body.push(part(new THREE.TorusGeometry(0.0225, 0.0035, 4, 8), f < 0.56 ? c : y, { y: 0.1, z: -f }));
    if (high) body.push(path([[0, 0.108, 0.135], [0, 0.112, 0.19]], 0.0028, y, 1), path([[0, 0.107, 0.14], [0, 0.085, 0.153], [0, 0.066, 0.145], [0, 0.056, 0.15], [0, 0.054, 0.163], [0, 0.056, 0.177], [0, 0.066, 0.181], [0, 0.085, 0.173], [0, 0.107, 0.186]], 0.0032, y, 14), path([[0, 0.05, 0.142], [0, 0.047, 0.163], [0, 0.05, 0.185]], 0.0032, c, 4)); // a tea glass on its saucer in the window of the stock
    return { body }; } };
const white = (g, f) => { const l = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'strokeStyle'), h = { get() { return '#fff'; }, set() { l.set.call(g, '#fff'); }, configurable: true }; Object.defineProperty(g, 'strokeStyle', h); f(); delete g.strokeStyle; };
function skylineW(g, w) { white(g, () => skyline(g, w)); }
function wires(g, c, d) { for (const [y, x] of [[20, 30], [76, 150], [128, 80], [180, 200], [232, 110]]) { line(g, [[-4, y], [x - 20, y], [x, y + 18], [x + 34, y + 18], [x + 52, y], [260, y]], c, 3); disc(g, x + 17, y + 18, 6, c); disc(g, x + 17, y + 18, 3, d); } }
// ---- 3
const phase = (g, x, y, r, p, c) => { g.beginPath(); g.arc(x, y, r, -HP, HP, p < 0); g.ellipse(x, y, Math.abs(1 - Math.abs(p) * 2) * r, r, 0, HP, -HP, Math.abs(p) > 0.5 ? p < 0 : p > 0); g.fillStyle = c; g.fill(); };
const phases = (g, c) => [[16, 11, 0.15], [46, 13, 0.4], [82, 15, 0.7], [128, 21, 1], [174, 15, -0.7], [210, 13, -0.4], [240, 11, -0.15]].forEach(([x, r, p]) => (Math.abs(p) === 1 ? disc(g, x, 128, r, c) : phase(g, x, 128, r, p, c)));
const moonwolf = { tex: [
  g => { fur(g, '#c2cad9', ['#adb7ca', '#c4ccdb', '#d3dae6', '#e2e8f1'], 230, 80, 11, 6); fur2(g, ['#8794ae', '#ffffff'], 24, 90, 4, 6); },
  [g => { g.fillStyle = down(g, ['#1a2a5e', '#0d1638']); g.fillRect(0, 0, 256, 256); dots(g, 60, 2, '#8fb0ff', 5); phases(g, '#eaf4ff'); g.globalAlpha = 0.35; for (const [x, y, r] of [[120, 122, 5], [136, 135, 6], [133, 116, 3], [119, 138, 3]]) disc(g, x, y, r, '#7f9cd0'); g.globalAlpha = 1;  }, g => { dots(g, 60, 2, '#999', 5); phases(g, '#fff'); }],
  g => fur(g, '#39476e', ['#303c62', '#42517b', '#4c5c88'], 140, 80, 6, 6),
], by: { INK: { c: 0x1b2748, rough: 0.35, metal: 0.4 }, GRAPH: { t: 2, k: 6, rough: 0.6 }, HULL: { t: 0, k: 6, rough: 0.42, metal: 0.3 }, SLATE: { t: 0, k: 6, rough: 0.42, metal: 0.3 }, PALE: { t: 1, map: 'fit', uv: [0, 0.39, 1, 0.61], rough: 0.3, lit: 1.1, wave: [4, 0.25, 0.75, 2] }, STEEL: { c: 0xf2f6ff, rough: 0.2, metal: 0.7 }, GLOW: { c: 0x3aa8ff, wave: [3, 0.25, 0.5, 2] } },
  at: { body: { '4-9 20-23 31-34 39': null, 25: null, 27: { t: 0, k: 6, rough: 0.42, metal: 0.3 }, 19: { c: 0x2a3560, rough: 0.3, metal: 0.5 }, '12-16': { t: 0, k: 6, rough: 0.42, metal: 0.3 } } },
  add: high => { const F = { t: 0, k: 6, rough: 0.42, metal: 0.3 }, D = { t: 2, k: 6, rough: 0.6 }, B = { c: 0x141c38, rough: 0.35 }, I = { c: 0x46b8ff, rough: 0.4, metal: 2, wave: [0, 0.25, 0.5, 1] }, T = { c: 0xffffff, rough: 0.25 };
    const body = [ // head: brow, long snout over the barrel, open jaw under it
      plate([[0.33, 0.135], [0.35, 0.186], [0.42, 0.197], [0.49, 0.184], [0.52, 0.166], [0.62, 0.153], [0.662, 0.146], [0.668, 0.128], [0.6, 0.124], [0.5, 0.126]], 0.066, F, {}, 0.01), plate([[0.42, 0.074], [0.43, 0.034], [0.52, 0.03], [0.62, 0.052], [0.65, 0.068], [0.6, 0.076], [0.5, 0.08]], 0.05, F, {}, 0.007),
      box(0.036, 0.022, 0.022, B, { y: 0.146, z: -0.664 }), ...both(s => [
        slab([[0.45, 0.168], [0.5, 0.158], [0.488, 0.171], [0.462, 0.178]], 0.004, I, { x: s * 0.034 }), slab([[0.445, 0.182], [0.51, 0.166], [0.512, 0.172], [0.462, 0.192]], 0.012, B, { x: s * 0.03 }),
        ...[[0.645, 0.026], [0.585, 0.016]].map(([f, h]) => cone(0.0065, h, 4, T, { x: s * 0.023, y: 0.128, z: -f, rx: Math.PI })), cone(0.006, 0.02, 4, T, { x: s * 0.019, y: 0.066, z: -0.622 }),
        leaf(0.055, 0.092, F, { x: s * 0.026, y: 0.172, z: -0.372, rx: 0.15, rz: s * 0.45, ry: s * 1.0 }, 0.35, 0.3), leaf(0.03, 0.062, B, { x: s * 0.031, y: 0.18, z: -0.379, rx: 0.15, rz: s * 0.45, ry: s * 1.0 }, 0.2, 0.3), // ears
        ...[[0.37, 0.145, 0.075], [0.385, 0.115, 0.065], [0.4, 0.085, 0.055]].slice(0, high ? 3 : 2).map(([f, y, h]) => leaf(0.034, h, F, { x: s * 0.034, y, z: -f, rx: HP * 0.86, ry: s * 0.24, rz: s * 0.2 })), // cheeks
      ])];
    [[0.3, 0.05], [0.25, 0.045], [0.2, 0.042], [0.15, 0.038], [0.1, 0.03]].forEach(([f, h], i) => { if (high || i % 2 === 0) body.push(slab([[f + 0.03, 0.148], [f - 0.03, 0.156 + h], [f - 0.028, 0.15]], 0.03 - i * 0.002, i % 2 ? D : F)); }); // crest
    body.push(plate([[-0.07, 0.086], [-0.075, 0.05], [-0.12, 0.012], [-0.17, -0.012], [-0.2, -0.04], [-0.225, -0.028], [-0.262, -0.062], [-0.268, -0.028], [-0.315, -0.052], [-0.29, 0.0], [-0.24, 0.044], [-0.16, 0.07]], 0.034, F, {}, 0.007), // tail
      slab(Array.from({ length: 15 }, (_, i) => { const a = i < 8 ? -1.9 + i * 3.8 / 7 : 1.9 - (i - 7) * 3.8 / 7.6, r = i < 8 ? 0.027 : 0.02, o = i < 8 ? 0 : -0.012; return [-0.165 + o + Math.cos(a) * r, 0.099 + Math.sin(a) * r * 0.8]; }), 0.012, { ...I, c: 0xbfe6ff }));
    return { body }; } };
export default [grey, neon, moonwolf];
