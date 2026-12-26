// «برق»: فيروز (glazed tiles), سدو (woven bands), بوابة عشتار (lapis bricks, golden beasts).
import * as THREE from 'three';
import { fill, poly, line, disc, down, rnd } from './paint.js';
import { S, both, slab, box, cone, ring, part } from './forms.js';
const square = (g, r, a, c) => poly(g, [0, 1, 2, 3].map(i => [Math.cos(a + i * Math.PI / 2) * r, Math.sin(a + i * Math.PI / 2) * r]), c);
const star = (g, r, c) => { square(g, r, 0, c); square(g, r, Math.PI / 4, c); };
export const rosette = (g, x, y, r, n, petal, eye) => { g.save(); g.translate(x, y); g.fillStyle = petal; for (let i = 0; i < n; i++) { g.rotate(Math.PI * 2 / n); g.beginPath(); g.ellipse(0, -r * 0.6, r * 0.2, r * 0.4, 0, 0, 7); g.fill(); } disc(g, 0, 0, r * 0.26, eye); g.restore(); };
// ---- 1
const tiles = { tex: [
  g => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 128, y = j * 128; g.save(); g.translate(x, y); g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 128, 128); g.fillStyle = down(g, ['#25d6cf', '#0fa3b1'], 0, 128); g.fillRect(4, 4, 120, 120);
      for (const [a, b] of [[0, 0], [128, 0], [0, 128], [128, 128]]) { g.save(); g.beginPath(); g.rect(4, 4, 120, 120); g.clip(); g.translate(a, b); square(g, 40, 0, '#0c4f9e'); square(g, 26, 0, '#f4ead2'); square(g, 15, 0, '#e2a72e'); g.restore(); }
      g.translate(64, 64); star(g, 54, '#f7efdb'); star(g, 46, '#0b4aa2'); star(g, 31, '#f7efdb'); star(g, 25, '#13b3b8'); disc(g, 0, 0, 10, '#f0b63a'); g.globalAlpha = 0.28; poly(g, [[-60, -60], [30, -60], [-60, 30]], '#ffffff'); g.restore(); } },
  g => { const q = rnd(4); fill(g, '#dfd0b0'); const c = ['#0d3f8f', '#1450a8', '#0a3479', '#1860b8']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64, y = j * 64; g.fillStyle = c[q() * 4 | 0]; g.fillRect(x + 2, y + 2, 60, 60); g.globalAlpha = 0.25; poly(g, [[x + 4, y + 4], [x + 46, y + 4], [x + 4, y + 46]], '#cfe9ff'); g.globalAlpha = 1; } },
], by: { INK: { c: 0x0a5a6b, rough: 0.28, metal: 0.1 }, GRAPH: { c: 0x0a5a6b, rough: 0.3 }, HULL: { t: 0, k: 15, at: [0.1, 0.13], rough: 0.2, metal: 0.05 }, SLATE: { t: 0, k: 15, rough: 0.2, metal: 0.05 }, PALE: { t: 1, k: 13, rough: 0.18, metal: 0.05 }, STEEL: { c: 0xe0b25c, rough: 0.28, metal: 0.6 }, GLOW: { c: 0xffc94a } },
  at: { body: { 3: { t: 1, k: 13, rough: 0.25 }, 4: { t: 0, k: 15, at: [0.3, 0], rough: 0.2 }, '5-7': null }, 0: { '9-11': { c: 0xf4ead2, rough: 0.3 }, 2: { c: 0x072f3a, rough: 0.5 } }, 1: { 2: { c: 0xe0b25c, rough: 0.28, metal: 0.6 } } } };
