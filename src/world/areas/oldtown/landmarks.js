import { arch, panel, ring, archWall, shade } from './part.js';
import { PAL } from '../../core/palette.js';
import { face, tiles, shanasheel, awning, door, win, parapet, balcony, pot, roof } from './houses.js';
const CREAM = 0xfff0cf, TEAL = PAL.teal, BR = 0xe09a5e, STONE = 0xc9ae8c;

// Slender clock tower with an open bell room and a tiled tent roof. About 29 m.
export function clockTower(P) {
  P.box(0, -1.6, 0, 7.6, 2, 7.6, STONE, { mat: 'brick', bot: shade(STONE, -0.3) }); P.box(0, 0.4, 0, 6.8, 0.35, 6.8, shade(STONE, 0.1), { faces: 'fblrt' });
  P.box(0, 0.75, 0, 5.8, 6.2, 5.8, BR, { mat: 'brick', bot: shade(BR, -0.25) }); P.box(0, 6.95, 0, 6.3, 0.35, 6.3, CREAM); P.box(0, 7.3, 0, 5, 9.2, 5, shade(BR, 0.05), { mat: 'brick' }); P.box(0, 16.5, 0, 5.7, 0.4, 5.7, CREAM, { faces: 'fblrtu', bot: shade(BR, -0.2) });
  P.box(0, 16.9, 0, 5.3, 5, 5.3, 0xf3cf94, { mat: 'solid' }); P.box(0, 21.9, 0, 6.1, 0.4, 6.1, CREAM, { faces: 'fblrtu', bot: shade(BR, -0.2) });
  for (const s of 'fblr') {
    face(P, s, 5.8, 5.8, () => { if (s === 'f') { P.at(0, 0.75, 0, 0, () => door(P, 0, 0, 1.5, 2.5, { wall: BR, door: TEAL, tile: PAL.yellow })); } else { ring(P, 0, 1.2, 0, 2.6, 4.2, 1.4, 0.3, 0.14, shade(BR, 0.2)); panel(P, 0, 1.2, 0.02, 2.6, 4.2, 1.4, shade(BR, -0.22)); } tiles(P, 0, 6.05, 5.4, 0.7, TEAL, CREAM); });
    face(P, s, 5, 5, () => { ring(P, 0, 8, 0, 2, 7.2, 1.2, 0.3, 0.16, shade(BR, 0.22)); panel(P, 0, 8, 0.02, 2, 7.2, 1.2, shade(BR, -0.18)); for (const y of [9, 11.6]) { panel(P, 0, y, 0.05, 0.8, 1.7, 0.5, 0x35607f); ring(P, 0, y, 0.03, 0.8, 1.7, 0.5, 0.14, 0.06, CREAM); } tiles(P, 0, 15.55, 4.8, 0.6, PAL.blue, CREAM); for (const g of [-1, 1]) for (let i = 0; i < 5; i++) P.poly([[g * 1.9 - 0.25, 8.6 + i * 1.3, 0.03], [g * 1.9, 8.25 + i * 1.3, 0.03], [g * 1.9 + 0.25, 8.6 + i * 1.3, 0.03], [g * 1.9, 8.95 + i * 1.3, 0.03]], shade(BR, -0.35)); });
    face(P, s, 5.3, 5.3, () => { // clock
      const n = P.low ? 12 : 20, disc = (r, z, c) => P.poly(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r, 19.4 + Math.sin(a) * r, z]; }), c); disc(2.25, 0.05, TEAL); disc(1.98, 0.09, PAL.yellow); disc(1.82, 0.13, 0xfffdf6);
      for (let i = 0; i < 12; i++) { if (P.low && i % 3) continue; const a = (i / 12) * Math.PI * 2, r = 1.5, q = i % 3 ? 0.07 : 0.14; P.poly([[Math.sin(a) * r - q, 19.4 + Math.cos(a) * r - q, 0.15], [Math.sin(a) * r + q, 19.4 + Math.cos(a) * r - q, 0.15], [Math.sin(a) * r + q, 19.4 + Math.cos(a) * r + q, 0.15], [Math.sin(a) * r - q, 19.4 + Math.cos(a) * r + q, 0.15]], PAL.navy); }
      for (const [a, l, w, c] of [[-0.95, 1, 0.1, PAL.navy], [1.05, 1.45, 0.07, PAL.coral]]) { const x = Math.sin(a), y = Math.cos(a); P.poly([[-x * 0.3 + y * w, 19.4 - y * 0.3 - x * w, 0.18], [x * l, 19.4 + y * l, 0.18], [-x * 0.3 - y * w, 19.4 - y * 0.3 + x * w, 0.18]], c).poly([[-x * 0.3 - y * w, 19.4 - y * 0.3 + x * w, 0.18], [x * l, 19.4 + y * l, 0.18], [-x * 0.3 + y * w, 19.4 - y * 0.3 - x * w, 0.18]], c); }
      for (const g of [-1, 1]) for (const v of [17.15, 21.05]) P.box(g * 2.2, v, 0, 0.6, 0.6, 0.08, PAL.coral, { faces: 'f' });
    });
  }
  // bell room
  for (const s of 'fblr') face(P, s, 5, 5, () => archWall(P, -2.5, 2.5, 22.3, 25.4, -0.25, 0.5, [{ x: 0, w: 2.7, h: 2.6, rise: 1.2 }], shade(BR, 0.05), { ends: false, top: false }));
  P.lathe(0, 23.4, 0, [[0.85, 0], [0.62, 0.45], [0.5, 1], [0.12, 1.3]], 8, PAL.yellow); P.box(0, 24.6, 0, 4.6, 0.2, 0.2, PAL.woodDark);
  P.box(0, 25.4, 0, 6, 0.35, 6, CREAM, { faces: 'fblrtu', bot: shade(BR, -0.2) }); const T4 = Math.PI / 4;
  for (const [y, r0, r1, h, c] of [[25.75, 4, 3, 1.1, PAL.roof], [26.85, 3, 2.85, 0.16, PAL.yellow], [27.01, 2.85, 1.5, 1.6, PAL.roof], [28.61, 1.5, 1.36, 0.16, PAL.yellow], [28.77, 1.36, 0.08, 1.8, PAL.roof]]) P.cyl(0, y, 0, r0, r1, h, 4, c, { turn: T4, bot: shade(c, -0.12), cap: false });
  P.cyl(0, 30.4, 0, 0.09, 0.06, 2.6, 5, PAL.metalDark); P.two([[0.05, 32, 0], [1.9, 32.25, 0.15], [1.5, 32.5, 0.1], [1.9, 32.8, 0.15], [0.05, 32.95, 0]], PAL.coral);
}

