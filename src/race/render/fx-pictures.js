// The little pictures that the skins of the karts throw about: one sheet, 8 x 4 cells of 64 px, drawn once and only when somebody wears such a skin.
// Drawn in white and greys with an ink edge: the colour comes from the particle. SHAPE number of a picture = 8 + its cell.
import * as THREE from 'three';

const TAU = Math.PI * 2, INK = '#1d1a2b';
const D = {
  feather(x) { // quill from the lower left, vane with two notches
    x.rotate(0.6); x.beginPath(); x.moveTo(0, 27); x.bezierCurveTo(-13, 14, -13, -10, 0, -27); x.bezierCurveTo(12, -12, 13, 4, 9, 9); x.lineTo(4, 9); x.lineTo(8, 14); x.bezierCurveTo(6, 19, 3, 23, 0, 27); edge(x, '#fff', 3);
    x.fillStyle = '#cfcfcf'; x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-10, 12, -10, -8, 0, -22); x.fill(); line(x, '#8d8d8d', 1.6, [[0, 28], [0, -20]]); for (let i = -2; i < 3; i++) line(x, '#a9a9a9', 1.3, [[0, i * 7 + 4], [-7, i * 7 - 2]]);
  },
  petal(x) { x.rotate(0.5); x.beginPath(); x.moveTo(0, 26); x.bezierCurveTo(-26, 8, -20, -22, -5, -22); x.lineTo(0, -16); x.lineTo(5, -22); x.bezierCurveTo(20, -22, 26, 8, 0, 26); edge(x, '#fff', 2.5, '#7a4660'); x.fillStyle = 'rgba(120,60,90,.28)'; x.beginPath(); x.ellipse(0, 14, 7, 11, 0, 0, TAU); x.fill(); for (const s of [-1, 0, 1]) line(x, 'rgba(120,60,90,.3)', 1.5, [[0, 18], [s * 9, -8]]); },
  butterfly(x) {
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -2); x.bezierCurveTo(s * 8, -28, s * 30, -26, s * 27, -8); x.bezierCurveTo(s * 25, 2, s * 12, 4, 0, 2); edge(x, '#fff', 3.5); x.beginPath(); x.moveTo(0, 2); x.bezierCurveTo(s * 14, 2, s * 24, 10, s * 17, 21); x.bezierCurveTo(s * 9, 27, s * 2, 14, 0, 6); edge(x, '#d8d8d8', 3.5); dot(x, INK, s * 18, -13, 3.6); dot(x, '#fff', s * 12, 13, 3); }
    line(x, INK, 5, [[0, -9], [0, 14]]); line(x, INK, 1.8, [[-7, -22], [0, -9], [7, -22]]);
  },
  blossom(x) { for (let i = 0; i < 5; i++) { x.save(); x.rotate(i / 5 * TAU); x.beginPath(); x.ellipse(0, -15, 9.5, 12, 0, 0, TAU); edge(x, '#fff', 2.5, '#7a4660'); line(x, 'rgba(120,60,90,.35)', 1.6, [[0, -8], [0, -18]]); x.restore(); } dot(x, '#7a4a18', 0, 0, 9); dot(x, '#ffd23f', 0, 0, 7); },
  leaf(x) { x.rotate(0.8); x.beginPath(); x.moveTo(0, 27); x.quadraticCurveTo(-22, 2, 0, -27); x.quadraticCurveTo(22, 2, 0, 27); edge(x, '#fff', 3); x.fillStyle = '#c4c4c4'; x.beginPath(); x.moveTo(0, 23); x.quadraticCurveTo(-18, 2, 0, -23); x.fill(); line(x, '#777', 1.8, [[0, 26], [0, -20]]); },
  flake(x) { for (const [c, w] of [['#5a9ed0', 8], ['#fff', 4.4]]) for (let i = 0; i < 6; i++) { x.save(); x.rotate(i / 6 * TAU); line(x, c, w, [[0, 0], [0, -24]]); line(x, c, w, [[-7, -21], [0, -14], [7, -21]]); line(x, c, w * 0.8, [[-5, -12], [0, -7], [5, -12]]); x.restore(); } },
  crystal(x) { x.rotate(0.35); poly(x, [[0, -28], [10, -13], [9, 17], [0, 27], [-9, 17], [-10, -13]]); edge(x, '#fff', 3, '#2f6fa8'); poly(x, [[0, -28], [10, -13], [2, -9]]); x.fillStyle = '#eaeaea'; x.fill(); poly(x, [[2, -9], [10, -13], [9, 17], [0, 27]]); x.fillStyle = '#9fb6c8'; x.fill(); poly(x, [[-10, -13], [2, -9], [0, 27], [-9, 17]]); x.fillStyle = '#d6e6f0'; x.fill(); line(x, '#fff', 2, [[-6, -8], [-5, 12]]); },
  heart(x) { x.beginPath(); x.moveTo(0, 25); x.bezierCurveTo(-34, 2, -26, -24, -11, -23); x.bezierCurveTo(-4, -23, 0, -17, 0, -12); x.bezierCurveTo(0, -17, 4, -23, 11, -23); x.bezierCurveTo(26, -24, 34, 2, 0, 25); edge(x, '#f2f2f2', 3, '#6b1236'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-12, -11, 5, 7.5, 0.6, 0, TAU); x.fill(); },
  confetti(x) { x.rotate(0.35); poly(x, [[-10, -22], [10, -22], [10, 22], [-10, 22]]); x.fillStyle = '#fff'; x.fill(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(-10, 6, 20, 16); },
  bulb(x) { x.fillStyle = '#5b6070'; x.fillRect(-7, -27, 14, 12); line(x, '#d9dce6', 2, [[-6, -23], [6, -21]]); line(x, '#d9dce6', 2, [[-6, -18], [6, -16]]); x.beginPath(); x.moveTo(-7, -14); x.bezierCurveTo(-22, 4, -14, 26, 0, 27); x.bezierCurveTo(14, 26, 22, 4, 7, -14); x.closePath(); const g = x.createRadialGradient(0, 8, 2, 0, 6, 20); g.addColorStop(0, '#fff'); g.addColorStop(1, '#c9c9c9'); edge(x, g, 2.4); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-6, 2, 3, 7, 0.3, 0, TAU); x.fill(); },
  can(x) { // open tin with ribs, its lid bent up and the string it hung on
    x.rotate(0.35); line(x, '#c79a5a', 2.4, [[0, -20], [8, -27], [16, -24]]); x.beginPath(); x.moveTo(-17, -14); x.lineTo(-17, 18); x.ellipse(0, 18, 17, 7, 0, Math.PI, 0, true); x.lineTo(17, -14); x.closePath(); const g = x.createLinearGradient(-17, 0, 17, 0); for (const [k, c] of [[0, '#7f8898'], [0.22, '#fff'], [0.42, '#b4bccb'], [0.72, '#eef2f8'], [1, '#6b7484']]) g.addColorStop(k, c); edge(x, g, 3);
    for (const y of [-3, 5, 13]) { x.strokeStyle = '#6b7484'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, y, 16, 6, 0, 0.1, Math.PI - 0.1); x.stroke(); } x.beginPath(); x.ellipse(0, -14, 17, 7, 0, 0, TAU); edge(x, '#e6ebf3', 2.5); x.fillStyle = '#454b5a'; x.beginPath(); x.ellipse(0, -13.4, 12.5, 4.6, 0, 0, TAU); x.fill();
  },
  bolt(x) { poly(x, [[6, -28], [-17, 4], [-3, 4], [-8, 28], [18, -7], [3, -7]]); x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.lineWidth = 5; x.stroke(); x.fillStyle = '#1b1030'; x.fill(); },
  coin(x) { dot(x, INK, 0, 0, 28); dot(x, '#d2d2d2', 0, 0, 25.5); dot(x, '#8e8e8e', 0, 0, 20.5); dot(x, '#f4f4f4', 0.8, 1, 19); star8(x, 13, '#9a9a9a'); star8(x, 8, '#fff'); line(x, '#fff', 3, [[-19, -14], [-14, -19]]); },
  bead(x) { const g = x.createRadialGradient(-8, -9, 2, 0, 0, 26); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#ececec'); g.addColorStop(1, '#848484'); x.beginPath(); x.arc(0, 0, 24, 0, TAU); edge(x, g, 3); x.fillStyle = INK; x.beginPath(); x.ellipse(8, 8, 5, 6, 0.7, 0, TAU); x.fill(); },
  curl(x) { for (const [c, w] of [['rgba(255,255,255,.35)', 17], ['#e6e6e6', 10], ['#fff', 4]]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, a = 0.6 + k * 8.2, r = 3 + k * 16; x.lineTo(Math.cos(a) * r + 1, Math.sin(a) * r); } x.stroke(); } },
  record(x) { dot(x, '#fff', 0, 0, 29); dot(x, '#15131c', 0, 0, 27); for (const r of [23, 19, 15]) { x.strokeStyle = '#3f3b50'; x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } for (const a of [0.5, 3.64]) { x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 25, a, a + 0.45); x.fill(); } dot(x, '#fff', 0, 0, 11); dot(x, '#15131c', 0, 0, 3); },
  note(x) { for (const [c, w] of [[INK, 6], ['#fff', 0]]) { x.strokeStyle = x.fillStyle = c; x.lineJoin = 'round'; x.lineWidth = w; for (const [px, py] of [[-13, 17], [12, 11]]) { x.beginPath(); x.ellipse(px, py, 8.5, 6.5, -0.4, 0, TAU); x.fill(); if (w) x.stroke(); } poly(x, [[-9, 17], [-9, -21], [20, -27], [20, 11], [15, 11], [15, -14], [-4, -10], [-4, 17]]); if (w) x.stroke(); x.fill(); } },
  chip(x) { poly(x, [[-4, -27], [9, -8], [5, 24], [-9, 6]]); edge(x, '#fff', 2.5, '#39435a'); poly(x, [[-4, -27], [9, -8], [5, 24], [0, -4]]); x.fillStyle = '#93a0b8'; x.fill(); },
  pennant(x) { x.beginPath(); x.moveTo(-27, -15); x.quadraticCurveTo(-6, -24, 27, -9); x.lineTo(14, 0); x.lineTo(27, 11); x.quadraticCurveTo(-6, 24, -27, 15); x.closePath(); edge(x, '#fff', 3); x.fillStyle = '#a8a8a8'; x.beginPath(); x.moveTo(-26, -4); x.quadraticCurveTo(-5, -9, 17, -2); x.lineTo(17, 3); x.quadraticCurveTo(-5, 9, -26, 5); x.fill(); },
  tuft(x) { x.beginPath(); x.moveTo(-9, -24); x.quadraticCurveTo(-24, 0, -20, 24); x.lineTo(-11, 12); x.lineTo(-6, 28); x.lineTo(1, 13); x.lineTo(9, 26); x.lineTo(11, 10); x.lineTo(20, 18); x.quadraticCurveTo(18, -8, 7, -25); x.closePath(); edge(x, '#fff', 3); for (const s of [-1, 0, 1]) line(x, '#8f8f8f', 2, [[s * 5, -18], [s * 10 - 1, 7]]); },
  diamond(x) { for (const [r, c] of [[28, '#1f1420'], [24, '#fff'], [17, '#1f1420'], [13, '#fff'], [6, '#1f1420']]) { x.fillStyle = c; x.beginPath(); for (let q = 0; q < 4; q++) { x.save(); x.rotate(q * Math.PI / 2); for (let i = 0; i < 4; i++) { const u = r * i / 4, w = r * (4 - i) / 4; x.lineTo(u, -w); x.lineTo(u + r / 4, -w); } x.restore(); } x.fill(); } },
  tassel(x) { // a loop, a wound neck and a full skirt of wool
    x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.arc(0, -23, 4, 0, TAU); x.stroke(); x.strokeStyle = '#ffd36a'; x.lineWidth = 2.4; x.stroke(); x.beginPath(); x.moveTo(-5, -5); x.bezierCurveTo(-13, 4, -12, 18, -13, 27); for (let i = 1; i <= 6; i++) x.lineTo(-13 + i * 4.33, i % 2 ? 23 : 28); x.bezierCurveTo(12, 18, 13, 4, 5, -5); x.closePath(); edge(x, '#fff', 3); for (const s of [-2, -1, 0, 1, 2]) line(x, '#8a8a8a', 1.8, [[s * 1.8, 0], [s * 4.4, 22]]);
    x.beginPath(); x.arc(0, -11, 8, 0, TAU); edge(x, '#fff', 2.5); x.fillStyle = '#ffd36a'; x.fillRect(-6, -5, 12, 4.5);
  },
  planet(x) { x.save(); x.rotate(-0.4); x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.ellipse(0, 0, 25, 8, 0, 0, TAU); x.stroke(); x.restore(); const g = x.createRadialGradient(-6, -6, 2, 0, 0, 18); g.addColorStop(0, '#fff'); g.addColorStop(1, '#a9a9a9'); x.beginPath(); x.arc(0, 0, 16, 0, TAU); edge(x, g, 2.5); x.save(); x.rotate(-0.4); for (const [c, w] of [[INK, 9], ['#fff', 4.5]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.ellipse(0, 0, 25, 8, 0, -0.15, Math.PI + 0.15); x.stroke(); } x.restore(); },
};
const poly = (x, p) => { x.beginPath(); for (const q of p) x.lineTo(...q); x.closePath(); };
const edge = (x, fill, w, ink = INK) => { x.lineJoin = 'round'; x.strokeStyle = ink; x.lineWidth = w * 2; x.stroke(); x.fillStyle = fill; x.fill(); };
const line = (x, c, w, p) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); for (const q of p) x.lineTo(...q); x.stroke(); };
const dot = (x, c, px, py, r) => { x.fillStyle = c; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
const star8 = (x, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = i % 2 ? r * 0.765 : r; x.lineTo(Math.sin(a) * k, Math.cos(a) * k); } x.fill(); };

const NAMES = Object.keys(D);
export const PIC = Object.fromEntries(NAMES.map((n, i) => [n, 8 + i]));
// How a picture moves: added to `quick` of a particle (fx-particles.js)
export const MOVE = { spin: 0, flip: 2, flap: 4, up: 6 };
let sheet = null;
export function pictures() {
  if (sheet) return sheet; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  NAMES.forEach((n, i) => { x.save(); x.translate((i % 8) * 64 + 32, (i >> 3) * 64 + 32); x.scale(0.94, 0.94); D[n](x); x.restore(); });
  sheet = new THREE.CanvasTexture(c); sheet.colorSpace = THREE.NoColorSpace; sheet.flipY = false; sheet.premultiplyAlpha = true; return sheet;
}
