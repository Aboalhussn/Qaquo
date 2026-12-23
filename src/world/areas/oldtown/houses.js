// Houses of the old town. Local frame: front looks to +z, footprint w x d centred on 0, ground at y = 0, storeys 3.2 m.
import { arch, panel, ring, archWall, shade } from './part.js';
import { PAL } from '../../core/palette.js';
export const F = 3.2, DEEP = 1.6;
export const BRICKS = [0xe09a5e, 0xd4824e, 0xeab574, 0xcf7448, 0xf0c98c, 0xdd8d58, 0xc9683f];
export const WOODS = [0xa86d3e, 0x18a08f, 0x8a5230, 0x2f7fae, 0xc98a4a, 0x6f452c];
const GLASS = 0x35607f, AMBER = 0xffb53a, STONE = 0xc9ae8c;

// Work on one side of a w x d block: the wall is at z = 0, x runs along it.
export const face = (P, side, w, d, fn) => { const a = { f: 0, r: Math.PI / 2, b: Math.PI, l: -Math.PI / 2 }[side], fb = side === 'f' || side === 'b'; P.at(0, 0, 0, a, () => P.at(0, 0, fb ? d / 2 : w / 2, 0, () => fn(fb ? w : d))); };

export function shutters(P, x, y, w, h, col, plain = false) { for (const g of [-1, 1]) { const X = x + g * (w / 2 + 0.3); P.box(X, y, 0.05, 0.5, h, 0.08, col, { bot: shade(col, -0.18), faces: 'flr' }); if (!P.low && !plain) for (const q of [0.12, 0.56]) P.poly([[X - 0.17, y + h * q, 0.1], [X + 0.17, y + h * q, 0.1], [X + 0.17, y + h * (q + 0.32), 0.1], [X - 0.17, y + h * (q + 0.32), 0.1]], shade(col, -0.28)); } }
export function win(P, x, y, w, h, o, arched = true) {
  const f = o.trim, gl = o.lit ? AMBER : GLASS;
  if (arched && !P.low) { ring(P, x, y, 0, w, h, w * 0.55, 0.16, 0.1, f); panel(P, x, y, 0.03, w, h, w * 0.55, gl, shade(gl, -0.25)); P.box(x, y, 0.06, 0.07, h - 0.12, 0.05, o.wood, { faces: 'f' }); P.box(x, y + h * 0.52, 0.06, w, 0.07, 0.05, o.wood, { faces: 'f' }); }
  else { P.box(x, y - 0.06, 0.03, w + 0.26, h + 0.2, 0.07, f, { faces: 'ft' }); P.poly([[x - w / 2, y, 0.08], [x + w / 2, y, 0.08], [x + w / 2, y + h, 0.08], [x - w / 2, y + h, 0.08]], [shade(gl, -0.3), shade(gl, -0.3), gl, gl]); if (!P.low) P.box(x, y, 0.09, 0.07, h, 0.03, o.wood, { faces: 'f' }); }
  P.box(x, y - 0.16, 0.1, w + 0.4, 0.14, 0.26, STONE, { faces: 'ft' });
}
export function door(P, x, y, w, h, o) {
  const c = o.door, r = w * 0.55; ring(P, x, y, 0, w + 0.5, h + 0.34, r * 1.15, 0.24, 0.26, shade(o.wall, 0.16), 'solid'); if (o.tile && !P.low) ring(P, x, y, 0, w + 0.22, h + 0.18, r * 1.08, 0.14, 0.17, o.tile);
  panel(P, x, y, 0.06, w + 0.22, h + 0.18, r * 1.05, c, shade(c, -0.3)); P.box(x, y, 0.09, 0.08, h * 0.98, 0.05, shade(c, -0.4), { faces: 'f' });
  if (!P.low) { P.box(x, y + h * 0.7, 0.09, w + 0.2, 0.1, 0.05, shade(c, -0.35), { faces: 'f' }); for (const g of [-1, 1]) { for (const v of [0.1, 0.4]) P.box(x + g * w * 0.27, y + h * v, 0.08, w * 0.3, h * 0.24, 0.03, shade(c, 0.16), { faces: 'f' }); P.box(x + g * 0.16, y + h * 0.42, 0.12, 0.09, 0.09, 0.08, PAL.yellow, { faces: 'f' }); panel(P, x + g * w * 0.24, y + h * 0.76, 0.08, w * 0.3, h * 0.2, 0.2, g > 0 ? AMBER : PAL.teal); } }
  P.box(x, y, 0.4, w + 1, 0.16, 0.8, STONE, { bot: shade(STONE, -0.2), faces: 'flrt' });
}
// Shanasheel: projecting carved wooden window. n = panes across, dep = how far it leans over the lane.
export function shanasheel(P, x, y, w, dep, n, col, o = {}) {
  if (P.low) n = Math.max(2, Math.ceil(n * 0.6)); const h = o.h ?? 2.75, dk = shade(col, -0.28), lt = shade(col, 0.2), a = x - w / 2, b = x + w / 2, s = 0.85, top = y + h, gl = [AMBER, GLASS, PAL.teal, GLASS];
  P.poly([[a + 0.2, y - 0.75, 0], [b - 0.2, y - 0.75, 0], [b, y, dep], [a, y, dep]], [dk, dk, col, col]); P.poly([[b - 0.2, y - 0.75, 0], [b, y, 0], [b, y, dep]], dk); P.poly([[a, y, 0], [a + 0.2, y - 0.75, 0], [a, y, dep]], dk);
  P.box(x, y, dep / 2, w, s, dep, col, { faces: 'flr' });
  const side = (X, Y, Z, ry, len, m) => P.at(X, Y, Z, ry, () => {
    const c = len / m, hh = h - s - 0.12; P.poly([[-len / 2, 0, -0.1], [len / 2, 0, -0.1], [len / 2, hh + 0.1, -0.1], [-len / 2, hh + 0.1, -0.1]], dk);
    for (let i = 0; i <= m; i++) P.box(-len / 2 + i * c, 0, -0.04, 0.14, hh + 0.05, 0.13, lt, { faces: 'f' });
    for (let i = 0; i < m; i++) { const X0 = -len / 2 + (i + 0.5) * c; panel(P, X0, 0.06, -0.05, c - 0.24, hh - 0.16, c * 0.42, gl[(i + (o.k || 0)) % 4], shade(gl[(i + (o.k || 0)) % 4], -0.2)); if (!P.low) { for (const q of [0.16, 0.36]) P.poly([[X0 - c * 0.38, hh * q, 0], [X0 + c * 0.38, hh * q, 0], [X0 + c * 0.38, hh * q + 0.1, 0], [X0 - c * 0.38, hh * q + 0.1, 0]], lt);
      P.poly([[X0 - c * 0.3, -s + 0.42, 0.012], [X0, -s + 0.14, 0.012], [X0 + c * 0.3, -s + 0.42, 0.012], [X0, -s + 0.7, 0.012]], lt); P.poly([[X0 - c * 0.13, -s + 0.42, 0.024], [X0, -s + 0.3, 0.024], [X0 + c * 0.13, -s + 0.42, 0.024], [X0, -s + 0.54, 0.024]], dk); } }
  });
  side(x, y + s, dep, 0, w, n); side(b, y + s, dep / 2, Math.PI / 2, dep, 1); side(a, y + s, dep / 2, -Math.PI / 2, dep, 1);
  P.box(x, y + s - 0.05, dep / 2, w + 0.16, 0.12, dep + 0.16, lt, { faces: 'flrt' }); P.box(x, top, dep / 2 + 0.05, w + 0.35, 0.2, dep + 0.3, lt, { faces: 'flrtu', bot: dk });
  if (!P.low) { const m = Math.round(w / 0.55); for (let i = 0; i < m; i++) { const X = a + (i + 0.5) * w / m, q = w / m / 2; P.poly([[X - q, top, dep + 0.06], [X, top - 0.24, dep + 0.06], [X + q, top, dep + 0.06]], lt); } }
}
export function balcony(P, x, y, w, dep, col) {
  const lt = shade(col, 0.2), dk = shade(col, -0.25); P.box(x, y - 0.18, dep / 2, w, 0.18, dep, col, { faces: 'flrtu', bot: dk }); for (const g of [-1, 1]) P.poly([[x + g * (w / 2 - 0.3) - 0.1, y - 1, 0.02], [x + g * (w / 2 - 0.3) + 0.1, y - 1, 0.02], [x + g * (w / 2 - 0.3) + 0.1, y - 0.18, dep * 0.8], [x + g * (w / 2 - 0.3) - 0.1, y - 0.18, dep * 0.8]], dk);
  const m = Math.max(3, Math.round(w / (P.low ? 1.2 : 0.5))); for (let i = 0; i <= m; i++) P.box(x - w / 2 + 0.05 + i * (w - 0.1) / m, y, dep - 0.06, i % 3 ? 0.09 : 0.14, 0.95, 0.08, lt, { faces: 'fb' }); P.box(x, y + 0.92, dep - 0.06, w, 0.1, 0.14, lt, { faces: 'fbtu' });
  for (const g of [-1, 1]) { P.box(x + g * (w / 2 - 0.06), y + 0.92, dep / 2, 0.12, 0.1, dep, lt, { faces: 'lrt' }); P.box(x + g * (w / 2 - 0.06), y + 0.1, dep / 2, 0.05, 0.6, dep, col, { faces: 'lr' }); }
}
// Row of coloured diamonds: glazed tiles
export function tiles(P, x, y, w, h, c1, c2, z = 0.03) { P.box(x, y, 0, w, h, z * 2, c1, { faces: 'f' }); const m = Math.max(2, Math.round(w / (h * (P.low ? 3 : 1.4)))); for (let i = 0; i < m; i++) { const X = x - w / 2 + (i + 0.5) * w / m, q = w / m * 0.42, r = h * 0.42, Y = y + h / 2; P.poly([[X - q, Y, z + 0.012], [X, Y - r, z + 0.012], [X + q, Y, z + 0.012], [X, Y + r, z + 0.012]], c2); } }
export function awning(P, x, y, w, dep, c1, c2, { drop = 0.75, posts = false, n = null } = {}) {
  const m = n ?? Math.max(4, Math.round(w / (P.low ? 1.3 : 0.74))); for (let i = 0; i < m; i++) { const a = x - w / 2 + i * w / m, b = a + w / m, c = i % 2 ? c1 : c2, d = shade(c, -0.12); P.two([[a, y - drop, dep], [b, y - drop, dep], [b, y, 0.02], [a, y, 0.02]], [d, d, c, c]); if (P.low) P.poly([[a, y - drop - 0.3, dep], [b, y - drop - 0.3, dep], [b, y - drop, dep], [a, y - drop, dep]], d); else P.poly([[a, y - drop - 0.22, dep], [(a + b) / 2, y - drop - 0.36, dep], [b, y - drop - 0.22, dep], [b, y - drop, dep], [a, y - drop, dep]], d); }
  if (posts) for (const g of [-1, 1]) P.cyl(x + g * (w / 2 - 0.1), 0, dep - 0.08, 0.06, 0.05, y - drop, 5, PAL.woodDark, { cap: false });
}
// Parapet round a w x d roof at height y
export function parapet(P, w, d, y, o, kind = 0, h = 0.95) {
  const c = o.wall, lt = shade(c, 0.16), cap = shade(c, 0.24);
  P.box(0, y - 0.28, 0, w + 0.3, 0.22, d + 0.3, lt, { faces: 'fblru', bot: shade(c, -0.2) });
  P.poly([[-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2]], o.roof ?? 0xecd3a8);
  for (const s of 'fblr') face(P, s, w, d, len => {
    const t = 0.24, front = s === 'f';
    if (kind === 1 && !P.low && s !== 'b') { const m = Math.max(3, Math.round(len / 1.05)), c0 = len / m; P.box(0, y, -t / 2, len, 0.3, t, c, { faces: 'fbt' }); for (let i = 0; i <= m; i++) P.box(-len / 2 + i * c0, y + 0.3, -t / 2, 0.42, h - 0.3, t * 0.8, i % 2 ? lt : c, { faces: 'fblr' }); }
    else P.box(0, y, -t / 2, len, h, t, c, { mat: 'brick', faces: 'fb' });
    P.box(0, y + h, -t / 2, len + 0.12, 0.13, t + 0.14, cap, { faces: 'fbt' });
    if (kind === 2 && s !== 'b') { const m = Math.max(3, Math.round(len / 1.5)); for (let i = 0; i < m; i++) { const X = -len / 2 + (i + 0.5) * len / m; if (P.low && s !== 'f') continue; P.box(X, y + h + 0.12, -t / 2, 0.8, 0.28, t, lt, { faces: P.low ? 'flr' : 'fblrt' }); if (!P.low && front) P.box(X, y + h + 0.4, -t / 2, 0.4, 0.24, t, lt, { faces: 'fblrt' }); } }
    if (kind === 3 && (front || s === 'l' || s === 'r')) tiles(P, 0, y + 0.26, len - 0.5, 0.44, o.tile ?? PAL.teal, 0xfff0cf);
    if (kind === 0 && !P.low && front) { const m = Math.max(3, Math.round(len / 1.3)); for (let i = 0; i < m; i++) { const X = -len / 2 + (i + 0.5) * len / m; { const q = i % 2 ? 0.2 : 0.3, Y = y + 0.47; P.poly([[X - q, Y, 0.02], [X, Y - q, 0.02], [X + q, Y, 0.02], [X, Y + q, 0.02]], shade(c, i % 2 ? 0.3 : -0.42)); } } }
  });
}
// ---- roof life
const CLOTH = [PAL.coral, PAL.white, PAL.teal, PAL.yellow, PAL.violet, 0x7cc8ff, PAL.pink];
export const roof = {
  room(P, x, y, z, o) { P.at(x, y, z, 0, () => { P.box(0, 0, 0, 2.5, 2.5, 2.6, o.wall, { mat: 'brick' }); P.box(0, 2.5, 0, 2.9, 0.16, 3, shade(o.wall, 0.2), { faces: 'fblrtu' }); P.box(0, 0, 1.31, 1, 2.05, 0.06, o.door, { faces: 'f', bot: shade(o.door, -0.3) }); }); },
  tank(P, x, y, z, o, r) { P.at(x, y, z, r(0, 3), () => { for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) P.box(a, 0, b, 0.1, 0.9, 0.1, PAL.metalDark, { faces: 'fl' }); P.box(0, 0.9, 0, 1.4, 0.1, 1.4, PAL.metalDark, { faces: 'fblr' }); const c = r() < 0.5 ? 0x39a0dd : 0xf2f0ea; P.cyl(0, 1, 0, 0.62, 0.62, 1.25, P.low ? 5 : 7, c, { bot: shade(c, -0.2), cap: false }); P.cyl(0, 2.25, 0, 0.62, 0.22, 0.22, P.low ? 5 : 7, shade(c, 0.1)); }); },
  wash(P, x, y, z, o, r) { P.at(x, y, z, r(-0.3, 0.3), () => { const L = 4.4; for (const g of [-1, 1]) P.box(g * L / 2, 0, 0, 0.09, 2.1, 0.09, PAL.woodDark, { faces: 'fblr' }); P.box(0, 1.98, 0, L, 0.03, 0.03, PAL.white, { faces: 'fb' }); let X = -L / 2 + 0.3; while (X < L / 2 - 0.7) { const w = r(0.45, 0.95), h = r(0.7, 1.35), c = CLOTH[Math.floor(r(0, 7))]; P.two([[X, 1.98 - h, 0.12], [X + w, 1.98 - h, 0.06], [X + w, 1.99, 0], [X, 1.99, 0]], [shade(c, -0.12), shade(c, -0.12), c, c]); X += w + 0.12; } }); },
  shade(P, x, y, z, o, r) { const c = CLOTH[Math.floor(r(0, 5))], w = 3.4, d = 2.8; P.at(x, y, z, 0, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) P.box(a * w / 2, 0, b * d / 2, 0.11, 2.35, 0.11, PAL.wood, { faces: 'fblr' }); const n = 4; for (let i = 0; i < n; i++) { const X = -w / 2 - 0.2 + i * (w + 0.4) / n, X1 = X + (w + 0.4) / n, q = i % 2 ? c : 0xfff3dc, s = v => 2.4 - 0.3 * (1 - Math.pow(Math.abs(v) / (w / 2 + 0.2), 2)); P.two([[X, s(X), d / 2 + 0.2], [X1, s(X1), d / 2 + 0.2], [X1, s(X1), -d / 2 - 0.2], [X, s(X), -d / 2 - 0.2]], q); } P.box(0, 0, 0, 2.2, 0.12, 1.8, CLOTH[Math.floor(r(0, 5))], { faces: 'fblrt' }); for (const g of [-0.6, 0.6]) P.box(g, 0.12, -0.6, 0.7, 0.22, 0.35, CLOTH[Math.floor(r(0, 5))], { faces: 'fblrt' }); }); },
  bed(P, x, y, z, o, r) { P.at(x, y, z, r(0, 3), () => { const c = CLOTH[Math.floor(r(0, 7))]; for (const g of [-1, 1]) P.box(0, 0, g * 0.98, 1, g < 0 ? 1 : 0.65, 0.06, PAL.metalDark, { faces: 'fbt' }); P.box(0, 0.35, 0, 1, 0.22, 1.9, PAL.white, { faces: 'lrt' }); P.box(0, 0.38, 0.3, 1.06, 0.22, 1.3, c, { faces: 'fblrt' }); P.box(0, 0.57, -0.7, 0.75, 0.13, 0.36, PAL.white, { faces: 'fblrt' }); }); },
  loft(P, x, y, z, o, r) { P.at(x, y, z, Math.PI / 2 * Math.floor(r(0, 4)), () => { const c = [PAL.teal, PAL.coral, PAL.yellow][Math.floor(r(0, 3))]; P.box(0, 0.7, 0, 2, 1.5, 1.2, c, { bot: shade(c, -0.2), faces: 'fblru' }); for (const a of [-0.85, 0.85]) P.box(a, 0, 0, 0.12, 0.7, 1, PAL.woodDark, { faces: 'fblr' }); P.poly([[-1.15, 2.05, 0.8], [1.15, 2.05, 0.8], [1.15, 2.6, -0.75], [-1.15, 2.6, -0.75]], PAL.roof); for (const a of [-0.6, 0, 0.6]) for (const b of [0.9, 1.5]) panel(P, a, b, 0.62, 0.36, 0.42, 0.16, 0x4a2f22); P.box(0, 0.78, 0.75, 1.9, 0.06, 0.3, PAL.wood, { faces: 'fut' }); }); },
  // wind catcher
  wind(P, x, y, z, o) { P.at(x, y, z, 0, () => { const c = shade(o.wall, 0.08); P.box(0, 0, 0, 1.9, 4.3, 1.9, c, { mat: 'brick' }); P.box(0, 2.1, 0, 2.15, 0.16, 2.15, shade(c, 0.2), { faces: 'fblrtu' }); P.box(0, 4.3, 0, 2.3, 0.22, 2.3, shade(c, 0.2), { faces: 'fblrtu' }); for (const s of 'frl') face(P, s, 1.9, 1.9, () => { for (const a of [-0.55, 0, 0.55]) panel(P, a, 2.45, 0.02, 0.36, 1.6, 0.25, 0x6a3f2c, 0x4a2a20); }); tilesRound(P, 1.95, 4.0, o.tile ?? PAL.teal); }); },
  rug(P, x, y, z, o, r) { const c = [PAL.coral, PAL.violet, 0xc2342f][Math.floor(r(0, 3))]; P.at(x, y, z, 0, () => { P.box(0, -1.15, 0, 1.3, 2.2, 0.08, c, { faces: 'flrtb' }); if (P.low) return; for (const s of [-0.85, 0.7]) P.box(0, s, 0.02, 1.1, 0.12, 0.08, PAL.yellow, { faces: 'f' }); for (const s of [-0.4, 0.2]) P.poly([[-0.4, s, 0.06], [0, s - 0.27, 0.06], [0.4, s, 0.06], [0, s + 0.27, 0.06]], 0xfff0cf); }); },
  pots(P, x, y, z, o, r) { for (let i = 0; i < 3; i++) pot(P, x + i * 0.62, y, z + r(-0.15, 0.15), r(0.7, 1), i); },
};
const tilesRound = (P, w, y, c) => { for (const s of 'fblr') face(P, s, w, w, () => tiles(P, 0, y, w, 0.28, c, 0xfff0cf)); };
export function pot(P, x, y, z, s, i = 0) { const c = [0xc9683f, 0xd98a58, PAL.teal, PAL.blue][i % 4]; P.cyl(x, y, z, 0.17 * s, 0.27 * s, 0.42 * s, 6, c, { bot: shade(c, -0.2) }); const g = [PAL.leaf, PAL.leafDeep, PAL.leafLight][i % 3]; P.cyl(x, y + 0.4 * s, z, 0.2 * s, 0.38 * s, 0.35 * s, 5, g, { bot: PAL.leafDeep, cap: false }); P.cyl(x, y + 0.75 * s, z, 0.38 * s, 0, 0.35 * s, 5, [PAL.pink, PAL.leafLight, PAL.yellow, PAL.coral][i % 4], { bot: g }); }