// Octagonal market hall, open on all sides. r = distance from the middle to a side.
export function marketHall(P, r) {
  const n = 8, half = r * Math.tan(Math.PI / 8), H = 6.2, cR = r / Math.cos(Math.PI / 8), off = Math.PI / 8, col = 0xe8a86a;
  for (let i = 0; i < n; i++) P.at(0, 0, 0, (i * Math.PI) / 4, () => {
    archWall(P, -half, half, 0, H, r - 0.35, 0.7, [{ x: 0, w: 5.6, h: 4.9, rise: 2 }], col, { bot: shade(col, -0.22), ends: false }); ring(P, 0, 0, r, 5.6, 4.9, 2, 0.35, 0.14, CREAM);
    P.box(half, -0.6, r - 0.1, 1.7, 1.5, 1.3, STONE, { bot: shade(STONE, -0.3), faces: 'fblrt' }); P.at(half, 0, r - 0.05, Math.PI / 8, () => { P.box(0, 0.8, 0, 0.95, H - 0.4, 0.8, shade(col, 0.12), { mat: 'brick' }); P.box(0, H + 0.4, 0, 1.3, 0.3, 1.2, CREAM); P.cyl(0, H + 0.7, 0, 0.32, 0, 1.1, 6, TEAL, { bot: PAL.blue }); });
    P.at(0, 0, r, 0, () => { tiles(P, 0, H - 0.85, half * 2 - 1, 0.65, i % 2 ? TEAL : PAL.blue, CREAM); for (const g of [-1, 1]) P.poly([[g * 4.1 - 0.5, 3.6, 0.03], [g * 4.1, 2.9, 0.03], [g * 4.1 + 0.5, 3.6, 0.03], [g * 4.1, 4.3, 0.03]], i % 2 ? PAL.coral : TEAL); });
    P.box(0, H, r - 0.2, half * 2 + 0.3, 0.3, 1.1, CREAM, { faces: 'fbut', bot: shade(col, -0.2) });
  });
  const seg = 16, stripe = (r0, y0, r1, y1, a, b) => { for (let i = 0; i < seg; i++) { const q = (R, k, y) => { const t = off + (k / seg) * Math.PI * 2, m = ((k / seg) * 8) % 1, R2 = R / Math.cos((m - 0.5) * Math.PI / 4) * Math.cos(Math.PI / 8); return [Math.sin(t) * R2, y, Math.cos(t) * R2]; }, c = i % (seg / 8) < seg / 16 ? a : b, d = shade(c, -0.12); P.poly([q(r0, i, y0), q(r0, i + 1, y0), q(r1, i + 1, y1), q(r1, i, y1)], [d, d, c, c]); } };
  stripe(cR + 0.6, H + 0.25, 8.9, H + 2.7, TEAL, CREAM);
  P.cyl(0, H + 2.6, 0, 8.6, 8.6, 2.9, 8, 0xf3cf94, { turn: off, cap: false, bot: 0xe0b070 });
  for (let i = 0; i < 8; i++) P.at(0, 0, 0, (i * Math.PI) / 4, () => { const R = 8.6 * Math.cos(Math.PI / 8); for (const x of [-1.95, 0, 1.95]) { panel(P, x, H + 2.95, R + 0.05, 1.25, 2.05, 0.7, x ? 0x35607f : PAL.lamp, x ? 0x24445e : 0xffb53a); if (!P.low) ring(P, x, H + 2.95, R, 1.25, 2.05, 0.7, 0.14, 0.1, CREAM); } });
  P.cyl(0, H + 5.4, 0, 9.3, 9.3, 0.35, 8, CREAM, { turn: off }); stripe(9.1, H + 5.75, 6.4, H + 7.6, PAL.coral, CREAM); stripe(6.4, H + 7.6, 2.4, H + 8.9, PAL.coral, CREAM);
  P.cyl(0, H + 8.7, 0, 2.3, 2.3, 1.7, 8, 0xf3cf94, { turn: off }); for (let i = 0; i < 8; i++) P.at(0, 0, 0, (i * Math.PI) / 4, () => panel(P, 0, H + 8.95, 2.16, 0.9, 1.25, 0.5, PAL.lamp, 0xffb53a)); P.cyl(0, H + 10.4, 0, 2.9, 2.75, 0.2, 8, CREAM, { turn: off }); P.cyl(0, H + 10.6, 0, 2.7, 0.15, 1.5, 8, TEAL, { turn: off });
  // inside: warm ceiling, hanging lamps, round fruit stand
  const ceil = 8; for (let i = 0; i < ceil; i++) { const q = (R, k, y) => { const t = off + (k / ceil) * Math.PI * 2; return [Math.sin(t) * R, y, Math.cos(t) * R]; }; P.poly([q(cR - 0.8, i + 1, H + 0.15), q(cR - 0.8, i, H + 0.15), q(8.2, i, H + 2.4), q(8.2, i + 1, H + 2.4)], 0xb87a48); P.poly([q(8.4, i + 1, H + 2.4), q(8.4, i, H + 2.4), q(8.4, i, H + 5.3), q(8.4, i + 1, H + 5.3)], 0xe0b070); P.poly([q(8.4, i + 1, H + 5.3), q(8.4, i, H + 5.3), [0, H + 7.5, 0]], i % 2 ? 0xd9784a : 0xeab574); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; lamp(P, Math.sin(a) * 6.4, 4.1, Math.cos(a) * 6.4, 1.3, [PAL.coral, TEAL, PAL.yellow, PAL.violet][i % 4], 4); } lamp(P, 0, 4.4, 0, 2.6, PAL.yellow, 6);
}
// Hanging lantern; y = middle, rope goes up
export function lamp(P, x, y, z, s, c, rope = 1) { if (s < 0.8) { P.cyl(x, y - 0.3, z, 0.06, 0.26, 0.26, 4, PAL.lamp, { bot: 0xffc531, cap: false }); P.cyl(x, y - 0.04, z, 0.28, 0, 0.2, 4, c, { cap: false }); return; } P.lathe(x, y - 0.32 * s, z, [[0.05 * s, 0], [0.24 * s, 0.2 * s], [0.2 * s, 0.44 * s], [0.04 * s, 0.64 * s]], P.low || s < 1 ? 4 : 5, c, { pick: i => [0xd9983a, PAL.lamp, c][i] }); if (rope) P.box(x, y + 0.3 * s, z, 0.03, rope, 0.03, PAL.woodDark, { faces: 'fblr' }); }

