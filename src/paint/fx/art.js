// Pictures for the quick marks on the ground, painted once: white, tinted by whoever uses them.
import * as THREE from 'three';
export const MARK = { ring: 0, wave: 1, splat: 2, splat2: 3, dash: 4, soft: 5, aim: 6, ripple: 7 };
let tex;
export function marksTexture() {
  if (tex) return tex; const s = 256, c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); let sd = 5; const R = (a, b) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * (sd / 2147483647); };
  const at = (i, fn) => { g.save(); g.beginPath(); g.rect((i % 4) * s, (i >> 2) * s, s, s); g.clip(); g.translate((i % 4) * s + s / 2, (i >> 2) * s + s / 2); g.scale(s / 2, s / 2); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; fn(); g.restore(); };
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, grad = (l, r0 = 0) => { const q = g.createRadialGradient(0, 0, r0, 0, 0, 1); for (const [k, a] of l) q.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); };
  const splat = n => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R(-0.08, 0.08), r = i % 2 ? R(0.38, 0.5) : R(0.62, 0.9); p.push([Math.cos(a), Math.sin(a), r]); }
    dot(0, 0, 0.5); for (const [x, y, r] of p) { const w = R(0.05, 0.1); g.beginPath(); g.moveTo(x * 0.3 - y * 0.2, y * 0.3 + x * 0.2); g.quadraticCurveTo(x * r * 0.7 - y * 0.03, y * r * 0.7 + x * 0.03, x * r - y * w * 0.6, y * r + x * w * 0.6); g.lineTo(x * r + y * w * 0.6, y * r - x * w * 0.6); g.quadraticCurveTo(x * r * 0.7 + y * 0.03, y * r * 0.7 - x * 0.03, x * 0.3 + y * 0.2, y * 0.3 - x * 0.2); g.fill(); dot(x * r, y * r, w * 0.8); if (r > 0.75) dot(x * 0.95, y * 0.95, 0.025); } };
  at(0, () => { g.lineWidth = 0.1; g.beginPath(); g.arc(0, 0, 0.86, 0, 7); g.stroke(); });
  at(1, () => grad([[0, 0], [0.45, 0], [0.8, 0.5], [0.9, 1], [0.95, 1], [0.965, 0], [1, 0]]));
  at(2, () => splat(17)); at(3, () => splat(23));
  at(4, () => { g.lineWidth = 0.075; g.lineCap = 'butt'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(0, 0, 0.88, i * 0.5236, i * 0.5236 + 0.32); g.stroke(); } });
  at(5, () => grad([[0, 1], [0.5, 0.55], [1, 0]]));
  at(6, () => { g.lineWidth = 0.05; g.beginPath(); g.arc(0, 0, 0.9, 0, 7); g.stroke(); g.lineWidth = 0.12; g.lineCap = 'butt'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 0.72, i * 1.5708 + 0.25, i * 1.5708 + 1.32); g.stroke(); } for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * 1.5708); g.beginPath(); g.moveTo(0, -0.2); g.lineTo(0.13, -0.44); g.lineTo(-0.13, -0.44); g.fill(); g.restore(); } });
  at(7, () => { for (const [r, w, a] of [[0.92, 0.035, 0.7], [0.66, 0.05, 0.9], [0.4, 0.05, 1]]) { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 60; i++) { const q = (i / 60) * 6.283, k = r * (1 + 0.035 * Math.sin(q * 5 + r * 9)); g.lineTo(Math.cos(q) * k, Math.sin(q) * k); } g.stroke(); } });
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.premultiplyAlpha = false; return tex;
}