// ---- 2: rows of woven figures, 256 = 28 cm of cloth; every thread shows
const RED = '#c3202a', BLK = '#17131a', WHT = '#f6ecd8', ORG = '#ef8a1d';
function weave(g) { g.globalAlpha = 0.2; g.fillStyle = '#000'; for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1); g.globalAlpha = 0.13; g.fillStyle = '#fff'; for (let x = 0; x < 256; x += 4) g.fillRect(x, 0, 1.4, 256); g.globalAlpha = 1; }
const band = (g, y, h, c) => { g.fillStyle = c; g.fillRect(0, y, 256, h); }, row = (g, y, n, f) => { for (let i = -1; i <= n; i++) { g.save(); g.translate((i + 0.5) * 256 / n, y); f(g); g.restore(); } };
const sadu = { tex: [
  g => { band(g, 0, 256, RED);
    band(g, 0, 10, BLK); band(g, 10, 5, WHT); row(g, 47, 4, g => { poly(g, [[-32, 0], [0, -28], [32, 0], [0, 28]], BLK); poly(g, [[-20, 0], [0, -18], [20, 0], [0, 18]], WHT); poly(g, [[-10, 0], [0, -9], [10, 0], [0, 9]], RED); }); band(g, 79, 5, WHT); band(g, 84, 8, BLK);
    band(g, 92, 36, WHT); row(g, 110, 8, g => { poly(g, [[-16, 18], [0, -14], [16, 18]], BLK); poly(g, [[-6, 18], [0, 4], [6, 18]], ORG); }); band(g, 128, 7, BLK); band(g, 135, 5, ORG);
    row(g, 164, 8, g => line(g, [[-16, 15], [0, -13], [16, 15]], WHT, 9)); band(g, 188, 5, ORG); band(g, 193, 7, BLK); band(g, 200, 49, BLK); row(g, 224, 4, g => { line(g, [[-22, -14], [-22, 14]], RED, 8); line(g, [[-10, 0], [0, -13], [10, 0], [0, 13], [-10, 0]], WHT, 5); line(g, [[22, -14], [22, 14]], RED, 8); }); band(g, 249, 7, WHT); weave(g); },
  g => { fill(g, '#241a22'); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#3a2830' : '#120d14'; g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); } weave(g); },
], by: { INK: { t: 1, k: 10, rough: 0.95 }, GRAPH: { t: 1, k: 10, rough: 0.95 }, HULL: { t: 0, k: 11, at: [0, 0.02], rough: 0.9 }, SLATE: { t: 0, k: 11, at: [0, 0.35], rough: 0.9 }, PALE: { t: 0, k: 11, at: [0, 0.15], rough: 0.9 }, STEEL: { c: 0xd9a441, rough: 0.3, metal: 0.6 }, GLOW: { c: 0xff7a22 } },
  at: { body: { 4: { t: 0, k: 10, at: [0, 0.32], rough: 0.9 }, '5-7': null }, 0: { '5-11': null, 1: { t: 0, k: 11, at: [0, 0.6], rough: 0.9 } } },
  // tassels under the nose, a plaited cord round it
  add: high => { const rope = { t: 0, k: [22, 30], rough: 0.95 }, o = []; for (const z of [-0.292, -0.142]) o.push(box(0.064, 0.05, 0.012, { t: 0, k: [30, 11], at: [0, 0.35], rough: 0.95 }, { y: 0.066, z })); [[-0.292, RED], [-0.258, WHT], [-0.224, RED], [-0.19, ORG]].forEach(([z, c], i) => { const st = { c: parseInt(c.slice(1), 16), low: i % 2 ? 0x8a1a20 : 0x3a0a10, rough: 1 }, y = 0.036 + (z > -0.28 ? 0 : 0.012); o.push(cone(0.0125, 0.045, high ? 7 : 5, st, { y: y - 0.042, z }), box(0.011, 0.012, 0.011, { c: 0x17131a, rough: 0.9 }, { y: y + 0.002, z })); if (high) o.push(part(ball8(0.008), { c: 0xf6ecd8, rough: 0.9 }, { y: y + 0.0045, z, s: [1.1, 0.4, 1.1] })); }); return { body: o }; } };
const ball8 = r => new THREE.SphereGeometry(r, 6, 4);
// ---- 3
const GOLD = '#ffc84a', DEEP = '#a86a12';
// An animal of our own: a heavy striding bull with one wing and a curled horn, looking to the right. 110 wide, feet at y 0
function beast(g, x, y, k, c, dark) { g.save(); g.translate(x, y); g.scale(k, k);
  line(g, [[-44, -48], [-55, -40], [-54, -24]], c, 5); disc(g, -54, -21, 5, c); // tail
  for (const [a, q, d] of [[-22, 0, -8], [22, 0, -10], [-40, 1, 4], [32, 1, 14]]) poly(g, [[a - 8, -34], [a + 9, -34], [a + 6 + d, -14], [a + 6 + d, -6], [a + 14 + d, 0], [a - 4 + d, 0], [a - 5 + d, -14]], q ? c : dark);
  poly(g, [[-50, -40], [-46, -56], [-20, -58], [8, -58], [22, -70], [40, -70], [44, -46], [36, -26], [8, -22], [-24, -24], [-46, -30]], c); // body with a high shoulder
  poly(g, [[34, -72], [54, -74], [66, -62], [76, -50], [72, -40], [60, -42], [50, -38], [40, -30], [34, -44]], c); disc(g, 57, -60, 3, '#06205c'); // head held low
  g.beginPath(); g.arc(54, -82, 11, 1.9, 5.6); g.strokeStyle = dark; g.lineWidth = 6; g.stroke();
  for (let i = 0; i < 4; i++) poly(g, [[18, -52 + i * 5], [-6 - i * 4, -88 + i * 13], [-40 + i * 5, -98 + i * 15], [-16, -58 + i * 7]], i % 2 ? dark : '#fbf3dc'); // wing
  g.restore(); }
const bricks = (g, w, h, cs, seed, joint) => { const q = rnd(seed); fill(g, joint); for (let j = 0; j < 256 / h; j++) for (let i = 0; i < 256 / w; i++) { const x = i * w + (j % 2) * w / 2, c = cs[q() * cs.length | 0]; for (const d of [0, -256]) { g.fillStyle = c; g.fillRect(x + d + 1.5, j * h + 1.5, w - 3, h - 3); g.fillStyle = 'rgba(190,225,255,.35)'; g.fillRect(x + d + 1.5, j * h + 1.5, w - 3, 3); } } };
const LAPIS = ['#123f9c', '#1a51b8', '#0e3588', '#2263cc', '#1546a6'];
const gateStrip = (g, light) => { // upper part: rosettes between gold lines; lower part: the procession
  const Gd = light ? '#fff' : GOLD, W = light ? '#555' : '#fbf3dc', K = light ? '#000' : DEEP; if (!light) bricks(g, 32, 16, LAPIS, 7, '#0a1f55');
  for (const y of [2, 62, 152, 218]) { g.fillStyle = Gd; g.fillRect(0, y, 256, 6); } g.fillStyle = light ? '#000' : '#0b8fa0'; g.fillRect(0, 8, 256, 54); g.fillRect(0, 158, 256, 60);
  for (let i = 0; i < 6; i++) rosette(g, 21.3 + i * 42.6, 35, 23, 12, W, Gd); for (let i = 0; i < 8; i++) { poly(g, [[i * 32, 216], [i * 32 + 16, 164], [i * 32 + 32, 216]], Gd); poly(g, [[i * 32 + 7, 216], [i * 32 + 16, 184], [i * 32 + 25, 216]], K); }
  beast(g, 58, 148, 0.8, Gd, K); beast(g, 186, 148, 0.8, Gd, K); };
const gold = { c: 0xffbe3c, rough: 0.24, metal: 0.65 };
const gate = { tex: [g => bricks(g, 64, 32, LAPIS, 3, '#091a48'), [g => gateStrip(g), g => gateStrip(g, true)]],
  by: { INK: { t: 0, k: 9, rough: 0.22, metal: 0.05 }, GRAPH: { t: 0, k: 9, rough: 0.22 }, HULL: { t: 0, k: 9, rough: 0.2, metal: 0.05 }, SLATE: { t: 1, map: 'fit', uv: [0, 0.74, 1, 1], rough: 0.25, lit: 0.5, wave: [2, 0.4, 0.8, 4] }, STEEL: gold, PALE: { t: 0, k: 9, rough: 0.2 }, GLOW: { c: 0xffc23a, wave: [2, 0.4, 0.7, 4] } },
  at: { body: { 4: { t: 1, k: 2.9, turn: Math.PI / 2, at: [0, 0.965], rough: 0.25, lit: 0.4 }, '5-7': null, 8: gold }, 0: { '1 4-11': null, 2: gold }, 1: { 2: gold } },
  add: high => { const pic = { t: 1, k: 6.6, at: [0.05, 0.39 - 0.092 * 6.6], rough: 0.25, lit: 0.55, wave: [2, 0.4, 0.75, 4] }, slide = [slab([[-0.056, 0.092], [-0.056, 0.146], [0.19, 0.146], [0.2, 0.138], [0.262, 0.138], [0.292, 0.092]], 0.066, pic)];
    slide.push(slab([[-0.058, 0.143], [-0.058, 0.15], [0.19, 0.15], [0.2, 0.143]], 0.0685, gold), slab([[-0.058, 0.088], [-0.058, 0.0925], [0.297, 0.0925], [0.3, 0.088]], 0.0685, gold));
    for (let i = 0; i < 7; i++) { const f = -0.03 + i * 0.033; if (!high && i % 2) continue; slide.push(slab([[f, 0.15], [f, 0.161], [f + 0.005, 0.161], [f + 0.005, 0.1675], [f + 0.015, 0.1675], [f + 0.015, 0.161], [f + 0.02, 0.161], [f + 0.02, 0.15]], 0.064, gold)); } // stepped battlements
    // two towers beside the muzzle, like the gate itself
    const body = both(s => [box(0.026, 0.1, 0.05, { t: 0, k: [13, 13], rough: 0.2 }, { x: s * 0.044, y: 0.098, z: -0.262 }), box(0.031, 0.008, 0.056, gold, { x: s * 0.044, y: 0.15, z: -0.262 }), box(0.031, 0.008, 0.056, gold, { x: s * 0.044, y: 0.05, z: -0.262 }), box(0.0275, 0.026, 0.0515, { t: 1, map: 'fit', uv: [0, 0.75, 0.335, 1], rough: 0.25, lit: 0.5 }, { x: s * 0.044, y: 0.118, z: -0.262 }), ...S.map(q => box(0.027, 0.009, 0.013, gold, { x: s * 0.044, y: 0.157, z: -0.262 + q * 0.019 }))]); return { body, 0: slide }; } };
export default [tiles, sadu, gate];