// Giant copper teapot that turns with the wind on the hall roof
export function teapot(P) { const C = 0xf0934a, D = 0xc9683f; P.cyl(0, 0, 0, 0.12, 0.1, 1.2, 6, PAL.metalDark); P.lathe(0, 1.1, 0, [[0.7, 0], [1.25, 0.35], [1.45, 0.95], [1.15, 1.55], [0.6, 1.85], [0.66, 2], [0.4, 2.25], [0.12, 2.4], [0.24, 2.6], [0, 2.85]], 12, C, { pick: i => [D, C, C, 0xffb066, D, 0xffb066, C, PAL.yellow, PAL.yellow][i] }); const tube = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, s = (p, w, z) => [p[0] + nx * w, p[1] + ny * w, z]; const u = r[i], v = r[i + 1]; P.two([s(a, -u, u), s(b, -v, v), s(b, v, v), s(a, u, u)], C); P.two([s(a, -u, -u), s(b, -v, -v), s(b, v, -v), s(a, u, -u)], C); P.two([s(a, u, u), s(b, v, v), s(b, v, -v), s(a, u, -u)], 0xffb066); P.two([s(a, -u, u), s(b, -v, v), s(b, -v, -v), s(a, -u, -u)], D); } }; tube([[1.2, 1.7], [1.9, 2.1], [2.2, 2.9], [2.7, 3.2]], [0.32, 0.22, 0.14, 0.12]); tube([[-1, 2.7], [-1.9, 2.8], [-2.2, 2.1], [-1.25, 1.55]], [0.12, 0.13, 0.13, 0.12]); }

