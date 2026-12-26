// Pictures for the skins, painted on a small canvas the first time somebody wears one. Every painter works in 0..256, right = front of the gun, down = down,
// and what it paints near an edge must come back at the opposite one: wrap() does that. A second painter may paint light (white on black).
import * as THREE from 'three';
export const hex = c => '#' + c.toString(16).padStart(6, '0');
export function rnd(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const fill = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); };
export const poly = (g, pts, c) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } };
export const line = (g, pts, c, w) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
export const disc = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); };
export const down = (g, stops, y0 = 0, y1 = 256) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l; };
// f paints round 0,0; it is painted at x, y and once more wherever it hangs over an edge (r = its reach)
export function wrap(g, x, y, r, f) { for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { const X = x + a, Y = y + b; if (X < -r || X > 256 + r || Y < -r || Y > 256 + r) continue; g.save(); g.translate(X, Y); f(g); g.restore(); } }
export const dots = (g, n, r, c, seed = 1) => { const q = rnd(seed); g.fillStyle = c; for (let i = 0; i < n; i++) { const s = r * (0.5 + q()); g.fillRect(q() * 256, q() * 256, s, s); } };
let work;
// list: painters, or [painter, light painter] -> array texture
export function pictures(list, size) {
  if (!work || work.canvas.width !== size) { const c = document.createElement('canvas'); c.width = c.height = size; work = c.getContext('2d', { willReadFrequently: true }); }
  const g = work, n = size * size * 4, out = new Uint8Array(n * list.length), k = size / 256;
  const run = f => { g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round'; g.shadowBlur = 0; g.save(); f(g); g.restore(); return new Uint32Array(g.getImageData(0, 0, size, size).data.buffer); };
  list.forEach((p, i) => {
    const [col, light] = Array.isArray(p) ? p : [p], a = run(col), l = light && run(q => { fill(q, '#000'); light(q); }), o = new Uint32Array(out.buffer, n * i, size * size);
    for (let y = 0; y < size; y++) for (let x = 0, r = y * size, w = (size - 1 - y) * size; x < size; x++) o[w + x] = (a[r + x] & 0xffffff) | (l ? (l[r + x] & 255) << 24 : 0); // canvas counts down, the texture up
  });
  const t = new THREE.DataArrayTexture(out, size, size, list.length); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = size > 128 ? 4 : 1; t.needsUpdate = true; return t;
}