// ---- parts of a body
const block = (P, w, h, d, o, { y = 0, x = 0, z = 0, col = o.wall, mat = 'brick', faces = 'fblr' } = {}) => {
  if (y === 0) { P.box(x, -DEEP, z, w + 0.16, DEEP + 0.55, d + 0.16, shade(STONE, -0.06), { bot: shade(STONE, -0.3), faces: 'fblrt', mat: 'brick' }); }
  P.box(x, y, z, w, h, d, col, { bot: shade(col, y === 0 ? -0.24 : -0.06), mat, faces });
};
const band = (P, w, d, y, o, x = 0, z = 0) => { P.box(x, y - 0.12, z, w + 0.18, 0.2, d + 0.18, shade(o.wall, 0.18), { faces: 'fblrtu' }); };
const sideWins = (P, w, d, floors, o, r, sides = 'lrb') => { for (const s of sides) face(P, s, w, d, len => { for (let f = 0; f < floors; f++) { const n = Math.max(1, Math.floor(len / 4)); for (let i = 0; i < n; i++) if (r() < (P.low ? 0.18 : 0.42)) { const x = -len / 2 + (i + 0.5) * len / n; win(P, x, f * F + 1, 0.95, 1.35, { ...o, lit: r() < 0.25 }, false); if (r() < 0.5) shutters(P, x, f * F + 1, 1.05, 1.35, o.accent, true); } } }); };
const top = (P, w, d, y, o, r) => {
  parapet(P, w, d, y, o, o.par ?? 0); const slots = [[-w / 4, -d / 4], [w / 4, -d / 4], [w / 4, d / 5], [-w / 4, d / 5]]; (o.top ?? ['room', 'tank', 'wash']).slice(0, P.low ? 1 : 4).forEach((t, i) => { if (t === 'rug') roof.rug(P, w * (r(-0.3, 0.3)), y + 0.95 + 0.12, d / 2 + 0.05, o, r); else if (t && roof[t]) roof[t](P, slots[i % 4][0], y, slots[i % 4][1], o, r); });
};
const shopfront = (P, x, w, o, col) => { P.box(x, 0, 0.05, w, 2.6, 0.12, shade(col, -0.1), { faces: 'flrt' }); P.poly([[x - w / 2 + 0.2, 0.9, 0.13], [x + w / 2 - 0.2, 0.9, 0.13], [x + w / 2 - 0.2, 2.4, 0.13], [x - w / 2 + 0.2, 2.4, 0.13]], [0xffc766, 0xffc766, 0x8a4f2c, 0x8a4f2c]); P.box(x, 0, 0.5, w, 0.9, 0.9, col, { bot: shade(col, -0.25), faces: 'flrt' }); };