// House bridging the road at the entrance: brick towers, a wide arch and a wooden gallery. x = across the road.
export function roadGate(P, sign) {
  const c = 0xdf9a5c, X = 13.6;
  for (const g of [-1, 1]) P.at(g * X, 0, 0, 0, () => { P.box(0, -1.6, 0, 4.3, 2.3, 4.5, STONE, { mat: 'brick', bot: shade(STONE, -0.3) }); P.box(0, 0.7, 0, 3.9, 13.6, 4.1, c, { mat: 'brick', bot: shade(c, -0.22) }); for (const y of [4.9, 10.4]) P.box(0, y, 0, 4.15, 0.25, 4.35, CREAM); P.box(0, 14.3, 0, 4.6, 0.35, 4.8, CREAM, { faces: 'fblrtu', bot: shade(c, -0.2) }); P.cyl(0, 14.65, 0, 2.9, 0.1, 2.6, 4, g > 0 ? TEAL : PAL.coral, { turn: Math.PI / 4, bot: shade(g > 0 ? TEAL : PAL.coral, -0.15) }); P.cyl(0, 17.1, 0, 0.22, 0, 0.7, 6, PAL.yellow);
    for (const s of 'fblr') face(P, s, 3.9, 4.1, () => { ring(P, 0, 0.9, 0, 1.7, 3.5, 1, 0.24, 0.12, CREAM); panel(P, 0, 0.9, 0.02, 1.7, 3.5, 1, shade(c, -0.25)); if (s === 'f' || s === 'b') { lamp(P, 0, 3, 0.55, 1.5, PAL.yellow, 0.3); tiles(P, 0, 5.4, 3.5, 0.75, TEAL, CREAM); ring(P, 0, 6.7, 0, 1.5, 3.1, 0.9, 0.2, 0.1, CREAM); panel(P, 0, 6.7, 0.03, 1.5, 3.1, 0.9, 0x35607f, 0x24445e); } tiles(P, 0, 13.2, 3.5, 0.8, PAL.blue, CREAM); if (g < 0 ? s === 'l' : s === 'r') win(P, 0, 11.2, 1, 1.5, { trim: CREAM, wood: PAL.wood }, false); }); });
  const a = X - 1.95, y0 = 6.6, top = 10.9; // wide arch; its lowest point is 6.6 m at the towers
  archWall(P, -a, a, y0, top, 0, 3.2, [{ x: 0, w: a * 2 - 0.02, h: 3, rise: 2.95 }], c, { ends: false, inner: 0xb8713f, top: true });
  for (const s of [0, Math.PI]) P.at(0, 0, 0, s, () => { P.at(0, 0, 1.6, 0, () => { const c2 = arch(a * 2 - 0.02, 3, 2.95, P.low); for (let i = 0; i < c2.length - 1; i++) { const p = c2[i], q = c2[i + 1]; P.poly([[p[0], y0 + p[1], 0.08], [q[0], y0 + q[1], 0.08], [q[0], y0 + q[1] + 0.45, 0.08], [p[0], y0 + p[1] + 0.45, 0.08]], CREAM); } for (const g of [-1, 1]) for (const [x, y] of [[8.6, 9.7], [6.6, 10.1], [10.4, 9.2]]) P.poly([[g * x - 0.55, y, 0.05], [g * x, y - 0.55, 0.05], [g * x + 0.55, y, 0.05], [g * x, y + 0.55, 0.05]], x === 8.6 ? PAL.yellow : TEAL); P.box(0, top, 0.1, a * 2, 0.28, 0.5, CREAM, { faces: 'fu' });
    const w = (a * 2 - 0.5) / 3; for (let i = -1; i <= 1; i++) shanasheel(P, i * w, top + 0.55, w - 0.35, 0.9, P.low ? 3 : 4, i ? PAL.wood : 0x18a08f, { k: i + 1, h: 2.4 }); }); });
  for (const s of [0, Math.PI]) P.at(0, 0, 0, s, () => { if (!P.low || s) P.box(0, 13.35, 0.9, a * 2, 0.25, 3.8, 0xb8713f, { faces: 'fu' }); P.poly([[-a, 13.6, 2.9], [a, 13.6, 2.9], [a, 14.7, 0], [-a, 14.7, 0]], PAL.roof); P.poly([[-6, top + 0.02, 1.62], [6, top + 0.02, 1.62], [6, 13.4, 1.62], [-6, 13.4, 1.62]], 0x8a5230); P.at(0, 9.62 + 0.62, 1.86, 0, () => { P.box(0, -0.72, -0.12, 6.3, 1.5, 0.2, PAL.woodDark, { faces: 'flrtu' }); P.sign?.(sign, 0, 0.03, 0.02, 5.9, 1.3); }); });
}
// Arched gate of the market lane, 10 m wide
export function marketGate(P, sign) {
  const c = 0xeab070; archWall(P, -5, 5, 0, 7, 0, 1.3, [{ x: 0, w: 4.4, h: 5.1, rise: 2 }], c, { bot: shade(c, -0.22) }); P.box(-3.75, -1, 0, 3, 1.5, 1.7, STONE, { faces: 'fblrt', bot: shade(STONE, -0.3) }); P.box(3.75, -1, 0, 3, 1.5, 1.7, STONE, { faces: 'fblrt', bot: shade(STONE, -0.3) });
  for (const s of P.low ? [0] : [0, Math.PI]) P.at(0, 0, 0, s, () => P.at(0, 0, 0.65, 0, () => { ring(P, 0, 0, 0, 4.4, 5.1, 2, 0.4, 0.2, CREAM); ring(P, 0, 0, 0, 5.2, 5.65, 2.2, 0.22, 0.12, TEAL); for (const g of [-1, 1]) { ring(P, g * 3.85, 0.7, 0, 1.1, 3, 0.7, 0.18, 0.12, CREAM); panel(P, g * 3.85, 0.7, 0.03, 1.1, 3, 0.7, g > 0 ? PAL.coral : PAL.violet, shade(g > 0 ? PAL.coral : PAL.violet, -0.25)); P.poly([[g * 3.85 - 0.5, 4.8, 0.03], [g * 3.85, 4.3, 0.03], [g * 3.85 + 0.5, 4.8, 0.03], [g * 3.85, 5.3, 0.03]], TEAL); lamp(P, g * 3.1, 3.4, 0.5, 1.4, PAL.yellow, 0.4); } P.box(0, 7.05, 0.15, 6.6, 1.75, 0.35, PAL.woodDark, { faces: 'fblrt' }); P.sign?.(sign, 0, 7.92, 0.34, 6.2, 1.5); }));
  P.box(0, 7, 0, 10.5, 0.3, 1.8, CREAM, { faces: 'fblrtu', bot: shade(c, -0.2) }); for (const g of [-1, 1]) { P.box(g * 4.3, 7.3, 0, 1.5, 1, 1.3, c, { mat: 'brick' }); P.cyl(g * 4.3, 8.3, 0, 1.15, 0, 1.3, 4, g > 0 ? TEAL : PAL.coral, { turn: Math.PI / 4 }); }
}
// Tea house with a giant glass of tea on the roof
export function teaHouse(P, sign, r) {
  const w = 16, d = 10, H = 4.3, o = { wall: 0xe6a264, wood: 0x18a08f, door: PAL.coral, trim: CREAM, tile: PAL.blue, roof: 0xecc994 }; P.box(0, -1.6, 0, w + 0.3, 1.9, d + 0.3, STONE, { mat: 'brick', bot: shade(STONE, -0.3) });
  P.box(0, 0.3, -1.5, w, H - 0.3, d - 3, o.wall, { mat: 'brick', bot: shade(o.wall, -0.2), faces: 'fblr' }); P.at(0, 0.3, d / 2 - 0.3, 0, () => archWall(P, -w / 2, w / 2, 0, H - 0.3, 0, 0.5, [-5.3, 0, 5.3].map(x => ({ x, w: 4.3, h: 3.4, rise: 1.4 })), o.wall, { bot: shade(o.wall, -0.18), top: false })); P.box(0, H - 0.05, d / 2 - 1.6, w, 0.05, 3, 0xb8713f, { faces: 'u' });
  for (const g of [-1, 1]) P.at(g * (w / 2 - 0.2), 0.3, d / 2 - 1.75, Math.PI / 2, () => archWall(P, -1.25, 1.25, 0, H - 0.3, 0, 0.4, [{ x: 0, w: 1.7, h: 3, rise: 0.9 }], o.wall, { ends: false, top: false }));
  P.at(0, 0.3, d / 2 - 3, 0, () => { door(P, 0, 0, 1.5, 2.4, o); for (const g of [-1, 1]) { win(P, g * 4.8, 0.9, 1.5, 1.8, { ...o, lit: true }); win(P, g * 2.7, 0.9, 1.1, 1.8, o); } }); face(P, 'l', w, d, () => { win(P, -1.8, 1.4, 1.2, 1.6, o); win(P, 1.4, 1.4, 1.2, 1.6, { ...o, lit: true }); }); face(P, 'r', w, d, () => { win(P, 1.8, 1.4, 1.2, 1.6, o); });
  parapet(P, w, d, H, o, 1); face(P, 'f', w, d, () => { for (let i = 0; i < 3; i++) awning(P, (i - 1) * 5.3, H - 0.32, 4.6, 1.5, [PAL.coral, PAL.yellow, PAL.violet][i], 0xfff3dc, { drop: 0.5 }); P.box(0, H + 1.2, -0.05, 8.6, 2.2, 0.3, PAL.woodDark, { faces: 'fblrt' }); P.sign?.(sign, 0, H + 2.3, 0.12, 8.2, 2.0); });
  roof.shade(P, -5.2, H, 0.6, o, r); roof.shade(P, 5.2, H, 0.6, o, r); roof.pots(P, -7.2, H, 4, o, r); roof.pots(P, 5.6, H, 4, o, r);
  // the glass: saucer, waisted glass, tea, spoon
  P.at(0, H, -2.2, 0, () => { P.box(0, 0, 0, 3.4, 1.4, 3.4, shade(o.wall, 0.1), { mat: 'brick', faces: 'fblrt' }); P.lathe(0, 1.4, 0, [[1, 0], [2.5, 0.35], [2.6, 0.5], [1.4, 0.32], [0, 0.32]], 16, 0xfffdf6, { pick: i => [PAL.blue, PAL.yellow, 0xfffdf6, 0xfffdf6][i] });
    const n = P.low ? 9 : 14; P.lathe(0, 1.75, 0, [[1.1, 0], [1.3, 0.25], [1.22, 0.9], [0.92, 1.9], [1.05, 2.7], [1.38, 3.5]], n, 0xc84a1a, { mat: 'shiny', pick: i => [0xf2d9b0, 0xb83c14, 0xc84a1a, 0xd8601f, 0xe87a2c][i] }); P.lathe(0, 5.25, 0, [[1.38, 0], [1.52, 0.55], [1.44, 0.55], [1.3, 0]], n, 0xdff3fb, { mat: 'shiny' }); P.cyl(0, 5.05, 0, 1.36, 1.36, 0.2, n, 0xf08a35, { mat: 'shiny' }); for (const y of [2.35, 5.3]) P.cyl(0, y, 0, y > 5 ? 1.44 : 1.3, y > 5 ? 1.47 : 1.29, 0.12, n, PAL.yellow, { cap: false });
    P.at(0.5, 0, 0.2, 0.5, () => { P.poly([[0, 4.6, 0], [0.16, 4.6, 0], [1.36, 7.4, 0], [1.2, 7.4, 0]], 0xe8edf4, 'shiny').poly([[1.2, 7.4, 0], [1.36, 7.4, 0], [0.16, 4.6, 0], [0, 4.6, 0]], 0xe8edf4, 'shiny'); P.lathe(1.35, 7.3, 0, [[0.05, 0], [0.3, 0.25], [0.24, 0.6], [0, 0.75]], 6, 0xe8edf4, { mat: 'shiny' }); }); for (const [x, z] of [[1.9, 0.9], [1.5, 1.45]]) P.box(x, 1.75, z, 0.5, 0.42, 0.5, 0xffffff, { faces: 'fblrt' });
  });
}
// Room bridging a lane between two houses; w = width of the gap
export function laneBridge(P, w, wood, wall, k) { const y = 3.35; archWall(P, -w / 2, w / 2, y - 0.35, y + 2.9, 0, 2.6, [{ x: 0, w: w - 0.5, h: 0.85, rise: 0.8 }], wall, { ends: false, top: false }); P.box(0, y + 2.9, 0, w + 0.1, 0.22, 3, shade(wall, 0.2), { faces: 'fbtu' }); for (const s of [0, Math.PI]) P.at(0, 0, 0, s, () => P.at(0, 0, 1.3, 0, () => { ring(P, 0, y + 0.95, 0, 1.1, 1.6, 0.6, 0.15, 0.1, wood); panel(P, 0, y + 0.95, 0.03, 1.1, 1.6, 0.6, k % 2 ? 0xffb53a : 0x35607f); })); lamp(P, 0, 2.95, 0, 1.3, [PAL.coral, TEAL, PAL.yellow][k % 3], 0.6); }
export { balcony, pot };