// ---- the designs. Each returns its solid boxes [x, z, w, d, height, y0 = 0] and optional entrances [x, z].
export const DESIGNS = {
  // 1: wide house with one long wooden bay over the lane
  bay(P, w, d, o, r) {
    const H = 2 * F; block(P, w, H, d, o); band(P, w, d, F, o);
    face(P, 'f', w, d, () => { const g = o.flip ? -1 : 1; door(P, -g * w * 0.24, 0, 1.4, 2.35, o); win(P, g * w * 0.22, 1, 1.05, 1.5, o); shutters(P, g * w * 0.22, 1, 1.15, 1.3, o.accent); shanasheel(P, 0, F + 0.32, w * 0.74, 1.15, Math.round(w * 0.74 / 1.05), o.wood, { k: o.k }); });
    sideWins(P, w, d, 2, o, r); top(P, w, d, H, o, r); return [[0, 0, w, d, H]];
  },
  // 2: slim three-storey house, a two-storey wooden tower window and a stepped crown
  tall(P, w, d, o, r) {
    const H = 3 * F; block(P, w, H, d, o); band(P, w, d, F, o); band(P, w, d, 2 * F, o);
    face(P, 'f', w, d, () => { door(P, 0, 0, 1.4, 2.4, o); shanasheel(P, 0, F + 0.35, w * 0.5, 1.1, 3, o.wood, { k: o.k }); shanasheel(P, 0, 2 * F + 0.2, w * 0.42, 0.95, 2, o.wood, { h: 2.5, k: o.k + 1 }); for (const g of [-1, 1]) for (const f of [1, 2]) win(P, g * w * 0.38, f * F + 0.9, 0.75, 1.6, { ...o, lit: f + g === 2 }); });
    sideWins(P, w, d, 3, o, r); top(P, w, d, H, o, r); face(P, 'f', w, d, () => { P.box(0, H + 1.05, -0.12, w * 0.5, 0.55, 0.3, o.wall, { mat: 'brick', faces: 'fblrt' }); P.box(0, H + 1.6, -0.12, w * 0.28, 0.45, 0.3, shade(o.wall, 0.14), { faces: 'fblrt' }); if (o.tile) tiles(P, 0, H + 1.12, w * 0.42, 0.4, o.tile, 0xfff0cf, 0.05); }); return [[0, 0, w, d, H]];
  },
  // 3: corner house, bays on two sides
  corner(P, w, d, o, r) {
    const H = 2 * F, s = o.flip ? 'l' : 'r'; block(P, w, H, d, o); band(P, w, d, F, o);
    face(P, 'f', w, d, () => { door(P, 0, 0, 1.5, 2.4, o); for (const g of [-1, 1]) { win(P, g * w * 0.34, 1, 0.95, 1.5, o); shanasheel(P, g * w * 0.27, F + 0.35, w * 0.36, 1, 3, o.wood, { k: o.k + g + 1 }); } panel(P, 0, F + 0.9, 0.04, 0.8, 1.7, 0.4, AMBER); ring(P, 0, F + 0.9, 0, 0.8, 1.7, 0.4, 0.15, 0.1, o.trim); });
    face(P, s, w, d, len => { shanasheel(P, 0, F + 0.35, len * 0.45, 1, 4, o.wood, { k: o.k }); win(P, -len * 0.25, 1, 1, 1.4, o); win(P, len * 0.25, 1, 1, 1.4, o); }); sideWins(P, w, d, 2, o, r, s === 'r' ? 'lb' : 'rb');
    top(P, w, d, H, o, r); return [[0, 0, w, d, H]];
  },
  // 4: courtyard house: rooms on three sides, gate wall in front, open to the sky (the index plants a tree in it)
  court(P, w, d, o, r) {
    const H = F * (o.floors ?? 2), t = 3.2, iw = w - 2 * t, zb = -d / 2 + t; const o2 = { ...o };
    P.at(0, 0, -d / 2 + t / 2, 0, () => { block(P, w, H, t, o); parapet(P, w, t, H, o, o.par ?? 0); roof.tank(P, -w * 0.3, H, 0, o, r); roof.wash(P, w * 0.15, H, 0, o, r); });
    for (const g of [-1, 1]) P.at(g * (w / 2 - t / 2), 0, t / 2, 0, () => { const D = d - t, h = g > 0 ? F : H; block(P, t, h, D, o2); parapet(P, t, D, h, o, 4); if (g > 0) roof.pots(P, -0.5, h, 0, o, r); else roof.bed(P, 0, h, 1, o, r); face(P, 'f', t, D, () => { win(P, 0, 1, 1, 1.5, o); shutters(P, 0, 1, 1.05, 1.3, o.accent); if (h > F) shanasheel(P, 0, F + 0.35, 2.4, 0.9, 2, o.wood, { k: o.k }); }); face(P, g > 0 ? 'l' : 'r', t, D, len => { for (const q of [-0.25, 0.25]) win(P, len * q, 0.95, 1, 1.5, o); }); face(P, g > 0 ? 'r' : 'l', t, D, len => { for (const q of [-0.25, 0.25]) win(P, len * q, 1, 1, 1.4, o, false); }); });
    archWall(P, -iw / 2, iw / 2, -DEEP, 3.7, d / 2 - 0.25, 0.5, [{ x: 0, w: 1.9, h: 2.75, rise: 0.9 }].map(q => q), o.wall, { bot: shade(o.wall, -0.2), ends: false, spring: DEEP }); P.box(0, 3.7, d / 2 - 0.25, iw, 0.15, 0.7, shade(o.wall, 0.2), { faces: 'fbtu' }); face(P, 'f', w, d, () => { ring(P, 0, 0, 0, 1.9, 2.75, 0.9, 0.26, 0.12, shade(o.wall, 0.16)); tiles(P, 0, 3.15, iw - 0.3, 0.4, o.tile ?? PAL.teal, 0xfff0cf); });
    for (const g of [-1, 1]) P.at(g * 1.02, 0, d / 2 - 0.6, g * 1.25, () => P.box(-g * 0.45, 0, 0, 0.9, 2.3, 0.08, o.door, { bot: shade(o.door, -0.3) }));
    P.at(0, 0, zb, 0, () => { balcony(P, 0, F, iw, 1.3, o.wood); door(P, 0, 0, 1.2, 2.2, o); for (const g of [-1, 1]) { P.box(g * iw * 0.42, 0, 1.2, 0.18, F - 0.2, 0.18, o.wood, { faces: 'fblr' }); win(P, g * iw * 0.3, F + 0.7, 0.8, 1.6, { ...o, lit: true }); } });
    P.box(0, -DEEP, t / 2 - 0.2, iw, DEEP + 0.06, d - t - 0.4, 0xe9c794, { faces: 'ft', mat: 'brick' });
    return [[0, -d / 2 + t / 2, w, t, H], [-(w / 2 - t / 2), t / 2, t, d - t, H], [w / 2 - t / 2, t / 2, t, d - t, F], [-(iw / 2 + 0.95) / 2, d / 2 - 0.25, iw / 2 - 0.95, 0.5, 3.7], [(iw / 2 + 0.95) / 2, d / 2 - 0.25, iw / 2 - 0.95, 0.5, 3.7]];
  },
  // 5: shop house: pointed arcade you can walk under, rooms above
  arcade(P, w, d, o, r) {
    const H = F * (o.floors ?? 2) + 0.4, dep = 2.4, n = Math.max(2, Math.round(w / 3.5)), c = w / n, y1 = F + 0.4; P.at(0, 0, -dep / 2, 0, () => block(P, w, y1, d - dep, o));
    P.at(0, 0, 0, 0, () => { archWall(P, -w / 2, w / 2, 0, y1, d / 2 - 0.25, 0.5, Array.from({ length: n }, (_, i) => ({ x: -w / 2 + (i + 0.5) * c, w: c - 0.7, h: 3.05, rise: 1.05 })), o.wall, { bot: shade(o.wall, -0.2), top: false, back: !P.low }); for (let i = 0; i <= n; i++) P.box(Math.max(-w / 2 + 0.3, Math.min(w / 2 - 0.3, -w / 2 + i * c)), -DEEP, d / 2 - 0.25, 0.85, DEEP + 0.5, 0.66, STONE, { bot: shade(STONE, -0.25), faces: 'fblrt' }); });
    if (!P.low) for (const g of [-1, 1]) P.at(g * (w / 2 - 0.2), 0, d / 2 - 1.45, Math.PI / 2, () => archWall(P, -0.95, 0.95, 0, y1, 0, 0.4, [{ x: 0, w: 1.3, h: 2.9, rise: 0.7 }], o.wall, { ends: false, top: false }));
    P.box(0, y1 - 0.02, d / 2 - dep / 2, w, 0.02, dep, shade(o.wall, -0.3), { faces: 'u', bot: 0x9a6a48 });
    P.at(0, 0, d / 2 - dep, 0, () => { for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * c, col = CLOTH[(i * 2 + o.k) % 7]; if (i === (o.k % n)) door(P, X, 0, 1.3, 2.3, o); else shopfront(P, X, c - 0.9, o, col === PAL.white ? PAL.orange : col); } });
    P.box(0, y1, 0, w, H - y1, d, o.wall2 ?? o.wall, { mat: o.wall2 ? 'solid' : 'brick', faces: 'fblr', bot: shade(o.wall2 ?? o.wall, -0.05) }); band(P, w, d, y1, o);
    face(P, 'f', w, d, () => { if (o.bal) { balcony(P, 0, y1 + 0.1, w * 0.92, 1.05, o.wood); for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * c; win(P, X, y1 + 0.3, 1.1, 2.1, { ...o, lit: i % 2 === 1 }); shutters(P, X, y1 + 0.3, 1.25, 1.7, o.accent); } } else for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * c; if (i % 2 === o.k % 2) shanasheel(P, X, y1 + 0.32, Math.min(c - 0.5, 2.9), 0.95, 3, o.wood, { k: i }); else { win(P, X, y1 + 0.8, 1, 1.7, o); shutters(P, X, y1 + 0.8, 1.1, 1.5, o.accent); } }
      if (o.floors === 3) for (let i = 0; i < n; i++) win(P, -w / 2 + (i + 0.5) * c, y1 + F + 0.8, 1, 1.6, { ...o, lit: i % 3 === 0 }); if (o.awn) awning(P, 0, y1 - 0.3, w - 0.3, 1.3, o.awn, 0xfff3dc, { drop: 0.5 }); });
    sideWins(P, w, d, o.floors ?? 2, o, () => r() * 1.2, 'b'); for (const s of 'lr') face(P, s, w, d, len => { win(P, 0, y1 + 0.8, 1, 1.5, o, false); shutters(P, 0, y1 + 0.8, 1.05, 1.4, o.accent); }); top(P, w, d, H, o, r);
    return [[0, -dep / 2, w, d - dep, H], ...Array.from({ length: n + 1 }, (_, i) => [Math.max(-w / 2 + 0.3, Math.min(w / 2 - 0.3, -w / 2 + i * c)), d / 2 - 0.25, 0.7, 0.5, y1])];
  },
  // 6: painted plaster upper floor leaning out on beams, roof pergola
  jetty(P, w, d, o, r) {
    const H = 2 * F + 0.2, j = 0.85, c = o.wall2 ?? PAL.cream; block(P, w, F, d, o); P.box(0, F, j / 2, w + 0.3, F + 0.2, d + j, c, { bot: shade(c, -0.12), faces: 'fblru' });
    for (let i = 0; i < Math.round(w / 1.4); i++) P.box(-w / 2 + 0.5 + i * (w - 1) / (Math.round(w / 1.4) - 1), F - 0.28, d / 2 + 0.4, 0.24, 0.28, 1.1, o.wood, { faces: 'flru', bot: shade(o.wood, -0.25) });
    face(P, 'f', w, d, () => { const g = o.flip ? -1 : 1; door(P, g * w * 0.26, 0, 1.4, 2.3, o); win(P, -g * w * 0.22, 0.95, 1.3, 1.5, o); shutters(P, -g * w * 0.22, 0.95, 1.4, 1.3, o.accent); });
    P.at(0, 0, d / 2 + j, 0, () => { const n = Math.max(2, Math.round(w / 2.9)); for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * w / n; win(P, X, F + 0.8, 1.05, 1.8, { ...o, lit: i === o.k % n }); shutters(P, X, F + 0.8, 1.15, 1.5, o.accent); if (!P.low) { P.box(X, F + 0.4, 0.22, 1.7, 0.26, 0.4, o.wood, { faces: 'flrt' }); for (const q of [-0.4, 0.4]) P.cyl(X + q, F + 0.62, 0.24, 0.32, 0, 0.5, 5, [PAL.pink, PAL.leafLight, PAL.coral][(i + (q > 0 ? 1 : 0)) % 3], { bot: PAL.leafDeep }); } } tiles(P, 0, F + 0.06, w, 0.26, o.tile ?? PAL.coral, 0xfff0cf); });
    sideWins(P, w + 0.3, d, 2, o, r); P.at(0, 0, j / 2, 0, () => top(P, w + 0.3, d + j, H, { ...o, wall: shade(c, -0.05) }, r)); return [[0, 0, w, d, H]];
  },
  // 7: terrace house: outside stairs climb to a front roof terrace with a shade cloth
  terrace(P, w, d, o, r, k) {
    const g = o.flip ? -1 : 1, fd = d * 0.42, bd = d - fd, H = 2 * F, sw = 1.5; P.at(0, 0, -d / 2 + bd / 2, 0, () => { block(P, w, H, bd, o); band(P, w, bd, F, o); sideWins(P, w, bd, 2, o, r); top(P, w, bd, H, { ...o, top: ['tank', 'loft'] }, r); face(P, 'f', w, bd, () => { door(P, g * w * 0.2, F, 1.2, 2.2, o); win(P, -g * w * 0.22, F + 0.9, 1.5, 1.5, { ...o, lit: true }); shutters(P, -g * w * 0.22, F + 0.9, 1.6, 1.4, o.accent); }); });
    const ox = -g * sw / 2, fw = w - sw; P.at(ox, 0, d / 2 - fd / 2, 0, () => { block(P, fw, F, fd, o); P.poly([[-fw / 2, F, fd / 2], [fw / 2, F, fd / 2], [fw / 2, F, -fd / 2], [-fw / 2, F, -fd / 2]], 0xecc994, 'brick'); face(P, 'f', fw, fd, () => { door(P, -g * fw * 0.24, 0, 1.4, 2.3, o); win(P, g * fw * 0.2, 1, 1.2, 1.5, o); shutters(P, g * fw * 0.2, 1, 1.3, 1.3, o.accent); P.box(0, F, -0.12, fw, 0.85, 0.24, o.wall, { mat: 'brick', faces: 'fblr' }); P.box(0, F + 0.85, -0.12, fw + 0.1, 0.12, 0.4, shade(o.wall, 0.2), { faces: 'fblrtu' }); if (o.tile) tiles(P, 0, F + 0.2, fw - 0.4, 0.45, o.tile, 0xfff0cf); }); roof.shade(P, -g * fw * 0.18, F, 0, o, r); roof.pots(P, g * fw * 0.28 - 0.6, F, fd / 2 - 0.6, o, r); });
    const n = 11, run = fd / n, sx = g * (w / 2 - sw / 2), sol = [[0, -d / 2 + bd / 2, w, bd, H], [ox, d / 2 - fd / 2, fw, fd, F], [ox, d / 2 - 0.12, fw, 0.24, F + 0.9]]; for (let i = 0; i < n; i++) { const z = d / 2 + 0.6 - (i + 0.5) * (run + 0.05), h = F * (i + 1) / n; P.box(sx, i ? 0 : -DEEP, z, sw, h + (i ? 0 : DEEP), run + 0.06, shade(o.wall, -0.04), { mat: 'solid', top: 0xf0d6a8, faces: 'flrt', bot: shade(o.wall, -0.2) }); sol.push([sx, z, sw, run + 0.06, h]); }
    return sol;
  },
  // 8: low workshop under two brick barrel vaults
  vault(P, w, d, o, r) {
    const H = 3.1, n = 2, c = w / n, m = P.low ? 6 : 10; block(P, w, H, d, o); for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * c, R = c / 2, pt = j => { const a = Math.PI * (1 - j / m); return [X + Math.cos(a) * R, H + Math.sin(a) * R * 0.72]; }; for (let j = 0; j < m; j++) { const p = pt(j), q = pt(j + 1); P.poly([[p[0], p[1], d / 2], [q[0], q[1], d / 2], [q[0], q[1], -d / 2], [p[0], p[1], -d / 2]], shade(o.wall, 0.1 + (j % 2 ? 0.05 : 0)), 'solid'); } const pts = Array.from({ length: m + 1 }, (_, j) => pt(j)); P.poly(pts.map(p => [p[0], p[1], d / 2]).reverse(), o.wall, 'brick'); P.poly(pts.map(p => [p[0], p[1], -d / 2]), o.wall, 'brick'); ring(P, X, H - 0.9, d / 2, c * 0.5, c * 0.36 + 0.9, 0.9, 0.2, 0.12, shade(o.wall, 0.2)); panel(P, X, H - 0.9, d / 2 + 0.03, c * 0.5, c * 0.36 + 0.9, 0.9, i ? PAL.teal : AMBER, i ? shade(PAL.teal, -0.3) : 0xe08a2a); }
    face(P, 'f', w, d, () => { for (let i = 0; i < n; i++) { const X = -w / 2 + (i + 0.5) * c; if (i === (o.flip ? 1 : 0)) door(P, X, 0, 1.6, 2.1, { ...o }); else shopfront(P, X, c - 1, o, o.accent); } awning(P, (o.flip ? -1 : 1) * w / 4, 2.75, c - 0.4, 1.7, o.awn ?? PAL.coral, 0xfff3dc, { drop: 0.45 }); }); sideWins(P, w, d, 1, o, r); return [[0, 0, w, d, H + c * 0.3]];
  },
};
